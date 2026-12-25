import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Notification } from '../src/models/Notification.js';
import {
  compareReports,
  compatibleCategories,
  keywords,
  WEIGHTS,
} from '../src/services/matching.service.js';
import { createReport, createUser, reportInput } from './support/factories.js';

const lostWallet = {
  type: 'lost',
  title: 'Black leather wallet',
  description: 'Slim black leather wallet with my college ID card and a metro card.',
  category: 'wallet',
  color: 'black',
  location: { area: 'Central Library, 2nd floor', city: 'Pune' },
  eventDate: new Date('2026-12-01'),
};

const foundWallet = {
  ...lostWallet,
  type: 'found',
  title: 'Found a black wallet',
  description: 'Black leather wallet with a college ID card inside, found on a library desk.',
  location: { area: 'Library reading room', city: 'Pune' },
  eventDate: new Date('2026-12-02'),
};

describe('compareReports (scoring)', () => {
  it('uses the agreed weights', () => {
    expect(WEIGHTS).toEqual({ category: 0.25, description: 0.3, location: 0.2, date: 0.15, color: 0.1 });
    expect(Object.values(WEIGHTS).reduce((sum, w) => sum + w, 0)).toBeCloseTo(1);
  });

  it('scores a strong match highly and explains every signal', () => {
    const { score, breakdown } = compareReports(lostWallet, foundWallet);

    expect(score).toBeGreaterThanOrEqual(80);
    expect(breakdown.category).toEqual({ weight: 0.25, score: 1, reason: 'Same category: wallet' });
    expect(breakdown.description.reason).toContain('leather');
    // Same city (0.5) + half of the area overlap: 'library' is 1 of the 3 keywords in the shorter area.
    expect(breakdown.location).toMatchObject({ score: 0.67, reason: 'Same city (Pune), similar area' });
    expect(breakdown.date).toMatchObject({ score: 1, reason: 'Dates are 1 day(s) apart' });
    expect(breakdown.color.score).toBe(1);
  });

  it('is deterministic', () => {
    expect(compareReports(lostWallet, foundWallet)).toEqual(compareReports(lostWallet, foundWallet));
  });

  it('treats a missing colour as neutral rather than a mismatch', () => {
    const missing = compareReports(lostWallet, { ...foundWallet, color: null }).breakdown.color;
    const different = compareReports(lostWallet, { ...foundWallet, color: 'blue' }).breakdown.color;
    const related = compareReports(
      { ...lostWallet, color: 'grey' },
      { ...foundWallet, color: 'silver' },
    ).breakdown.color;

    expect(missing.score).toBe(0.5);
    expect(different.score).toBe(0);
    expect(related.score).toBe(0.5);
  });

  it('gives no location credit across cities', () => {
    const { breakdown } = compareReports(lostWallet, {
      ...foundWallet,
      location: { area: 'Central Library', city: 'Mumbai' },
    });
    expect(breakdown.location).toEqual({
      weight: 0.2,
      score: 0,
      reason: 'Different cities: Pune and Mumbai',
    });
  });

  it('decays the date score linearly to zero at 30 days', () => {
    const at = (days) =>
      compareReports(lostWallet, {
        ...foundWallet,
        eventDate: new Date(lostWallet.eventDate.getTime() + days * 86_400_000),
      }).breakdown.date.score;

    expect(at(1)).toBe(1);
    expect(at(15.5)).toBeCloseTo(0.5, 1);
    expect(at(30)).toBe(0);
    expect(at(45)).toBe(0);
  });

  it('scores related categories at half and unrelated ones at zero', () => {
    const related = compareReports(lostWallet, { ...foundWallet, category: 'bag' });
    const unrelated = compareReports(lostWallet, { ...foundWallet, category: 'pet' });

    expect(related.breakdown.category.score).toBe(0.5);
    expect(unrelated.breakdown.category.score).toBe(0);
  });

  it('does not let a one-word description claim a perfect keyword match', () => {
    const { breakdown } = compareReports(
      { ...lostWallet, title: 'Wallet', description: 'wallet' },
      foundWallet,
    );
    expect(breakdown.description.score).toBe(0.25);
  });

  it('ignores accents in keywords and city names', () => {
    expect([...keywords('Café near the Église')]).toEqual(['cafe', 'eglise']);

    const { breakdown } = compareReports(
      { ...lostWallet, location: { area: 'Hauptbahnhof', city: 'Zürich' } },
      { ...foundWallet, location: { area: 'Hauptbahnhof', city: 'zurich' } },
    );
    expect(breakdown.location).toMatchObject({ score: 1, reason: 'Same city (Zürich), similar area' });
  });

  it('normalises keywords: case, punctuation, stop words and plurals', () => {
    expect([...keywords('The KEYS, found near the Gate!')]).toEqual(['key', 'gate']);
    expect([...keywords('Batteries')]).toEqual(['battery']);
  });
});

describe('compatibleCategories', () => {
  it('limits candidates to plausible categories', () => {
    expect(compatibleCategories('pet')).toEqual(['pet', 'other']);
    expect(compatibleCategories('wallet')).toEqual(
      expect.arrayContaining(['wallet', 'other', 'bag', 'documents', 'accessories']),
    );
    expect(compatibleCategories('other')).toHaveLength(10);
  });
});

