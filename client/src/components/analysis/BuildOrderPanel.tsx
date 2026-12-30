import type { BuildOrderAnalysisDTO, ModuleDTO } from '../../types';
import { StatusBanner } from '../common/StatusBanner';

interface BuildOrderPanelProps {
  analysis: BuildOrderAnalysisDTO | null;
  modules: ModuleDTO[];
  loading: boolean;
}

export function BuildOrderPanel({ analysis, modules, loading }: BuildOrderPanelProps) {
  if (loading) {
    return <div className="text-sm text-[var(--text-secondary)]">Computing topological order...</div>;
  }

  if (!analysis) {
    return (
      <div className="text-sm text-[var(--text-secondary)]">
        Build order data is not available yet.
      </div>
    );
  }

  const nameById = new Map(modules.map((m) => [m.id, m.name]));
  const { topologicalOrder, buildPlan } = analysis;

  return (
    <div className="space-y-5">
      {!buildPlan.canExecute ? (
        <StatusBanner
          variant="error"
          title="Build Order Blocked by Circular Dependencies"
          message={
            buildPlan.blockedReason ??
            'Resolve circular dependencies before generating a full execution schedule.'
          }
        />
      ) : (
        <StatusBanner
          variant="success"
          title="Valid Directed Acyclic Graph"
          message={`Generated ${buildPlan.batches.length} parallel batch(es) across ${buildPlan.executionOrder.length} module(s).`}
        />
      )}

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="surface-card rounded-lg p-4">
          <div className="text-xs text-[var(--text-secondary)]">Parallel Batches</div>
          <div className="text-2xl font-semibold font-mono text-[var(--text-primary)] mt-1">
            {buildPlan.batches.length}
          </div>
        </div>
        <div className="surface-card rounded-lg p-4">
          <div className="text-xs text-[var(--text-secondary)]">Sequential Duration</div>
          <div className="text-2xl font-semibold font-mono text-[var(--text-primary)] mt-1">
            {buildPlan.totalSequentialDuration}s
          </div>
        </div>
        <div className="surface-card rounded-lg p-4">
          <div className="text-xs text-[var(--text-secondary)]">
            Parallel Batch Duration
          </div>
          <div className="text-2xl font-semibold font-mono text-brand-700 dark:text-brand-400 mt-1">
            {buildPlan.totalParallelDuration}s
          </div>
        </div>
      </div>

      {buildPlan.canExecute && buildPlan.executionOrder.length > 0 && (
        <section className="surface-card rounded-lg p-4 space-y-2.5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Valid Linear Execution Order
          </h2>
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
            {buildPlan.executionOrder.map((id, index) => (
              <span key={id} className="inline-flex items-center gap-1.5">
                <span className="px-2 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)]">
                  {index + 1}. {nameById.get(id) ?? id}
                </span>
              </span>
            ))}
          </div>
        </section>
      )}

      {buildPlan.batches.length > 0 && (
        <section className="surface-card rounded-lg p-4 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Parallel Execution Batches (Kahn&apos;s Waves)
          </h2>
          <div className="space-y-2.5">
            {buildPlan.batches.map((batch) => (
              <div
                key={batch.batchIndex}
                className="surface-muted rounded-md p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Batch {batch.batchIndex + 1}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {batch.moduleNames.map((name, idx) => (
                      <span
                        key={batch.moduleIds[idx]}
                        className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="text-xs font-mono text-[var(--text-secondary)] shrink-0">
                  Batch duration: {batch.estimatedBatchDuration}s
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {topologicalOrder.reasoning.length > 0 && (
        <section className="surface-card rounded-lg p-4 space-y-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Kahn&apos;s Algorithm Reasoning
          </h2>
          <ol className="list-decimal list-inside space-y-1 text-xs text-[var(--text-secondary)] font-mono">
            {topologicalOrder.reasoning.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
