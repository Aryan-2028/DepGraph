# Kahn's Topological Sorting Algorithm

## 1. Problem Being Solved
Compute a valid linear build order for modules in a directed dependency graph where every prerequisite `A` in edge `A -> B` builds before `B`, group independent modules into parallel execution batches, and detect cycles when no valid ordering exists.

## 2. Conceptual Explanation
A topological ordering of a Directed Acyclic Graph (DAG) is a linear ordering of vertices such that for every directed edge $u \to v$, $u$ precedes $v$. Kahn's algorithm repeatedly selects modules whose prerequisites have all been satisfied (`inDegree === 0`), executes them, and decrements the in-degrees of their dependents.

## 3. Why This Algorithm Is Appropriate
- Unlike DFS post-order topological sort, **Kahn's algorithm naturally exposes parallel execution waves (batches)**: every module reaching `inDegree === 0` in the same round can execute concurrently.
- It simultaneously detects cycles: if the queue empties before all $V$ modules are processed, the remaining modules are involved in or blocked by a cycle.
- It emits intuitive step-by-step scheduling explanations (`TopologicalStep[]`).

## 4. Step-by-Step Execution
1. Compute `inDegree[u]` for every module $u \in V$.
2. Place all modules with `inDegree === 0` into `currentWaveQueue` (Batch 0).
3. While `currentWaveQueue` is non-empty:
   - Process all modules in `currentWaveQueue` using an index pointer (`head++`).
   - Append each to `order` and to the current batch.
   - For each outgoing dependent `v`, decrement `inDegree[v]`. If `inDegree[v] === 0`, append `v` to `nextWaveQueue`.
   - Record a `TopologicalStep` explaining which modules were unlocked.
   - Advance `currentWaveQueue = nextWaveQueue`.
4. Compare `processed.size` with $|V|$. Unprocessed modules indicate `isValidDag = false`.

## 5. Example
Graph: `A -> B`, `A -> C`, `B -> D`, `C -> D`, `X -> Y`
- **Batch 1**: `A, X` (in-degree 0) $\rightarrow$ unlocks `B, C, Y`.
- **Batch 2**: `B, C, Y` $\rightarrow$ unlocks `D` (once both `B` and `C` complete).
- **Batch 3**: `D`.
- **Linear order**: `['A', 'X', 'B', 'C', 'Y', 'D']`.

## 6. Time Complexity
$O(V + E)$ — each node enters and exits a wave queue at most once, and each edge decrements an in-degree once.

## 7. Space Complexity
$O(V + E)$ — stores the in-degree map, queues, batch arrays, and step diagnostics.

## 8. Edge Cases
- **Empty graph**: Returns `isValidDag: true`, `order: []`, `batches: []`.
- **Single node**: Returns 1 batch containing that node.
- **Disconnected components**: Independent roots start together in Batch 1.
- **Multiple valid orders**: Any topological order respecting all edges is valid; wave-based FIFO ordering is deterministic.
- **Cyclic graph**: Stops after processing acyclic prefixes and reports `unprocessedModuleIds`.

## 9. Implementation Files
- `server/src/algorithms/sorting/TopologicalSort.ts` (`KahnsTopologicalSort`)
- `server/src/algorithms/analysis/BuildScheduler.ts` (`BuildScheduler`)
- `server/src/graph/BuildPlanner.ts` (`BuildPlanner`)
