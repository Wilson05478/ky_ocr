/**
 * Load Pipeline Helper
 * Functions to load a saved pipeline into the canvas graph
 */

import { activeConnections } from "./drawingLines";
import { createLeaderLine } from "./edge";
import { attachDragToClonedNode } from "./dragHelper";

/**
 * Clear the current canvas
 * Removes all cloned nodes, ref points, and connections
 */
export function clearCanvas() {
  // Clear all LeaderLines (connections) FIRST
  // This prevents errors when trying to update already-removed ref points
  activeConnections.forEach((conn) => {
    if (conn.line) {
      try {
        conn.line.remove();
      } catch (err) {
        console.warn("Could not remove leaderline:", err);
      }
    }
  });

  // Clear the activeConnections array
  activeConnections.length = 0;

  // Remove all cloned nodes from canvas
  // This automatically removes all clone-ref-points since they are children
  const clonedNodes = document.querySelectorAll("[data-is-clone='true']");
  clonedNodes.forEach((node) => {
    node.remove();
  });

  // Double-check: remove any orphaned clone-ref-points that might not be children of nodes
  const orphanedRefPoints = document.querySelectorAll(".clone-ref-point");
  orphanedRefPoints.forEach((refPoint) => {
    refPoint.remove();
  });

  console.log("Canvas cleared");
}

/**
 * Load a pipeline into the canvas
 * Creates nodes and connections based on the pipeline data
 * @param {Object} pipeline - The pipeline object with nodes and edges
 */
export async function loadPipelineIntoCanvas(pipeline) {
  console.log("Loading pipeline:", pipeline);

  if (!pipeline) {
    console.error("Invalid pipeline data: pipeline is null or undefined");
    return;
  }

  // Check if nodes and edges exist, handle cases where they might be empty arrays
  const nodes = pipeline.nodes || [];
  const edges = pipeline.edges || [];

  console.log(`Pipeline has ${nodes.length} nodes and ${edges.length} edges`);

  if (nodes.length === 0) {
    console.warn("Pipeline has no nodes");
    // Don't return - we can still load an empty pipeline
  }

  try {
    // Clear existing canvas
    clearCanvas();

    // Map to store node references for creating connections
    const nodeMap = new Map();

    // Step 1: Create all nodes on the canvas
    for (const nodeData of nodes) {
      console.log("Creating node:", nodeData);
      const clonedNode = createNodeOnCanvas(nodeData);
      if (clonedNode) {
        nodeMap.set(nodeData.id, clonedNode);
      }
    }

    // Step 2: Wait a bit for nodes to be properly positioned
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Step 3: Attach drag listeners to all cloned nodes
    attachDragListenersToLoadedNodes(Array.from(nodeMap.values()));

    // Step 4: Wait for drawingLines observers to pick up the new ref points
    // The MutationObserver in drawingLines.js needs time to process new elements
    await new Promise((resolve) => setTimeout(resolve, 150));

    // Step 5: Create all connections (edges)
    for (const edgeData of edges) {
      const sourceNode = nodeMap.get(edgeData.sourceNodeId);
      const targetNode = nodeMap.get(edgeData.targetNodeId);

      if (sourceNode && targetNode) {
        await createConnectionBetweenNodes(
          sourceNode,
          targetNode,
          edgeData.sourceHandle,
          edgeData.targetHandle,
        );
      } else {
        console.warn(
          `Could not create connection: source or target node not found`,
          edgeData,
        );
      }
    }

    console.log("Pipeline loaded successfully");
  } catch (err) {
    console.error("Error loading pipeline:", err);
  }
}

/**
 * Create a node on the canvas based on saved node data
 * Uses an actual node clone from the sidebar to ensure proper styling and ref points
 * Properly positions ref points like draggable.js does
 * @param {Object} nodeData - Node data with id, type, label, position, data
 * @returns {HTMLElement|null} The created node element or null
 */
