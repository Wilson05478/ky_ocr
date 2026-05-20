import { createLeaderLine, updateLeaderLine, removeLeaderLine } from "./edge";

const PROXIMITY_DISTANCE = 80; // Distance in pixels when ref point becomes visible
const COLLISION_DISTANCE = 20; // Distance in pixels to detect collision with target ref point

// Store all active connections (arrows)
const activeConnections = [];

function detectRefPointVisible() {
  let mouseX = 0;
  let mouseY = 0;

  // Track mouse movement
  document.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;

    // Query ref points on every move to handle dynamic nodes
    const refPoints = document.querySelectorAll(".clone-ref-point");

    refPoints.forEach((refPoint) => {
      const rect = refPoint.getBoundingClientRect();
      const refPointX = rect.left + rect.width / 2;
      const refPointY = rect.top + rect.height / 2;

      // Calculate distance between cursor and ref point
      const distance = Math.sqrt(
        Math.pow(mouseX - refPointX, 2) + Math.pow(mouseY - refPointY, 2),
      );

      // Show ref point if cursor is near it
      if (distance < PROXIMITY_DISTANCE) {
        refPoint.classList.add("visible");
      } else {
        refPoint.classList.remove("visible");
      }
    });
  });
}

// attach listeners to each ref point (call once for dynamic nodes too)
function attachDragHandlersToRefPoints() {
  document.querySelectorAll(".clone-ref-point").forEach((refPoint) => {
    if (refPoint.dataset.dragHandlersAttached) return;
    refPoint.dataset.dragHandlersAttached = "1";

    let isDragging = false;
    let line = null;
    let dragTarget = null;

    refPoint.addEventListener("mousedown", async (e) => {
      e.preventDefault();
      isDragging = true;
      console.log("mousedown on", refPoint);

      // DEBUG: visible drag target so we can see where endpoint is
      dragTarget = document.createElement("div");
      dragTarget.style.position = "fixed";
      dragTarget.style.left = `${e.clientX}px`;
      dragTarget.style.top = `${e.clientY}px`;
      dragTarget.style.width = "10px";
      dragTarget.style.height = "10px";
      dragTarget.style.background = "red";
      dragTarget.style.borderRadius = "50%";
      dragTarget.style.pointerEvents = "none";
      dragTarget.dataset.isDragTarget = "1";
      document.body.appendChild(dragTarget);

      // create line
      try {
        line = await createLeaderLine(refPoint, dragTarget, {
          color: "#EE227D",
          size: 4,
          path: "fluid",
          dash: { animation: true },
          endPlug: "arrow1",
        });
        console.log("created line", line);
        line.position && line.position(); // force initial position
      } catch (err) {
        console.error("createLeaderLine error", err);
      }

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp, { once: true });
    });

    function onMouseMove(e) {
      if (!isDragging) return;
      // move visible drag target
      dragTarget.style.left = `${e.clientX}px`;
      dragTarget.style.top = `${e.clientY}px`;

      // update leader-line; call position() directly too
      try {
        updateLeaderLine(line);
        line && line.position && line.position();
      } catch (err) {
        console.error("update error", err);
      }
    }

    async function onMouseUp(e) {
      if (!isDragging) return;
      isDragging = false;
      console.log("mouseup at", e.clientX, e.clientY);

      // Check if cursor is over another clone-ref-point
      const targetRefPoint = findCollisionTarget(
        e.clientX,
        e.clientY,
        refPoint,
      );

      if (targetRefPoint) {
        // Connect arrow to target ref point
        console.log("Arrow connected to target ref point", targetRefPoint);

        // Remove the temporary drag target
        if (dragTarget && dragTarget.parentNode)
          dragTarget.parentNode.removeChild(dragTarget);

        // Update line to connect source and target
        try {
          removeLeaderLine(line);
          line = await createLeaderLine(refPoint, targetRefPoint, {
            color: "#EE227D",
            size: 4,
            path: "fluid",
            dash: { animation: true },
            endPlug: "arrow1",
          });
          line.position && line.position();

          // Store connection
          activeConnections.push({
            source: refPoint,
            target: targetRefPoint,
            line: line,
          });

          console.log("Connection created and stored");
        } catch (err) {
          console.error("Error creating connection", err);
        }
      } else {
        // No target found - cleanup and remove arrow
        removeLeaderLine(line);
        if (dragTarget && dragTarget.parentNode)
          dragTarget.parentNode.removeChild(dragTarget);
      }

      window.removeEventListener("mousemove", onMouseMove);
    }

    // Helper function to find collision with other clone-ref-points
    function findCollisionTarget(x, y, sourceRefPoint) {
      const allRefPoints = document.querySelectorAll(".clone-ref-point");

      for (const candidate of allRefPoints) {
        // Skip the source ref point itself
        if (candidate === sourceRefPoint) continue;

        const rect = candidate.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const distance = Math.sqrt(
          Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2),
        );

        // If within collision distance, return this as target
        if (distance < COLLISION_DISTANCE) {
          return candidate;
        }
      }

      return null;
    }
  });
}

// Initialize on load
detectRefPointVisible();
attachDragHandlersToRefPoints();

// Re-attach handlers to new clone ref points created during dragging
const observer = new MutationObserver(() => {
  attachDragHandlersToRefPoints();
});

observer.observe(document.body, { childList: true, subtree: true });

// Cleanup function to remove connections involving a ref point
export function cleanupConnectionsForRefPoint(refPoint) {
  for (let i = activeConnections.length - 1; i >= 0; i--) {
    const conn = activeConnections[i];
    if (conn.source === refPoint || conn.target === refPoint) {
      removeLeaderLine(conn.line);
      activeConnections.splice(i, 1);
    }
  }
}

// Update all arrows when ref points move
export function updateAllArrowPositions() {
  activeConnections.forEach((conn) => {
    try {
      if (conn.line && conn.line.position) {
        conn.line.position();
      }
    } catch (err) {
      console.error("Error updating arrow position", err);
    }
  });
}

export {
  detectRefPointVisible,
  attachDragHandlersToRefPoints,
  activeConnections,
};
