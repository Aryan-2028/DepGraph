import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AppShell } from '../components/common/AppShell';
import { StatusBanner } from '../components/common/StatusBanner';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { signIn, isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    setSubmitting(true);
    const result = await signIn(email.trim(), password);
    setSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }
    navigate(redirectTo, { replace: true });
  };

  return (
    <AppShell>
      <div className="flex-1 flex items-center justify-center px-4 py-12 engineering-grid">
        <div className="w-full max-w-md surface-card rounded-lg p-6 space-y-5">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">
              Sign in to DepGraph
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Access your dependency graphs and build analyses.
            </p>
          </div>

          {!isConfigured && (
            <StatusBanner
              variant="warning"
              message="Supabase client keys are missing. Configure client/.env to enable login."
            />
          )}

          {error && <StatusBanner variant="error" message={error} />}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-brand-500"
                placeholder="developer@example.com"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-[var(--text-primary)]"
                >
                  Password
                </label>
                <Link
                  to="/reset-password"
                  className="text-xs text-brand-700 dark:text-brand-400 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-brand-500"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 rounded-md bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="text-xs text-center text-[var(--text-secondary)]">
            New to DepGraph?{' '}
            <Link
              to="/register"
              className="text-brand-700 dark:text-brand-400 font-medium hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </AppShell>
  );
}
