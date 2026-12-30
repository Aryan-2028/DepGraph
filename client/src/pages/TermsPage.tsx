import { AppShell } from '../components/common/AppShell';

export function TermsPage() {
  return (
    <AppShell>
      <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-2 border-b border-[var(--border-subtle)] pb-4">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Terms & Conditions
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Usage terms and scope of DepGraph&apos;s dependency analysis and simulation models.
          </p>
        </div>

        <section className="space-y-2 text-sm text-[var(--text-secondary)] leading-relaxed">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            1. Simulation & Analysis Scope
          </h2>
          <p>
            DepGraph is an interactive dependency modeling, graph analysis, and build simulation
            tool. It does not compile source code, execute shell commands, or replace a production
            CI/CD pipeline.
          </p>
        </section>

        <section className="space-y-2 text-sm text-[var(--text-secondary)] leading-relaxed">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            2. Scheduling Model Assumptions
          </h2>
          <p>
            Critical path durations and parallel batch estimates assume unlimited parallel build
            capacity and rely on user-supplied estimated module durations.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
