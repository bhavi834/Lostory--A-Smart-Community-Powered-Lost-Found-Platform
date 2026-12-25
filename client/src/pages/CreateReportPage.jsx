import { ArrowLeft } from 'lucide-react';
import { useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { newIdempotencyKey, useCreateReportMutation } from '../api/reports.js';
import { ReportForm } from '../components/reports/ReportForm.jsx';
import { parseApiError } from '../utils/errors.js';

const REPLAY_NOTICE =
  'This report was already published earlier, and the changes you just submitted were not saved. Use Edit to update it.';

export function CreateReportPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const createMutation = useCreateReportMutation();
  const idempotencyKey = useRef(newIdempotencyKey());

  const initialType = searchParams.get('type') === 'found' ? 'found' : 'lost';
  const serverError = createMutation.isError
    ? parseApiError(createMutation.error, 'Could not submit report.')
    : null;

  async function handleCreate(payload) {
    try {
      const { report, replayed } = await createMutation.mutateAsync({
        ...payload,
        idempotencyKey: idempotencyKey.current,
      });
      // The server already had this submission, so the edits sent now were not saved.
      const notice = replayed ? REPLAY_NOTICE : undefined;
      navigate(`/reports/${report.id}`, { replace: true, state: notice ? { notice } : undefined });
    } catch {
      // Displayed via serverError
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        to="/reports"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink sm:min-h-9"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to reports
      </Link>

      <div className="mt-4 rounded-xl border border-border-hairline bg-surface p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-ink">Post a lost or found report</h1>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Accurate details help Lostory surface matching reports automatically.
        </p>

        <div className="mt-6">
          <ReportForm
            mode="create"
            initialValues={{ type: initialType }}
            serverError={serverError}
            isSubmitting={createMutation.isPending}
            submitLabel="Publish report"
            onSubmit={handleCreate}
          />
        </div>
      </div>
    </div>
  );
}
