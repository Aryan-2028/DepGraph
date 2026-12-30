import { ArrowLeft, GitFork } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/common/AppShell';
import { DependencyNetworkBackground } from '../components/common/DependencyNetworkBackground';
import { useAuth } from '../context/AuthContext';

export function NotFoundPage() {
  const { user } = useAuth();

  return (
    <AppShell>
      <section className="relative flex-1 flex items-center justify-center px-4 py-16 overflow-hidden engineering-grid">
        <DependencyNetworkBackground className="absolute inset-0 w-full h-full opacity-75" />
        <div className="relative z-10 surface-card rounded-lg p-8 max-w-md w-full text-center space-y-4">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-brand-700/15 border border-brand-600/30 text-brand-700 dark:text-brand-400 mx-auto">
            <GitFork className="h-5 w-5" />
          </div>
          <div className="font-mono text-xs uppercase tracking-widest text-brand-700 dark:text-brand-400">
            Error 404
          </div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Route not found in graph
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            The page or workspace path you requested does not exist or has moved.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              to={user ? '/dashboard' : '/'}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-brand-700 text-white text-sm font-medium hover:bg-brand-600 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              {user ? 'Back to dashboard' : 'Return home'}
            </Link>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
