# Downstream Impact Analysis

## 1. Problem Being Solved
When a module is modified or fails during a build, determine which modules are **directly** impacted (1 hop away) and which are **indirectly** impacted (2+ hops away), along with all affected dependency edges.

## 2. Conceptual Explanation
In `A -> B`, `B` directly depends on `A`. If `B -> C`, `C` indirectly depends on `A`. Running Breadth-First Search (BFS) from `A` along outgoing `dependents` edges computes the shortest hop distance `depth` from `A` to every reachable downstream module.

## 3. Why This Algorithm Is Appropriate
- BFS guarantees shortest-path hop distances from the failed/changed source module.
- Distance `depth === 1` cleanly defines **direct dependents**, while `depth >= 2` cleanly defines **indirect dependents**—even in diamond DAGs where a node has multiple paths from the source.

## 4. Step-by-Step Execution
1. Verify `moduleId` exists in the graph.
2. Run `BreadthFirstTraversal.traverse(graph, moduleId, 'dependents')`.
3. Exclude `moduleId` itself (depth `0`).
4. Partition remaining visited nodes:
   - `depth === 1` $\rightarrow$ `directDependentIds`
   - `depth >= 2` $\rightarrow$ `indirectDependentIds`
5. Collect all edges `(u -> v)` inside the impacted subgraph `{moduleId} U allAffectedModuleIds` where `v !== moduleId`.

## 5. Example
Graph: `A -> B`, `A -> C`, `B -> D`, `C -> D`, `D -> E`.
Selecting `A`:
- **Direct dependents**: `['B', 'C']` (depth 1)
- **Indirect dependents**: `['D', 'E']` (depths 2 and 3)
- **Total impacted**: `4`

## 6. Time Complexity
$O(V + E)$ — BFS traversal plus one pass over edges to collect affected edges.

## 7. Space Complexity
$O(V)$ — visited set, BFS queue, and depth map.

## 8. Edge Cases
- **Leaf / Isolated module**: Returns `totalImpactedCount: 0` and empty arrays.
- **Diamond DAG**: `D` is counted once (at shortest distance 2) rather than duplicated.
- **Missing module ID**: Throws `ModuleNotFoundError`.

## 9. Implementation Files
- `server/src/algorithms/analysis/ImpactAnalyzer.ts` (`ImpactAnalyzer`)
- `server/src/graph/GraphAnalyzer.ts` (`GraphAnalyzer`)
