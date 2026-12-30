import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  GitBranch,
  Layers,
  Network,
  Play,
  Settings,
  ShieldAlert,
  Timer,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BuildOrderPanel } from '../components/analysis/BuildOrderPanel';
import { CriticalPathPanel } from '../components/analysis/CriticalPathPanel';
import { CycleAnalysisPanel } from '../components/analysis/CycleAnalysisPanel';
import { ImpactAnalysisPanel } from '../components/analysis/ImpactAnalysisPanel';
import { AppShell } from '../components/common/AppShell';
import { StatusBanner } from '../components/common/StatusBanner';
import {
  GraphEditorCanvas,
  type GraphHighlightMode,
} from '../components/graph/GraphEditorCanvas';
import { ModuleInspectorPanel } from '../components/graph/ModuleInspectorPanel';
import { BuildSimulatorPanel } from '../components/simulator/BuildSimulatorPanel';
import { useAuth } from '../context/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { projectApi } from '../services/projectApi';
import {
  advanceSimulationStep,
  createInitialSimulationState,
  toSimulationSnapshot,
  type SimulationState,
} from '../utils/simulationController';
import type {
  BuildOrderAnalysisDTO,
  CriticalPathResult,
  CycleDetectionResult,
  DependencyEdgeDTO,
  ImpactAnalysisResult,
  ModuleDTO,
  NodePosition,
  ProjectDTO,
  SimulationResultDTO,
} from '../types';

type WorkspaceTab =
  | 'editor'
  | 'build-order'
  | 'cycles'
  | 'impact'
  | 'critical-path'
  | 'simulator'
  | 'settings';

