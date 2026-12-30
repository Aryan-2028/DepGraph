import { useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type NodeMouseHandler,
  type OnNodeDrag,
} from '@xyflow/react';
import { Maximize2 } from 'lucide-react';
import type {
  CriticalPathResult,
  CycleDetectionResult,
  DependencyEdgeDTO,
  ImpactAnalysisResult,
  ModuleDTO,
  ModuleStatus,
  NodePosition,
} from '../../types';
import { ModuleNode, type ModuleFlowNode, type ModuleHighlightState } from './ModuleNode';

export type GraphHighlightMode =
  | 'none'
  | 'cycles'
  | 'impact'
  | 'critical-path'
  | 'simulation';

interface GraphEditorCanvasProps {
  modules: ModuleDTO[];
  dependencies: DependencyEdgeDTO[];
  selectedModuleId: string | null;
  selectedEdgeId: string | null;
  highlightMode: GraphHighlightMode;
  cycles: CycleDetectionResult | null;
  impact: ImpactAnalysisResult | null;
  criticalPath: CriticalPathResult | null;
  simulationStates?: Record<string, ModuleStatus>;
  onSelectModule: (moduleId: string | null) => void;
  onSelectEdge: (edgeId: string | null) => void;
  onConnectModules: (sourceModuleId: string, targetModuleId: string) => Promise<void>;
  onMoveModule: (moduleId: string, position: NodePosition) => Promise<void>;
  onLocalError: (message: string) => void;
}

const nodeTypes = {
  moduleNode: ModuleNode,
};

