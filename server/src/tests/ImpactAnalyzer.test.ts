import { describe, expect, it } from 'vitest';
import { ImpactAnalyzer } from '../algorithms/analysis/ImpactAnalyzer.js';
import { ModuleNotFoundError } from '../models/GraphErrors.js';
import { buildGraph } from './testHelpers.js';

describe('ImpactAnalyzer', () => {
  const analyzer = new ImpactAnalyzer();

  it('distinguishes direct and indirect downstream dependents in a diamond DAG', () => {
    // A -> B, A -> C, B -> D, C -> D, D -> E, Isolated X
    const graph = buildGraph(
      [{ id: 'A' }, { id: 'B' }, { id: 'C' }, { id: 'D' }, { id: 'E' }, { id: 'X' }],
      [
        ['A', 'B'],
        ['A', 'C'],
        ['B', 'D'],
        ['C', 'D'],
        ['D', 'E'],
      ]
    );

    const impact = analyzer.analyze(graph, 'A');
    expect(impact.directDependentIds).toEqual(['B', 'C']);
    expect(impact.indirectDependentIds).toEqual(['D', 'E']);
    expect(impact.allAffectedModuleIds).toEqual(['B', 'C', 'D', 'E']);
    expect(impact.totalImpactedCount).toBe(4);
    expect(impact.affectedEdgeIds).toHaveLength(5);
    expect(impact.depthByModuleId).toEqual({ B: 1, C: 1, D: 2, E: 3 });
  });

  it('returns zero impact for leaf and isolated nodes', () => {
    const graph = buildGraph([{ id: 'A' }, { id: 'B' }], [['A', 'B']]);
    const leafImpact = analyzer.analyze(graph, 'B');
    expect(leafImpact.directDependentIds).toEqual([]);
    expect(leafImpact.indirectDependentIds).toEqual([]);
    expect(leafImpact.totalImpactedCount).toBe(0);
    expect(leafImpact.affectedEdgeIds).toEqual([]);
  });

  it('throws ModuleNotFoundError when module does not exist', () => {
    const graph = buildGraph([{ id: 'A' }]);
    expect(() => analyzer.analyze(graph, 'Missing')).toThrow(ModuleNotFoundError);
  });
});
