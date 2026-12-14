import { Children, cloneElement, isValidElement } from 'react';

const FORM_CONTROLS = new Set(['input', 'select', 'textarea']);

/**
 * Label, hint, and error container for one form field. Bare input/select/textarea
 * children automatically receive merged aria-describedby and aria-invalid props;
 * composite wrappers (such as password inputs with visibility toggles) keep direct wiring.
 */
export function FormField({ id, label, required = false, hint = null, error = null, children }) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  const control = Children.only(children);
  const isControl = isValidElement(control) && FORM_CONTROLS.has(control.type);
  const describedBy = [
    ...(isControl ? String(control.props['aria-describedby'] ?? '').split(/\s+/) : []),
    hintId,
    errorId,
  ].filter(Boolean);
  const linkedControl = isControl
    ? cloneElement(control, {
        'aria-describedby': describedBy.length ? [...new Set(describedBy)].join(' ') : undefined,
        'aria-invalid': error ? true : control.props['aria-invalid'],
      })
    : control;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
        {required ? (
          <span className="ml-0.5 text-rose-700" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      <div className="mt-1.5">{linkedControl}</div>
      {hint ? (
        <p id={hintId} className="mt-1 text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-xs font-medium text-rose-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
