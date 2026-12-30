import { useEffect } from 'react';
import {
  ArrowRight,
  ExternalLink,
  GitBranch,
  GraduationCap,
  Layers,
  Play,
  ShieldAlert,
  Terminal,
  Timer,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { AppShell } from '../components/common/AppShell';
import { DependencyNetworkBackground } from '../components/common/DependencyNetworkBackground';
import { useAuth } from '../context/AuthContext';

export const DEVELOPER_PROFILE = {
  name: 'Aryan Mahendru',
  role: 'Electrical Engineering Student',
  college: 'Punjab Engineering College, Chandigarh',
  githubUrl: 'https://github.com/Aryan-2028/',
  linkedinUrl: 'https://www.linkedin.com/in/aryan-mahendru-324433215',
  repoUrl: 'https://github.com/Aryan-2028/DepGraph',
} as const;

export function LandingPage() {
  const { user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location.hash]);

  return (
    <AppShell>
      {/* Hero section with subtle engineering dependency-network canvas */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] engineering-grid">
        <DependencyNetworkBackground className="absolute inset-0 w-full h-full opacity-90" />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-14 sm:py-20">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-xs font-mono text-[var(--text-secondary)]">
                <Terminal className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                <span>DAG Verification · Tarjan SCC · Kahn Batches · Build Simulator</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[var(--text-primary)] leading-[1.12]">
                Model module dependencies. Verify build execution before anything runs.
              </h1>

              <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed">
                DepGraph is a graph-engineering workbench for software systems. Map directed
                prerequisites, isolate circular dependencies, compute parallel build waves, trace
                downstream impact, calculate weighted critical paths, and simulate failures.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-md bg-brand-700 text-white text-sm font-medium hover:bg-brand-600 transition-colors"
                >
                  {user ? 'Open Workspace' : 'Create Account'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!user && (
                  <Link
                    to="/login"
                    className="inline-flex items-center h-10 px-4 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-muted)] transition-colors"
                  >
                    Sign in
                  </Link>
                )}
                <a
                  href={DEVELOPER_PROFILE.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                >
                  Source on GitHub
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 surface-card surface-card-interactive rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  Deterministic Engine Output
                </span>
                <code className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--bg-surface-muted)] text-brand-700 dark:text-brand-300">
                  A → B
                </code>
              </div>

              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Directed edges point from prerequisite to dependent. Every algorithm runs in{' '}
                <code className="font-mono text-[var(--text-primary)]">O(V + E)</code> using
                manual adjacency lists and state machines—never external graph packages.
              </p>

              <div className="surface-muted rounded-md p-3.5 font-mono text-xs space-y-1.5 text-[var(--text-primary)]">
                <div className="text-[var(--text-secondary)]">// Sample Microservice Pipeline</div>
                <div>Wave 1: shared-types (2s), core-utils (3s)</div>
                <div>Wave 2: auth-sdk (4s), db-client (5s)</div>
                <div>Wave 3: api-gateway (6s), worker-queue (3s)</div>
                <div>Wave 4: web-frontend (7s)</div>
                <div className="pt-2 mt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-brand-700 dark:text-brand-300">
                  <span>Critical Path</span>
                  <span>21s total</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core engine capabilities */}
      <section
        id="architecture"
        className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-14 space-y-6"
      >
        <div className="space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            Core Analysis &amp; Simulation Capabilities
          </h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
            Every graph operation is backed by explicit object-oriented models and tested edge-case
            invariants.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <article className="surface-card surface-card-interactive rounded-lg p-5 space-y-2.5">
            <Layers className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Kahn&apos;s Topological Build Order
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Computes valid sequential build order, groups independent modules into parallel
              execution waves, and logs scheduling reasoning.
            </p>
          </article>

          <article className="surface-card surface-card-interactive rounded-lg p-5 space-y-2.5">
            <ShieldAlert className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Tarjan&apos;s SCC Cycle Diagnostics
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Detects strongly connected components in a single O(V + E) pass, highlights cyclic
              edges, and blocks invalid execution plans.
            </p>
          </article>

          <article className="surface-card surface-card-interactive rounded-lg p-5 space-y-2.5">
            <GitBranch className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              BFS Downstream Impact Trace
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Separates direct (1-hop) and indirect (2+ hop) dependents when inspecting change
              blast radius or failure propagation.
            </p>
          </article>

          <article className="surface-card surface-card-interactive rounded-lg p-5 space-y-2.5">
            <Timer className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Weighted Critical Path DP
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Forward/backward dynamic programming calculates earliest/latest windows, module
              slack, and minimum parallel completion time.
            </p>
          </article>

          <article className="surface-card surface-card-interactive rounded-lg p-5 space-y-2.5 sm:col-span-2">
            <Play className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              State-Machine Build Simulator
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Step through or auto-run parallel build batches with start, pause, resume, reset,
              module failure injection, downstream blocking, and persistent run timelines.
            </p>
          </article>
        </div>
      </section>

      {/* Meet the Developer */}
      <section
        id="developer"
        className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/50"
      >
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-14">
          <div className="surface-card rounded-lg p-6 sm:p-8 grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <div className="text-xs font-mono uppercase tracking-wider text-brand-700 dark:text-brand-400">
                Meet the Developer
              </div>
              <h2 className="text-2xl font-semibold text-[var(--text-primary)]">
                {DEVELOPER_PROFILE.name}
              </h2>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--text-secondary)]">
                <span>{DEVELOPER_PROFILE.role}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                  {DEVELOPER_PROFILE.college}
                </span>
              </div>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-2xl pt-1">
                DepGraph was built to bridge core computer science fundamentals—object-oriented
                domain modeling, adjacency-list graph engines, topological sorting, Tarjan&apos;s
                strongly connected components, and dynamic programming—with a practical full-stack
                developer workbench backed by PostgreSQL Row Level Security.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-end">
              <a
                href={DEVELOPER_PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto lg:w-56 inline-flex items-center justify-between px-4 h-10 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm font-medium text-[var(--text-primary)] hover:border-brand-500/60 hover:bg-[var(--bg-surface-muted)] transition-colors"
              >
                <span>GitHub Profile</span>
                <ExternalLink className="h-4 w-4 text-[var(--text-secondary)]" />
              </a>
              <a
                href={DEVELOPER_PROFILE.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto lg:w-56 inline-flex items-center justify-between px-4 h-10 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm font-medium text-[var(--text-primary)] hover:border-brand-500/60 hover:bg-[var(--bg-surface-muted)] transition-colors"
              >
                <span>LinkedIn Profile</span>
                <ExternalLink className="h-4 w-4 text-[var(--text-secondary)]" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
