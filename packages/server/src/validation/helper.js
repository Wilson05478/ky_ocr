import { get } from "../routes/pipelines";

function haveCommonAncester(e1, e2, edges) {
  const parents1 = getAllAncestorsDFS(e1, edges);
  const parents2 = getAllAncestorsDFS(e2, edges);

  for (const parent of parents1) {
    if (parents2.has(parent)) {
      return true;
    }
  }

  return false;
}

function getAllAncestorsDFS(nodeId, edges) {
  const ancestors = new Set();
  const stack = [nodeId]; // Start with the target node
  while (stack.length > 0) {
    const current = stack.pop(); // Remove last item
    // Find immediate parents of current node
    const parents = edges
      .filter((e) => e.target === current)
      .map((e) => e.source);
    // Add each parent to ancestors and stack
    for (const parent of parents) {
      if (!ancestors.has(parent)) {
        ancestors.add(parent);
        stack.push(parent); // ← Add to stack for next iteration
      }
    }
  }
  return ancestors;
}
