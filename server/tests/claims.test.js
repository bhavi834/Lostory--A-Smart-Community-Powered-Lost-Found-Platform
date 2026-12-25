import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Claim } from '../src/models/Claim.js';
import { Notification } from '../src/models/Notification.js';
import { Report } from '../src/models/Report.js';
import { createReport, createUser } from './support/factories.js';

const EVIDENCE = 'The lining of the card slot is torn and there is a photo of my dog behind the ID.';

let api;
let finder;
let claimant;
let rival;
let foundReport;

beforeEach(async () => {
  api = request(createApp());
  finder = await createUser({ name: 'Rohan Finder' });
  claimant = await createUser({ name: 'Asha Owner' });
  rival = await createUser({ name: 'Vikram Rival' });
  foundReport = await createReport(finder.user, {
    type: 'found',
    title: 'Wallet found near library',
  });
});

const submit = (user, body = {}, report = foundReport) =>
  api
    .post(`/api/reports/${report.id}/claims`)
    .set('Cookie', user.cookie)
    .send({ evidence: EVIDENCE, ...body });

const act = (user, claimId, action, body = {}) =>
  api.post(`/api/claims/${claimId}/${action}`).set('Cookie', user.cookie).send(body);

describe('submitting a claim', () => {
  it('creates a pending claim and notifies the finder', async () => {
    const res = await submit(claimant, { message: 'I lost it on Monday.' });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      status: 'pending',
      evidence: EVIDENCE,
      message: 'I lost it on Monday.',
      report: { id: foundReport.id, title: 'Wallet found near library', type: 'found' },
      claimant: { id: claimant.user.id, name: 'Asha Owner' },
      finder: { id: finder.user.id, name: 'Rohan Finder' },
      lostReport: null,
    });
    expect(res.body.data).not.toHaveProperty('active');

    const notification = await Notification.findOne({ recipient: finder.user._id });
    expect(notification).toMatchObject({ type: 'claim_submitted', read: false });
  });

  it('can link the claimant’s own open lost report, but nobody else’s', async () => {
    const ownLost = await createReport(claimant.user);

    const linked = await submit(claimant, { lostReportId: ownLost.id });
    expect(linked.status).toBe(201);
    expect(linked.body.data.lostReport.id).toBe(ownLost.id);

    const borrowed = await submit(rival, { lostReportId: ownLost.id });
    expect(borrowed.status).toBe(400);
    expect(borrowed.body.error.details[0].path).toBe('lostReportId');

    const notALostReport = await submit(rival, { lostReportId: foundReport.id });
    expect(notALostReport.status).toBe(400);
  });

  it('rejects claims on your own report, on lost reports and on closed reports', async () => {
    expect((await submit(finder)).status).toBe(403);

    const lostReport = await createReport(rival.user, { type: 'lost' });
    const onLost = await submit(claimant, {}, lostReport);
    expect(onLost.status).toBe(409);
    expect(onLost.body.error.code).toBe('INVALID_STATE');

    await Report.updateOne({ _id: foundReport.id }, { status: 'closed' });
    expect((await submit(claimant)).status).toBe(409);
  });

  it('allows one active claim per person, and a new one after withdrawing', async () => {
    const first = await submit(claimant);
    const duplicate = await submit(claimant);
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('DUPLICATE_CLAIM');

    await act(claimant, first.body.data.id, 'withdraw');
    expect((await submit(claimant)).status).toBe(201);
  });

  it('requires meaningful evidence', async () => {
    const res = await submit(claimant, { evidence: 'mine' });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe('evidence');
  });
});

