import type { CycleComponent, CycleDetectionResult } from '@depgraph/shared';
import type { ICycleDetector, IReadOnlyDependencyGraph } from '../../interfaces/IGraph.js';

/**
 * Manual implementation of Tarjan's Strongly Connected Components (SCC) algorithm
 * for circular dependency detection.
 *
 * A strongly connected component represents a circular dependency if:
 * - It contains 2 or more modules (|SCC| > 1), OR
 * - It contains 1 module with an explicit self-loop (u -> u).
 *
 * Isolated nodes without self-loops have |SCC| = 1 and are acyclic.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V)
 */
export class CycleDetector implements ICycleDetector {
  detect(graph: IReadOnlyDependencyGraph): CycleDetectionResult {
    const modules = graph.getAllModules();
    if (modules.length === 0) {
      return {
        hasCycles: false,
        canExecuteBuild: true,
        cyclicComponents: [],
        cyclicNodeIds: [],
        cyclicEdgeIds: [],
        independentModuleIds: [],
        allComponents: [],
        summary: 'No modules in the graph; no circular dependencies exist.',
      };
    }

    let currentIndex = 0;
    const indices = new Map<string, number>();
    const lowlink = new Map<string, number>();
    const onStack = new Set<string>();
    const stack: string[] = [];
    const allComponents: string[][] = [];

    const strongConnect = (moduleId: string): void => {
      indices.set(moduleId, currentIndex);
      lowlink.set(moduleId, currentIndex);
      currentIndex += 1;

      stack.push(moduleId);
      onStack.add(moduleId);

      for (const neighborId of graph.getDependents(moduleId)) {
        if (!indices.has(neighborId)) {
          strongConnect(neighborId);
          lowlink.set(
            moduleId,
            Math.min(lowlink.get(moduleId)!, lowlink.get(neighborId)!)
          );
        } else if (onStack.has(neighborId)) {
          lowlink.set(
            moduleId,
            Math.min(lowlink.get(moduleId)!, indices.get(neighborId)!)
          );
        }
      }

      // If moduleId is the root of an SCC, pop the component from the stack.
      if (lowlink.get(moduleId) === indices.get(moduleId)) {
        const component: string[] = [];
        while (stack.length > 0) {
          const poppedId = stack.pop()!;
          onStack.delete(poppedId);
          component.push(poppedId);
          if (poppedId === moduleId) {
            break;
          }
        }
        allComponents.push(component);
      }
    };

    for (const mod of modules) {
      if (!indices.has(mod.id)) {
        strongConnect(mod.id);
      }
    }

    const cyclicComponents: CycleComponent[] = [];
    const cyclicNodeSet = new Set<string>();
    const cyclicEdgeSet = new Set<string>();
    const allEdges = graph.getEdges();

    for (const component of allComponents) {
      const isSelfLoop =
        component.length === 1 && graph.hasDependency(component[0], component[0]);
      const isCyclic = component.length > 1 || isSelfLoop;

      if (!isCyclic) {
        continue;
      }

      const componentMemberSet = new Set(component);
      const componentEdgeIds: string[] = [];

      for (const edge of allEdges) {
        if (
          componentMemberSet.has(edge.sourceModuleId) &&
          componentMemberSet.has(edge.targetModuleId)
        ) {
          componentEdgeIds.push(edge.id);
          cyclicEdgeSet.add(edge.id);
        }
      }

      for (const id of component) {
        cyclicNodeSet.add(id);
      }

      // Reverse Tarjan pop order to align more naturally with forward dependency direction.
      const orderedIds = [...component].reverse();
      const orderedNames = orderedIds.map((id) => graph.getModule(id)?.name ?? id);
      const diagnostic = isSelfLoop
        ? `Self-dependency cycle on module "${orderedNames[0]}".`
        : `Circular dependency among ${orderedNames.length} modules: ${orderedNames.join(' <-> ')}.`;

      cyclicComponents.push({
        componentIndex: cyclicComponents.length,
        moduleIds: orderedIds,
        moduleNames: orderedNames,
        edgeIds: componentEdgeIds,
        isSelfLoop,
        diagnostic,
      });
    }

    const cyclicNodeIds = Array.from(cyclicNodeSet);
    const cyclicEdgeIds = Array.from(cyclicEdgeSet);
    const independentModuleIds = modules
      .filter((mod) => !cyclicNodeSet.has(mod.id))
      .map((mod) => mod.id);

    const hasCycles = cyclicComponents.length > 0;
    const summary = hasCycles
      ? `Detected ${cyclicComponents.length} circular dependency group(s) involving ${cyclicNodeIds.length} module(s). Build execution is blocked until cycles are resolved.`
      : `All ${modules.length} module(s) are acyclic; build execution is permitted.`;

    return {
      hasCycles,
      canExecuteBuild: !hasCycles,
      cyclicComponents,
      cyclicNodeIds,
      cyclicEdgeIds,
      independentModuleIds,
      allComponents,
      summary,
    };
  }
}
