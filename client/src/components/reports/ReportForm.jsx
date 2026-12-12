import { useState } from 'react';
import { CATEGORIES, COLORS, REPORT_TYPES } from '../../utils/constants.js';
import { getTodayInputDate } from '../../utils/format.js';
import { validateReportValues } from '../../utils/reportValidation.js';
import { FormField } from '../ui/FormField.jsx';
import { ErrorBanner } from '../ui/StateNotice.jsx';
import { PhotoPicker } from './PhotoPicker.jsx';

export function ReportForm({
  mode = 'create',
  initialValues,
  serverError = null,
  isSubmitting = false,
  submitLabel,
  children = null,
  onSubmit,
}) {
  const [values, setValues] = useState(() => ({
    type: initialValues?.type ?? 'lost',
    title: initialValues?.title ?? '',
    description: initialValues?.description ?? '',
    category: initialValues?.category ?? '',
    color: initialValues?.color ?? '',
    area: initialValues?.area ?? '',
    city: initialValues?.city ?? '',
    eventDate: initialValues?.eventDate ?? getTodayInputDate(),
  }));
  const [photos, setPhotos] = useState([]);
  const [clientErrors, setClientErrors] = useState({});

  const fieldErrors = { ...(serverError?.fieldErrors ?? {}), ...clientErrors };
  const isFound = values.type === 'found';

  function updateField(field, value, errorKey = field) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (clientErrors[errorKey]) {
      setClientErrors((prev) => ({ ...prev, [errorKey]: undefined }));
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateReportValues(values);
    if (Object.keys(nextErrors).length > 0) {
      setClientErrors(nextErrors);
      return;
    }
    setClientErrors({});
    onSubmit({
      type: values.type,
      title: values.title.trim(),
      description: values.description.trim(),
      category: values.category,
      color: values.color || null,
      location: {
        area: values.area.trim(),
        city: values.city.trim(),
      },
      eventDate: values.eventDate,
      photos,
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {serverError && Object.keys(serverError.fieldErrors ?? {}).length === 0 ? (
        <ErrorBanner title="Could not save report" message={serverError.message} />
      ) : null}

      {mode === 'create' ? (
        <fieldset>
          <legend className="text-sm font-medium text-ink">What are you reporting?</legend>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {REPORT_TYPES.map((option) => {
              const selected = values.type === option.value;
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-center justify-center rounded-lg border px-4 py-2.5 text-sm font-semibold transition ${
                    selected
                      ? 'border-brand-violet bg-indigo-50 text-brand-plum'
                      : 'border-border-strong bg-surface text-ink-secondary hover:bg-surface-subtle'
                  }`}
                >
                  <input
                    type="radio"
                    name="type"
                    value={option.value}
                    checked={selected}
                    onChange={(event) => updateField('type', event.target.value)}
                    className="sr-only"
                  />
                  {option.label}
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : (
        <div className="rounded-lg border border-border-hairline bg-surface-subtle px-4 py-2.5 text-sm text-ink-secondary">
          Report type:{' '}
          <span className="font-semibold text-ink">
            {values.type === 'found' ? 'Found item' : 'Lost item'}
          </span>{' '}
          (cannot be changed after posting)
        </div>
      )}

      {isFound ? (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs leading-relaxed text-brand-plum">
          Tip for found items: describe general appearance publicly, and leave out hidden details
          (such as card contents, lockscreen wallpaper, or serial numbers) so the real owner can
          verify ownership through a private claim.
        </div>
      ) : null}

      <FormField
        id="report-title"
        label="Item title"
        required
        hint="Keep it concise and descriptive (3–120 characters)."
        error={fieldErrors.title}
      >
        <input
          id="report-title"
          name="title"
          type="text"
          required
          minLength={3}
          maxLength={120}
          value={values.title}
          onChange={(event) => updateField('title', event.target.value)}
          aria-invalid={Boolean(fieldErrors.title)}
          placeholder={
            isFound
              ? 'Blue umbrella found near library steps'
              : 'Black leather wallet with college ID'
          }
          className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted sm:min-h-10"
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="report-category" label="Category" required error={fieldErrors.category}>
          <select
            id="report-category"
            name="category"
            required
            value={values.category}
            onChange={(event) => updateField('category', event.target.value)}
            aria-invalid={Boolean(fieldErrors.category)}
            className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink sm:min-h-10"
          >
            <option value="">Select a category…</option>
            {CATEGORIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="report-color" label="Primary colour" error={fieldErrors.color}>
          <select
            id="report-color"
            name="color"
            value={values.color}
            onChange={(event) => updateField('color', event.target.value)}
            className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink sm:min-h-10"
          >
            <option value="">Not specified</option>
            {COLORS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField
        id="report-description"
        label="Description"
        required
        hint={`${values.description.trim().length}/2000 characters (minimum 10).`}
        error={fieldErrors.description}
      >
        <textarea
          id="report-description"
          name="description"
          rows={4}
          required
          minLength={10}
          maxLength={2000}
          value={values.description}
          onChange={(event) => updateField('description', event.target.value)}
          aria-invalid={Boolean(fieldErrors.description)}
          placeholder="Brand, material, notable markings, or context around where it was last seen."
          className="w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted"
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="report-area"
          label={isFound ? 'Area where found' : 'Area where lost'}
          required
          error={fieldErrors['location.area']}
        >
          <input
            id="report-area"
            name="area"
            type="text"
            required
            maxLength={160}
            value={values.area}
            onChange={(event) => updateField('area', event.target.value, 'location.area')}
            aria-invalid={Boolean(fieldErrors['location.area'])}
            placeholder="Central Library, 2nd floor"
            className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted sm:min-h-10"
          />
        </FormField>

        <FormField id="report-city" label="City" required error={fieldErrors['location.city']}>
          <input
            id="report-city"
            name="city"
            type="text"
            required
            maxLength={80}
            value={values.city}
            onChange={(event) => updateField('city', event.target.value, 'location.city')}
            aria-invalid={Boolean(fieldErrors['location.city'])}
            placeholder="Pune"
            className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted sm:min-h-10"
          />
        </FormField>
      </div>

      <FormField
        id="report-eventDate"
        label={isFound ? 'Date found' : 'Date lost'}
        required
        error={fieldErrors.eventDate}
      >
        <input
          id="report-eventDate"
          name="eventDate"
          type="date"
          required
          max={getTodayInputDate()}
          value={values.eventDate}
          onChange={(event) => updateField('eventDate', event.target.value)}
          aria-invalid={Boolean(fieldErrors.eventDate)}
          className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink sm:min-h-10 sm:max-w-xs"
        />
      </FormField>

      {mode === 'create' ? (
        <PhotoPicker files={photos} onChange={setPhotos} disabled={isSubmitting} />
      ) : (
        children
      )}

      <div className="flex justify-end border-t border-border-hairline pt-4">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-violet px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-violet-deep disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10"
        >
          {isSubmitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
