import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Save,
  SkipForward,
  XCircle,
} from 'lucide-react';
import type {
  BuildOrderAnalysisDTO,
  ModuleDTO,
  ModuleStatus,
  SimulationResultDTO,
  SimulationSnapshotDTO,
  SimulationStatus,
} from '../../types';
import { StatusBanner } from '../common/StatusBanner';

interface BuildSimulatorPanelProps {
  modules: ModuleDTO[];
  buildOrder: BuildOrderAnalysisDTO | null;
  snapshot: SimulationSnapshotDTO;
  injectedFailureIds: string[];
  speedMs: number;
  history: SimulationResultDTO[];
  saving: boolean;
  onToggleInjectedFailure: (moduleId: string) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStep: () => void;
  onReset: () => void;
  onChangeSpeed: (ms: number) => void;
  onSaveRun: () => void;
  onViewInEditor: () => void;
}

const GLOBAL_STATUS_BADGE: Record<SimulationStatus, string> = {
  idle: 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]',
  running:
    'border-brand-500/50 bg-brand-100 text-brand-900 dark:bg-brand-900/60 dark:text-brand-200',
  paused:
    'border-amber-500/50 bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200',
  completed:
    'border-emerald-500/50 bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200',
  failed:
    'border-red-500/50 bg-red-100 text-red-900 dark:bg-red-950/60 dark:text-red-200',
};

const MODULE_STATUS_BADGE: Record<ModuleStatus, string> = {
  pending: 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]',
  ready: 'border-sky-400/50 bg-sky-50 text-sky-900 dark:bg-sky-950/40 dark:text-sky-200',
  building:
    'border-amber-500/60 bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200',
  success:
    'border-emerald-500/60 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200',
  failed: 'border-red-500/60 bg-red-50 text-red-900 dark:bg-red-950/50 dark:text-red-200',
  blocked:
    'border-rose-400/50 bg-rose-50/70 text-rose-800 dark:bg-rose-950/30 dark:text-rose-300',
};