describe('privacy of evidence', () => {
  let claimId;
  beforeEach(async () => {
    claimId = (await submit(claimant)).body.data.id;
  });

  it('never appears in public report responses', async () => {
    const detail = await api.get(`/api/reports/${foundReport.id}`);
    const list = await api.get('/api/reports');

    expect(JSON.stringify(detail.body)).not.toContain(EVIDENCE);
    expect(JSON.stringify(list.body)).not.toContain(EVIDENCE);
  });

  it('is visible only to the claimant and the finder', async () => {
    expect((await api.get(`/api/claims/${claimId}`).set('Cookie', claimant.cookie)).status).toBe(200);
    expect((await api.get(`/api/claims/${claimId}`).set('Cookie', finder.cookie)).status).toBe(200);

    const outsider = await api.get(`/api/claims/${claimId}`).set('Cookie', rival.cookie);
    expect(outsider.status).toBe(404);

    const reportClaims = await api
      .get(`/api/reports/${foundReport.id}/claims`)
      .set('Cookie', rival.cookie);
    expect(reportClaims.status).toBe(403);
  });

  it('lets the finder list every claim on their report', async () => {
    await submit(rival);
    const res = await api.get(`/api/reports/${foundReport.id}/claims`).set('Cookie', finder.cookie);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data.every((claim) => claim.evidence === EVIDENCE)).toBe(true);
  });

  it('is not leaked through notifications', async () => {
    const res = await api.get('/api/notifications').set('Cookie', finder.cookie);
    expect(JSON.stringify(res.body)).not.toContain(EVIDENCE);
  });
});

describe('reviewing claims', () => {
  let claimId;
  let rivalClaimId;
  beforeEach(async () => {
    claimId = (await submit(claimant)).body.data.id;
    rivalClaimId = (await submit(rival)).body.data.id;
  });

  it('lets the finder approve, locking the report against other approvals', async () => {
    const approved = await act(finder, claimId, 'approve', { note: 'Details match.' });

    expect(approved.status).toBe(200);
    expect(approved.body.data).toMatchObject({ status: 'approved', reviewNote: 'Details match.' });
    expect(approved.body.data.decidedAt).not.toBeNull();
    expect((await Report.findById(foundReport.id)).status).toBe('claim_approved');

    const second = await act(finder, rivalClaimId, 'approve');
    expect(second.status).toBe(409);
    expect(await Notification.exists({ recipient: claimant.user._id, type: 'claim_approved' })).toBeTruthy();
  });

  it('approves exactly one claim when two approvals race', async () => {
    const results = await Promise.all([
      act(finder, claimId, 'approve'),
      act(finder, rivalClaimId, 'approve'),
    ]);

    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    expect(await Claim.countDocuments({ report: foundReport.id, status: 'approved' })).toBe(1);
    expect((await Report.findById(foundReport.id)).status).toBe('claim_approved');
  });

  it('approves a claim once when the same approval is sent several times at once', async () => {
    const results = await Promise.all(Array.from({ length: 5 }, () => act(finder, claimId, 'approve')));

    expect(results.map((res) => res.status).sort()).toEqual([200, 409, 409, 409, 409]);
    expect(results.find((res) => res.status === 409).body.error.code).toBe('INVALID_STATE');

    const claims = await Claim.find({ report: foundReport.id });
    expect(claims.filter((claim) => claim.status === 'approved')).toHaveLength(1);
    expect(claims.find((claim) => claim.id === claimId)).toMatchObject({ status: 'approved', active: true });
    expect(claims.find((claim) => claim.id === rivalClaimId)).toMatchObject({ status: 'pending', active: true });
    expect((await Report.findById(foundReport.id)).status).toBe('claim_approved');
    expect(await Notification.countDocuments({ recipient: claimant.user._id, type: 'claim_approved' })).toBe(1);
  });

  it('confirms recovery even when the linked lost report was closed in the meantime', async () => {
    const owner = await createUser({ name: 'Meera Owner' });
    const lost = await createReport(owner.user);
    const linkedClaim = (await submit(owner, { lostReportId: lost.id })).body.data;
    await act(finder, linkedClaim.id, 'approve');
    await api
      .patch(`/api/reports/${lost.id}/status`)
      .set('Cookie', owner.cookie)
      .send({ status: 'closed' });

    const recovered = await act(owner, linkedClaim.id, 'confirm-recovery');

    expect(recovered.status).toBe(200);
    expect((await Report.findById(foundReport.id)).status).toBe('recovered');
    expect((await Report.findById(lost.id)).status).toBe('closed');
  });

  it('only lets the finder approve or reject', async () => {
    expect((await act(claimant, claimId, 'approve')).status).toBe(403);
    expect((await act(rival, claimId, 'reject')).status).toBe(404);
  });

  it('rejects a claim and notifies the claimant', async () => {
    const res = await act(finder, claimId, 'reject', { note: 'The ID name does not match.' });

    expect(res.body.data.status).toBe('rejected');
    expect(await Notification.exists({ recipient: claimant.user._id, type: 'claim_rejected' })).toBeTruthy();
    expect((await act(finder, claimId, 'approve')).status).toBe(409);
  });

  it('only lets the claimant withdraw, and only while pending', async () => {
    expect((await act(finder, claimId, 'withdraw')).status).toBe(403);
    expect((await act(claimant, claimId, 'withdraw')).body.data.status).toBe('withdrawn');
    expect((await act(claimant, claimId, 'withdraw')).status).toBe(409);
  });

  it('reopens the report when an approved claim is cancelled', async () => {
    await act(finder, claimId, 'approve');
    const cancelled = await act(claimant, claimId, 'cancel', { note: 'Could not meet.' });

    expect(cancelled.body.data.status).toBe('cancelled');
    expect((await Report.findById(foundReport.id)).status).toBe('open');
    expect(await Notification.exists({ recipient: finder.user._id, type: 'claim_cancelled' })).toBeTruthy();
    expect((await act(finder, rivalClaimId, 'approve')).status).toBe(200);
  });
});

