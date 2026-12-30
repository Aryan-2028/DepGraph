import type { ImpactAnalysisResult, ModuleDTO } from '../../types';

interface ImpactAnalysisPanelProps {
  modules: ModuleDTO[];
  selectedModuleId: string | null;
  impact: ImpactAnalysisResult | null;
  loading: boolean;
  onSelectModule: (moduleId: string) => void;
  onHighlightImpactInEditor: () => void;
}

export function ImpactAnalysisPanel({
  modules,
  selectedModuleId,
  impact,
  loading,
  onSelectModule,
  onHighlightImpactInEditor,
}: ImpactAnalysisPanelProps) {
  const nameById = new Map(modules.map((m) => [m.id, m.name]));

  return (
    <div className="space-y-5">
      <section className="surface-card rounded-lg p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1.5 flex-1 max-w-md">
          <label
            htmlFor="impact-module-select"
            className="block text-xs font-medium text-[var(--text-secondary)]"
          >
            Select failing or modified module
          </label>
          <select
            id="impact-module-select"
            value={selectedModuleId ?? ''}
            onChange={(e) => e.target.value && onSelectModule(e.target.value)}
            className="w-full h-9 px-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
          >
            <option value="" disabled>
              Choose a module...
            </option>
            {modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {impact && (
          <button
            type="button"
            onClick={onHighlightImpactInEditor}
            className="h-9 px-3.5 rounded-md bg-brand-600 text-white text-xs font-medium hover:bg-brand-700"
          >
            Highlight impact in editor
          </button>
        )}
      </section>

      {loading && (
        <div className="text-sm text-[var(--text-secondary)]">Calculating BFS downstream impact...</div>
      )}

      {!loading && impact && (
        <>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="surface-card rounded-lg p-4">
              <div className="text-xs text-[var(--text-secondary)]">Direct Dependents (1 hop)</div>
              <div className="text-2xl font-semibold font-mono text-amber-600 dark:text-amber-400 mt-1">
                {impact.directDependentIds.length}
              </div>
            </div>
            <div className="surface-card rounded-lg p-4">
              <div className="text-xs text-[var(--text-secondary)]">
                Indirect Dependents (2+ hops)
              </div>
              <div className="text-2xl font-semibold font-mono text-orange-600 dark:text-orange-400 mt-1">
                {impact.indirectDependentIds.length}
              </div>
            </div>
            <div className="surface-card rounded-lg p-4">
              <div className="text-xs text-[var(--text-secondary)]">
                Total Downstream Impacted
              </div>
              <div className="text-2xl font-semibold font-mono text-[var(--text-primary)] mt-1">
                {impact.totalImpactedCount}
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <section className="surface-card rounded-lg p-4 space-y-2.5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Direct Dependents ({impact.directDependentIds.length})
              </h2>
              {impact.directDependentIds.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  No modules depend directly on {impact.sourceModuleName}.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs font-mono">
                  {impact.directDependentIds.map((id) => (
                    <li
                      key={id}
                      className="px-2.5 py-1.5 rounded border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-[var(--text-primary)]"
                    >
                      {nameById.get(id) ?? id} (depth 1)
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="surface-card rounded-lg p-4 space-y-2.5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Indirect Dependents ({impact.indirectDependentIds.length})
              </h2>
              {impact.indirectDependentIds.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  No transitive downstream dependents found.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs font-mono">
                  {impact.indirectDependentIds.map((id) => (
                    <li
                      key={id}
                      className="px-2.5 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)]"
                    >
                      {nameById.get(id) ?? id} (depth {impact.depthByModuleId[id]})
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
