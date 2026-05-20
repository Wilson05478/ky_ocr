import {
  cleanupConnectionsForRefPoint,
  updateAllArrowPositions,
} from "./drawingLines.js";

// CSS expectations (keep these in your stylesheet):
// .node-ref-point { display: none !important; pointer-events: none; }
// .clone-ref-point { display: block !important; position: absolute; pointer-events: auto; }

async function initDraggable() {
  const rubbishBin = document.querySelector(".rubbish-bin");
  const sideBar = document.querySelector(".side-bar");

  // Only get draggable elements from the sidebar (source templates)
  // Cloned nodes in the body won't have listeners initially, which is fine
  // because they get listeners attached when they're created
  const draggable = sideBar
    ? Array.from(sideBar.querySelectorAll(".draggable"))
    : [];

  let offsetX = 0,
    offsetY = 0,
    isDragging = false,
    clonedElement = null;

  function attachDragListener(element) {
    // Prevent attaching multiple listeners to the same element
    if (element.dataset.dragListenerAttached === "true") {
      return;
    }
    element.dataset.dragListenerAttached = "true";

    element.addEventListener("mousedown", (e) => {
      isDragging = true;
      const rect = element.getBoundingClientRect();
      const isClone = element.dataset.isClone === "true";

      if (!isClone) {
        // Get node info from the draggable element
        const nodeId =
          element.dataset.nodeId ||
          `node-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const nodeName = element.dataset.nodeName || "Unknown";
        const nodeType = element.dataset.nodeType || "default";

        // Create a clean clone without nested draggables
        clonedElement = element.cloneNode(true);
        clonedElement.dataset.isClone = "true";
        clonedElement.dataset.nodeId = nodeId;
        clonedElement.dataset.nodeName = nodeName;
        clonedElement.dataset.nodeType = nodeType;

        // Clear the dragListenerAttached flag so the cloned element can have listeners attached
        clonedElement.dataset.dragListenerAttached = "false";

        // Remove any nested draggable classes to prevent double cloning
        const nestedDraggables = clonedElement.querySelectorAll(".draggable");
        nestedDraggables.forEach((nested) => {
          if (nested !== clonedElement) {
            nested.classList.remove("draggable");
            // Also clear the flag on nested elements
            nested.dataset.dragListenerAttached = "false";
          }
        });

        clonedElement.style.position = "absolute";
        clonedElement.style.zIndex = "1000";
        clonedElement.style.cursor = "grabbing";
        clonedElement.style.left = `${rect.left + window.scrollX}px`;
        clonedElement.style.top = `${rect.top + window.scrollY}px`;
        clonedElement.style.width = `${rect.width}px`;
        clonedElement.style.height = `${rect.height}px`;

        // Clone ref points from the parent container (they're siblings to the draggable div)
        const parentContainer = element.parentElement;
        const originalRefPoints =
          parentContainer?.querySelectorAll(".node-ref-point") ?? [];
        const clonedRefPoints = {};

        originalRefPoints.forEach((refPoint) => {
          const key = refPoint.className.match(
            /node-ref-point-(right|left|top|bottom)/,
          )?.[1];
          if (!key) return;

          // Temporarily unhide original for measurement
          refPoint.classList.remove("node-ref-point");
          refPoint.style.display = "block";
          void refPoint.offsetWidth; // force reflow

          // measure while visible
          const refRect = refPoint.getBoundingClientRect();

          // clone measured element
          const clonedRefPoint = refPoint.cloneNode(true);
          clonedRefPoint.classList.remove("node-ref-point");
          clonedRefPoint.classList.add("clone-ref-point");

          // restore original hidden state
          refPoint.style.display = "";
          refPoint.classList.add("node-ref-point");

          // remove conflicting Tailwind positioning classes from clone
          Array.from(clonedRefPoint.classList).forEach((cls) => {
            if (
              cls.includes("absolute") ||
              cls.includes("right-") ||
              cls.includes("left-") ||
              cls.includes("top-") ||
              cls.includes("bottom-") ||
              cls.includes("transform") ||
              cls.includes("translate")
            )
              clonedRefPoint.classList.remove(cls);
          });

          // position clone using measured rect
          clonedRefPoint.style.position = "absolute";
          clonedRefPoint.style.left = `${refRect.left + window.scrollX}px`;
          clonedRefPoint.style.top = `${refRect.top + window.scrollY}px`;
          clonedRefPoint.style.width = `${refRect.width}px`;
          clonedRefPoint.style.height = `${refRect.height}px`;
          clonedRefPoint.style.transform = "translate(-50%, -50%)";

          clonedRefPoints[key] = clonedRefPoint;
          document.body.appendChild(clonedRefPoint);
        });

        // Append cloned node (only once)
        document.body.appendChild(clonedElement);

        // Save cloned ref points for movement/cleanup
        if (Object.keys(clonedRefPoints).length) {
          clonedElement.clonedRefPoints = clonedRefPoints;
        }

        // Attach listener to the cloned element (it has dataset.isClone set)
        attachDragListener(clonedElement);
      } else {
        // If clicking a clone, treat that clone as the active dragged element
        clonedElement = element;
      }

      // Calculate offset for smooth dragging (use rect from the element that was clicked)
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;

      // Prevent text selection while dragging
      document.body.style.userSelect = "none";
    });
  }

  // Attach listeners to all draggable elements (including ones created later if you re-run)
  draggable.forEach((element) => {
    attachDragListener(element);
  });

  document.addEventListener("mousemove", (e) => {
    if (isDragging && clonedElement) {
      if (rubbishBin) rubbishBin.classList.add("visible");

      clonedElement.style.left = `${e.clientX - offsetX}px`;
      clonedElement.style.top = `${e.clientY - offsetY}px`;

      // Move cloned ref points along with the node (recompute nodeRect from clonedElement)
      if (clonedElement.clonedRefPoints) {
        const nodeRect = clonedElement.getBoundingClientRect();
        const refPointOffset = 24; // distance outside of node

        const setPos = (ref, left, top) => {
          ref.style.left = left;
          ref.style.top = top;
          ref.style.transform = "translate(-50%, -50%)";
        };

        if (clonedElement.clonedRefPoints.right) {
          setPos(
            clonedElement.clonedRefPoints.right,
            `${nodeRect.right + refPointOffset}px`,
            `${nodeRect.top + nodeRect.height / 2}px`,
          );
        }
        if (clonedElement.clonedRefPoints.left) {
          setPos(
            clonedElement.clonedRefPoints.left,
            `${nodeRect.left - refPointOffset}px`,
            `${nodeRect.top + nodeRect.height / 2}px`,
          );
        }
        if (clonedElement.clonedRefPoints.top) {
          setPos(
            clonedElement.clonedRefPoints.top,
            `${nodeRect.left + nodeRect.width / 2}px`,
            `${nodeRect.top - refPointOffset}px`,
          );
        }
        if (clonedElement.clonedRefPoints.bottom) {
          setPos(
            clonedElement.clonedRefPoints.bottom,
            `${nodeRect.left + nodeRect.width / 2}px`,
            `${nodeRect.bottom + refPointOffset}px`,
          );
        }

        // Update all arrows connected to these ref points
        updateAllArrowPositions();
      }
    }
  });

  document.addEventListener("mouseup", () => {
    // Always remove visible rubbishBin
    if (rubbishBin) rubbishBin.classList.remove("visible");

    if (!clonedElement) {
      isDragging = false;
      document.body.style.userSelect = ""; // restore
      return;
    }

    // Check collision with sidebar and rubbish bin
    const cloneRect = clonedElement.getBoundingClientRect();
    const sideBarRect = sideBar ? sideBar.getBoundingClientRect() : null;
    const barRect = rubbishBin ? rubbishBin.getBoundingClientRect() : null;

    // If dropped on rubbish or sidebar -> remove cloned node and its clonedRefPoints
    const collidedWithBar =
      barRect &&
      cloneRect.bottom >= barRect.top &&
      cloneRect.top < barRect.bottom &&
      cloneRect.right > barRect.left &&
      cloneRect.left < barRect.right;

    const collidedWithSidebar =
      sideBarRect &&
      cloneRect.bottom >= sideBarRect.top &&
      cloneRect.top < sideBarRect.bottom &&
      cloneRect.right > sideBarRect.left &&
      cloneRect.left < sideBarRect.right;

    if (collidedWithBar || collidedWithSidebar) {
      // Remove the cloned node
      if (clonedElement && clonedElement.parentNode) {
        clonedElement.remove();
      }

      // Remove cloned ref points and cleanup connections
      if (clonedElement && clonedElement.clonedRefPoints) {
        Object.values(clonedElement.clonedRefPoints).forEach((refPoint) => {
          // Cleanup any connections involving this ref point
          cleanupConnectionsForRefPoint(refPoint);
          if (refPoint && refPoint.parentNode) refPoint.remove();
        });
      }
    }

    isDragging = false;
    clonedElement = null;
    document.body.style.userSelect = ""; // restore
  });
}

// Ensure React has rendered before attaching listeners
setTimeout(initDraggable, 100);
