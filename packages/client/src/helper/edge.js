let LeaderLinePromise = null;

function loadLeaderLine() {
  if (LeaderLinePromise) {
    return LeaderLinePromise;
  }

  LeaderLinePromise = new Promise((resolve, reject) => {
    // Check if already loaded
    if (window.LeaderLine) {
      resolve(window.LeaderLine);
      return;
    }

    const script = document.createElement("script");
    script.src =
      "https://cdn.jsdelivr.net/npm/leader-line@1.0.5/leader-line.min.js";
    script.async = true;

    script.onload = () => {
      if (window.LeaderLine) {
        resolve(window.LeaderLine);
      } else {
        reject(new Error("LeaderLine not found on window after script load"));
      }
    };

    script.onerror = () => {
      reject(new Error("Failed to load LeaderLine library"));
    };

    document.head.appendChild(script);
  });

  return LeaderLinePromise;
}

// export async function loadLeaderLine() {
//   if (window.LeaderLine) return window.LeaderLine;
//   await import('/leader-line.min.js'); // Vite serves public files
//   return window.LeaderLine;
// }

export async function createLeaderLine(startNode, endNode, options = {}) {
  const L = await loadLeaderLine();
  return new L(startNode, endNode, options); // or new window.LeaderLine(...)
}

export function updateLeaderLine(line) {
  if (line?.position) {
    line.position();
  }
}

export function removeLeaderLine(line) {
  if (line?.remove) {
    line.remove();
  }
}
