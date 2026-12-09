"""CS101 Reference Implementation: Dijkstra's Shortest Path Algorithm."""
import heapq
from typing import Dict, List, Tuple

Graph = Dict[str, List[Tuple[str, float]]]

def dijkstra(graph: Graph, source: str) -> Dict[str, float]:
    dist: Dict[str, float] = {node: float("inf") for node in graph}
    dist[source] = 0.0
    pq: List[Tuple[float, str]] = [(0.0, source)]

    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue
        for v, weight in graph[u]:
            if d + weight < dist[v]:
                dist[v] = d + weight
                heapq.heappush(pq, (dist[v], v))
    return dist

if __name__ == "__main__":
    campus = {"A": [("B", 4), ("C", 2)], "B": [("D", 5)], "C": [("B", 1), ("D", 8)], "D": []}
    print(dijkstra(campus, "A"))
