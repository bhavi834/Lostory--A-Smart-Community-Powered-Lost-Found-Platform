import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { nextStep } from './claimProgress.js';
import { ClaimTimeline } from './ClaimTimeline.jsx';

const stepNames = () =>
  within(screen.getByRole('list', { name: 'Claim progress' })).getAllByRole('listitem');

describe('ClaimTimeline', () => {
  it('marks finder review as the current step of a pending claim', () => {
    render(<ClaimTimeline status="pending" viewerRole="finder" />);

    const steps = stepNames();
    expect(steps[0]).toHaveTextContent('Claim sent (done)');
    expect(steps[1]).toHaveAttribute('aria-current', 'step');
    expect(steps[1]).toHaveTextContent('Finder review (current)');
    expect(screen.getByText(/review the private proof/i)).toBeInTheDocument();
  });

  it('tells the claimant to wait while the claim is pending', () => {
    expect(nextStep('pending', 'claimant')).toMatch(/waiting for the finder/i);
  });

  it('moves to handover once approved, and completes when recovered', () => {
    const { rerender } = render(<ClaimTimeline status="approved" viewerRole="claimant" />);
    expect(stepNames()[2]).toHaveAttribute('aria-current', 'step');
    expect(screen.getByText(/arrange the handover/i)).toBeInTheDocument();

    rerender(<ClaimTimeline status="recovered" viewerRole="claimant" />);
    expect(stepNames().every((step) => step.textContent.includes('(done)'))).toBe(true);
    expect(screen.getByText(/back with its owner/i)).toBeInTheDocument();
  });

  it('shows where a rejected, withdrawn or cancelled claim stopped', () => {
    const { rerender } = render(<ClaimTimeline status="rejected" viewerRole="claimant" />);
    expect(stepNames()[1]).toHaveTextContent('(stopped here)');
    expect(screen.getByText(/did not accept/i)).toBeInTheDocument();

    rerender(<ClaimTimeline status="cancelled" viewerRole="finder" />);
    expect(screen.getByText(/open again/i)).toBeInTheDocument();
    expect(screen.queryByRole('listitem', { current: 'step' })).not.toBeInTheDocument();
  });
});
