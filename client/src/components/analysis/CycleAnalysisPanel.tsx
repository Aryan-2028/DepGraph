import type { CycleDetectionResult, ModuleDTO } from '../../types';
import { StatusBanner } from '../common/StatusBanner';

interface CycleAnalysisPanelProps {
  cycles: CycleDetectionResult | null;
  modules: ModuleDTO[];
  loading: boolean;
  onHighlightCyclesInEditor: () => void;
}

export function CycleAnalysisPanel({
  cycles,
  modules,
  loading,
  onHighlightCyclesInEditor,
}: CycleAnalysisPanelProps) {
  if (loading) {
    return <div className="text-sm text-[var(--text-secondary)]">Running Tarjan&apos;s SCC...</div>;
  }

  if (!cycles) {
    return <div className="text-sm text-[var(--text-secondary)]">Cycle data unavailable.</div>;
  }

  const nameById = new Map(modules.map((m) => [m.id, m.name]));

  return (
    <div className="space-y-5">
      <StatusBanner
        variant={cycles.hasCycles ? 'error' : 'success'}
        title={cycles.hasCycles ? 'Circular Dependencies Detected' : 'No Circular Dependencies'}
        message={cycles.summary}
      />

      {cycles.hasCycles && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onHighlightCyclesInEditor}
            className="h-9 px-3.5 rounded-md bg-brand-600 text-white text-xs font-medium hover:bg-brand-700"
          >
            Highlight cyclic nodes & edges in editor
          </button>
        </div>
      )}

      {cycles.cyclicComponents.length > 0 && (
        <section className="surface-card rounded-lg p-4 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Strongly Connected Cyclic Components ({cycles.cyclicComponents.length})
          </h2>
          <div className="space-y-2.5">
            {cycles.cyclicComponents.map((comp) => (
              <div
                key={comp.componentIndex}
                className="rounded-md border border-red-300 dark:border-red-800 bg-red-50/60 dark:bg-red-950/30 p-3 space-y-1.5"
              >
                <div className="text-xs font-semibold text-red-800 dark:text-red-300">
                  Cycle Group #{comp.componentIndex + 1} ({comp.moduleIds.length} module
                  {comp.moduleIds.length === 1 ? '' : 's'}, {comp.edgeIds.length} edge
                  {comp.edgeIds.length === 1 ? '' : 's'})
                </div>
                <p className="text-xs font-mono text-[var(--text-primary)]">{comp.diagnostic}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="surface-card rounded-lg p-4 space-y-2">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Independent Acyclic Modules ({cycles.independentModuleIds.length})
        </h2>
        {cycles.independentModuleIds.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">
            No modules sit outside cyclic strongly connected components.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {cycles.independentModuleIds.map((id) => (
              <span
                key={id}
                className="font-mono text-xs px-2 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)]"
              >
                {nameById.get(id) ?? id}
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
