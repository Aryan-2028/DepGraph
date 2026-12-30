import type { CriticalPathResult } from '@depgraph/shared';
import { CriticalPathAlgorithm } from '../algorithms/analysis/CriticalPath.js';
import type { ICriticalPathAnalyzer, IReadOnlyDependencyGraph } from '../interfaces/IGraph.js';
import { CyclicGraphError } from '../models/GraphErrors.js';

/**
 * High-level analyzer for weighted critical path scheduling and float/slack calculation.
 */
export class CriticalPathAnalyzer implements ICriticalPathAnalyzer {
  private readonly algorithm: ICriticalPathAnalyzer;

  constructor(algorithm?: ICriticalPathAnalyzer) {
    this.algorithm = algorithm ?? new CriticalPathAlgorithm();
  }

  analyze(graph: IReadOnlyDependencyGraph): CriticalPathResult {
    return this.algorithm.analyze(graph);
  }

  analyzeOrThrow(graph: IReadOnlyDependencyGraph): CriticalPathResult {
    const result = this.algorithm.analyze(graph);
    if (!result.isValidDag) {
      throw new CyclicGraphError(result.blockedReason ?? undefined);
    }
    return result;
  }
}
