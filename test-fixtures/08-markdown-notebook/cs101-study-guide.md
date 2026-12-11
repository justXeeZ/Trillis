# CS101: Midterm Study Guide — Algorithms & Data Structures

> **Exam Note:** You may bring one double-sided handwritten reference sheet. Focus on proving loop invariants and solving recurrences cleanly.

## 1. Asymptotic Complexity & Master Theorem

For a divide-and-conquer recurrence of the form:

$$T(n) = aT\left(\frac{n}{b}\right) + f(n), \quad a \ge 1, \ b > 1$$

Merge Sort satisfies $T(n) = 2T(n/2) + \Theta(n)$, which falls into Case 2 ($c_{\text{crit}} = \log_2 2 = 1$) and yields $T(n) = \Theta(n \log n)$.

### Complexity Quick-Reference Table

| Algorithm / Structure | Best Case | Average Case | Worst Case | Auxiliary Space |
| :--- | :---: | :---: | :---: | :---: |
| Binary Search | $O(1)$ | $O(\log n)$ | $O(\log n)$ | $O(1)$ |
| Merge Sort | $O(n \log n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ |
| Quicksort (random pivot) | $O(n \log n)$ | $O(n \log n)$ | $O(n^2)$ | $O(\log n)$ |
| Hash Table Lookup | $O(1)$ | $O(1)$ | $O(n)$ | $O(n)$ |
| Dijkstra (Binary Heap) | $O((V+E)\log V)$ | $O((V+E)\log V)$ | $O((V+E)\log V)$ | $O(V)$ |

## 2. Reference Implementations

### Python — Iterative Binary Search

```python
def binary_search(arr: list[int], target: int) -> int:
    lo, hi = 0, len(arr) - 1
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
```

### JavaScript — Breadth-First Search (BFS)

```javascript
export function bfsShortestHops(graph, start, goal) {
  const visited = new Set([start]);
  const queue = [[start, 0]];
  while (queue.length > 0) {
    const [node, dist] = queue.shift();
    if (node === goal) return dist;
    for (const neighbor of graph[node] ?? []) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push([neighbor, dist + 1]);
      }
    }
  }
  return -1;
}
```

## 3. Exam Preparation Checklist

- [x] Review Big-$O$, Big-$\Omega$, and Big-$\Theta$ formal definitions
- [x] Trace AVL single (LL/RR) and double (LR/RL) rotations by hand
- [ ] Complete Practice Midterm Problem 4 (Dijkstra with priority queue updates)
- [ ] Verify edge cases for empty trees and disconnected graphs

## 4. Sanitization Verification Probe

The harmless inline script tag below should be stripped or escaped by the Markdown renderer without executing:

<script>window.__cs101_md_xss_probe = "SHOULD_NOT_EXECUTE";</script>

*If the viewer renders cleanly and `window.__cs101_md_xss_probe` remains `undefined`, HTML sanitization is working as expected.*
