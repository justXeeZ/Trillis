// CS101 Reference Implementation: Breadth-First Search (Unweighted Shortest Path)
export function bfsShortestPath(adjList, start, target) {
  const visited = new Set([start]);
  const parent = new Map([[start, null]]);
  const queue = [start];

  while (queue.length > 0) {
    const u = queue.shift();
    if (u === target) {
      const path = [];
      for (let cur = target; cur !== null; cur = parent.get(cur)) path.push(cur);
      return path.reverse();
    }
    for (const v of adjList[u] || []) {
      if (!visited.has(v)) {
        visited.add(v);
        parent.set(v, u);
        queue.push(v);
      }
    }
  }
  return [];
}
