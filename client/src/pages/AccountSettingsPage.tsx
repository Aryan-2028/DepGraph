import { useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '../components/common/AppShell';
import { StatusBanner } from '../components/common/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { projectApi } from '../services/projectApi';

export function AccountSettingsPage() {
  const { user, session, requestPasswordReset, signOut } = useAuth();
  const token = session?.access_token ?? '';

  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    projectApi
      .getProfile(token)
      .then((profile) => {
        setDisplayName(profile.displayName);
      })
      .catch((err) => {
        setError(
          err instanceof ApiClientError ? err.message : 'Failed to load profile.'
        );
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !displayName.trim()) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await projectApi.updateProfile(token, {
        displayName: displayName.trim(),
      });
      setDisplayName(updated.displayName);
      setSuccess('Profile display name updated.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update profile.');
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    const res = await requestPasswordReset(user.email);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setSuccess(`Password reset email sent to ${user.email}.`);
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Account Settings
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Manage your DepGraph profile and authentication settings.
          </p>
        </div>

        {error && <StatusBanner variant="error" message={error} />}
        {success && <StatusBanner variant="success" message={success} />}

        <section className="surface-card rounded-lg p-5 space-y-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Profile</h2>

          {loading ? (
            <div className="text-sm text-[var(--text-secondary)]">Loading profile...</div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1">
                <label
                  htmlFor="acct-email"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Email address
                </label>
                <input
                  id="acct-email"
                  type="email"
                  disabled
                  value={user?.email ?? ''}
                  className="w-full h-9 px-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-sm text-[var(--text-secondary)]"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="acct-name"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Display name
                </label>
                <input
                  id="acct-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-9 px-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="h-9 px-4 rounded-md bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-60"
              >
                Save profile
              </button>
            </form>
          )}
        </section>

        <section className="surface-card rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Password & Session
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Send a Supabase password recovery email or sign out of this session.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy || !user?.email}
              onClick={handlePasswordReset}
              className="h-9 px-3 rounded-md border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
            >
              Reset password
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="h-9 px-3 rounded-md border border-red-300 dark:border-red-800 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              Sign out
            </button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