describe('GET /api/reports/:id/matches', () => {
  let api;
  let owner;
  let finder;
  let lost;

  beforeEach(async () => {
    api = request(createApp());
    owner = await createUser({ name: 'Asha' });
    finder = await createUser({ name: 'Rohan' });
    lost = await createReport(owner.user, { ...lostWallet, eventDate: '2026-12-01' });
  });

  const getMatches = (query = '') =>
    api.get(`/api/reports/${lost.id}/matches${query}`).set('Cookie', finder.cookie);

  it('ranks open found reports from other people and excludes everything else', async () => {
    const strong = await createReport(finder.user, { ...foundWallet, eventDate: '2026-12-02' });
    const weaker = await createReport(finder.user, {
      ...foundWallet,
      title: 'Brown purse',
      description: 'Small brown purse with some coins, found at the bus stop.',
      category: 'bag',
      color: 'brown',
      location: { area: 'Bus stop', city: 'Pune' },
      eventDate: '2026-12-10',
    });
    await createReport(owner.user, { ...foundWallet, title: 'Own found report' });
    await createReport(finder.user, { ...foundWallet, title: 'Closed one', status: 'closed' });
    await createReport(finder.user, { ...foundWallet, title: 'Lost too', type: 'lost' });
    await createReport(finder.user, { ...foundWallet, title: 'A dog', category: 'pet' });
    await createReport(finder.user, { ...foundWallet, title: 'Too early', eventDate: '2026-11-25' });
    await createReport(finder.user, { ...foundWallet, title: 'Too late', eventDate: '2027-02-15' });

    const res = await getMatches('?minScore=0');

    expect(res.status).toBe(200);
    expect(res.body.data.map((match) => match.report.id)).toEqual([strong.id, weaker.id]);
    expect(res.body.data[0].score).toBeGreaterThan(res.body.data[1].score);
    expect(res.body.data[0].report.owner).toEqual({ id: finder.user.id, name: 'Rohan' });
    expect(res.body.meta).toEqual({
      count: 2,
      note: 'Similarity is a suggestion, not proof of ownership.',
    });
  });

  it('applies minScore and limit', async () => {
    await createReport(finder.user, { ...foundWallet, eventDate: '2026-12-02' });
    await createReport(finder.user, { ...foundWallet, eventDate: '2026-12-03' });
    await createReport(finder.user, {
      ...foundWallet,
      title: 'Grey scarf',
      description: 'Woollen grey scarf left on a bench.',
      category: 'accessories',
      color: 'grey',
    });

    expect((await getMatches('?minScore=70')).body.data).toHaveLength(2);
    expect((await getMatches('?minScore=0&limit=1')).body.data).toHaveLength(1);
    expect((await getMatches('?limit=100')).status).toBe(400);
  });

  it('only suggests matches for open reports and requires sign-in', async () => {
    expect((await api.get(`/api/reports/${lost.id}/matches`)).status).toBe(401);

    await api.patch(`/api/reports/${lost.id}/status`).set('Cookie', owner.cookie).send({ status: 'closed' });
    const closed = await getMatches();
    expect(closed.status).toBe(409);
    expect(closed.body.error.code).toBe('INVALID_STATE');

    const missing = await api
      .get('/api/reports/64b000000000000000000000/matches')
      .set('Cookie', finder.cookie);
    expect(missing.status).toBe(404);
  });
});

describe('potential match notifications', () => {
  it('notifies the owner of a strongly matching report exactly once', async () => {
    const api = request(createApp());
    const owner = await createUser({ name: 'Asha' });
    const finder = await createUser({ name: 'Rohan' });
    const lost = await createReport(owner.user, { ...lostWallet, eventDate: '2026-12-01' });

    const created = await api
      .post('/api/reports')
      .set('Cookie', finder.cookie)
      .send(reportInput({ ...foundWallet, eventDate: '2026-12-02' }));
    expect(created.status).toBe(201);

    await api
      .patch(`/api/reports/${created.body.data.id}`)
      .set('Cookie', finder.cookie)
      .send({ description: `${foundWallet.description} Handed to the library desk.` });

    const notifications = await Notification.find({ type: 'potential_match' });
    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({ read: false });
    expect(notifications[0].recipient.equals(owner.user._id)).toBe(true);
    expect(notifications[0].report.equals(lost._id)).toBe(true);
    expect(notifications[0].message).toMatch(/% similar to your report "Black leather wallet"/);
  });

  it('notifies every strong match, not only the first ten', async () => {
    const api = request(createApp());
    const finder = await createUser();
    const owners = await Promise.all(Array.from({ length: 12 }, () => createUser()));
    await Promise.all(
      owners.map((owner) => createReport(owner.user, { ...lostWallet, eventDate: '2026-12-01' })),
    );

    const created = await api
      .post('/api/reports')
      .set('Cookie', finder.cookie)
      .send(reportInput({ ...foundWallet, eventDate: '2026-12-02' }));
    expect(created.status).toBe(201);

    const recipients = (await Notification.find({ type: 'potential_match' })).map((n) => String(n.recipient));
    expect(new Set(recipients)).toEqual(new Set(owners.map((owner) => String(owner.user._id))));
  });

  it('stays quiet for weak matches', async () => {
    const api = request(createApp());
    const owner = await createUser();
    const finder = await createUser();
    await createReport(owner.user, { ...lostWallet, eventDate: '2026-12-01' });

    await api
      .post('/api/reports')
      .set('Cookie', finder.cookie)
      .send(
        reportInput({
          type: 'found',
          title: 'Blue umbrella',
          description: 'Navy blue folding umbrella left on a bus.',
          category: 'accessories',
          color: 'blue',
          location: { area: 'Bus route 42', city: 'Mumbai' },
          eventDate: '2026-12-20',
        }),
      );

    expect(await Notification.countDocuments({ type: 'potential_match' })).toBe(0);
  });
});
