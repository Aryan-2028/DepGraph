import { describe, expect, it } from 'vitest';
import { KahnsTopologicalSort } from '../algorithms/sorting/TopologicalSort.js';
import { BuildPlanner } from '../graph/BuildPlanner.js';
import { CyclicGraphError } from '../models/GraphErrors.js';
import { buildGraph } from './testHelpers.js';

describe("Kahn's Topological Sort and BuildPlanner", () => {
  const topo = new KahnsTopologicalSort();
  const planner = new BuildPlanner();

  it('handles an empty graph', () => {
    const graph = buildGraph([]);
    const result = topo.sort(graph);

    expect(result.isValidDag).toBe(true);
    expect(result.order).toEqual([]);
    expect(result.batches).toEqual([]);
    expect(result.unprocessedModuleIds).toEqual([]);
  });

  it('handles a single-node graph', () => {
    const graph = buildGraph([{ id: 'core', duration: 3 }]);
    const plan = planner.createPlan(graph);

    expect(plan.canExecute).toBe(true);
    expect(plan.executionOrder).toEqual(['core']);
    expect(plan.batches).toHaveLength(1);
    expect(plan.batches[0].moduleIds).toEqual(['core']);
    expect(plan.totalSequentialDuration).toBe(3);
    expect(plan.totalParallelDuration).toBe(3);
  });

  it('orders linear dependency chains sequentially across batches', () => {
    const graph = buildGraph(
      [
        { id: 'A', duration: 2 },
        { id: 'B', duration: 5 },
        { id: 'C', duration: 3 },
      ],
      [
        ['A', 'B'],
        ['B', 'C'],
      ]
    );

    const plan = planner.createPlan(graph);
    expect(plan.canExecute).toBe(true);
    expect(plan.executionOrder).toEqual(['A', 'B', 'C']);
    expect(plan.batches.map((b) => b.moduleIds)).toEqual([['A'], ['B'], ['C']]);
    expect(plan.totalParallelDuration).toBe(10);
  });

  it('groups independent branches into parallel batches and respects every edge', () => {
    // Disconnected + diamond DAG:
    // Component 1: A -> B, A -> C, B -> D, C -> D
    // Component 2: X -> Y
    const graph = buildGraph(
      [
        { id: 'A', duration: 2 },
        { id: 'B', duration: 6 },
        { id: 'C', duration: 3 },
        { id: 'D', duration: 4 },
        { id: 'X', duration: 5 },
        { id: 'Y', duration: 1 },
      ],
      [
        ['A', 'B'],
        ['A', 'C'],
        ['B', 'D'],
        ['C', 'D'],
        ['X', 'Y'],
      ]
    );

    const result = topo.sort(graph);
    expect(result.isValidDag).toBe(true);
    expect(result.order).toHaveLength(6);
    expect(result.batches).toEqual([
      ['A', 'X'],
      ['B', 'C', 'Y'],
      ['D'],
    ]);

    // Verify topological order invariant: every prerequisite appears before its dependent
    const indexMap = new Map(result.order.map((id, idx) => [id, idx]));
    for (const edge of graph.getEdges()) {
      expect(indexMap.get(edge.sourceModuleId)!).toBeLessThan(
        indexMap.get(edge.targetModuleId)!
      );
    }

    const plan = planner.createPlan(graph);
    expect(plan.totalSequentialDuration).toBe(21);
    // Batch 0 max(2, 5)=5, Batch 1 max(6, 3, 1)=6, Batch 2 max(4)=4 => 15
    expect(plan.totalParallelDuration).toBe(15);
  });

  it('detects cycles when unprocessed nodes remain and blocks execution in BuildPlanner', () => {
    // Root -> CycleA <-> CycleB -> Leaf
    const graph = buildGraph(
      [{ id: 'Root' }, { id: 'CycleA' }, { id: 'CycleB' }, { id: 'Leaf' }],
      [
        ['Root', 'CycleA'],
        ['CycleA', 'CycleB'],
        ['CycleB', 'CycleA'],
        ['CycleB', 'Leaf'],
      ]
    );

    const result = topo.sort(graph);
    expect(result.isValidDag).toBe(false);
    expect(result.order).toEqual(['Root']);
    expect(result.unprocessedModuleIds).toEqual(['CycleA', 'CycleB', 'Leaf']);

    expect(planner.isExecutionReady(graph)).toBe(false);
    expect(planner.createPlan(graph).canExecute).toBe(false);
    expect(() => planner.createPlanOrThrow(graph)).toThrow(CyclicGraphError);
  });
});
