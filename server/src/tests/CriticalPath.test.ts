import { describe, expect, it } from 'vitest';
import { CriticalPathAnalyzer } from '../graph/CriticalPathAnalyzer.js';
import { CyclicGraphError } from '../models/GraphErrors.js';
import { buildGraph } from './testHelpers.js';

describe('CriticalPathAnalyzer', () => {
  const analyzer = new CriticalPathAnalyzer();

  it('selects longest weighted duration path rather than longest node-count path', () => {
    // Path 1 (4 nodes, duration 1+1+1+1 = 4): Start(1) -> N1(1) -> N2(1) -> End(1)
    // Path 2 (3 nodes, duration 1+10+1 = 12): Start(1) -> Heavy(10) -> End(1)
    const graph = buildGraph(
      [
        { id: 'Start', duration: 1 },
        { id: 'N1', duration: 1 },
        { id: 'N2', duration: 1 },
        { id: 'Heavy', duration: 10 },
        { id: 'End', duration: 1 },
      ],
      [
        ['Start', 'N1'],
        ['N1', 'N2'],
        ['N2', 'End'],
        ['Start', 'Heavy'],
        ['Heavy', 'End'],
      ]
    );

    const result = analyzer.analyze(graph);
    expect(result.isValidDag).toBe(true);
    expect(result.totalCriticalDuration).toBe(12);
    expect(result.earliestCompletionTime).toBe(12);
    expect(result.criticalPathModuleIds).toEqual(['Start', 'Heavy', 'End']);
    expect(result.criticalPathEdgeIds).toHaveLength(2);
    expect(new Set(result.criticalModuleIds)).toEqual(new Set(['Start', 'Heavy', 'End']));
    expect(new Set(result.nonCriticalModuleIds)).toEqual(new Set(['N1', 'N2']));
    expect(result.timings['N1'].slack).toBe(8);
    expect(result.timings['Heavy'].slack).toBe(0);
  });

  it('handles zero-duration modules, single-node graphs, and disconnected branches', () => {
    const empty = analyzer.analyze(buildGraph([]));
    expect(empty.isValidDag).toBe(true);
    expect(empty.totalCriticalDuration).toBe(0);
    expect(empty.criticalPathModuleIds).toEqual([]);

    const disconnected = buildGraph(
      [
        { id: 'Init', duration: 0 },
        { id: 'Fast', duration: 4 },
        { id: 'SlowA', duration: 3 },
        { id: 'SlowB', duration: 6 },
      ],
      [
        ['Init', 'Fast'],
        ['SlowA', 'SlowB'],
      ]
    );

    const result = analyzer.analyze(disconnected);
    expect(result.totalCriticalDuration).toBe(9);
    expect(result.criticalPathModuleIds).toEqual(['SlowA', 'SlowB']);
    expect(result.timings['Fast'].slack).toBe(5);
  });

  it('blocks critical path computation on cyclic graphs', () => {
    const cyclic = buildGraph(
      [
        { id: 'A', duration: 2 },
        { id: 'B', duration: 3 },
      ],
      [
        ['A', 'B'],
        ['B', 'A'],
      ]
    );

    const result = analyzer.analyze(cyclic);
    expect(result.isValidDag).toBe(false);
    expect(result.blockedReason).toBeTruthy();
    expect(() => analyzer.analyzeOrThrow(cyclic)).toThrow(CyclicGraphError);
  });
});
