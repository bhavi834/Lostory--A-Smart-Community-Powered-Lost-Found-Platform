import { useState } from 'react';
import { BookmarkPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCreateSavedSearch } from '../../api/saved.js';
import { parseApiError } from '../../utils/errors.js';
import { Button } from '../ui/Button.jsx';

/** Lets a signed-in person keep the current filters under a name and run them again later. */
export function SaveSearchControl({ filters }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [savedName, setSavedName] = useState('');
  const create = useCreateSavedSearch();

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      const created = await create.mutateAsync({ name: name.trim(), filters });
      setSavedName(created.name);
      setOpen(false);
      setName('');
    } catch {
      // The message is shown below from create.error.
    }
  }

  if (savedName) {
    return (
      <p role="status" className="text-sm text-ink-secondary">
        Saved as “{savedName}”.{' '}
        <Link to="/saved?tab=searches" className="font-semibold text-brand-violet underline">
          View saved searches
        </Link>
      </p>
    );
  }

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <BookmarkPlus className="mr-1.5 h-4 w-4" aria-hidden="true" />
        Save this search
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-start gap-2">
      <div>
        <label htmlFor="saved-search-name" className="sr-only">
          Name for this search
        </label>
        <input
          id="saved-search-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={60}
          required
          autoFocus
          placeholder="e.g. Wallets in Pune"
          aria-describedby={create.isError ? 'saved-search-error' : undefined}
          className="min-h-11 rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink sm:min-h-9"
        />
        {create.isError ? (
          <p id="saved-search-error" role="alert" className="mt-1 text-xs text-rose-800">
            {parseApiError(create.error, 'Could not save this search.').message}
          </p>
        ) : null}
      </div>
      <Button type="submit" disabled={create.isPending || !name.trim()}>
        Save
      </Button>
      <Button variant="secondary" onClick={() => setOpen(false)}>
        Cancel
      </Button>
    </form>
  );
}