function createNodeOnCanvas(nodeData) {
  try {
    // Find a matching node in the sidebar to use as a template
    const sideBar = document.querySelector(".side-bar");
    if (!sideBar) {
      console.error("Sidebar not found - cannot create node from template");
      return null;
    }

    // Find the matching node template by data-node-name attribute
    const nodeTemplate = Array.from(
      sideBar.querySelectorAll("[data-node-name]"),
    ).find((node) => node.dataset.nodeName === nodeData.label);

    if (!nodeTemplate) {
      console.warn(`No template found for node type: ${nodeData.label}`);
      return null;
    }

    // Get position for the new node
    const posX =
      nodeData.positionX || (nodeData.position && nodeData.position.x) || 100;
    const posY =
      nodeData.positionY || (nodeData.position && nodeData.position.y) || 100;

    // Clone just the node element (not the wrapper) for positioning on canvas
    const nodeElement = nodeTemplate.cloneNode(true);

    // Set clone attributes on the node element
    nodeElement.setAttribute("data-is-clone", "true");
    nodeElement.setAttribute("data-node-id", nodeData.id);
    nodeElement.setAttribute("data-node-name", nodeData.label);
    nodeElement.setAttribute("data-node-type", nodeData.type);
    nodeElement.setAttribute("data-drag-listener-attached", "false");

    // Position the node element absolutely on the canvas
    nodeElement.style.position = "absolute";
    nodeElement.style.left = `${posX}px`;
    nodeElement.style.top = `${posY}px`;

    // Add draggable class to enable dragging
    nodeElement.classList.add("draggable");
    nodeElement.classList.add("w-30");
    nodeElement.classList.add("h-30");

    // Append the node to body first so we can measure ref points
    document.body.appendChild(nodeElement);

    // Now handle the ref points - get them from the template and position them
    const templateWrapper = nodeTemplate.parentElement;
    const templateRefPoints =
      templateWrapper?.querySelectorAll(".node-ref-point") ?? [];
    const refPoints = {};

    // Fixed offset distance for ref points around the node (in pixels)
    const refPointOffset = 24;

    templateRefPoints.forEach((originalRefPoint) => {
      // Extract direction from class name
      const directionMatch = originalRefPoint.className.match(
        /node-ref-point-(right|left|top|bottom)/,
      );
      const direction = directionMatch?.[1];

      if (!direction) return;

      // Clone the ref point element
      const clonedRefPoint = originalRefPoint.cloneNode(true);
      clonedRefPoint.classList.remove("node-ref-point");
      clonedRefPoint.classList.remove("pointer-events-none");
      clonedRefPoint.classList.add("clone-ref-point");

      // Remove conflicting Tailwind positioning classes from clone
      Array.from(clonedRefPoint.classList).forEach((cls) => {
        if (
          cls.includes("absolute") ||
          cls.includes("right-") ||
          cls.includes("left-") ||
          cls.includes("top-") ||
          cls.includes("bottom-") ||
          cls.includes("transform") ||
          cls.includes("translate")
        ) {
          clonedRefPoint.classList.remove(cls);
        }
      });

      // Position ref point based on direction
      // Calculate position relative to the viewport
      let left, top;
      const nodeRect = nodeElement.getBoundingClientRect();

      switch (direction) {
        case "right":
          left = `${nodeRect.right + refPointOffset}px`;
          top = `${nodeRect.top + nodeRect.height / 2}px`;
          break;
        case "left":
          left = `${nodeRect.left - refPointOffset}px`;
          top = `${nodeRect.top + nodeRect.height / 2}px`;
          break;
        case "top":
          left = `${nodeRect.left + nodeRect.width / 2}px`;
          top = `${nodeRect.top - refPointOffset}px`;
          break;
        case "bottom":
          left = `${nodeRect.left + nodeRect.width / 2}px`;
          top = `${nodeRect.bottom + refPointOffset}px`;
          break;
      }

      clonedRefPoint.style.position = "absolute";
      clonedRefPoint.style.left = left;
      clonedRefPoint.style.top = top;
      clonedRefPoint.style.width = "12px";
      clonedRefPoint.style.height = "12px";
      clonedRefPoint.style.transform = "translate(-50%, -50%)";
      clonedRefPoint.style.pointerEvents = "auto"; // Ensure clickable

      // Make ref points visible so they show up immediately and for LeaderLine to attach to them
      clonedRefPoint.classList.add("visible");

      // Store in refPoints map
      refPoints[direction] = clonedRefPoint;

      // Append to body (will be positioned absolutely)
      document.body.appendChild(clonedRefPoint);

      console.log(
        `Created ref point ${direction} at position (${left}, ${top})`,
      );
    });

    // Store ref points on the node element for later access
    nodeElement.clonedRefPoints = refPoints;

    console.log(
      `Node ref points for ${nodeData.label}:`,
      Object.keys(refPoints),
    );

    console.log(
      `Created node from template: ${nodeData.label} at (${posX}, ${posY})`,
    );
    return nodeElement;
  } catch (err) {
    console.error("Error creating node:", err, nodeData);
    return null;
  }
}