export function BuildSimulatorPanel({
  modules,
  buildOrder,
  snapshot,
  injectedFailureIds,
  speedMs,
  history,
  saving,
  onToggleInjectedFailure,
  onStart,
  onPause,
  onResume,
  onStep,
  onReset,
  onChangeSpeed,
  onSaveRun,
  onViewInEditor,
}: BuildSimulatorPanelProps) {
  const canExecute = buildOrder?.buildPlan.canExecute ?? false;
  const isIdle = snapshot.status === 'idle';
  const isRunning = snapshot.status === 'running';
  const isPaused = snapshot.status === 'paused';
  const isFinished = snapshot.status === 'completed' || snapshot.status === 'failed';
  const failureSet = new Set(injectedFailureIds);

  return (
    <div className="space-y-5">
      <StatusBanner
        variant="info"
        title="Build Dependency Simulator"
        message="Simulates dependency scheduling, parallel batch execution, and failure blocking across your graph. This is a modeling simulator, not a real compiler or CI/CD runner."
      />

      {!canExecute && (
        <StatusBanner
          variant="error"
          title="Simulation Blocked by Circular Dependencies"
          message={
            buildOrder?.buildPlan.blockedReason ??
            'Resolve circular dependencies in the Graph Editor before simulating a build.'
          }
        />
      )}

      <section className="surface-card rounded-lg p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-xs font-mono uppercase px-2.5 py-1 rounded border font-medium ${GLOBAL_STATUS_BADGE[snapshot.status]}`}
            >
              State: {snapshot.status}
            </span>

            {isIdle && (
              <button
                type="button"
                disabled={!canExecute}
                onClick={onStart}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 disabled:opacity-50 transition-colors"
              >
                <Play className="h-3.5 w-3.5" />
                Start simulation
              </button>
            )}

            {isRunning && (
              <button
                type="button"
                onClick={onPause}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-amber-500/60 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-medium hover:bg-amber-500/20 transition-colors"
              >
                <Pause className="h-3.5 w-3.5" />
                Pause
              </button>
            )}

            {isPaused && (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 transition-colors"
              >
                <Play className="h-3.5 w-3.5" />
                Resume
              </button>
            )}

            <button
              type="button"
              disabled={!canExecute || isFinished || isRunning}
              onClick={onStep}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-xs font-medium text-[var(--text-primary)] hover:border-brand-500/50 disabled:opacity-50 transition-colors"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Step
            </button>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <span>Step interval</span>
              <select
                value={speedMs}
                onChange={(e) => onChangeSpeed(Number(e.target.value))}
                className="h-8 px-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs font-mono text-[var(--text-primary)]"
              >
                <option value={950}>Slow (950ms)</option>
                <option value={550}>Normal (550ms)</option>
                <option value={250}>Fast (250ms)</option>
              </select>
            </label>

            <button
              type="button"
              onClick={onViewInEditor}
              className="h-8 px-3 rounded border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors"
            >
              View live states on graph
            </button>

            <button
              type="button"
              disabled={!isFinished || saving}
              onClick={onSaveRun}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 disabled:opacity-50 transition-colors"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save run'}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)]">
              Execution progress ({snapshot.completedCount}/{snapshot.totalModules} modules resolved)
            </span>
            <span className="font-mono text-[var(--text-primary)]">
              {snapshot.progressPercent}% · Simulated time: {snapshot.elapsedSimulatedDuration}s
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--bg-surface-muted)] overflow-hidden border border-[var(--border-subtle)]">
            <div
              className={`h-full transition-all duration-300 ${
                snapshot.status === 'failed'
                  ? 'bg-red-600 dark:bg-red-500'
                  : 'bg-brand-600 dark:bg-brand-500'
              }`}
              style={{ width: `${snapshot.progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-6 surface-card rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Module States & Failure Injection
            </h2>
            <span className="text-[11px] text-[var(--text-secondary)]">
              {isIdle
                ? 'Toggle modules to simulate failure'
                : 'Reset simulation to change failure targets'}
            </span>
          </div>

          {modules.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">
              Add modules in the Graph Editor to run a build simulation.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {modules.map((mod) => {
                const modState = snapshot.moduleStates[mod.id] ?? 'pending';
                const willFail = failureSet.has(mod.id);
                return (
                  <li
                    key={mod.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span
                        className={`shrink-0 font-mono text-[11px] uppercase px-2 py-0.5 rounded border ${MODULE_STATUS_BADGE[modState]}`}
                      >
                        {modState}
                      </span>
                      <span className="font-medium text-[var(--text-primary)] truncate">
                        {mod.name}
                      </span>
                      <span className="font-mono text-[var(--text-secondary)]">
                        ({mod.duration}s)
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={!isIdle}
                      onClick={() => onToggleInjectedFailure(mod.id)}
                      className={`shrink-0 px-2.5 py-1 rounded border text-[11px] font-medium transition-colors disabled:opacity-50 ${
                        willFail
                          ? 'border-red-500/60 bg-red-500/15 text-red-700 dark:text-red-300'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {willFail ? 'Will fail' : 'Inject failure'}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="lg:col-span-6 surface-card rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Execution Timeline ({snapshot.events.length} events)
            </h2>
            <Clock className="h-4 w-4 text-[var(--text-secondary)]" />
          </div>

          {snapshot.events.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">
              Press <strong>Start simulation</strong> or <strong>Step</strong> to observe batch
              transitions and downstream failure propagation.
            </p>
          ) : (
            <ol className="max-h-80 overflow-y-auto space-y-2 pr-1">
              {snapshot.events.map((evt) => (
                <li
                  key={evt.id}
                  className="surface-muted rounded px-3 py-2 text-xs flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    {evt.type === 'module_failed' || evt.type === 'simulation_failed' ? (
                      <XCircle className="h-3.5 w-3.5 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
                    ) : evt.type === 'module_blocked' ? (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                    ) : evt.type === 'module_succeeded' || evt.type === 'simulation_completed' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400 mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-[var(--text-primary)] leading-snug">{evt.message}</div>
                      <div className="font-mono text-[10px] text-[var(--text-secondary)] mt-0.5">
                        Step #{evt.step} · t={evt.elapsedTime}s
                        {evt.batchIndex !== null ? ` · Batch ${evt.batchIndex + 1}` : ''}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {history.length > 0 && (
        <section className="surface-card rounded-lg p-4 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Saved Simulation Runs ({history.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]">
                <tr>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium font-mono">Succeeded</th>
                  <th className="px-3 py-2 font-medium font-mono">Failed</th>
                  <th className="px-3 py-2 font-medium font-mono">Blocked</th>
                  <th className="px-3 py-2 font-medium font-mono">Duration</th>
                  <th className="px-3 py-2 font-medium">Recorded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] font-mono">
                {history.map((run) => (
                  <tr key={run.id}>
                    <td className="px-3 py-2 uppercase">{run.status}</td>
                    <td className="px-3 py-2">{run.succeededModuleIds.length}</td>
                    <td className="px-3 py-2">{run.failedModuleIds.length}</td>
                    <td className="px-3 py-2">{run.blockedModuleIds.length}</td>
                    <td className="px-3 py-2">{run.elapsedSimulatedDuration}s</td>
                    <td className="px-3 py-2 font-sans text-[var(--text-secondary)]">
                      {run.createdAt ? new Date(run.createdAt).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
