# Weighted Critical Path Analysis (DAG Dynamic Programming)

## 1. Problem Being Solved
Find the longest weighted dependency path through an acyclic build graph based on estimated module build durations, compute earliest/latest execution windows and slack for every module, and determine the earliest possible build completion time.

## 2. Conceptual Explanation
Even if independent modules run concurrently, a build cannot finish faster than its longest weighted chain of dependent modules—the **Critical Path**. Any delay on a critical module (`slack === 0`) delays the entire build.

### Scheduling Model Assumptions
- **Unlimited parallel execution capacity**: Any number of ready modules can build simultaneously.
- **Duration-weighted, not hop-counted**: A 2-node path of total duration `12s` outweighs a 4-node path of total duration `4s`.

## 3. Why This Algorithm Is Appropriate
- General longest-path search on graphs with cycles is NP-hard, whereas on a **DAG**, topological ordering + dynamic programming solves longest weighted path and full schedule slack in linear $O(V + E)$ time.

## 4. Step-by-Step Execution
1. Run `KahnsTopologicalSort`. If `!isValidDag`, block critical path computation and report why.
2. **Forward Pass (Topological Order)**:
   - $ES(u) = \max_{p \in \text{prerequisites}(u)} EF(p)$ (or $0$ if no prerequisites).
   - $EF(u) = ES(u) + \text{duration}(u)$.
   - Record `predecessor[u]` for path reconstruction.
3. Let $T_{\text{total}} = \max_{u \in V} EF(u)$.
4. **Backward Pass (Reverse Topological Order)**:
   - $LF(u) = \min_{v \in \text{dependents}(u)} LS(v)$ (or $T_{\text{total}}$ if no dependents).
   - $LS(u) = LF(u) - \text{duration}(u)$.
   - $\text{slack}(u) = LS(u) - ES(u)$ (clamped to `0` within `1e-9` epsilon).
5. Modules with `slack === 0` are critical; modules with `slack > 0` are non-critical.
6. Trace backward from the sink achieving $EF = T_{\text{total}}$ via `predecessor` pointers to obtain `criticalPathModuleIds`.

## 5. Example
- `Start (1s) -> N1 (1s) -> N2 (1s) -> End (1s)` (4 nodes, `4s`)
- `Start (1s) -> Heavy (10s) -> End (1s)` (3 nodes, `12s`)
- **Critical path**: `Start -> Heavy -> End` (`12s`). `N1` and `N2` have `slack = 8s`.

## 6. Time Complexity
$O(V + E)$ — topological sort + single forward pass + single backward pass.

## 7. Space Complexity
$O(V + E)$ — timing maps, predecessor pointers, and topological order.

## 8. Edge Cases
- **Empty graph**: `totalCriticalDuration = 0`, empty path.
- **Zero-duration modules**: Handled cleanly (`ES` and `EF` remain equal; predecessor still tracked when prerequisites exist).
- **Disconnected components**: Global completion time is the maximum across all components.
- **Cyclic graph**: Blocked (`isValidDag: false` / `CyclicGraphError` in `analyzeOrThrow`).

## 9. Implementation Files
- `server/src/algorithms/analysis/CriticalPath.ts` (`CriticalPathAlgorithm`)
- `server/src/graph/CriticalPathAnalyzer.ts` (`CriticalPathAnalyzer`)
