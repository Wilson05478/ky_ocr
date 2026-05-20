import { activeConnections } from "./drawingLines.js";

/**
 * Collect all nodes from the DOM (cloned nodes that are currently being dragged/displayed)
 * @returns {Array} Array of node objects
 */
function collectNodesFromDOM() {
  const nodes = [];
  const clonedNodes = document.querySelectorAll("[data-is-clone='true']");

  clonedNodes.forEach((nodeElement) => {
    const nodeId = nodeElement.dataset.nodeId;
    const nodeName = nodeElement.dataset.nodeName;
    const nodeType = nodeElement.dataset.nodeType;
    const nodeColor = nodeElement.style.backgroundColor;

    if (nodeId && nodeName && nodeType) {
      // Get position from style
      const left = parseFloat(nodeElement.style.left);
      const top = parseFloat(nodeElement.style.top);

      nodes.push({
        id: nodeId,
        type: nodeType,
        label: nodeName,
        position: {
          x: left,
          y: top,
        },
        data: {
          color: nodeColor,
          icon: "", // Icon would need to be serialized separately if needed
        },
      });
    }
  });

  return nodes;
}

/**
 * Collect all edges from activeConnections array
 * Maps clone-ref-points back to their parent nodes
 * @returns {Array} Array of edge objects
 */
function collectEdgesFromConnections() {
  const edges = [];

  activeConnections.forEach((conn, index) => {
    const sourceRefPoint = conn.source;
    const targetRefPoint = conn.target;

    // Find which cloned nodes these ref points belong to
    const sourceNodeId = findNodeIdForRefPoint(sourceRefPoint);
    const targetNodeId = findNodeIdForRefPoint(targetRefPoint);

    if (sourceNodeId && targetNodeId) {
      // Determine handle names based on ref point position
      const sourceHandle = getHandleFromRefPoint(sourceRefPoint);
      const targetHandle = getHandleFromRefPoint(targetRefPoint);

      edges.push({
        id: `edge-${index}-${Date.now()}`, // Generate unique edge ID
        source: sourceNodeId,
        target: targetNodeId,
        sourceHandle: sourceHandle,
        targetHandle: targetHandle,
      });
    } else {
      console.warn(`Could not find node IDs for edge ${index}:`, {
        sourceNodeId,
        targetNodeId,
      });
    }
  });

  console.log("Collected edges:", edges);
  return edges;
}

/**
 * Find the node ID that a ref point belongs to
 * by traversing up from the ref point's parent structure
 * @param {Element} refPoint - The clone-ref-point element
 * @returns {string|null} Node ID or null
 */
function findNodeIdForRefPoint(refPoint) {
  // Clone ref points are appended to body, so we need to find their associated cloned node
  // by checking which cloned node's ref point collection includes this element
  const clonedNodes = document.querySelectorAll("[data-is-clone='true']");

  for (const nodeElement of clonedNodes) {
    const refPoints = nodeElement.clonedRefPoints;
    if (refPoints) {
      // Check if this refPoint is one of the node's ref points
      for (const direction in refPoints) {
        if (refPoints[direction] === refPoint) {
          return nodeElement.dataset.nodeId;
        }
      }
    }
  }

  return null;
}

/**
 * Determine the handle name based on which ref point it is
 * @param {Element} refPoint - The clone-ref-point element
 * @returns {string} Handle name (right, left, top, bottom, or default "out"/"in")
 */
function getHandleFromRefPoint(refPoint) {
  const classList = refPoint.classList.toString();

  if (classList.includes("right")) return "right";
  if (classList.includes("left")) return "left";
  if (classList.includes("top")) return "top";
  if (classList.includes("bottom")) return "bottom";

  return "out"; // default
}

/**
 * Get all nodes that are currently in the graph
 * (both original and cloned/positioned versions)
 * @returns {Array} Array of node objects with position data
 */
export function getGraphNodes() {
  const nodes = collectNodesFromDOM();
  console.log("Collected nodes:", nodes);
  return nodes;
}

