const VARIANTS = {
  primary: 'bg-brand-violet text-white hover:bg-brand-violet-deep',
  success: 'bg-emerald-700 text-white hover:bg-emerald-800',
  secondary: 'border border-border-strong bg-surface text-ink hover:bg-surface-subtle',
  danger: 'border border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100',
};

/** The one button style used for actions in cards and dialogs. 44 px tall on touch screens. */
export function Button({ variant = 'primary', className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center rounded-lg px-3.5 py-2 text-xs font-semibold disabled:opacity-50 sm:min-h-9 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
