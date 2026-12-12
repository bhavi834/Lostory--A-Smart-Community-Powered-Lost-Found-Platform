import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { Claim } from '../src/models/Claim.js';
import { Report } from '../src/models/Report.js';
import { createReport, createUser } from './support/factories.js';

// These tests make one write fail part-way through a multi-document claim action and
// check that no partial state is left behind (the action is all-or-nothing).

const EVIDENCE = 'Serial number ends in 4471 and there is a sticker on the inner flap.';

let api;
let finder;
let claimant;
let foundReport;
let lostReport;
let claimId;

beforeEach(async () => {
  api = request(createApp());
  finder = await createUser({ name: 'Finder' });
  claimant = await createUser({ name: 'Claimant' });
  foundReport = await createReport(finder.user, { type: 'found', title: 'Found headphones' });
  lostReport = await createReport(claimant.user, { type: 'lost', title: 'Lost headphones' });
  const res = await api
    .post(`/api/reports/${foundReport.id}/claims`)
    .set('Cookie', claimant.cookie)
    .send({ evidence: EVIDENCE, lostReportId: lostReport.id });
  claimId = res.body.data.id;
});

afterEach(() => {
  vi.restoreAllMocks();
});

const act = (user, action) => api.post(`/api/claims/${claimId}/${action}`).set('Cookie', user.cookie);

function failOnce(model, method) {
  const original = model[method].bind(model);
  let failed = false;
  return vi.spyOn(model, method).mockImplementation((...args) => {
    if (!failed) {
      failed = true;
      throw new Error('Simulated database failure');
    }
    return original(...args);
  });
}

describe('multi-document claim actions are all-or-nothing', () => {
  it('leaves the report open when approving the claim fails after the report was locked', async () => {
    failOnce(Claim, 'findOneAndUpdate');

    const res = await act(finder, 'approve');

    expect(res.status).toBe(500);
    expect((await Report.findById(foundReport.id)).status).toBe('open');
    expect((await Claim.findById(claimId)).status).toBe('pending');
    // The finder can simply retry.
    expect((await act(finder, 'approve')).status).toBe(200);
  });

  it('keeps the claim approved when reopening the report fails during a cancel', async () => {
    await act(finder, 'approve');
    failOnce(Report, 'findOneAndUpdate');

    const res = await act(claimant, 'cancel');

    expect(res.status).toBe(500);
    expect((await Claim.findById(claimId)).status).toBe('approved');
    expect((await Report.findById(foundReport.id)).status).toBe('claim_approved');
    expect((await act(claimant, 'cancel')).status).toBe(200);
    expect((await Report.findById(foundReport.id)).status).toBe('open');
  });

  it('records nothing when marking the linked lost report recovered fails', async () => {
    await act(finder, 'approve');
    failOnce(Report, 'updateOne');

    const res = await act(finder, 'confirm-recovery');

    expect(res.status).toBe(500);
    expect((await Claim.findById(claimId)).status).toBe('approved');
    expect((await Report.findById(foundReport.id)).status).toBe('claim_approved');
    expect((await Report.findById(lostReport.id)).status).toBe('open');

    expect((await act(finder, 'confirm-recovery')).status).toBe(200);
    expect((await Report.findById(foundReport.id)).status).toBe('recovered');
    expect((await Report.findById(lostReport.id)).status).toBe('recovered');
  });

  it('does not close a report whose pending claims could not be rejected', async () => {
    failOnce(Claim, 'updateMany');

    const res = await api
      .patch(`/api/reports/${foundReport.id}/status`)
      .set('Cookie', finder.cookie)
      .send({ status: 'closed' });

    expect(res.status).toBe(500);
    expect((await Report.findById(foundReport.id)).status).toBe('open');
    expect((await Claim.findById(claimId)).status).toBe('pending');
  });
});
