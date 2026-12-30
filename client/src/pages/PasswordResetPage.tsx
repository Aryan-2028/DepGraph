import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/common/AppShell';
import { StatusBanner } from '../components/common/StatusBanner';
import { useAuth } from '../context/AuthContext';

export function PasswordResetPage() {
  const { user, requestPasswordReset, updatePassword } = useAuth();
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isRecoverySession = Boolean(user);

  const handleRequestReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    const result = await requestPasswordReset(email.trim());
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setSuccess('If an account exists for that email, a password reset link has been sent.');
  };

  const handleUpdatePassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    const result = await updatePassword(newPassword);
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setNewPassword('');
    setSuccess('Password updated successfully. You may continue to your dashboard.');
  };

  return (
    <AppShell>
      <div className="flex-1 flex items-center justify-center px-4 py-12 engineering-grid">
        <div className="w-full max-w-md surface-card rounded-lg p-6 space-y-5">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">
              {isRecoverySession ? 'Set a new password' : 'Reset your password'}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              {isRecoverySession
                ? 'Choose a new password for your authenticated account.'
                : 'Enter your account email and Supabase will send a recovery link.'}
            </p>
          </div>

          {error && <StatusBanner variant="error" message={error} />}
          {success && <StatusBanner variant="success" message={success} />}

          {isRecoverySession ? (
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="new-password"
                  className="block text-sm font-medium text-[var(--text-primary)]"
                >
                  New password
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="Minimum 6 characters"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-md bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Updating...' : 'Update password'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="reset-email"
                  className="block text-sm font-medium text-[var(--text-primary)]"
                >
                  Email address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="developer@example.com"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-md bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Sending link...' : 'Send reset link'}
              </button>
            </form>
          )}

          <p className="text-xs text-center text-[var(--text-secondary)]">
            <Link
              to={isRecoverySession ? '/dashboard' : '/login'}
              className="text-brand-700 dark:text-brand-400 font-medium hover:underline"
            >
              {isRecoverySession ? 'Back to dashboard' : 'Return to sign in'}
            </Link>
          </p>
        </div>
      </div>
    </AppShell>
  );
}
