import type { CriticalPathResult, ModuleDTO } from '../../types';
import { StatusBanner } from '../common/StatusBanner';

interface CriticalPathPanelProps {
  criticalPath: CriticalPathResult | null;
  modules: ModuleDTO[];
  loading: boolean;
  onHighlightCriticalPathInEditor: () => void;
}

export function CriticalPathPanel({
  criticalPath,
  modules,
  loading,
  onHighlightCriticalPathInEditor,
}: CriticalPathPanelProps) {
  if (loading) {
    return (
      <div className="text-sm text-[var(--text-secondary)]">
        Computing weighted critical path...
      </div>
    );
  }

  if (!criticalPath) {
    return (
      <div className="text-sm text-[var(--text-secondary)]">
        Critical path data unavailable.
      </div>
    );
  }

  const nameById = new Map(modules.map((m) => [m.id, m.name]));
  const timings = Object.values(criticalPath.timings);

  return (
    <div className="space-y-5">
      {!criticalPath.isValidDag ? (
        <StatusBanner
          variant="error"
          title="Critical Path Blocked"
          message={
            criticalPath.blockedReason ??
            'Resolve circular dependencies before calculating the critical path.'
          }
        />
      ) : (
        <StatusBanner
          variant="info"
          title="Scheduling Model Assumption"
          message={criticalPath.assumptions.join(' ')}
        />
      )}

      {criticalPath.isValidDag && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="grid sm:grid-cols-3 gap-4 flex-1">
              <div className="surface-card rounded-lg p-4">
                <div className="text-xs text-[var(--text-secondary)]">
                  Earliest Completion Time
                </div>
                <div className="text-2xl font-semibold font-mono text-brand-700 dark:text-brand-400 mt-1">
                  {criticalPath.earliestCompletionTime}s
                </div>
              </div>
              <div className="surface-card rounded-lg p-4">
                <div className="text-xs text-[var(--text-secondary)]">Critical Modules</div>
                <div className="text-2xl font-semibold font-mono text-[var(--text-primary)] mt-1">
                  {criticalPath.criticalModuleIds.length}
                </div>
              </div>
              <div className="surface-card rounded-lg p-4">
                <div className="text-xs text-[var(--text-secondary)]">
                  Non-Critical Modules
                </div>
                <div className="text-2xl font-semibold font-mono text-[var(--text-primary)] mt-1">
                  {criticalPath.nonCriticalModuleIds.length}
                </div>
              </div>
            </div>

            {criticalPath.criticalPathModuleIds.length > 0 && (
              <button
                type="button"
                onClick={onHighlightCriticalPathInEditor}
                className="h-9 px-3.5 rounded-md bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 shrink-0"
              >
                Highlight critical path in editor
              </button>
            )}
          </div>

          <section className="surface-card rounded-lg p-4 space-y-2.5">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Longest Weighted Dependency Path ({criticalPath.totalCriticalDuration}s)
            </h2>
            {criticalPath.criticalPathModuleNames.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">No modules to analyze.</p>
            ) : (
              <div className="font-mono text-xs text-[var(--text-primary)]">
                {criticalPath.criticalPathModuleNames.join(' → ')}
              </div>
            )}
          </section>

          {timings.length > 0 && (
            <section className="surface-card rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Module Schedule & Slack Table
                </h2>
                <span className="text-xs text-[var(--text-secondary)]">
                  Zero slack indicates a critical module
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Module</th>
                      <th className="px-3 py-2.5 font-medium font-mono">Duration</th>
                      <th className="px-3 py-2.5 font-medium font-mono">ES</th>
                      <th className="px-3 py-2.5 font-medium font-mono">EF</th>
                      <th className="px-3 py-2.5 font-medium font-mono">LS</th>
                      <th className="px-3 py-2.5 font-medium font-mono">LF</th>
                      <th className="px-3 py-2.5 font-medium font-mono">Slack</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] font-mono">
                    {timings.map((t) => (
                      <tr key={t.moduleId}>
                        <td className="px-4 py-2 font-sans font-medium text-[var(--text-primary)]">
                          {nameById.get(t.moduleId) ?? t.moduleName}
                        </td>
                        <td className="px-3 py-2">{t.duration}s</td>
                        <td className="px-3 py-2">{t.earliestStart}s</td>
                        <td className="px-3 py-2">{t.earliestFinish}s</td>
                        <td className="px-3 py-2">{t.latestStart}s</td>
                        <td className="px-3 py-2">{t.latestFinish}s</td>
                        <td className="px-3 py-2">{t.slack}s</td>
                        <td className="px-4 py-2 font-sans">
                          {t.isCritical ? (
                            <span className="text-brand-700 dark:text-brand-400 font-medium">
                              Critical
                            </span>
                          ) : (
                            <span className="text-[var(--text-secondary)]">Non-critical</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
