import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Notification } from '../src/models/Notification.js';
import { notify } from '../src/services/notification.service.js';
import { createReport, createUser } from './support/factories.js';

let api;
let alice;
let bob;

beforeEach(async () => {
  api = request(createApp());
  alice = await createUser({ name: 'Alice' });
  bob = await createUser({ name: 'Bob' });
});

async function seedNotifications() {
  const report = await createReport(alice.user, { title: 'Red umbrella' });
  const base = { recipient: alice.user._id, actor: bob.user._id, report: report._id };
  await notify({ ...base, type: 'claim_submitted', message: 'First' });
  await notify({ ...base, type: 'claim_withdrawn', message: 'Second' });
  await notify({ ...base, recipient: bob.user._id, actor: alice.user._id, type: 'claim_approved', message: 'For Bob' });
}

describe('notifications', () => {
  it('lists only your notifications, newest first, with the unread count', async () => {
    await seedNotifications();
    const res = await api.get('/api/notifications').set('Cookie', alice.cookie);

    expect(res.status).toBe(200);
    expect(res.body.data.map((n) => n.message)).toEqual(['Second', 'First']);
    expect(res.body.data[0]).toMatchObject({
      read: false,
      actor: { name: 'Bob' },
      report: { title: 'Red umbrella' },
    });
    expect(res.body.meta).toMatchObject({ total: 2, unreadCount: 2 });
  });

  it('marks one or all as read, and filters unread', async () => {
    await seedNotifications();
    const [latest] = (await api.get('/api/notifications').set('Cookie', alice.cookie)).body.data;

    const marked = await api.patch(`/api/notifications/${latest.id}/read`).set('Cookie', alice.cookie);
    expect(marked.body.data.read).toBe(true);

    const unread = await api.get('/api/notifications?unread=true').set('Cookie', alice.cookie);
    expect(unread.body.data.map((n) => n.message)).toEqual(['First']);
    expect(unread.body.meta.unreadCount).toBe(1);

    const all = await api.patch('/api/notifications/read-all').set('Cookie', alice.cookie);
    expect(all.body.data).toEqual({ updated: 1 });
    expect(await Notification.countDocuments({ recipient: bob.user._id, read: false })).toBe(1);
  });

  it("cannot mark someone else's notification", async () => {
    await seedNotifications();
    const bobs = await Notification.findOne({ recipient: bob.user._id });

    const res = await api.patch(`/api/notifications/${bobs.id}/read`).set('Cookie', alice.cookie);
    expect(res.status).toBe(404);
  });

  it('does not notify people about their own actions', async () => {
    const created = await notify({
      recipient: alice.user._id,
      actor: alice.user._id,
      type: 'claim_submitted',
      message: 'Self',
    });
    expect(created).toBeNull();
    expect(await Notification.countDocuments()).toBe(0);
  });

  it('stores a potential match notification only once per pair of reports', async () => {
    const lost = await createReport(alice.user);
    const found = await createReport(bob.user, { type: 'found' });
    const match = {
      recipient: alice.user._id,
      type: 'potential_match',
      message: 'Possible match',
      report: lost._id,
      relatedReport: found._id,
    };

    await notify(match);
    await notify(match);
    expect(await Notification.countDocuments({ type: 'potential_match' })).toBe(1);
  });

  it('requires authentication', async () => {
    expect((await api.get('/api/notifications')).status).toBe(401);
  });
});
