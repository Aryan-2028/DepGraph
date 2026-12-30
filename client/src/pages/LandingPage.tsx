import { ArrowRight, GitBranch, Layers, ShieldAlert, Timer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/common/AppShell';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { user } = useAuth();

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-12 sm:py-16 space-y-12">
        <section className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)] leading-tight">
              Model software dependencies. Verify build order before anything runs.
            </h1>
            <p className="text-base text-[var(--text-secondary)] max-w-2xl leading-relaxed">
              DepGraph is a visual dependency analysis workspace for developers. Map module
              prerequisites, isolate circular dependencies with Tarjan&apos;s SCC, generate
              parallel build batches via Kahn&apos;s topological sort, trace downstream failure
              impact, and inspect weighted critical paths.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-md bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition-colors"
              >
                {user ? 'Open Dashboard' : 'Create account'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="inline-flex items-center h-10 px-4 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 surface-card rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <span className="text-sm font-medium text-[var(--text-primary)]">
                Edge Direction Convention
              </span>
              <code className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--bg-surface-muted)] text-brand-700 dark:text-brand-300">
                A → B
              </code>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Every directed edge points from prerequisite to dependent: if module{' '}
              <strong className="text-[var(--text-primary)]">api-gateway</strong> depends on{' '}
              <strong className="text-[var(--text-primary)]">auth-sdk</strong>, the graph
              stores <code className="font-mono">auth-sdk → api-gateway</code>.
            </p>
            <div className="surface-muted rounded-md p-3 font-mono text-xs space-y-1.5 text-[var(--text-primary)]">
              <div>Wave 1: shared-types (2s), core-utils (3s)</div>
              <div>Wave 2: auth-sdk (4s), db-client (5s)</div>
              <div>Wave 3: api-gateway (6s), worker-queue (3s)</div>
              <div>Wave 4: web-frontend (7s)</div>
              <div className="pt-1 border-t border-[var(--border-subtle)] text-brand-700 dark:text-brand-300">
                Critical Path: core-utils → db-client → api-gateway → web-frontend (21s)
              </div>
            </div>
          </div>
        </section>

        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="surface-card rounded-lg p-4 space-y-2">
            <Layers className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Topological Build Batches
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Kahn&apos;s algorithm computes valid sequential order and groups independent
              modules into parallel execution waves.
            </p>
          </div>
          <div className="surface-card rounded-lg p-4 space-y-2">
            <ShieldAlert className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Tarjan Cycle Diagnostics
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Detects strongly connected components in O(V + E) time, highlights cyclic edges,
              and blocks invalid builds.
            </p>
          </div>
          <div className="surface-card rounded-lg p-4 space-y-2">
            <GitBranch className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Downstream Impact Trace
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              BFS traversal isolates direct (1-hop) and indirect (2+ hop) dependents when any
              module changes or fails.
            </p>
          </div>
          <div className="surface-card rounded-lg p-4 space-y-2">
            <Timer className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Weighted Critical Path
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Forward/backward dynamic programming finds earliest completion time and schedule
              slack by module duration.
            </p>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
