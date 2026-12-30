import { describe, expect, it } from 'vitest';
import { CycleDetector } from '../algorithms/cycle-detection/CycleDetector.js';
import type { IReadOnlyDependencyGraph } from '../interfaces/IGraph.js';
import { buildGraph, makeModule } from './testHelpers.js';

describe("Tarjan's CycleDetector", () => {
  const detector = new CycleDetector();

  it('reports no cycles for empty and single-node acyclic graphs', () => {
    expect(detector.detect(buildGraph([])).hasCycles).toBe(false);

    const single = detector.detect(buildGraph([{ id: 'A' }]));
    expect(single.hasCycles).toBe(false);
    expect(single.canExecuteBuild).toBe(true);
    expect(single.independentModuleIds).toEqual(['A']);
  });

  it('detects a single-node self-loop via IReadOnlyDependencyGraph contract', () => {
    const mod = makeModule('Self');
    const selfLoopGraph: IReadOnlyDependencyGraph = {
      projectId: 'test',
      getModule: (id) => (id === 'Self' ? mod : undefined),
      hasModule: (id) => id === 'Self',
      getAllModules: () => [mod],
      getModuleCount: () => 1,
      getEdgeCount: () => 1,
      getEdges: () => [
        {
          id: 'e1',
          projectId: 'test',
          sourceModuleId: 'Self',
          targetModuleId: 'Self',
          createdAt: new Date().toISOString(),
        },
      ],
      getDependents: () => new Set(['Self']),
      getPrerequisites: () => new Set(['Self']),
      getInDegree: () => 1,
      getOutDegree: () => 1,
      hasDependency: (u, v) => u === 'Self' && v === 'Self',
      getEdgeBetween: () => undefined,
    };

    const result = detector.detect(selfLoopGraph);
    expect(result.hasCycles).toBe(true);
    expect(result.canExecuteBuild).toBe(false);
    expect(result.cyclicComponents).toHaveLength(1);
    expect(result.cyclicComponents[0].isSelfLoop).toBe(true);
    expect(result.cyclicNodeIds).toEqual(['Self']);
  });

  it('detects multiple disjoint cycles and identifies independent modules', () => {
    // Cycle 1: A -> B -> A
    // Cycle 2: C -> D -> E -> C
    // Independent DAG branch: X -> Y
    const graph = buildGraph(
      [
        { id: 'A' },
        { id: 'B' },
        { id: 'C' },
        { id: 'D' },
        { id: 'E' },
        { id: 'X' },
        { id: 'Y' },
      ],
      [
        ['A', 'B'],
        ['B', 'A'],
        ['C', 'D'],
        ['D', 'E'],
        ['E', 'C'],
        ['X', 'Y'],
      ]
    );

    const result = detector.detect(graph);
    expect(result.hasCycles).toBe(true);
    expect(result.canExecuteBuild).toBe(false);
    expect(result.cyclicComponents).toHaveLength(2);
    expect(new Set(result.cyclicNodeIds)).toEqual(new Set(['A', 'B', 'C', 'D', 'E']));
    expect(new Set(result.independentModuleIds)).toEqual(new Set(['X', 'Y']));
    expect(result.cyclicEdgeIds).toHaveLength(5);
  });

  it('merges overlapping cycles into a single strongly connected component', () => {
    // Figure-8: A -> B -> C -> A and B -> D -> B
    const graph = buildGraph(
      [{ id: 'A' }, { id: 'B' }, { id: 'C' }, { id: 'D' }],
      [
        ['A', 'B'],
        ['B', 'C'],
        ['C', 'A'],
        ['B', 'D'],
        ['D', 'B'],
      ]
    );

    const result = detector.detect(graph);
    expect(result.hasCycles).toBe(true);
    expect(result.cyclicComponents).toHaveLength(1);
    expect(new Set(result.cyclicComponents[0].moduleIds)).toEqual(
      new Set(['A', 'B', 'C', 'D'])
    );
  });
});
