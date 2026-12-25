import { CATEGORIES, Report } from '../models/Report.js';
import { notify } from './notification.service.js';

export const WEIGHTS = { category: 0.25, description: 0.3, location: 0.2, date: 0.15, color: 0.1 };
export const MATCH_NOTE = 'Similarity is a suggestion, not proof of ownership.';
export const NOTIFY_THRESHOLD = 60;
// Same as the largest page the matches endpoint serves, so no strong match is silently skipped.
export const NOTIFY_LIMIT = 25;

const DAY_MS = 24 * 60 * 60 * 1000;
// People misremember dates slightly, so a found date may precede the lost date by this much.
const DATE_TOLERANCE_DAYS = 2;
const MAX_GAP_DAYS = 60;
const FULL_SCORE_DAYS = 1;
const ZERO_SCORE_DAYS = 30;
const CANDIDATE_LIMIT = 300;
// Floor for the keyword-overlap denominator, so a one-word description cannot score 100%.
const MIN_KEYWORD_BASE = 4;

// Pairs where the same item is plausibly reported under either category.
const RELATED_CATEGORIES = [
  ['wallet', 'bag'],
  ['wallet', 'documents'],
  ['wallet', 'accessories'],
  ['bag', 'accessories'],
  ['keys', 'accessories'],
  ['jewellery', 'accessories'],
  ['clothing', 'accessories'],
  ['electronics', 'accessories'],
];

const RELATED_COLORS = [
  ['grey', 'silver'],
  ['gold', 'yellow'],
  ['brown', 'beige'],
  ['white', 'beige'],
  ['red', 'pink'],
  ['pink', 'purple'],
  ['blue', 'purple'],
];

const STOP_WORDS = new Set(
  `a an and are as at be been but by for from had has have i in is it its my me of on or our
  that the their there this to was were with without near left lost found item please contact
  someone somebody around inside outside today yesterday very some any one also into`.split(/\s+/),
);

const isPair = (pairs, a, b) => pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

