/** A grey placeholder block. It pulses unless the user prefers reduced motion. */
export function Skeleton({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-md bg-surface-subtle motion-safe:animate-pulse ${className}`}
    />
  );
}