describe('confirming recovery', () => {
  it('closes the loop on the claim, both reports and competing claims', async () => {
    const lostReport = await createReport(claimant.user);
    const claimId = (await submit(claimant, { lostReportId: lostReport.id })).body.data.id;
    const rivalClaimId = (await submit(rival)).body.data.id;

    expect((await act(claimant, claimId, 'confirm-recovery')).status).toBe(409);

    await act(finder, claimId, 'approve');
    const res = await act(finder, claimId, 'confirm-recovery');

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('recovered');
    expect(res.body.data.recoveredAt).not.toBeNull();

    const [found, lost, rivalClaim] = await Promise.all([
      Report.findById(foundReport.id),
      Report.findById(lostReport.id),
      Claim.findById(rivalClaimId),
    ]);
    expect(found.status).toBe('recovered');
    expect(found.recoveredAt).not.toBeNull();
    expect(lost.status).toBe('recovered');
    expect(rivalClaim.status).toBe('rejected');
    expect(await Notification.exists({ recipient: rival.user._id, type: 'claim_rejected' })).toBeTruthy();
    expect(await Notification.exists({ recipient: claimant.user._id, type: 'item_recovered' })).toBeTruthy();
  });
});

describe('report changes that affect claims', () => {
  it('rejects pending claims when the finder closes the report', async () => {
    const claimId = (await submit(claimant)).body.data.id;

    await api
      .patch(`/api/reports/${foundReport.id}/status`)
      .set('Cookie', finder.cookie)
      .send({ status: 'closed' });

    expect((await Claim.findById(claimId)).status).toBe('rejected');
    expect(await Notification.exists({ recipient: claimant.user._id, type: 'claim_rejected' })).toBeTruthy();
  });

  it('blocks deletion while a claim is approved and removes claims on deletion', async () => {
    const claimId = (await submit(claimant)).body.data.id;
    await act(finder, claimId, 'approve');

    const blocked = await api.delete(`/api/reports/${foundReport.id}`).set('Cookie', finder.cookie);
    expect(blocked.status).toBe(409);

    await act(finder, claimId, 'cancel');
    const deleted = await api.delete(`/api/reports/${foundReport.id}`).set('Cookie', finder.cookie);
    expect(deleted.status).toBe(204);
    expect(await Claim.countDocuments({ report: foundReport.id })).toBe(0);
  });
});

describe('GET /api/claims', () => {
  it('lists claims by role and status', async () => {
    await submit(claimant);
    await submit(rival);

    const asClaimant = await api.get('/api/claims').set('Cookie', claimant.cookie);
    expect(asClaimant.body.data).toHaveLength(1);
    expect(asClaimant.body.meta.total).toBe(1);

    const asFinder = await api.get('/api/claims?role=finder&status=pending').set('Cookie', finder.cookie);
    expect(asFinder.body.data).toHaveLength(2);

    expect((await api.get('/api/claims?role=admin').set('Cookie', finder.cookie)).status).toBe(400);
    expect((await api.get('/api/claims')).status).toBe(401);
  });
});