function stem(word) {
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

// Lower-cases and strips accents ("Café" → "cafe", "Zürich" → "zurich") by splitting each
// letter from its combining marks and dropping the marks.
function normalise(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function keywords(text) {
  const words = normalise(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word));
  return new Set(words.map(stem));
}

function sharedWords(a, b) {
  return [...a].filter((word) => b.has(word)).sort();
}

function scoreCategory(a, b) {
  if (a === b) return { score: 1, reason: `Same category: ${a}` };
  if (a === 'other' || b === 'other') {
    return { score: 0.5, reason: 'One report uses the "other" category' };
  }
  if (isPair(RELATED_CATEGORIES, a, b)) {
    return { score: 0.5, reason: `Related categories: ${a} and ${b}` };
  }
  return { score: 0, reason: `Different categories: ${a} and ${b}` };
}

function scoreDescription(source, candidate) {
  const a = keywords(`${source.title} ${source.description}`);
  const b = keywords(`${candidate.title} ${candidate.description}`);
  const shared = sharedWords(a, b);
  const base = Math.max(Math.min(a.size, b.size), MIN_KEYWORD_BASE);

  return {
    score: Math.min(1, shared.length / base),
    reason: shared.length
      ? `Shared keywords: ${shared.slice(0, 6).join(', ')}`
      : 'No keywords in common',
  };
}

function scoreLocation(a, b) {
  const cityA = normalise(a.city.trim());
  const cityB = normalise(b.city.trim());
  if (cityA !== cityB) return { score: 0, reason: `Different cities: ${a.city} and ${b.city}` };

  const areaA = keywords(a.area);
  const areaB = keywords(b.area);
  const shared = sharedWords(areaA, areaB);
  const areaOverlap = shared.length / Math.max(Math.min(areaA.size, areaB.size), 1);

  return {
    score: 0.5 + 0.5 * areaOverlap,
    reason: shared.length ? `Same city (${a.city}), similar area` : `Same city (${a.city})`,
  };
}

function daysApart(a, b) {
  return Math.abs(a.getTime() - b.getTime()) / DAY_MS;
}

function scoreDate(a, b) {
  const days = daysApart(a, b);
  const score =
    days <= FULL_SCORE_DAYS
      ? 1
      : Math.max(0, 1 - (days - FULL_SCORE_DAYS) / (ZERO_SCORE_DAYS - FULL_SCORE_DAYS));
  const rounded = Math.round(days);
  return {
    score,
    reason: rounded === 0 ? 'Reported for the same day' : `Dates are ${rounded} day(s) apart`,
  };
}

function scoreColor(a, b) {
  // A missing colour is neutral rather than a mismatch: many people don't know or don't say.
  if (!a || !b) return { score: 0.5, reason: 'Colour not given on one or both reports' };
  if (a === b) return { score: 1, reason: `Same colour: ${a}` };
  if (a === 'multicolour' || b === 'multicolour' || isPair(RELATED_COLORS, a, b)) {
    return { score: 0.5, reason: `Similar colours: ${a} and ${b}` };
  }
  return { score: 0, reason: `Different colours: ${a} and ${b}` };
}

/** Scores how well two reports describe the same item. Pure and deterministic. */
export function compareReports(source, candidate) {
  const signals = {
    category: scoreCategory(source.category, candidate.category),
    description: scoreDescription(source, candidate),
    location: scoreLocation(source.location, candidate.location),
    date: scoreDate(source.eventDate, candidate.eventDate),
    color: scoreColor(source.color, candidate.color),
  };

  const breakdown = {};
  let total = 0;
  for (const [name, { score, reason }] of Object.entries(signals)) {
    const rounded = Math.round(score * 100) / 100;
    breakdown[name] = { weight: WEIGHTS[name], score: rounded, reason };
    total += WEIGHTS[name] * score;
  }
  return { score: Math.round(total * 100), breakdown };
}

/** Categories that could describe the same item; anything else is excluded outright. */
export function compatibleCategories(category) {
  if (category === 'other') return CATEGORIES;
  const related = RELATED_CATEGORIES.flatMap(([a, b]) =>
    a === category ? [b] : b === category ? [a] : [],
  );
  return [category, 'other', ...related];
}

function candidateDateRange(source) {
  const at = source.eventDate.getTime();
  const tolerance = DATE_TOLERANCE_DAYS * DAY_MS;
  const maxGap = MAX_GAP_DAYS * DAY_MS;
  // An item cannot be found (much) before it was lost.
  return source.type === 'lost'
    ? { $gte: new Date(at - tolerance), $lte: new Date(at + maxGap) }
    : { $gte: new Date(at - maxGap), $lte: new Date(at + tolerance) };
}

/** Finds open reports of the opposite type that may describe the same item as `source`. */
export async function findMatches(source, { limit = 10, minScore = 35 } = {}) {
  const candidates = await Report.find({
    _id: { $ne: source._id },
    owner: { $ne: source.owner._id ?? source.owner },
    type: source.type === 'lost' ? 'found' : 'lost',
    status: 'open',
    category: { $in: compatibleCategories(source.category) },
    eventDate: candidateDateRange(source),
  })
    .sort({ eventDate: -1, _id: 1 })
    .limit(CANDIDATE_LIMIT)
    .populate({ path: 'owner', select: 'name' });

  return candidates
    .map((candidate) => ({ report: candidate, ...compareReports(source, candidate) }))
    .filter((match) => match.score >= minScore)
    .sort(
      (a, b) =>
        b.score - a.score ||
        daysApart(source.eventDate, a.report.eventDate) -
          daysApart(source.eventDate, b.report.eventDate) ||
        String(a.report._id).localeCompare(String(b.report._id)),
    )
    .slice(0, limit);
}

/**
 * Tells owners of strongly matching reports about a newly created or edited report.
 * Runs after the report is saved and never fails the request that triggered it.
 */
export async function notifyPotentialMatches(report) {
  try {
    const matches = await findMatches(report, { limit: NOTIFY_LIMIT, minScore: NOTIFY_THRESHOLD });
    await Promise.all(
      matches.map(({ report: match, score }) =>
        notify({
          recipient: match.owner._id,
          actor: report.owner._id ?? report.owner,
          type: 'potential_match',
          message: `A new ${report.type} report, "${report.title}", is ${score}% similar to your report "${match.title}".`,
          report: match._id,
          relatedReport: report._id,
        }),
      ),
    );
  } catch (err) {
    console.error('Failed to notify potential matches', err);
  }
}
