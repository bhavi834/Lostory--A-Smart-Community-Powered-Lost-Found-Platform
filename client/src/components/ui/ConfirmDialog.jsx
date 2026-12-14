import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

function DialogContent({
  title,
  description,
  confirmLabel,
  tone,
  withNote,
  noteLabel,
  notePlaceholder,
  isSubmitting,
  onConfirm,
  onCancel,
}) {
  const [note, setNote] = useState('');
  const cancelButtonRef = useRef(null);
  const panelRef = useRef(null);
  // Parents pass inline callbacks, so read the latest values through a ref. Re-running the
  // focus effect on every parent render would pull focus out of the note field.
  const latest = useRef({ isSubmitting, onCancel });
  useEffect(() => {
    latest.current = { isSubmitting, onCancel };
  });

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelButtonRef.current?.focus();

    const enabledControls = () =>
      [...panelRef.current.querySelectorAll('button, textarea, input, select, a[href]')].filter(
        (el) => !el.disabled,
      );
    // While every control is disabled (submitting), the panel itself holds focus.
    const focusInside = (last = false) => {
      const controls = enabledControls();
      (last ? controls.at(-1) : controls[0])?.focus() ?? panelRef.current.focus();
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !latest.current.isSubmitting) {
        latest.current.onCancel();
        return;
      }
      // Keep Tab inside the modal: wrap from the last control to the first and back.
      if (event.key !== 'Tab' || !panelRef.current) return;
      const controls = enabledControls();
      const inside = panelRef.current.contains(document.activeElement);
      if (!controls.length) {
        event.preventDefault();
        panelRef.current.focus();
      } else if (event.shiftKey && (document.activeElement === controls[0] || !inside)) {
        event.preventDefault();
        controls.at(-1).focus();
      } else if (!event.shiftKey && (document.activeElement === controls.at(-1) || !inside)) {
        event.preventDefault();
        controls[0].focus();
      }
    };
    // Catches focus that leaves by any other route (e.g. a screen reader's virtual cursor).
    const handleFocusIn = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) focusInside();
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('focusin', handleFocusIn);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('focusin', handleFocusIn);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus();
      }
    };
  }, []);

  // Disabling the focused button leaves focus on a dead control (or on <body>, depending on the
  // browser); park it on the panel so Tab and screen readers stay inside the dialog.
  useEffect(() => {
    const active = document.activeElement;
    if (isSubmitting && panelRef.current && (!panelRef.current.contains(active) || active.disabled)) {
      panelRef.current.focus();
    }
  }, [isSubmitting]);

  const confirmClasses =
    tone === 'danger'
      ? 'bg-rose-700 text-white hover:bg-rose-800'
      : 'bg-brand-violet text-white hover:bg-brand-violet-deep';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby={description ? 'confirm-dialog-description' : undefined}
      className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-slate-950/45 p-4"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="max-h-[90vh] outline-none w-full max-w-md overflow-y-auto rounded-xl border border-border-hairline bg-surface p-6 shadow-lg"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="confirm-dialog-title" className="text-lg font-semibold text-ink">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close dialog"
            disabled={isSubmitting}
            onClick={onCancel}
            className="-m-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {description ? (
          <p id="confirm-dialog-description" className="mt-2 text-sm text-ink-secondary">
            {description}
          </p>
        ) : null}

        {withNote ? (
          <div className="mt-4">
            <label htmlFor="confirm-dialog-note" className="block text-sm font-medium text-ink">
              {noteLabel}
            </label>
            <textarea
              id="confirm-dialog-note"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={notePlaceholder}
              className="mt-1.5 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted"
            />
            <p className="mt-1 text-right text-xs text-ink-muted">{note.length}/500</p>
          </div>
        ) : null}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            ref={cancelButtonRef}
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-50 sm:min-h-10"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onConfirm(note)}
            className={`inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-50 sm:min-h-10 ${confirmClasses}`}
          >
            {isSubmitting ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'primary',
  withNote = false,
  noteLabel = 'Optional note',
  notePlaceholder = 'Add a brief note (optional)…',
  isSubmitting = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <DialogContent
      title={title}
      description={description}
      confirmLabel={confirmLabel}
      tone={tone}
      withNote={withNote}
      noteLabel={noteLabel}
      notePlaceholder={notePlaceholder}
      isSubmitting={isSubmitting}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