/**
 * Get all edges connecting nodes in the graph
 * @returns {Array} Array of edge objects
 */
export function getGraphEdges() {
  return collectEdgesFromConnections();
}

/**
 * Build complete pipeline data in the format expected by backend
 * @param {string} pipelineName - Name of the pipeline from input
 * @returns {Object} Pipeline object with name, nodes, and edges
 */
export function buildPipelineData(pipelineName) {
  const nodes = getGraphNodes();
  const edges = getGraphEdges();

  return {
    name: pipelineName || "Untitled",
    nodes: nodes,
    edges: edges,
  };
}

/**
 * Send pipeline data to backend API
 * @param {string} pipelineId - ID of pipeline to update (or null for new)
 * @param {Object} pipelineData - Pipeline data from buildPipelineData
 * @returns {Promise} API response
 */
export async function savePipelineToBackend(pipelineId, pipelineData) {
  try {
    let actualPipelineId = pipelineId;
    let response;

    // If no pipeline ID, create one first with POST
    if (!actualPipelineId) {
      console.log("Creating new pipeline with name:", pipelineData.name);
      response = await fetch("/api/pipelines", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: pipelineData.name }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(
          error.message || `Failed to create pipeline (${response.status})`,
        );
      }

      const createdPipeline = await response.json();
      actualPipelineId = createdPipeline.id;
      console.log("Pipeline created with ID:", actualPipelineId);
    }

    // Now update with nodes and edges using PUT
    console.log(
      `Saving pipeline data via PUT to /api/pipelines/${actualPipelineId}`,
      pipelineData,
    );

    response = await fetch(`/api/pipelines/${actualPipelineId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(pipelineData),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error("Backend error response:", error);

      // Handle validation errors
      if (error.errors && Array.isArray(error.errors)) {
        const errorMessages = error.errors
          .map((e) => e.message || JSON.stringify(e))
          .join(", ");
        throw new Error(`Pipeline validation failed: ${errorMessages}`);
      }

      throw new Error(
        error.message || `Failed to save pipeline (${response.status})`,
      );
    }

    const result = await response.json();

    // Handle validation errors (from PUT requests)
    if (result.valid === false) {
      console.error("Pipeline validation errors:", result.errors);
      const errorMessages = result.errors
        .map((e) => e.message || JSON.stringify(e))
        .join(", ");
      throw new Error(`Pipeline validation failed: ${errorMessages}`);
    }

    // PUT returns {valid: true, pipeline: ...}
    const pipeline = result.pipeline;

    console.log("Pipeline saved successfully:", pipeline);
    return pipeline;
  } catch (err) {
    console.error("Error saving pipeline:", err);
    throw err;
  }
}

/**
 * Main save handler - called when Save button is clicked
 * @param {string} pipelineName - Name from input field
 * @param {string} pipelineId - Existing pipeline ID (if updating)
 */
export async function handleSave(pipelineName, pipelineId = null) {
  try {
    if (!pipelineName.trim()) {
      console.warn("Pipeline name is empty, using default 'Untitled'");
    }

    const pipelineData = buildPipelineData(pipelineName);

    if (!pipelineData.nodes.length) {
      const confirmSave = confirm(
        "Your pipeline has no nodes. Do you want to save an empty pipeline?",
      );
      if (!confirmSave) {
        return;
      }
    }

    if (!pipelineData.edges.length) {
      const confirmSave = confirm(
        "Your pipeline has no edges. Do you want to save an empty pipeline?",
      );
      if (!confirmSave) {
        return;
      }
    }

    console.log("Pipeline data to save:", pipelineData);

    const savedPipeline = await savePipelineToBackend(pipelineId, pipelineData);

    console.log("Pipeline saved with ID:", savedPipeline.id);
    alert(`Pipeline "${savedPipeline.name}" saved successfully!`);

    return savedPipeline;
  } catch (err) {
    console.error("Save failed:", err);
    alert(`Failed to save pipeline: ${err.message}`);
    throw err;
  }
}
