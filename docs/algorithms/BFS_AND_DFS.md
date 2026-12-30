# Breadth-First Search (BFS) & Depth-First Search (DFS)

## 1. Problem Being Solved
Traverse a directed dependency graph from a given starting module along either outgoing edges (`dependents`) or incoming edges (`prerequisites`) to inspect reachability, hierarchy depth, and traversal order.

## 2. Conceptual Explanation
- **BFS** explores neighbors level by level using a First-In, First-Out (FIFO) queue. Every vertex at distance $d$ from the start is visited before any vertex at distance $d + 1$.
- **DFS** explores along each dependency branch as deeply as possible before backtracking to explore sibling branches.

## 3. Why These Algorithms Are Appropriate
- Graph traversal is foundational for reachability queries, downstream impact level calculation (BFS), and structural exploration (DFS).
- Both run in linear $O(V + E)$ time using adjacency lists (`Set<string>`).

## 4. Step-by-Step Execution
### BFS
1. Verify the starting module exists in the graph.
2. Mark `startModuleId` as visited at depth `0` and enqueue it.
3. Maintain a manual array queue with a `head` pointer (`head++` instead of `Array.shift()` so dequeue is $O(1)$).
4. Pop `currentId`, inspect all neighbors (`dependents` or `prerequisites`), and for each unvisited neighbor: mark visited, record `depth + 1` and `parent`, and push to the queue.

### DFS
1. Verify the starting module exists.
2. Recursively visit `moduleId`, marking it in `visited`, recording its depth and parent, and recursing into each unvisited neighbor.

## 5. Example
Given `A -> B`, `A -> C`, `B -> D`, `C -> E` starting at `A` (`dependents`):
- **BFS order**: `['A', 'B', 'C', 'D', 'E']` with depths `A:0, B:1, C:1, D:2, E:2`.
- **DFS order**: `['A', 'B', 'D', 'C', 'E']`.

## 6. Time Complexity
- **BFS**: $O(V + E)$ — each vertex is enqueued once and each directed edge is inspected once.
- **DFS**: $O(V + E)$ — each vertex is visited once and each edge is traversed once.

## 7. Space Complexity
- **BFS**: $O(V)$ for the `visited` set, `queue`, and depth/parent maps.
- **DFS**: $O(V)$ for the `visited` set and call stack in the worst case (a linear chain of length $V$).

## 8. Edge Cases
- **Single-node graph**: Returns `[startModuleId]` at depth `0`.
- **Unknown module ID**: Throws `ModuleNotFoundError`.
- **Cycles / Diamond DAGs**: `visited` set guarantees every reachable node is processed once without infinite loops.

## 9. Implementation Files
- `server/src/algorithms/traversal/BFS.ts` (`BreadthFirstTraversal`)
- `server/src/algorithms/traversal/DFS.ts` (`DepthFirstTraversal`)
