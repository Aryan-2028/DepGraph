/**
 * Step-by-step explanation entry emitted during Kahn's topological sort.
 */
export interface TopologicalStep {
  batchIndex: number;
  readyModuleIds: string[];
  readyModuleNames: string[];
  unlockedModuleIds: string[];
  explanation: string;
}

/**
 * Result produced by Kahn's topological sorting algorithm.
 */
export interface TopologicalOrderResult {
  isValidDag: boolean;
  order: string[];
  batches: string[][];
  unprocessedModuleIds: string[];
  steps: TopologicalStep[];
  reasoning: string[];
}

/**
 * A single parallel execution wave in a build plan.
 */
export interface BuildBatch {
  batchIndex: number;
  moduleIds: string[];
  moduleNames: string[];
  /** Duration of the longest module in this batch under unlimited parallel execution. */
  estimatedBatchDuration: number;
}

/**
 * Complete build execution plan derived from topological sorting and cycle checks.
 */
export interface BuildPlanResult {
  canExecute: boolean;
  blockedReason: string | null;
  executionOrder: string[];
  batches: BuildBatch[];
  totalSequentialDuration: number;
  totalParallelDuration: number;
  reasoning: string[];
}

/**
 * Details of a single cyclic strongly connected component detected by Tarjan's SCC.
 */
export interface CycleComponent {
  componentIndex: number;
  moduleIds: string[];
  moduleNames: string[];
  edgeIds: string[];
  isSelfLoop: boolean;
  diagnostic: string;
}

/**
 * Complete circular dependency analysis output from Tarjan's SCC algorithm.
 */
export interface CycleDetectionResult {
  hasCycles: boolean;
  canExecuteBuild: boolean;
  cyclicComponents: CycleComponent[];
  cyclicNodeIds: string[];
  cyclicEdgeIds: string[];
  independentModuleIds: string[];
  allComponents: string[][];
  summary: string;
}

/**
 * Downstream impact analysis output from BFS/DFS traversal starting at a module.
 */
export interface ImpactAnalysisResult {
  sourceModuleId: string;
  sourceModuleName: string;
  directDependentIds: string[];
  indirectDependentIds: string[];
  allAffectedModuleIds: string[];
  affectedEdgeIds: string[];
  depthByModuleId: Record<string, number>;
  totalImpactedCount: number;
}

/**
 * Forward/backward pass timing metrics for one module in Critical Path Analysis.
 */
export interface ModuleScheduleTiming {
  moduleId: string;
  moduleName: string;
  duration: number;
  earliestStart: number;
  earliestFinish: number;
  latestStart: number;
  latestFinish: number;
  slack: number;
  isCritical: boolean;
}

/**
 * Weighted critical path analysis result on a DAG.
 * Assumes unlimited parallel execution capacity.
 */
export interface CriticalPathResult {
  isValidDag: boolean;
  blockedReason: string | null;
  criticalPathModuleIds: string[];
  criticalPathModuleNames: string[];
  criticalPathEdgeIds: string[];
  criticalModuleIds: string[];
  nonCriticalModuleIds: string[];
  totalCriticalDuration: number;
  earliestCompletionTime: number;
  assumptions: string[];
  timings: Record<string, ModuleScheduleTiming>;
}

/**
 * Combined topological sort + parallel batch build plan returned by GET /build-order.
 */
export interface BuildOrderAnalysisDTO {
  topologicalOrder: TopologicalOrderResult;
  buildPlan: BuildPlanResult;
}

