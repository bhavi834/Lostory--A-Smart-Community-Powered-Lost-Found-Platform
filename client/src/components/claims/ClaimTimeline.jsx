import { Check, Circle, X } from 'lucide-react';
import { ENDED, nextStep, PROGRESS } from './claimProgress.js';

const FLOW = [
  { key: 'submitted', label: 'Claim sent' },
  { key: 'review', label: 'Finder review' },
  { key: 'handover', label: 'Handover' },
  { key: 'recovered', label: 'Recovered' },
];

export function ClaimTimeline({ status, viewerRole }) {
  const ended = ENDED[status];
  const current = PROGRESS[status] ?? 0;
  const next = nextStep(status, viewerRole);

  return (
    <div className="mt-3">
      <ol className="flex items-center gap-1.5" aria-label="Claim progress">
        {FLOW.map((step, index) => {
          const done = !ended && index < current;
          const active = !ended && index === current;
          // A claim that ended early stops after the step it reached.
          const stopped = ended && index === 1;
          return (
            <li
              key={step.key}
              aria-current={active ? 'step' : undefined}
              className="flex min-w-0 flex-1 flex-col gap-1"
            >
              <span
                className={`h-1.5 rounded-full ${
                  stopped
                    ? 'bg-rose-400'
                    : done || (ended && index === 0)
                      ? 'bg-emerald-600'
                      : active
                        ? 'bg-brand-violet'
                        : 'bg-border-hairline'
                }`}
              />
              <span
                className={`flex items-center gap-1 text-[11px] leading-tight ${
                  active ? 'font-semibold text-brand-plum' : 'text-ink-muted'
                }`}
              >
                {done || (ended && index === 0) ? (
                  <Check className="h-3 w-3 shrink-0 text-emerald-700" aria-hidden="true" />
                ) : stopped ? (
                  <X className="h-3 w-3 shrink-0 text-rose-700" aria-hidden="true" />
                ) : (
                  <Circle className="h-3 w-3 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{step.label}</span>
                <span className="sr-only">
                  {done ? ' (done)' : active ? ' (current)' : stopped ? ' (stopped here)' : ''}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      {next ? <p className="mt-2 text-xs font-medium text-ink-secondary">{next}</p> : null}
    </div>
  );
}
