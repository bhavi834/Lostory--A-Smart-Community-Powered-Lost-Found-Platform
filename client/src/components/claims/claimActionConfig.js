export const CLAIM_ACTION_CONFIG = {
  approve: {
    title: 'Approve this ownership claim?',
    description:
      'Approving marks the item as claim approved and notifies the claimant so you can arrange handover.',
    confirmLabel: 'Approve claim',
    tone: 'primary',
    withNote: true,
    noteLabel: 'Handover or review note (optional)',
    successMessage: 'Claim approved. The claimant has been notified.',
  },
  reject: {
    title: 'Reject this claim?',
    description:
      'Rejecting marks this claim as rejected and notifies the claimant. The report stays open for other claims.',
    confirmLabel: 'Reject claim',
    tone: 'danger',
    withNote: true,
    noteLabel: 'Reason or note (optional)',
    successMessage: 'Claim rejected.',
  },
  withdraw: {
    title: 'Withdraw your claim?',
    description: 'Withdrawing closes your pending claim and notifies the finder.',
    confirmLabel: 'Withdraw claim',
    tone: 'primary',
    withNote: false,
    successMessage: 'Your claim has been withdrawn.',
  },
  cancel: {
    title: 'Cancel approved claim?',
    description:
      'Cancelling returns the found report to open status so other community members can claim it.',
    confirmLabel: 'Cancel approval',
    tone: 'danger',
    withNote: true,
    noteLabel: 'Cancellation note (optional)',
    successMessage: 'Approval cancelled and report reopened.',
  },
  'confirm-recovery': {
    title: 'Confirm item recovery?',
    description:
      'Confirming recovery marks this found report (and any linked lost report) as recovered and rejects any remaining pending claims.',
    confirmLabel: 'Confirm recovery',
    tone: 'primary',
    withNote: false,
    successMessage: 'Recovery confirmed! Both parties and linked reports have been updated.',
  },
};
