// How far along the happy path each status is: steps before `current` are done.
export const PROGRESS = { pending: 1, approved: 2, recovered: 4 };
export const ENDED = {
  rejected: 'The finder did not accept this claim',
  withdrawn: 'The claimant withdrew this claim',
  cancelled: 'The approval was cancelled and the item is open again',
};

/** What the viewer should do next, or what they are waiting for. */
export function nextStep(status, viewerRole) {
  const isFinder = viewerRole === 'finder';
  if (status === 'pending') {
    return isFinder
      ? 'Next: review the private proof, then approve or reject.'
      : 'Waiting for the finder to review your proof.';
  }
  if (status === 'approved') {
    return 'Next: arrange the handover, then either person confirms recovery.';
  }
  if (status === 'recovered') return 'Done: the item is back with its owner.';
  return ENDED[status] ?? null;
}
