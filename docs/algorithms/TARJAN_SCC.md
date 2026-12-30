# Tarjan's Strongly Connected Components (Cycle Detection)

## 1. Problem Being Solved
Identify all circular dependency groups in a directed dependency graph, isolate cyclic modules and cyclic edges, identify independent modules outside cycles, and block build execution whenever unresolved cycles exist.

## 2. Conceptual Explanation
A Strongly Connected Component (SCC) is a maximal subgraph in which every vertex is reachable from every other vertex. In a dependency graph, any SCC with more than one node (or a single node with a self-loop) represents a circular dependency where no module in the group can ever have all its prerequisites built first.

## 3. Why This Algorithm Is Appropriate
- Tarjan's algorithm finds all SCCs in a **single DFS pass** in $O(V + E)$ time (unlike Kosaraju's algorithm, which requires two passes and building a transposed graph).
- It directly surfaces exact cyclic clusters (e.g., merging figure-8 overlapping cycles into one strongly connected group) rather than merely returning a boolean `hasCycle`.

## 4. Step-by-Step Execution
1. Maintain `currentIndex`, `indices` (discovery time), `lowlink` (lowest reachable discovery index via back-edges to stack nodes), `onStack`, and an explicit `stack`.
2. For each unvisited module `u`, run `strongConnect(u)`:
   - Set `indices[u] = lowlink[u] = currentIndex++`, push `u` onto `stack`, mark `onStack.add(u)`.
   - For each dependent `v` of `u`:
     - If `v` is unvisited: recurse `strongConnect(v)`, then `lowlink[u] = min(lowlink[u], lowlink[v])`.
     - Else if `v` is in `onStack`: `lowlink[u] = min(lowlink[u], indices[v])`.
   - If `lowlink[u] === indices[u]`, `u` is the root of an SCC: pop nodes from `stack` until `u` is popped.
3. Classify each popped SCC:
   - Cyclic if `scc.length > 1` or (`scc.length === 1` and `u -> u` exists).
   - Collect edges whose endpoints both belong to that cyclic SCC.
   - Modules not in any cyclic node set are reported as `independentModuleIds`.

## 5. Example
Graph: `A -> B -> A`, `C -> D -> E -> C`, and `X -> Y`.
- **Cyclic SCC 1**: `[A, B]` (edges `A -> B`, `B -> A`).
- **Cyclic SCC 2**: `[C, D, E]` (edges `C -> D`, `D -> E`, `E -> C`).
- **Independent modules**: `['X', 'Y']`.
- `canExecuteBuild = false`.

## 6. Time Complexity
$O(V + E)$ — single DFS traversal across all vertices and edges.

## 7. Space Complexity
$O(V)$ — for `indices`, `lowlink`, `onStack`, `stack`, and recursion depth.

## 8. Edge Cases
- **Empty graph / Single isolated node**: No cycles (`canExecuteBuild: true`).
- **Single node with self-loop**: Detected as cyclic (`isSelfLoop: true`), though `DependencyGraph` rejects self-loops during editing.
- **Multiple disjoint cycles**: Reported as separate `CycleComponent` entries.
- **Overlapping figure-8 cycles**: Merged into a single SCC.

## 9. Implementation Files
- `server/src/algorithms/cycle-detection/CycleDetector.ts` (`CycleDetector`)
