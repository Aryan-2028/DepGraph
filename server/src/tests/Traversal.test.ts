import { describe, expect, it } from 'vitest';
import { BreadthFirstTraversal } from '../algorithms/traversal/BFS.js';
import { DepthFirstTraversal } from '../algorithms/traversal/DFS.js';
import { ModuleNotFoundError } from '../models/GraphErrors.js';
import { buildGraph } from './testHelpers.js';

describe('BFS and DFS Traversals', () => {
  const bfs = new BreadthFirstTraversal();
  const dfs = new DepthFirstTraversal();

  it('traverses level-by-level in BFS and branch-first in DFS', () => {
    // A -> B, A -> C, B -> D, C -> E
    const graph = buildGraph(
      [{ id: 'A' }, { id: 'B' }, { id: 'C' }, { id: 'D' }, { id: 'E' }],
      [
        ['A', 'B'],
        ['A', 'C'],
        ['B', 'D'],
        ['C', 'E'],
      ]
    );

    const bfsResult = bfs.traverse(graph, 'A', 'dependents');
    expect(bfsResult.visitedOrder).toEqual(['A', 'B', 'C', 'D', 'E']);
    expect(bfsResult.depthByModuleId).toEqual({
      A: 0,
      B: 1,
      C: 1,
      D: 2,
      E: 2,
    });

    const dfsResult = dfs.traverse(graph, 'A', 'dependents');
    expect(dfsResult.visitedOrder).toEqual(['A', 'B', 'D', 'C', 'E']);
  });

  it('supports upstream prerequisite traversal', () => {
    const graph = buildGraph(
      [{ id: 'A' }, { id: 'B' }, { id: 'C' }],
      [
        ['A', 'B'],
        ['B', 'C'],
      ]
    );

    const result = bfs.traverse(graph, 'C', 'prerequisites');
    expect(result.visitedOrder).toEqual(['C', 'B', 'A']);
    expect(result.depthByModuleId).toEqual({ C: 0, B: 1, A: 2 });
  });

  it('handles single-node graphs and throws for unknown start module', () => {
    const graph = buildGraph([{ id: 'Solo' }]);
    expect(bfs.traverse(graph, 'Solo').visitedOrder).toEqual(['Solo']);
    expect(dfs.traverse(graph, 'Solo').visitedOrder).toEqual(['Solo']);
    expect(() => bfs.traverse(graph, 'Missing')).toThrow(ModuleNotFoundError);
    expect(() => dfs.traverse(graph, 'Missing')).toThrow(ModuleNotFoundError);
  });
});
