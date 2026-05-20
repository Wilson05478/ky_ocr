import { nodeTypes } from "../../../shared/src/constant";
const { node } = require("../prisma");

let errors;
let nodeMap;

/**
 * Normalize edge properties to use 'source' and 'target'
 * Handles both formats: {source, target} and {sourceNodeId, targetNodeId}
 * @param {Array} edges - Array of edge objects
 * @returns {Array} Normalized edges with source and target properties
 */
function normalizeEdges(edges) {
  return edges.map((edge) => ({
    ...edge,
    // Support both property naming conventions
    source: edge.source || edge.sourceNodeId,
    target: edge.target || edge.targetNodeId,
    edgeId:
      edge.id ||
      `${edge.source || edge.sourceNodeId}-${edge.target || edge.targetNodeId}`,
  }));
}

function validate(nodes, edges) {
  errors = [];

  nodeMap = {};

  for (const n of nodes) nodeMap[n.id] = n;

  // Normalize edges to use consistent property names
  const normalizedEdges = normalizeEdges(edges);

  validateStartNodes(nodes, normalizedEdges);
  validateNodeTypes(nodes, normalizedEdges);
  validateMerger(nodes, normalizedEdges);
  validateNoCycles(nodes, normalizedEdges);
  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates that all nodes have proper input sources
 * Only file_upload and image_upload can be start nodes (no incoming edges)
 * All other nodes must have at least one incoming edge
 * @param {Array} nodes - Array of node objects
 * @param {Array} edges - Array of edge objects
 */
function validateStartNodes(nodes, edges) {
  // 0. Start node validation
  const VALID_START_NODES = new Set(["file_upload", "image_upload"]);

  // Build a set of nodes that have at least one incoming edge
  const nodesWithIncoming = new Set();
  for (const edge of edges) {
    nodesWithIncoming.add(edge.target);
  }

  // Check each node
  for (const node of nodes) {
    const nodeDef = nodeTypes[node.type];

    if (!nodeDef) {
      errors.push({
        type: "INVALID_NODE_TYPE",
        nodeIds: [node.id],
        message: `Unknown node type: '${node.type}'`,
      });
      continue;
    }

    // Check if node is a start node (has no incoming edges)
    const isStartNode = !nodesWithIncoming.has(node.id);

    if (isStartNode) {
      // Only file_upload and image_upload are allowed as start nodes
      if (!VALID_START_NODES.has(node.type)) {
        errors.push({
          type: "INVALID_START_NODE",
          nodeIds: [node.id],
          message: `Only 'file_upload' and 'image_upload' can be start nodes. Found '${node.type}' node with no incoming connections`,
        });
      }
    }
  }
}

function validateNodeTypes(nodes, edges) {
  // 1. Type matching
  for (const edge of edges) {
    const source = nodeMap[edge.source];
    const target = nodeMap[edge.target];
    if (!source || !target) continue;

    const srcDef = nodeTypes[source.type];
    const tgtDef = nodeTypes[target.type];
    if (!srcDef || !tgtDef) continue;

    const outputType = srcDef.outputs[0];

    if (outputType && !tgtDef.inputs.includes(outputType)) {
      errors.push({
        type: "TYPE_MISMATCH",
        edgeId: edge.edgeId,
        nodeIds: [edge.source, edge.target],
        message: `'${source.type}' outputs '${outputType}' but '${target.type}' expects one of: ${tgtDef.inputs.join(", ")}`,
      });
    }
  }
}

function validateMerger(nodes, edges) {
  // 2. Merger constraint
  for (const node of nodes) {
    if (node.type !== "document_merger") continue;

    const incoming = edges.filter((e) => e.target === node.id);
    if (incoming.length !== 2) {
      errors.push({
        type: "MERGER_CONSTRAINT",
        nodeIds: [node.id],
        message: `Document Merger must have exactly 2 incoming connections (has ${incoming.length})`,
      });
      continue;
    }

    // Check that the 2 incoming edges come from different parent nodes
    const parents = new Set(incoming.map((e) => e.source));
    if (parents.size < 2) {
      errors.push({
        type: "MERGER_CONSTRAINT",
        nodeIds: [node.id, ...Array.from(parents)],
        message:
          "Document Merger's 2 incoming connections must come from different nodes",
      });
    }
  }
}

/**
 * Helper function: Extracts the cycle path from DFS when a back-edge is detected
 * @param {string} cycleEnd - The node that was reached again (end of cycle)
 * @param {string[]} path - Current DFS path
 * @returns {string[]} The cycle path (nodes in the cycle)
 */
function extractCyclePath(cycleEnd, path) {
  const cycleStartIndex = path.indexOf(cycleEnd);
  if (cycleStartIndex === -1) return [];
  return path.slice(cycleStartIndex);
}

/**
 * Helper function: Validates if a cycle is allowed by the human_review exception
 * @param {string[]} cyclePath - Array of node IDs forming the cycle
 * @param {object} backEdge - The edge that closes the cycle
 * @param {object} nodeMap - Map of node IDs to node objects
 * @returns {object} { isValid: boolean, error: object|null }
 */
function validateHumanReviewException(cyclePath, backEdge, nodeMap) {
  // The back-edge (closing edge) must be FROM human_review TO text_correction
  const sourceNode = nodeMap[backEdge.source];
  const targetNode = nodeMap[backEdge.target];

  // Check 1: Back-edge source must be human_review
  if (!sourceNode || sourceNode.type !== "human_review") {
    return {
      isValid: false,
      error: {
        type: "CYCLE_EXCEPTION_VIOLATED",
        edgeId: backEdge.edgeId,
        nodeIds: cyclePath,
        message: `Cycle back-edge must originate from 'human_review' node, but originates from '${sourceNode ? sourceNode.type : "unknown"}' node`,
      },
    };
  }

  // Check 2: Back-edge target must be text_correction
  if (!targetNode || targetNode.type !== "text_correction") {
    return {
      isValid: false,
      error: {
        type: "CYCLE_EXCEPTION_VIOLATED",
        edgeId: backEdge.edgeId,
        nodeIds: cyclePath,
        message: `Cycle back-edge must loop to 'text_correction' node, but loops to '${targetNode ? targetNode.type : "unknown"}' node`,
      },
    };
  }

  // Check 3: Cycle cannot contain file_upload || image_upload (pipeline start)
  const hasFileUpload = cyclePath.some((nodeId) => {
    const node = nodeMap[nodeId];
    return (
      node && (node.type === "file_upload" || node.type === "image_upload")
    );
  });

  if (hasFileUpload) {
    return {
      isValid: false,
      error: {
        type: "CYCLE_EXCEPTION_VIOLATED",
        nodeIds: cyclePath,
        message:
          "Cycle from human_review cannot loop back to the pipeline start (file_upload node)",
      },
    };
  }

  // All checks passed - this is a valid exception
  return { isValid: true, error: null };
}

/**
 * Main cycle detection and validation function
 */
function validateNoCycles(nodes, edges) {
  // 3. Acyclic check (DFS with cycle extraction)
  const adj = {};
  for (const node of nodes) adj[node.id] = [];
  for (const edge of edges) {
    if (adj[edge.source]) adj[edge.source].push(edge);
  }

  const WHITE = 0,
    GRAY = 1,
    BLACK = 2;
  const color = {};
  for (const node of nodes) color[node.id] = WHITE;

  // Track the current path in DFS for cycle extraction
  const path = [];

  function dfs(nodeId) {
    color[nodeId] = GRAY;
    path.push(nodeId);

    for (const edge of adj[nodeId] || []) {
      const neighbor = edge.target;
      if (!color.hasOwnProperty(neighbor)) continue;

      if (color[neighbor] === GRAY) {
        // Cycle detected! Extract the cycle path
        const cyclePath = extractCyclePath(neighbor, path);

        // The back-edge is the edge that closes the cycle
        const backEdge = edge;

        // Check if this cycle is allowed by the human_review exception
        const exceptionCheck = validateHumanReviewException(
          cyclePath,
          backEdge,
          nodeMap,
        );

        if (!exceptionCheck.isValid) {
          // This cycle is not allowed
          errors.push(exceptionCheck.error);
        }
        // If isValid is true, we don't add any error - the cycle is allowed

        continue;
      }

      if (color[neighbor] === WHITE) {
        dfs(neighbor);
      }
    }

    path.pop();
    color[nodeId] = BLACK;
  }

  for (const node of nodes) {
    if (color[node.id] === WHITE) dfs(node.id);
  }
}

module.exports = { validate };
