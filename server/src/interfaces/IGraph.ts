import type {
  BuildPlanResult,
  CriticalPathResult,
  CycleDetectionResult,
  DependencyEdgeDTO,
  ImpactAnalysisResult,
  TopologicalOrderResult,
} from '@depgraph/shared';
import type { Module } from '../models/Module.js';

/**
 * Traversal direction relative to a starting module.
 * - 'dependents': follow outgoing edges (A -> B: modules that depend on A).
 * - 'prerequisites': follow incoming edges (B <- A: modules required before B).
 */
export type TraversalDirection = 'dependents' | 'prerequisites';

export interface TraversalResult {
  startModuleId: string;
  direction: TraversalDirection;
  visitedOrder: string[];
  depthByModuleId: Record<string, number>;
  parentByModuleId: Record<string, string | null>;
}

/**
 * Read-only contract for querying the dependency graph without exposing mutation methods.
 * Algorithms depend on this interface rather than mutating internal graph state.
 */
export interface IReadOnlyDependencyGraph {
  readonly projectId: string;
  getModule(moduleId: string): Module | undefined;
  hasModule(moduleId: string): boolean;
  getAllModules(): Module[];
  getModuleCount(): number;
  getEdgeCount(): number;
  getEdges(): DependencyEdgeDTO[];
  getDependents(moduleId: string): ReadonlySet<string>;
  getPrerequisites(moduleId: string): ReadonlySet<string>;
  getInDegree(moduleId: string): number;
  getOutDegree(moduleId: string): number;
  hasDependency(sourceModuleId: string, targetModuleId: string): boolean;
  getEdgeBetween(sourceModuleId: string, targetModuleId: string): DependencyEdgeDTO | undefined;
}

export interface IGraphTraversal {
  traverse(
    graph: IReadOnlyDependencyGraph,
    startModuleId: string,
    direction?: TraversalDirection
  ): TraversalResult;
}

export interface ITopologicalSorter {
  sort(graph: IReadOnlyDependencyGraph): TopologicalOrderResult;
}

export interface ICycleDetector {
  detect(graph: IReadOnlyDependencyGraph): CycleDetectionResult;
}

export interface IImpactAnalyzer {
  analyze(graph: IReadOnlyDependencyGraph, moduleId: string): ImpactAnalysisResult;
}

export interface ICriticalPathAnalyzer {
  analyze(graph: IReadOnlyDependencyGraph): CriticalPathResult;
}

export interface IBuildPlanner {
  createPlan(graph: IReadOnlyDependencyGraph): BuildPlanResult;
}
