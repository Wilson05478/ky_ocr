/**
 * Pipeline API helper functions
 * Handles fetching and managing pipelines from the backend
 */

/**
 * Fetch all pipelines from the backend
 * @returns {Promise<Array>} Array of pipeline objects with id, name, createdAt, updatedAt, nodes, edges
 */
export async function fetchAllPipelines() {
  try {
    const response = await fetch("/api/pipelines", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch pipelines (${response.status})`);
    }

    const pipelines = await response.json();
    console.log("Fetched pipelines:", pipelines);
    return pipelines;
  } catch (err) {
    console.error("Error fetching pipelines:", err);
    throw err;
  }
}

/**
 * Fetch all pipelines with full details (nodes and edges)
 * Makes individual requests for each pipeline to get complete data
 * @returns {Promise<Array>} Array of pipeline objects with full node and edge data
 */
export async function fetchAllPipelinesWithDetails() {
  try {
    // First get the list of all pipelines (without details)
    const pipelinesList = await fetchAllPipelines();

    // Then fetch full details for each pipeline
    const pipelinesWithDetails = await Promise.all(
      pipelinesList.map((pipeline) => fetchPipelineById(pipeline.id)),
    );

    console.log("Fetched pipelines with full details:", pipelinesWithDetails);
    return pipelinesWithDetails;
  } catch (err) {
    console.error("Error fetching pipelines with details:", err);
    throw err;
  }
}

/**
 * Fetch a single pipeline by ID
 * @param {string} pipelineId - The ID of the pipeline to fetch
 * @returns {Promise<Object>} Pipeline object with id, name, createdAt, updatedAt, nodes, edges
 */
export async function fetchPipelineById(pipelineId) {
  try {
    const response = await fetch(`/api/pipelines/${pipelineId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch pipeline (${response.status})`);
    }

    const pipeline = await response.json();
    console.log("Fetched pipeline:", pipeline);
    return pipeline;
  } catch (err) {
    console.error("Error fetching pipeline:", err);
    throw err;
  }
}

/**
 * Format date for display
 * @param {string|Date} dateString - The date to format
 * @returns {string} Formatted date (e.g., "May 20, 2026 at 10:30 AM")
 */
export function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