export function ProjectWorkspacePage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { session } = useAuth();
  const navigate = useNavigate();
  const token = session?.access_token ?? '';

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('editor');
  const [highlightMode, setHighlightMode] = useState<GraphHighlightMode>('none');

  const [project, setProject] = useState<ProjectDTO | null>(null);
  const [modules, setModules] = useState<ModuleDTO[]>([]);
  const [dependencies, setDependencies] = useState<DependencyEdgeDTO[]>([]);

  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const [buildOrder, setBuildOrder] = useState<BuildOrderAnalysisDTO | null>(null);
  const [cycles, setCycles] = useState<CycleDetectionResult | null>(null);
  const [impact, setImpact] = useState<ImpactAnalysisResult | null>(null);
  const [impactModuleId, setImpactModuleId] = useState<string | null>(null);
  const [criticalPath, setCriticalPath] = useState<CriticalPathResult | null>(null);

  const [loadingGraph, setLoadingGraph] = useState(true);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [loadingImpact, setLoadingImpact] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Project settings form state
  const [settingsName, setSettingsName] = useState('');
  const [settingsDesc, setSettingsDesc] = useState('');

  // Build simulator state
  const [simState, setSimState] = useState<SimulationState>(() =>
    createInitialSimulationState([])
  );
  const [injectedFailureIds, setInjectedFailureIds] = useState<string[]>([]);
  const [simSpeedMs, setSimSpeedMs] = useState(550);
  const [simHistory, setSimHistory] = useState<SimulationResultDTO[]>([]);
  const [savingSim, setSavingSim] = useState(false);

  const loadAnalyses = useCallback(async () => {
    if (!token || !projectId) return;
    setLoadingAnalysis(true);
    try {
      const [orderData, cycleData, cpData] = await Promise.all([
        projectApi.getBuildOrder(token, projectId),
        projectApi.getCycles(token, projectId),
        projectApi.getCriticalPath(token, projectId),
      ]);
      setBuildOrder(orderData);
      setCycles(cycleData);
      setCriticalPath(cpData);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to compute graph analyses.'
      );
    } finally {
      setLoadingAnalysis(false);
    }
  }, [token, projectId]);

  const loadGraph = useCallback(async () => {
    if (!token || !projectId) return;
    setLoadingGraph(true);
    setError(null);
    try {
      const [graphData, simulations] = await Promise.all([
        projectApi.getProjectGraph(token, projectId),
        projectApi.listSimulations(token, projectId).catch(() => [] as SimulationResultDTO[]),
      ]);
      setProject(graphData.project);
      setModules(graphData.modules);
      setDependencies(graphData.dependencies);
      setSettingsName(graphData.project.name);
      setSettingsDesc(graphData.project.description);
      setSimState(createInitialSimulationState(graphData.modules));
      setSimHistory(simulations);
      await loadAnalyses();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load project.');
    } finally {
      setLoadingGraph(false);
    }
  }, [token, projectId, loadAnalyses]);

  useEffect(() => {
    void loadGraph();
  }, [loadGraph]);

  // Keep simulation states synchronized if modules list changes while idle
  useEffect(() => {
    setSimState((prev) => {
      if (prev.status !== 'idle') return prev;
      return createInitialSimulationState(modules);
    });
    setInjectedFailureIds((prev) =>
      prev.filter((id) => modules.some((m) => m.id === id))
    );
  }, [modules]);

  // Advance simulation automatically when in 'running' state
  useEffect(() => {
    if (simState.status !== 'running' || !buildOrder?.buildPlan) {
      return;
    }

    const timer = window.setTimeout(() => {
      setSimState((prev) =>
        advanceSimulationStep(
          prev,
          modules,
          dependencies,
          buildOrder.buildPlan,
          new Set(injectedFailureIds)
        )
      );
    }, simSpeedMs);

    return () => window.clearTimeout(timer);
  }, [simState, simSpeedMs, modules, dependencies, buildOrder, injectedFailureIds]);

  const simSnapshot = useMemo(
    () => toSimulationSnapshot(simState, buildOrder?.buildPlan ?? null),
    [simState, buildOrder]
  );

  const handleToggleInjectedFailure = (moduleId: string) => {
    if (simState.status !== 'idle') return;
    setInjectedFailureIds((prev) =>
      prev.includes(moduleId) ? prev.filter((id) => id !== moduleId) : [...prev, moduleId]
    );
  };

  const handleStartSimulation = () => {
    if (!buildOrder?.buildPlan.canExecute) return;
    setSimState((prev) =>
      advanceSimulationStep(
        prev,
        modules,
        dependencies,
        buildOrder.buildPlan,
        new Set(injectedFailureIds)
      )
    );
  };

  const handlePauseSimulation = () => {
    setSimState((prev) => {
      if (prev.status !== 'running') return prev;
      const nextStep = prev.currentStep + 1;
      return {
        ...prev,
        status: 'paused',
        currentStep: nextStep,
        events: [
          ...prev.events,
          {
            id: `evt-pause-${nextStep}`,
            step: nextStep,
            timestamp: new Date().toISOString(),
            elapsedTime: prev.elapsedSimulatedDuration,
            type: 'simulation_paused',
            moduleId: null,
            moduleName: null,
            previousStatus: null,
            newStatus: null,
            batchIndex: null,
            message: 'Simulation paused by user.',
          },
        ],
      };
    });
  };

  const handleResumeSimulation = () => {
    if (!buildOrder?.buildPlan.canExecute) return;
    setSimState((prev) =>
      prev.status === 'paused'
        ? advanceSimulationStep(
            prev,
            modules,
            dependencies,
            buildOrder.buildPlan,
            new Set(injectedFailureIds)
          )
        : prev
    );
  };

  const handleStepSimulation = () => {
    if (!buildOrder?.buildPlan.canExecute) return;
    setSimState((prev) => {
      const stepped = advanceSimulationStep(
        prev,
        modules,
        dependencies,
        buildOrder.buildPlan,
        new Set(injectedFailureIds)
      );
      if (stepped.status === 'running') {
        return { ...stepped, status: 'paused' };
      }
      return stepped;
    });
  };

  const handleResetSimulation = () => {
    setSimState(createInitialSimulationState(modules));
  };

  const handleSaveSimulationRun = async () => {
    if (!token || !projectId) return;
    setSavingSim(true);
    setError(null);
    setNotice(null);
    try {
      const saved = await projectApi.createSimulation(token, projectId, {
        injectedFailureModuleIds: injectedFailureIds,
        snapshot: simSnapshot,
      });
      setSimHistory((prev) => [saved, ...prev]);
      setNotice('Simulation run saved to project history.');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to save simulation run.'
      );
    } finally {
      setSavingSim(false);
    }
  };

  const loadImpactForModule = useCallback(
    async (moduleId: string) => {
      if (!token || !projectId) return;
      setImpactModuleId(moduleId);
      setLoadingImpact(true);
      try {
        const result = await projectApi.getImpact(token, projectId, moduleId);
        setImpact(result);
      } catch (err) {
        setError(
          err instanceof ApiClientError ? err.message : 'Failed to analyze module impact.'
        );
      } finally {
        setLoadingImpact(false);
      }
    },
    [token, projectId]
  );

  useEffect(() => {
    if (
      activeTab === 'impact' &&
      !impactModuleId &&
      modules.length > 0
    ) {
      const targetId = selectedModuleId ?? modules[0].id;
      void loadImpactForModule(targetId);
    }
  }, [activeTab, impactModuleId, modules, selectedModuleId, loadImpactForModule]);

  const selectedModule = useMemo(
    () => modules.find((m) => m.id === selectedModuleId) ?? null,
    [modules, selectedModuleId]
  );

  const selectedEdge = useMemo(
    () => dependencies.find((d) => d.id === selectedEdgeId) ?? null,
    [dependencies, selectedEdgeId]
  );

  const handleCreateModule = async (input: {
    name: string;
    description: string;
    duration: number;
  }) => {
    if (!token || !projectId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const offset = modules.length;
      const position: NodePosition = {
        x: 80 + (offset % 4) * 240,
        y: 80 + Math.floor(offset / 4) * 140,
      };
      const created = await projectApi.createModule(token, projectId, {
        ...input,
        position,
      });
      setModules((prev) => [...prev, created]);
      setSelectedModuleId(created.id);
      setSelectedEdgeId(null);
      await loadAnalyses();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to create module.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateModule = async (
    moduleId: string,
    input: { name: string; description: string; duration: number }
  ) => {
    if (!token || !projectId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await projectApi.updateModule(token, projectId, moduleId, input);
      setModules((prev) => prev.map((m) => (m.id === moduleId ? updated : m)));
      await loadAnalyses();
      setNotice(`Updated module "${updated.name}".`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update module.');
    } finally {
      setBusy(false);
    }
  };

  const handleMoveModule = async (moduleId: string, position: NodePosition) => {
    if (!token || !projectId) return;
    try {
      const updated = await projectApi.updateModule(token, projectId, moduleId, { position });
      setModules((prev) => prev.map((m) => (m.id === moduleId ? updated : m)));
    } catch {
      // Position sync errors are non-blocking
    }
  };

  const handleDeleteModule = async (moduleId: string) => {
    if (!token || !projectId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await projectApi.deleteModule(token, projectId, moduleId);
      setModules((prev) => prev.filter((m) => m.id !== moduleId));
      setDependencies((prev) =>
        prev.filter((d) => d.sourceModuleId !== moduleId && d.targetModuleId !== moduleId)
      );
      if (selectedModuleId === moduleId) setSelectedModuleId(null);
      if (impactModuleId === moduleId) {
        setImpactModuleId(null);
        setImpact(null);
      }
      await loadAnalyses();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to delete module.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateDependency = async (sourceModuleId: string, targetModuleId: string) => {
    if (!token || !projectId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const created = await projectApi.createDependency(token, projectId, {
        sourceModuleId,
        targetModuleId,
      });
      setDependencies((prev) => [...prev, created]);
      await loadAnalyses();
      if (impactModuleId) {
        await loadImpactForModule(impactModuleId);
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to create dependency.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDependency = async (dependencyId: string) => {
    if (!token || !projectId) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await projectApi.deleteDependency(token, projectId, dependencyId);
      setDependencies((prev) => prev.filter((d) => d.id !== dependencyId));
      if (selectedEdgeId === dependencyId) setSelectedEdgeId(null);
      await loadAnalyses();
      if (impactModuleId) {
        await loadImpactForModule(impactModuleId);
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to remove dependency.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateProjectSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !projectId || !settingsName.trim()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await projectApi.updateProject(token, projectId, {
        name: settingsName.trim(),
        description: settingsDesc.trim(),
      });
      setProject(updated);
      setNotice('Project settings saved.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update project.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!token || !projectId || !project) return;
    if (!window.confirm(`Permanently delete "${project.name}"?`)) return;
    setBusy(true);
    try {
      await projectApi.deleteProject(token, projectId);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to delete project.');
      setBusy(false);
    }
  };

  const tabs: Array<{ id: WorkspaceTab; label: string; icon: typeof Network }> = [
    { id: 'editor', label: 'Graph Editor', icon: Network },
    { id: 'build-order', label: 'Build Order', icon: Layers },
    { id: 'cycles', label: 'Cycle Analysis', icon: ShieldAlert },
    { id: 'impact', label: 'Impact Analysis', icon: GitBranch },
    { id: 'critical-path', label: 'Critical Path', icon: Timer },
    { id: 'simulator', label: 'Build Simulator', icon: Play },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to dashboard
            </Link>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-semibold text-[var(--text-primary)] truncate">
                {project?.name ?? 'Loading project...'}
              </h1>
              {project?.isSample && (
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border border-brand-400/50 bg-brand-100 text-brand-900 dark:bg-brand-900/60 dark:text-brand-200">
                  Sample Data
                </span>
              )}
            </div>
          </div>

          {project && (
            <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-secondary)]">
              <span>{modules.length} modules</span>
              <span>·</span>
              <span>{dependencies.length} edges</span>
              {cycles?.hasCycles && (
                <span className="px-2 py-0.5 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 font-sans font-medium">
                  Cycles detected
                </span>
              )}
            </div>
          )}
        </div>

        <nav
          aria-label="Workspace views"
          className="flex items-center gap-1 overflow-x-auto border-b border-[var(--border-subtle)] pb-2"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-brand-600 text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {error && <StatusBanner variant="error" message={error} />}
        {notice && <StatusBanner variant="success" message={notice} />}

        {loadingGraph ? (
          <div className="surface-card rounded-lg p-8 text-sm text-[var(--text-secondary)]">
            Loading dependency graph...
          </div>
        ) : (
          <>
            {activeTab === 'editor' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[var(--text-secondary)]">Overlay highlight:</span>
                    {(
                      [
                        ['none', 'None'],
                        ['cycles', 'Cycles'],
                        ['critical-path', 'Critical Path'],
                        ['impact', 'Impact'],
                        ['simulation', 'Simulation'],
                      ] as const
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setHighlightMode(mode)}
                        className={`px-2.5 py-1 rounded border text-xs font-medium ${
                          highlightMode === mode
                            ? 'border-brand-600 bg-brand-100 text-brand-900 dark:bg-brand-900/60 dark:text-brand-100'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-8 xl:col-span-9">
                    <GraphEditorCanvas
                      modules={modules}
                      dependencies={dependencies}
                      selectedModuleId={selectedModuleId}
                      selectedEdgeId={selectedEdgeId}
                      highlightMode={highlightMode}
                      cycles={cycles}
                      impact={impact}
                      criticalPath={criticalPath}
                      simulationStates={simSnapshot.moduleStates}
                      onSelectModule={setSelectedModuleId}
                      onSelectEdge={setSelectedEdgeId}
                      onConnectModules={handleCreateDependency}
                      onMoveModule={handleMoveModule}
                      onLocalError={(msg) => setError(msg)}
                    />
                  </div>
                  <div className="lg:col-span-4 xl:col-span-3">
                    <ModuleInspectorPanel
                      modules={modules}
                      dependencies={dependencies}
                      selectedModule={selectedModule}
                      selectedEdge={selectedEdge}
                      busy={busy}
                      onCreateModule={handleCreateModule}
                      onUpdateModule={handleUpdateModule}
                      onDeleteModule={handleDeleteModule}
                      onCreateDependency={handleCreateDependency}
                      onDeleteDependency={handleDeleteDependency}
                      onInspectImpact={(moduleId) => {
                        void loadImpactForModule(moduleId);
                        setActiveTab('impact');
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'build-order' && (
              <BuildOrderPanel
                analysis={buildOrder}
                modules={modules}
                loading={loadingAnalysis}
              />
            )}

            {activeTab === 'cycles' && (
              <CycleAnalysisPanel
                cycles={cycles}
                modules={modules}
                loading={loadingAnalysis}
                onHighlightCyclesInEditor={() => {
                  setHighlightMode('cycles');
                  setActiveTab('editor');
                }}
              />
            )}

            {activeTab === 'impact' && (
              <ImpactAnalysisPanel
                modules={modules}
                selectedModuleId={impactModuleId}
                impact={impact}
                loading={loadingImpact}
                onSelectModule={(id) => void loadImpactForModule(id)}
                onHighlightImpactInEditor={() => {
                  setHighlightMode('impact');
                  setActiveTab('editor');
                }}
              />
            )}

            {activeTab === 'critical-path' && (
              <CriticalPathPanel
                criticalPath={criticalPath}
                modules={modules}
                loading={loadingAnalysis}
                onHighlightCriticalPathInEditor={() => {
                  setHighlightMode('critical-path');
                  setActiveTab('editor');
                }}
              />
            )}

            {activeTab === 'simulator' && (
              <BuildSimulatorPanel
                modules={modules}
                buildOrder={buildOrder}
                snapshot={simSnapshot}
                injectedFailureIds={injectedFailureIds}
                speedMs={simSpeedMs}
                history={simHistory}
                saving={savingSim}
                onToggleInjectedFailure={handleToggleInjectedFailure}
                onStart={handleStartSimulation}
                onPause={handlePauseSimulation}
                onResume={handleResumeSimulation}
                onStep={handleStepSimulation}
                onReset={handleResetSimulation}
                onChangeSpeed={setSimSpeedMs}
                onSaveRun={() => void handleSaveSimulationRun()}
                onViewInEditor={() => {
                  setHighlightMode('simulation');
                  setActiveTab('editor');
                }}
              />
            )}

            {activeTab === 'settings' && (
              <div className="max-w-xl space-y-6">
                <section className="surface-card rounded-lg p-5 space-y-4">
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    Project Settings
                  </h2>
                  <form onSubmit={handleUpdateProjectSettings} className="space-y-3">
                    <div className="space-y-1">
                      <label
                        htmlFor="settings-proj-name"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        Project name
                      </label>
                      <input
                        id="settings-proj-name"
                        type="text"
                        required
                        value={settingsName}
                        onChange={(e) => setSettingsName(e.target.value)}
                        className="w-full h-9 px-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="settings-proj-desc"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        Description
                      </label>
                      <textarea
                        id="settings-proj-desc"
                        rows={3}
                        value={settingsDesc}
                        onChange={(e) => setSettingsDesc(e.target.value)}
                        className="w-full p-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="h-9 px-4 rounded-md bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-60"
                    >
                      Save project settings
                    </button>
                  </form>
                </section>

                <section className="rounded-lg border border-red-300 dark:border-red-900 bg-red-50/40 dark:bg-red-950/20 p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-red-800 dark:text-red-300">
                    Delete Project
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Deleting this project permanently removes all its modules and dependencies.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleDeleteProject}
                    className="h-9 px-4 rounded-md bg-red-600 text-white text-xs font-medium hover:bg-red-700 disabled:opacity-60"
                  >
                    Delete project permanently
                  </button>
                </section>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