function InnerGraphCanvas({
  modules,
  dependencies,
  selectedModuleId,
  selectedEdgeId,
  highlightMode,
  cycles,
  impact,
  criticalPath,
  simulationStates,
  onSelectModule,
  onSelectEdge,
  onConnectModules,
  onMoveModule,
  onLocalError,
}: GraphEditorCanvasProps) {
  const { fitView } = useReactFlow();
  const [nodes, setNodes, onNodesChange] = useNodesState<ModuleFlowNode>([]);
  const [hasFittedInitially, setHasFittedInitially] = useState(false);

  const degrees = useMemo(() => {
    const inDeg = new Map<string, number>();
    const outDeg = new Map<string, number>();
    for (const m of modules) {
      inDeg.set(m.id, 0);
      outDeg.set(m.id, 0);
    }
    for (const dep of dependencies) {
      outDeg.set(dep.sourceModuleId, (outDeg.get(dep.sourceModuleId) ?? 0) + 1);
      inDeg.set(dep.targetModuleId, (inDeg.get(dep.targetModuleId) ?? 0) + 1);
    }
    return { inDeg, outDeg };
  }, [modules, dependencies]);

  const highlightSets = useMemo(() => {
    const cyclicNodes = new Set(cycles?.cyclicNodeIds ?? []);
    const cyclicEdges = new Set(cycles?.cyclicEdgeIds ?? []);
    const criticalNodes = new Set(criticalPath?.criticalPathModuleIds ?? []);
    const criticalEdges = new Set(criticalPath?.criticalPathEdgeIds ?? []);
    const directImpact = new Set(impact?.directDependentIds ?? []);
    const indirectImpact = new Set(impact?.indirectDependentIds ?? []);
    const impactEdges = new Set(impact?.affectedEdgeIds ?? []);

    return {
      cyclicNodes,
      cyclicEdges,
      criticalNodes,
      criticalEdges,
      directImpact,
      indirectImpact,
      impactEdges,
    };
  }, [cycles, criticalPath, impact]);

  useEffect(() => {
    const flowNodes: ModuleFlowNode[] = modules.map((mod) => {
      let highlight: ModuleHighlightState = 'default';

      if (highlightMode === 'cycles') {
        if (highlightSets.cyclicNodes.has(mod.id)) {
          highlight = 'cyclic';
        }
      } else if (highlightMode === 'simulation' && simulationStates) {
        const simState = simulationStates[mod.id] ?? 'pending';
        highlight = `sim-${simState}` as ModuleHighlightState;
      } else if (highlightMode === 'critical-path' && criticalPath?.isValidDag) {
        highlight = highlightSets.criticalNodes.has(mod.id) ? 'critical' : 'non-critical';
      } else if (highlightMode === 'impact' && impact) {
        if (mod.id === impact.sourceModuleId) {
          highlight = 'impact-source';
        } else if (highlightSets.directImpact.has(mod.id)) {
          highlight = 'impact-direct';
        } else if (highlightSets.indirectImpact.has(mod.id)) {
          highlight = 'impact-indirect';
        }
      } else if (mod.id === selectedModuleId) {
        highlight = 'selected';
      }

      return {
        id: mod.id,
        type: 'moduleNode',
        position: mod.position,
        selected: mod.id === selectedModuleId,
        data: {
          module: mod,
          highlight,
          simulationStatus:
            highlightMode === 'simulation' && simulationStates
              ? (simulationStates[mod.id] ?? 'pending')
              : undefined,
          inDegree: degrees.inDeg.get(mod.id) ?? 0,
          outDegree: degrees.outDeg.get(mod.id) ?? 0,
        },
      };
    });

    setNodes(flowNodes);
  }, [
    modules,
    degrees,
    selectedModuleId,
    highlightMode,
    highlightSets,
    criticalPath,
    impact,
    simulationStates,
    setNodes,
  ]);

  useEffect(() => {
    if (!hasFittedInitially && modules.length > 0) {
      const timer = window.setTimeout(() => {
        fitView({ padding: 0.2, duration: 200 });
        setHasFittedInitially(true);
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [hasFittedInitially, modules.length, fitView]);

  const edges: Edge[] = useMemo(() => {
    return dependencies.map((dep) => {
      const isSelected = dep.id === selectedEdgeId;
      let stroke = '#2f9b64';
      let strokeWidth = isSelected ? 2.5 : 1.75;

      if (highlightMode === 'cycles' && highlightSets.cyclicEdges.has(dep.id)) {
        stroke = '#dc2626';
        strokeWidth = 2.5;
      } else if (highlightMode === 'simulation' && simulationStates) {
        const srcState = simulationStates[dep.sourceModuleId];
        const dstState = simulationStates[dep.targetModuleId];
        if (srcState === 'failed' || dstState === 'blocked') {
          stroke = '#dc2626';
          strokeWidth = 2.25;
        } else if (srcState === 'success' && (dstState === 'building' || dstState === 'success')) {
          stroke = '#16a34a';
          strokeWidth = 2.25;
        }
      } else if (highlightMode === 'critical-path' && highlightSets.criticalEdges.has(dep.id)) {
        stroke = '#16a34a';
        strokeWidth = 2.75;
      } else if (highlightMode === 'impact' && highlightSets.impactEdges.has(dep.id)) {
        stroke = '#d97706';
        strokeWidth = 2.5;
      } else if (isSelected) {
        stroke = '#15803d';
      }

      return {
        id: dep.id,
        source: dep.sourceModuleId,
        target: dep.targetModuleId,
        selected: isSelected,
        type: 'smoothstep',
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: stroke,
        },
        style: {
          stroke,
          strokeWidth,
        },
      };
    });
  }, [dependencies, selectedEdgeId, highlightMode, highlightSets, simulationStates]);

  const handleConnect = (connection: Connection) => {
    const { source, target } = connection;
    if (!source || !target) return;

    if (source === target) {
      onLocalError('Self-dependencies are not allowed.');
      return;
    }

    const exists = dependencies.some(
      (d) => d.sourceModuleId === source && d.targetModuleId === target
    );
    if (exists) {
      onLocalError('That dependency edge already exists.');
      return;
    }

    void onConnectModules(source, target);
  };

  const handleNodeClick: NodeMouseHandler<ModuleFlowNode> = (_event, node) => {
    onSelectEdge(null);
    onSelectModule(node.id);
  };

  const handleNodeDragStop: OnNodeDrag<ModuleFlowNode> = (_event, node) => {
    void onMoveModule(node.id, {
      x: Math.round(node.position.x),
      y: Math.round(node.position.y),
    });
  };

  return (
    <div className="relative h-[520px] lg:h-[620px] w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] overflow-hidden">
      <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 pointer-events-none">
        <div className="pointer-events-auto px-2.5 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)]">
          Edge direction: <span className="font-mono text-[var(--text-primary)]">A → B</span>{' '}
          (prerequisite → dependent)
        </div>
        <button
          type="button"
          onClick={() => fitView({ padding: 0.2, duration: 200 })}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          Fit graph
        </button>
      </div>

      {modules.length === 0 ? (
        <div className="h-full flex items-center justify-center p-6 text-center">
          <div className="max-w-sm space-y-1.5">
            <div className="text-sm font-medium text-[var(--text-primary)]">
              No modules in this project yet
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Use the Add Module form on the right to create your first module, then drag from a
              module&apos;s right handle to another module&apos;s left handle to connect
              dependencies.
            </p>
          </div>
        </div>
      ) : (
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onConnect={handleConnect}
          onNodeClick={handleNodeClick}
          onNodeDragStop={handleNodeDragStop}
          onEdgeClick={(_e, edge) => {
            onSelectModule(null);
            onSelectEdge(edge.id);
          }}
          onPaneClick={() => {
            onSelectModule(null);
            onSelectEdge(null);
          }}
          deleteKeyCode={null}
          fitView
        >
          <Background gap={20} size={1} />
          <Controls />
          <MiniMap pannable zoomable />
        </ReactFlow>
      )}
    </div>
  );
}

export function GraphEditorCanvas(props: GraphEditorCanvasProps) {
  return (
    <ReactFlowProvider>
      <InnerGraphCanvas {...props} />
    </ReactFlowProvider>
  );
}
