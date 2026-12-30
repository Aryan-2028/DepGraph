import type { CycleDetectionResult, ImpactAnalysisResult } from '@depgraph/shared';
import { ImpactAnalyzer } from '../algorithms/analysis/ImpactAnalyzer.js';
import { CycleDetector } from '../algorithms/cycle-detection/CycleDetector.js';
import { BreadthFirstTraversal } from '../algorithms/traversal/BFS.js';
import { DepthFirstTraversal } from '../algorithms/traversal/DFS.js';
import type {
  ICycleDetector,
  IGraphTraversal,
  IImpactAnalyzer,
  IReadOnlyDependencyGraph,
  TraversalDirection,
  TraversalResult,
} from '../interfaces/IGraph.js';

/**
 * Coordinates structural graph queries, reusable BFS/DFS traversals,
 * cycle diagnostics, and downstream impact analysis via composition.
 */
export class GraphAnalyzer {
  private readonly bfsTraversal: IGraphTraversal;
  private readonly dfsTraversal: IGraphTraversal;
  private readonly cycleDetector: ICycleDetector;
  private readonly impactAnalyzer: IImpactAnalyzer;

  constructor(deps?: {
    bfsTraversal?: IGraphTraversal;
    dfsTraversal?: IGraphTraversal;
    cycleDetector?: ICycleDetector;
    impactAnalyzer?: IImpactAnalyzer;
  }) {
    this.bfsTraversal = deps?.bfsTraversal ?? new BreadthFirstTraversal();
    this.dfsTraversal = deps?.dfsTraversal ?? new DepthFirstTraversal();
    this.cycleDetector = deps?.cycleDetector ?? new CycleDetector();
    this.impactAnalyzer = deps?.impactAnalyzer ?? new ImpactAnalyzer();
  }

  traverseBfs(
    graph: IReadOnlyDependencyGraph,
    startModuleId: string,
    direction: TraversalDirection = 'dependents'
  ): TraversalResult {
    return this.bfsTraversal.traverse(graph, startModuleId, direction);
  }

  traverseDfs(
    graph: IReadOnlyDependencyGraph,
    startModuleId: string,
    direction: TraversalDirection = 'dependents'
  ): TraversalResult {
    return this.dfsTraversal.traverse(graph, startModuleId, direction);
  }

  detectCycles(graph: IReadOnlyDependencyGraph): CycleDetectionResult {
    return this.cycleDetector.detect(graph);
  }

  analyzeImpact(graph: IReadOnlyDependencyGraph, moduleId: string): ImpactAnalysisResult {
    return this.impactAnalyzer.analyze(graph, moduleId);
  }
}
