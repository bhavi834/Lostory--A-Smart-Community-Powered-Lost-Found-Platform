import { useState } from 'react';
import { ArrowLeft, Trash2, Upload } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  useAddReportPhotosMutation,
  useRemoveReportPhotoMutation,
  useReport,
  useUpdateReportMutation,
} from '../api/reports.js';
import { PhotoPicker } from '../components/reports/PhotoPicker.jsx';
import { ReportForm } from '../components/reports/ReportForm.jsx';
import { ErrorBanner, LoadingState, SuccessBanner } from '../components/ui/StateNotice.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { MAX_PHOTOS } from '../utils/constants.js';
import { parseApiError } from '../utils/errors.js';
import { formatDateInput } from '../utils/format.js';

export function EditReportPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: report, isLoading, isError, error, refetch } = useReport(id);
  const updateMutation = useUpdateReportMutation(id);
  const addPhotosMutation = useAddReportPhotosMutation(id);
  const removePhotoMutation = useRemoveReportPhotoMutation(id);

  const [queuedPhotos, setQueuedPhotos] = useState([]);
  const [photoFeedback, setPhotoFeedback] = useState('');
  const [photoError, setPhotoError] = useState('');

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <LoadingState label="Loading report for editing…" />
      </div>
    );
  }

  if (isError || !report) {
    const parsed = parseApiError(error, 'Could not load report.');
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <ErrorBanner
          title="Could not load report"
          message={parsed.message}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (report.owner?.id !== user?.id) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <ErrorBanner
          title="You cannot edit this report"
          message="Only the user who created this report can edit its details."
        />
      </div>
    );
  }

  if (report.status !== 'open') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link
          to={`/reports/${report.id}`}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to report
        </Link>
        <ErrorBanner
          title="Editing is locked"
          message={`Reports with status "${report.status}" cannot be edited. Only open reports can be updated.`}
        />
      </div>
    );
  }

  const serverError = updateMutation.isError
    ? parseApiError(updateMutation.error, 'Could not update report.')
    : null;

  async function handleUpdate(payload) {
    try {
      await updateMutation.mutateAsync({
        title: payload.title,
        description: payload.description,
        category: payload.category,
        color: payload.color,
        location: payload.location,
        eventDate: payload.eventDate,
      });
      navigate(`/reports/${report.id}`);
    } catch {
      // Displayed via serverError
    }
  }

  async function handleUploadPhotos() {
    if (queuedPhotos.length === 0) return;
    setPhotoError('');
    setPhotoFeedback('');
    try {
      await addPhotosMutation.mutateAsync(queuedPhotos);
      setQueuedPhotos([]);
      setPhotoFeedback('Photos uploaded.');
    } catch (err) {
      setPhotoError(parseApiError(err, 'Could not upload photos.').message);
    }
  }

  async function handleRemoveExistingPhoto(photoId) {
    setPhotoError('');
    setPhotoFeedback('');
    try {
      await removePhotoMutation.mutateAsync(photoId);
      setPhotoFeedback('Photo removed.');
    } catch (err) {
      setPhotoError(parseApiError(err, 'Could not remove photo.').message);
    }
  }

  const existingPhotos = report.photos ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <Link
        to={`/reports/${report.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to report
      </Link>

      <div className="rounded-xl border border-border-hairline bg-surface p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-ink">Edit report details</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Updating your report automatically re-checks for matching listings.
        </p>

        <div className="mt-6">
          <ReportForm
            mode="edit"
            initialValues={{
              type: report.type,
              title: report.title,
              description: report.description,
              category: report.category,
              color: report.color ?? '',
              area: report.location?.area ?? '',
              city: report.location?.city ?? '',
              eventDate: formatDateInput(report.eventDate),
            }}
            serverError={serverError}
            isSubmitting={updateMutation.isPending}
            submitLabel="Save changes"
            onSubmit={handleUpdate}
          />
        </div>
      </div>

      <section
        aria-labelledby="manage-photos-heading"
        className="rounded-xl border border-border-hairline bg-surface p-6 sm:p-8"
      >
        <h2 id="manage-photos-heading" className="text-lg font-semibold text-ink">
          Manage photos ({existingPhotos.length}/{MAX_PHOTOS})
        </h2>

        {photoFeedback ? (
          <div className="mt-3">
            <SuccessBanner message={photoFeedback} onDismiss={() => setPhotoFeedback('')} />
          </div>
        ) : null}

        {photoError ? (
          <div className="mt-3">
            <ErrorBanner title="Photo update failed" message={photoError} />
          </div>
        ) : null}

        {existingPhotos.length > 0 ? (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {existingPhotos.map((photo, index) => (
              <li
                key={photo.id}
                className="overflow-hidden rounded-lg border border-border-hairline bg-canvas"
              >
                <div className="aspect-square bg-surface-subtle">
                  <img
                    src={photo.url}
                    alt={`${report.title} ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex justify-end px-2 py-1.5">
                  <button
                    type="button"
                    disabled={removePhotoMutation.isPending}
                    onClick={() => handleRemoveExistingPhoto(photo.id)}
                    aria-label={`Delete photo ${index + 1}`}
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-rose-800 hover:bg-rose-50 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-ink-secondary">No photos currently attached.</p>
        )}

        {existingPhotos.length < MAX_PHOTOS ? (
          <div className="mt-5 border-t border-border-hairline pt-5">
            <PhotoPicker
              files={queuedPhotos}
              onChange={setQueuedPhotos}
              existingCount={existingPhotos.length}
              disabled={addPhotosMutation.isPending}
              helperText={`You can add up to ${MAX_PHOTOS - existingPhotos.length} more photo(s).`}
            />
            {queuedPhotos.length > 0 ? (
              <button
                type="button"
                disabled={addPhotosMutation.isPending}
                onClick={handleUploadPhotos}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white hover:bg-brand-blue-deep disabled:opacity-60"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {addPhotosMutation.isPending ? 'Uploading…' : 'Upload selected photos'}
              </button>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
