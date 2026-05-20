/**
 * Shared drag helper for cloned nodes
 * Used by loadPipeline.js (for history clones) and any other modules that have already-cloned nodes
 *
 * Note: draggable.js has its own implementation because it handles the sidebar-to-canvas cloning workflow
 * which requires managing closure variables and ref point creation during the drag operation.
 * This helper is for nodes that are ALREADY CLONED and just need drag/collision detection.
 */

import {
  cleanupConnectionsForRefPoint,
  updateAllArrowPositions,
} from "./drawingLines.js";

/**
 * Attach drag listeners to a cloned node element
 * Handles movement, ref point positioning, collision detection, and cleanup
 * @param {HTMLElement} nodeElement - The cloned node element to make draggable
 * @returns {boolean} True if listener was attached, false if already attached
 */
export function attachDragToClonedNode(nodeElement) {
  if (!nodeElement) return false;

  // Check if listener already attached
  if (nodeElement.dataset.dragListenerAttached === "true") {
    return false;
  }

  // Mark as attached to prevent duplicate listeners
  nodeElement.dataset.dragListenerAttached = "true";

  // Attach mousedown listener for dragging
  nodeElement.addEventListener("mousedown", (e) => {
    // Prevent multiple simultaneous drags on same element
    if (nodeElement.dataset.isDragging === "true") return;

    nodeElement.dataset.isDragging = "true";

    const rect = nodeElement.getBoundingClientRect();
    const offsetX = e.clientX - rect.left;
    const offsetY = e.clientY - rect.top;

    // Get references for collision detection
    const rubbishBin = document.querySelector(".rubbish-bin");
    const sideBar = document.querySelector(".side-bar");

    const handleMouseMove = (moveEvent) => {
      // Update node position
      nodeElement.style.left = `${moveEvent.clientX - offsetX}px`;
      nodeElement.style.top = `${moveEvent.clientY - offsetY}px`;

      // Show rubbish bin as visual feedback
      if (rubbishBin) {
        rubbishBin.classList.add("visible");
      }

      // Update ref point positions if they exist
      if (nodeElement.clonedRefPoints) {
        const nodeRect = nodeElement.getBoundingClientRect();
        const refPointOffset = 24;

        Object.entries(nodeElement.clonedRefPoints).forEach(
          ([direction, refPoint]) => {
            let left, top;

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

            refPoint.style.left = left;
            refPoint.style.top = top;
            refPoint.style.transform = "translate(-50%, -50%)";
          },
        );

        // Update all connected LeaderLines to follow the ref points
        updateAllArrowPositions();
      }
    };

    const handleMouseUp = () => {
      // Hide rubbish bin
      if (rubbishBin) {
        rubbishBin.classList.remove("visible");
      }

      nodeElement.dataset.isDragging = "false";
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);

      // Check for collisions with sidebar and rubbish bin
      const nodeRect = nodeElement.getBoundingClientRect();
      const sideBarRect = sideBar ? sideBar.getBoundingClientRect() : null;
      const rubbishRect = rubbishBin
        ? rubbishBin.getBoundingClientRect()
        : null;

      // Check collision with sidebar
      const collidedWithSidebar =
        sideBarRect &&
        nodeRect.bottom >= sideBarRect.top &&
        nodeRect.top < sideBarRect.bottom &&
        nodeRect.right > sideBarRect.left &&
        nodeRect.left < sideBarRect.right;

      // Check collision with rubbish bin
      const collidedWithRubbish =
        rubbishRect &&
        nodeRect.bottom >= rubbishRect.top &&
        nodeRect.top < rubbishRect.bottom &&
        nodeRect.right > rubbishRect.left &&
        nodeRect.left < rubbishRect.right;

      // If collided with sidebar or rubbish, delete the node
      if (collidedWithSidebar || collidedWithRubbish) {
        // Clean up all connections involving this node's ref points
        if (nodeElement.clonedRefPoints) {
          Object.values(nodeElement.clonedRefPoints).forEach((refPoint) => {
            cleanupConnectionsForRefPoint(refPoint);
            if (refPoint && refPoint.parentNode) {
              refPoint.remove();
            }
          });
        }

        // Remove the node element
        if (nodeElement && nodeElement.parentNode) {
          nodeElement.remove();
        }

        console.log(
          `Node ${nodeElement.dataset.nodeName} deleted due to collision`,
        );
      }
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  });

  return true;
}
