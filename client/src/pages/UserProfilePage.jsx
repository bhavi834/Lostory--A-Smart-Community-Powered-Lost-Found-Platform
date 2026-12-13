import { useState } from 'react';
import { Edit3, MapPin, UserCheck, UserPlus } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  useFollowUserMutation,
  useUnfollowUserMutation,
  useUpdateProfileMutation,
  useUserFollowers,
  useUserFollowing,
  useUserProfile,
} from '../api/community.js';
import { useReports } from '../api/reports.js';
import { ReportCard } from '../components/reports/ReportCard.jsx';
import { FormField } from '../components/ui/FormField.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  SuccessBanner,
  UnavailableNotice,
} from '../components/ui/StateNotice.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { parseApiError } from '../utils/errors.js';
import { formatDate } from '../utils/format.js';

export function UserProfilePage() {
  const { id } = useParams();
  return <UserProfileContent key={id} id={id} />;
}

function UserProfileContent({ id }) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState('reports');
  const [reportsPage, setReportsPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const [connectionsView, setConnectionsView] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editValues, setEditValues] = useState({ name: '', bio: '', location: '' });
  const [profileSaved, setProfileSaved] = useState('');
  const [followError, setFollowError] = useState('');

  const isOwnProfile = Boolean(isAuthenticated && user?.id === id);

  const profileQuery = useUserProfile(id);
  const reportsQuery = useReports({
    owner: id,
    status: 'open',
    page: reportsPage,
    limit: 6,
  });
  const historyQuery = useReports({
    owner: id,
    status: 'recovered',
    page: historyPage,
    limit: 6,
  });

  const followersQuery = useUserFollowers(
    id,
    { limit: 20 },
    { enabled: connectionsView === 'followers' },
  );
  const followingQuery = useUserFollowing(
    id,
    { limit: 20 },
    { enabled: connectionsView === 'following' },
  );

  const followMutation = useFollowUserMutation(id);
  const unfollowMutation = useUnfollowUserMutation(id);
  const updateProfileMutation = useUpdateProfileMutation();

  const profile = profileQuery.data;
  const profileError = profileQuery.isError
    ? parseApiError(profileQuery.error, 'Could not load user profile.')
    : null;

  function openEditForm() {
    setEditValues({
      name: profile?.name ?? user?.name ?? '',
      bio: profile?.bio ?? user?.bio ?? '',
      location: profile?.location ?? user?.location ?? '',
    });
    setProfileSaved('');
    setEditing(true);
  }

  async function handleSaveProfile(event) {
    event.preventDefault();
    try {
      await updateProfileMutation.mutateAsync({
        name: editValues.name.trim(),
        bio: editValues.bio.trim(),
        location: editValues.location.trim(),
      });
      setEditing(false);
      setProfileSaved('Profile updated.');
    } catch {
      // Displayed via updateProfileMutation.error
    }
  }

  async function handleToggleFollow() {
    if (!profile) return;
    setFollowError('');
    try {
      if (profile.isFollowing) {
        await unfollowMutation.mutateAsync();
      } else {
        await followMutation.mutateAsync();
      }
    } catch (err) {
      setFollowError(parseApiError(err, 'Could not update follow status.').message);
    }
  }

  if (profileQuery.isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <LoadingState label="Loading community profile…" />
      </div>
    );
  }

  if (profileError?.isNotFound) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <ErrorBanner title="User not found" message={profileError.message} />
      </div>
    );
  }

  const editServerError = updateProfileMutation.isError
    ? parseApiError(updateProfileMutation.error, 'Could not update profile.')
    : null;

  const activeConnectionQuery = connectionsView === 'followers' ? followersQuery : followingQuery;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      {profileSaved ? (
        <div className="mb-4">
          <SuccessBanner message={profileSaved} onDismiss={() => setProfileSaved('')} />
        </div>
      ) : null}

      {followError ? (
        <div className="mb-4">
          <ErrorBanner title="Follow action failed" message={followError} />
        </div>
      ) : null}

      {profileError?.isUnavailableEndpoint ? (
        <UnavailableNotice feature="Community profile details" endpoint={`GET /api/users/${id}`} />
      ) : profileQuery.isError ? (
        <ErrorBanner
          title="Could not load profile"
          message={profileError?.message}
          onRetry={() => profileQuery.refetch()}
        />
      ) : profile ? (
        <section className="rounded-xl border border-border-hairline bg-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-ink sm:text-3xl">{profile.name}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-4 text-sm text-ink-secondary">
                {profile.location ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4 text-brand-violet" aria-hidden="true" />
                    {profile.location}
                  </span>
                ) : null}
                <span>Member since {formatDate(profile.createdAt)}</span>
              </div>
              {profile.bio ? (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-secondary">
                  {profile.bio}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isOwnProfile ? (
                <button
                  type="button"
                  onClick={openEditForm}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle sm:min-h-10"
                >
                  <Edit3 className="h-4 w-4" aria-hidden="true" />
                  Edit profile
                </button>
              ) : isAuthenticated ? (
                <button
                  type="button"
                  disabled={followMutation.isPending || unfollowMutation.isPending}
                  onClick={handleToggleFollow}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-50 sm:min-h-10 ${
                    profile.isFollowing
                      ? 'border border-border-strong bg-surface text-ink hover:bg-surface-subtle'
                      : 'bg-brand-violet text-white hover:bg-brand-violet-deep'
                  }`}
                >
                  {profile.isFollowing ? (
                    <>
                      <UserCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                      Following
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                      Follow
                    </>
                  )}
                </button>
              ) : (
                <Link
                  to="/login"
                  state={{ from: location }}
                  className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle sm:min-h-10"
                >
                  Sign in to follow
                </Link>
              )}
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-border-hairline pt-5 sm:grid-cols-4">
            <div className="rounded-lg bg-canvas px-4 py-3">
              <dt className="text-xs font-medium text-ink-muted">Total reports</dt>
              <dd className="mt-0.5 text-lg font-bold text-ink">{profile.stats?.reports ?? 0}</dd>
            </div>
            <div className="rounded-lg bg-canvas px-4 py-3">
              <dt className="text-xs font-medium text-ink-muted">Recovered items</dt>
              <dd className="mt-0.5 text-lg font-bold text-emerald-700">
                {profile.stats?.recovered ?? 0}
              </dd>
            </div>
            <div className="relative rounded-lg bg-canvas px-4 py-3 hover:bg-surface-subtle">
              <dt className="text-xs font-medium text-ink-muted">Followers</dt>
              <dd className="mt-0.5 text-lg font-bold text-brand-violet">
                {/* The ::after layer stretches the button over the whole card. */}
                <button
                  type="button"
                  aria-expanded={connectionsView === 'followers'}
                  aria-controls="profile-connections"
                  onClick={() =>
                    setConnectionsView((prev) => (prev === 'followers' ? null : 'followers'))
                  }
                  className="flex min-h-11 w-full items-center justify-between text-left after:absolute after:inset-0 after:rounded-lg sm:min-h-8"
                >
                  <span>{profile.stats?.followers ?? 0}</span>
                  <span className="sr-only"> — show followers</span>
                </button>
              </dd>
            </div>
            <div className="relative rounded-lg bg-canvas px-4 py-3 hover:bg-surface-subtle">
              <dt className="text-xs font-medium text-ink-muted">Following</dt>
              <dd className="mt-0.5 text-lg font-bold text-brand-blue">
                {/* The ::after layer stretches the button over the whole card. */}
                <button
                  type="button"
                  aria-expanded={connectionsView === 'following'}
                  aria-controls="profile-connections"
                  onClick={() =>
                    setConnectionsView((prev) => (prev === 'following' ? null : 'following'))
                  }
                  className="flex min-h-11 w-full items-center justify-between text-left after:absolute after:inset-0 after:rounded-lg sm:min-h-8"
                >
                  <span>{profile.stats?.following ?? 0}</span>
                  <span className="sr-only"> — show following</span>
                </button>
              </dd>
            </div>
          </dl>

          {editing ? (
            <form
              onSubmit={handleSaveProfile}
              className="mt-6 space-y-4 border-t border-border-hairline pt-6"
            >
              <h2 className="text-base font-semibold text-ink">Edit your profile</h2>
              {editServerError && Object.keys(editServerError.fieldErrors ?? {}).length === 0 ? (
                <ErrorBanner title="Could not save profile" message={editServerError.message} />
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id="profile-name"
                  label="Display name"
                  required
                  error={editServerError?.fieldErrors?.name}
                >
                  <input
                    id="profile-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={editValues.name}
                    onChange={(event) =>
                      setEditValues((prev) => ({ ...prev, name: event.target.value }))
                    }
                    className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                  />
                </FormField>

                <FormField
                  id="profile-location"
                  label="City / neighbourhood"
                  error={editServerError?.fieldErrors?.location}
                >
                  <input
                    id="profile-location"
                    type="text"
                    maxLength={100}
                    value={editValues.location}
                    onChange={(event) =>
                      setEditValues((prev) => ({ ...prev, location: event.target.value }))
                    }
                    placeholder="Pune"
                    className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                  />
                </FormField>
              </div>

              <FormField
                id="profile-bio"
                label="Short bio"
                hint={`${editValues.bio.length}/280 characters`}
                error={editServerError?.fieldErrors?.bio}
              >
                <textarea
                  id="profile-bio"
                  rows={3}
                  maxLength={280}
                  value={editValues.bio}
                  onChange={(event) =>
                    setEditValues((prev) => ({ ...prev, bio: event.target.value }))
                  }
                  className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink"
                />
              </FormField>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-lg border border-border-strong px-4 py-2 text-sm font-medium text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateProfileMutation.isPending}
                  className="rounded-lg bg-brand-violet px-4 py-2 text-sm font-semibold text-white hover:bg-brand-violet-deep disabled:opacity-50"
                >
                  {updateProfileMutation.isPending ? 'Saving…' : 'Save profile'}
                </button>
              </div>
            </form>
          ) : null}

          {connectionsView ? (
            <div id="profile-connections" className="mt-6 border-t border-border-hairline pt-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-ink capitalize">{connectionsView}</h2>
                <button
                  type="button"
                  onClick={() => setConnectionsView(null)}
                  className="text-xs font-medium text-ink-muted hover:text-ink"
                >
                  Close list
                </button>
              </div>

              <div className="mt-3">
                {activeConnectionQuery.isLoading ? (
                  <LoadingState label={`Loading ${connectionsView}…`} />
                ) : activeConnectionQuery.isError ? (
                  <ErrorBanner
                    title={`Could not load ${connectionsView}`}
                    message={parseApiError(activeConnectionQuery.error).message}
                  />
                ) : (activeConnectionQuery.data?.data ?? []).length === 0 ? (
                  <p className="text-sm text-ink-secondary">No users to show yet.</p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {(activeConnectionQuery.data?.data ?? []).map((member) => (
                      <li key={member.id}>
                        <Link
                          to={`/users/${member.id}`}
                          onClick={() => setConnectionsView(null)}
                          className="inline-flex rounded-lg border border-border-hairline bg-canvas px-3 py-1.5 text-sm font-medium text-ink hover:border-brand-periwinkle"
                        >
                          {member.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      <section aria-labelledby="profile-reports-heading" className="mt-8">
        <h2 id="profile-reports-heading" className="sr-only">
          {activeTab === 'reports' ? 'Open reports' : 'Recovery history'}
        </h2>
        <div className="flex flex-wrap gap-2 border-b border-border-hairline pb-4">
          <button
            type="button"
            aria-pressed={activeTab === 'reports'}
            onClick={() => setActiveTab('reports')}
            className={`inline-flex min-h-11 items-center rounded-lg px-4 py-2 text-sm font-semibold sm:min-h-10 ${
              activeTab === 'reports'
                ? 'bg-brand-violet text-white'
                : 'border border-border-strong bg-surface text-ink-secondary hover:text-ink'
            }`}
          >
            Open reports
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'recovered'}
            onClick={() => setActiveTab('recovered')}
            className={`inline-flex min-h-11 items-center rounded-lg px-4 py-2 text-sm font-semibold sm:min-h-10 ${
              activeTab === 'recovered'
                ? 'bg-brand-violet text-white'
                : 'border border-border-strong bg-surface text-ink-secondary hover:text-ink'
            }`}
          >
            Recovery history
          </button>
        </div>

        <div className="mt-6">
          {activeTab === 'reports' ? (
            reportsQuery.isLoading ? (
              <LoadingState label="Loading user reports…" />
            ) : reportsQuery.isError ? (
              <ErrorBanner
                title="Could not load user reports"
                message={parseApiError(reportsQuery.error).message}
                onRetry={() => reportsQuery.refetch()}
              />
            ) : (reportsQuery.data?.data ?? []).length === 0 ? (
              <EmptyState
                title="No open reports yet"
                description="This user has no open lost or found reports right now."
              />
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {reportsQuery.data.data.map((report, index) => (
                    <ReportCard key={report.id} report={report} eager={index < 3} />
                  ))}
                </div>
                <Pagination meta={reportsQuery.data.meta} onPageChange={setReportsPage} />
              </>
            )
          ) : historyQuery.isLoading ? (
            <LoadingState label="Loading recovery history…" />
          ) : historyQuery.isError ? (
            <ErrorBanner
              title="Could not load recovery history"
              message={parseApiError(historyQuery.error).message}
              onRetry={() => historyQuery.refetch()}
            />
          ) : (historyQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              title="No recovered items yet"
              description="Recovered lost and found items will appear here once completed."
            />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {historyQuery.data.data.map((report, index) => (
                  <ReportCard key={report.id} report={report} eager={index < 3} />
                ))}
              </div>
              <Pagination meta={historyQuery.data.meta} onPageChange={setHistoryPage} />
            </>
          )}
        </div>
      </section>
    </div>
  );
}
