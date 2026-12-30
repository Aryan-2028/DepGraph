import type {
  IGraphTraversal,
  IReadOnlyDependencyGraph,
  TraversalDirection,
  TraversalResult,
} from '../../interfaces/IGraph.js';
import { ModuleNotFoundError } from '../../models/GraphErrors.js';

/**
 * Manual Breadth-First Search (BFS) traversal over a DependencyGraph.
 *
 * Uses an index pointer (`head`) over the queue array so dequeue is O(1)
 * instead of O(V) from Array.prototype.shift().
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V)
 */
export class BreadthFirstTraversal implements IGraphTraversal {
  traverse(
    graph: IReadOnlyDependencyGraph,
    startModuleId: string,
    direction: TraversalDirection = 'dependents'
  ): TraversalResult {
    if (!graph.hasModule(startModuleId)) {
      throw new ModuleNotFoundError(startModuleId);
    }

    const visited = new Set<string>([startModuleId]);
    const visitedOrder: string[] = [];
    const depthByModuleId: Record<string, number> = { [startModuleId]: 0 };
    const parentByModuleId: Record<string, string | null> = { [startModuleId]: null };

    const queue: string[] = [startModuleId];
    let head = 0;

    while (head < queue.length) {
      const currentId = queue[head++];
      visitedOrder.push(currentId);

      const neighbors =
        direction === 'dependents'
          ? graph.getDependents(currentId)
          : graph.getPrerequisites(currentId);

      const currentDepth = depthByModuleId[currentId];

      for (const neighborId of neighbors) {
        if (!visited.has(neighborId)) {
          visited.add(neighborId);
          depthByModuleId[neighborId] = currentDepth + 1;
          parentByModuleId[neighborId] = currentId;
          queue.push(neighborId);
        }
      }
    }

    return {
      startModuleId,
      direction,
      visitedOrder,
      depthByModuleId,
      parentByModuleId,
    };
  }
}
