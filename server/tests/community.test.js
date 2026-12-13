import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Claim } from '../src/models/Claim.js';
import { Connection } from '../src/models/Connection.js';
import { Notification } from '../src/models/Notification.js';
import { Report } from '../src/models/Report.js';
import { createReport, createUser } from './support/factories.js';

const app = createApp();

describe('community', () => {
  it('keeps public profiles private and allows validated self edits', async () => {
    const { user, cookie } = await createUser();
    const anonymous = await request(app).get(`/api/users/${user.id}`);
    expect(anonymous.status).toBe(200);
    expect(anonymous.body.data).toMatchObject({ name: user.name, isFollowing: false });
    expect(anonymous.body.data).not.toHaveProperty('email');
    expect(anonymous.body.data).not.toHaveProperty('passwordHash');
    expect((await request(app).patch('/api/users/me').send({ bio: 'Private' })).status).toBe(401);
    expect((await request(app).patch('/api/users/me').set('Cookie', cookie).send({ email: 'x@y.com' })).status).toBe(400);
    const edited = await request(app).patch('/api/users/me').set('Cookie', cookie).send({ name: 'Asha Rao', bio: 'Finder', location: 'Pune' });
    expect(edited.status).toBe(200);
    expect(edited.body.data.user).toMatchObject({ name: 'Asha Rao', bio: 'Finder', location: 'Pune' });
    expect(edited.body.data.user).not.toHaveProperty('passwordHash');
    expect((await request(app).get('/api/users/not-an-id')).status).toBe(400);
  });

  it('makes follows idempotent, race safe, and notifies once', async () => {
    const a = await createUser();
    const b = await createUser();
    expect((await request(app).post(`/api/users/${b.user.id}/follow`)).status).toBe(401);
    expect((await request(app).post(`/api/users/${a.user.id}/follow`).set('Cookie', a.cookie)).status).toBe(400);
    const responses = await Promise.all(Array.from({ length: 8 }, () => request(app).post(`/api/users/${b.user.id}/follow`).set('Cookie', a.cookie)));
    expect(responses.filter((response) => response.status === 201)).toHaveLength(1);
    expect(responses.filter((response) => response.status === 200)).toHaveLength(7);
    expect(await Connection.countDocuments()).toBe(1);
    expect(await Notification.countDocuments({ recipient: b.user._id, type: 'new_follower' })).toBe(1);
    const profile = await request(app).get(`/api/users/${b.user.id}`).set('Cookie', a.cookie);
    expect(profile.body.data.stats.followers).toBe(1);
    expect(profile.body.data.isFollowing).toBe(true);
    expect((await request(app).delete(`/api/users/${b.user.id}/follow`).set('Cookie', a.cookie)).status).toBe(204);
    expect((await request(app).delete(`/api/users/${b.user.id}/follow`).set('Cookie', a.cookie)).status).toBe(204);
    expect(await Connection.countDocuments()).toBe(0);
  });

  it('paginates follower summaries without leaking emails', async () => {
    const target = await createUser();
    const followers = await Promise.all(Array.from({ length: 3 }, () => createUser()));
    await Promise.all(followers.map(({ user }) => Connection.create({ follower: user._id, following: target.user._id })));
    const result = await request(app).get(`/api/users/${target.user.id}/followers?page=2&limit=2`);
    expect(result.status).toBe(200);
    expect(result.body.meta).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
    expect(result.body.data).toHaveLength(1);
    expect(Object.keys(result.body.data[0]).sort()).toEqual(['id', 'name']);
    const following = await request(app).get(`/api/users/${followers[0].user.id}/following`);
    expect(following.body.data[0]).toEqual({ id: target.user.id, name: target.user.name });
  });

  it('filters the feed and computes dashboard counts from stored data', async () => {
    const me = await createUser();
    const followed = await createUser();
    const other = await createUser();
    await Connection.create({ follower: me.user._id, following: followed.user._id });
    await createReport(followed.user, { title: 'Visible report' });
    await createReport(followed.user, { title: 'Recovered report', status: 'recovered' });
    await createReport(followed.user, { title: 'Closed report', status: 'closed' });
    await createReport(other.user, { title: 'Unfollowed report' });
    await createReport(me.user, { title: 'My open report' });
    await createReport(me.user, { title: 'My approved report', status: 'claim_approved' });
    await createReport(me.user, { title: 'My recovered report', status: 'recovered' });
    await createReport(me.user, { title: 'My closed report', status: 'closed' });
    const found = await createReport(me.user, { type: 'found', title: 'Found wallet' });
    await Claim.create({ report: found._id, claimant: other.user._id, finder: me.user._id, evidence: 'The wallet has a torn lining under the card slot.' });
    await Notification.create({ recipient: me.user._id, type: 'new_follower', actor: other.user._id, message: 'Follower' });
    expect((await request(app).get('/api/feed')).status).toBe(401);
    const feed = await request(app).get('/api/feed?page=1&limit=1').set('Cookie', me.cookie);
    expect(feed.status).toBe(200);
    expect(feed.body.meta).toMatchObject({ total: 2, totalPages: 2 });
    expect(feed.body.data[0].owner).toMatchObject({ id: followed.user.id, name: followed.user.name });
    const dashboard = await request(app).get('/api/dashboard').set('Cookie', me.cookie);
    expect(dashboard.body.data).toEqual({ reports: { open: 2, claimApproved: 1, recovered: 1, closed: 1 }, claimsToReview: 1, myActiveClaims: 0, unreadNotifications: 1, followers: 0, following: 1 });
    // Other people's view leaves out the closed report; the owner's own view includes it.
    const profile = await request(app).get(`/api/users/${me.user.id}`);
    expect(profile.body.data.stats).toMatchObject({ reports: 4, recovered: 1 });
    const ownProfile = await request(app).get(`/api/users/${me.user.id}`).set('Cookie', me.cookie);
    expect(ownProfile.body.data.stats).toMatchObject({ reports: 5, recovered: 1 });
    expect((await request(app).get('/api/feed?limit=0').set('Cookie', me.cookie)).status).toBe(400);
  });

  it('never exposes claim evidence through community responses', async () => {
    const finder = await createUser();
    const stranger = await createUser();
    const found = await createReport(finder.user, { type: 'found' });
    await Claim.create({ report: found._id, claimant: stranger.user._id, finder: finder.user._id, evidence: 'Only the claimant and finder may see this private proof.' });
    await Connection.create({ follower: stranger.user._id, following: finder.user._id });
    for (const path of [`/api/users/${finder.user.id}`, '/api/feed', '/api/dashboard']) {
      const response = await request(app).get(path).set('Cookie', stranger.cookie);
      expect(response.status).toBe(200);
      expect(JSON.stringify(response.body)).not.toContain('private proof');
    }
    expect(await Report.countDocuments()).toBe(1);
  });
});
