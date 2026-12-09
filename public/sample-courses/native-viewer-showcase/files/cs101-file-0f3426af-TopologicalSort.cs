using System;
using System.Collections.Generic;

namespace CS101.Graphs
{
    public static class TopologicalSort
    {
        public static List<string> KahnSort(Dictionary<string, List<string>> graph)
        {
            var inDegree = new Dictionary<string, int>();
            foreach (var u in graph.Keys) inDegree[u] = 0;
            foreach (var edges in graph.Values)
                foreach (var v in edges)
                    inDegree[v] = inDegree.GetValueOrDefault(v) + 1;

            var queue = new Queue<string>();
            foreach (var kv in inDegree)
                if (kv.Value == 0) queue.Enqueue(kv.Key);

            var order = new List<string>();
            while (queue.Count > 0)
            {
                var u = queue.Dequeue();
                order.Add(u);
                foreach (var v in graph[u])
                    if (--inDegree[v] == 0) queue.Enqueue(v);
            }
            return order;
        }
    }
}