/**
 * Create a visual connection between two nodes
 * This will use LeaderLine to draw the connection
 * @param {HTMLElement} sourceNode - The source node element
 * @param {HTMLElement} targetNode - The target node element
 * @param {string} sourceHandle - The handle name (right, left, top, bottom)
 * @param {string} targetHandle - The target handle name
 */
async function createConnectionBetweenNodes(
  sourceNode,
  targetNode,
  sourceHandle = "right",
  targetHandle = "left",
) {
  try {
    // Get the ref points
    const sourceRefPoint = sourceNode.clonedRefPoints?.[sourceHandle];
    const targetRefPoint = targetNode.clonedRefPoints?.[targetHandle];

    console.log(`Looking for connection: ${sourceHandle} -> ${targetHandle}`);
    console.log(
      `Source node:`,
      sourceNode.dataset.nodeName,
      sourceNode.clonedRefPoints,
    );
    console.log(
      `Target node:`,
      targetNode.dataset.nodeName,
      targetNode.clonedRefPoints,
    );
    console.log(`Source ref point found:`, !!sourceRefPoint, sourceRefPoint);
    console.log(`Target ref point found:`, !!targetRefPoint, targetRefPoint);

    if (!sourceRefPoint || !targetRefPoint) {
      console.warn(
        `Missing ref point for connection: ${sourceHandle} or ${targetHandle}`,
      );
      console.warn(
        `Source has: ${Object.keys(sourceNode.clonedRefPoints || {}).join(
          ", ",
        )}`,
      );
      console.warn(
        `Target has: ${Object.keys(targetNode.clonedRefPoints || {}).join(
          ", ",
        )}`,
      );
      return;
    }

    console.log(
      `Creating LeaderLine from ref point:`,
      sourceRefPoint,
      `to:`,
      targetRefPoint,
    );

    // Create the LeaderLine using the edge helper
    const line = await createLeaderLine(sourceRefPoint, targetRefPoint, {
      color: "#EE227D",
      size: 4,
      path: "fluid",
      dash: { animation: true },
      endPlug: "arrow1",
    });

    // Add to activeConnections
    activeConnections.push({
      source: sourceRefPoint,
      target: targetRefPoint,
      line: line,
    });

    console.log("Connection created between nodes");
  } catch (err) {
    console.error("Error creating connection:", err);
  }
}

/**
 * Attach drag listeners to loaded nodes
 * This allows nodes loaded from history to be draggable like sidebar clones
 * @param {HTMLElement[]} nodeElements - Array of cloned node elements
 */
function attachDragListenersToLoadedNodes(nodeElements) {
  nodeElements.forEach((nodeElement) => {
    if (!nodeElement) return;

    // Use shared drag helper function
    const attached = attachDragToClonedNode(nodeElement);
    if (attached) {
      console.log(
        "Drag listener attached to node:",
        nodeElement.dataset.nodeName,
      );
    }
  });
}
