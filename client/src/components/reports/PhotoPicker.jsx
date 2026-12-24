import { useEffect, useId, useMemo, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { MAX_PHOTOS } from '../../utils/constants.js';
import { formatBytes } from '../../utils/format.js';
import { photoIdentity, validatePhotoSelection } from '../../utils/reportValidation.js';

export function PhotoPicker({
  files,
  onChange,
  existingCount = 0,
  disabled = false,
  helperText = null,
}) {
  const inputId = useId();
  const [fileError, setFileError] = useState('');

  const previews = useMemo(
    () =>
      files.map((file) => ({
        key: photoIdentity(file),
        file,
        url: URL.createObjectURL(file),
      })),
    [files],
  );

  useEffect(() => {
    return () => {
      for (const item of previews) {
        URL.revokeObjectURL(item.url);
      }
    };
  }, [previews]);

  const remainingSlots = Math.max(0, MAX_PHOTOS - existingCount - files.length);

  function handleFileInput(event) {
    const incoming = Array.from(event.target.files || []);
    event.target.value = '';
    if (incoming.length === 0) return;

    const { validFiles, messages } = validatePhotoSelection(
      incoming,
      existingCount + files.length,
      files,
    );
    setFileError(messages.join(' '));

    if (validFiles.length > 0) {
      onChange([...files, ...validFiles]);
    }
  }

  function handleRemove(indexToRemove) {
    setFileError('');
    onChange(files.filter((_, index) => index !== indexToRemove));
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={inputId} className="block text-sm font-medium text-ink">
          Photos (optional)
        </label>
        <span className="text-xs text-ink-muted">
          {existingCount + files.length} / {MAX_PHOTOS} attached
        </span>
      </div>

      <p className="mt-1 text-xs text-ink-muted">
        {helperText || 'Upload up to 4 JPEG, PNG, or WebP images (max 5 MB each).'}
      </p>

      <div className="mt-2.5">
        <label
          htmlFor={inputId}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-surface-subtle ${
            disabled || remainingSlots === 0 ? 'pointer-events-none opacity-50' : ''
          }`}
        >
          <ImagePlus className="h-4 w-4 text-brand-violet" aria-hidden="true" />
          {remainingSlots === 0 ? 'Maximum 4 photos reached' : 'Choose photos'}
        </label>
        <input
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={disabled || remainingSlots === 0}
          onChange={handleFileInput}
          className="sr-only"
        />
      </div>

      {fileError ? (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
          {fileError}
        </p>
      ) : null}

      {previews.length > 0 ? (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {previews.map((item, index) => (
            <li
              key={item.key}
              className="overflow-hidden rounded-lg border border-border-hairline bg-canvas"
            >
              <div className="aspect-square bg-surface-subtle">
                <img
                  src={item.url}
                  alt={`Selected upload ${item.file.name}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-ink">{item.file.name}</p>
                  <p className="text-[11px] text-ink-muted">{formatBytes(item.file.size)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  aria-label={`Remove ${item.file.name}`}
                  className="shrink-0 rounded p-1 text-ink-muted hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
