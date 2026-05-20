import { useState, useEffect } from "react";
import { fetchAllPipelinesWithDetails, formatDate } from "../helper/pipelines";
import { MdClose, MdHistory, MdSearch } from "react-icons/md";
/**
 * HistoryModal Component
 * Displays a modal with saved pipelines in card format
 * Shows name and created date for each pipeline
 * Allows user to select and load a pipeline
 */
export default function HistoryModal({ isOpen, onClose, onSelectPipeline }) {
  const [pipelines, setPipelines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch pipelines when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const historyBtn = document.getElementById("history-btn");
    if (historyBtn) {
      historyBtn.addEventListener("click", () => {
        loadPipelines();
      });
    }

    // Create an async function inside the effect
    const loadPipelines = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch pipelines with full details (nodes and edges)
        const data = await fetchAllPipelinesWithDetails();
        // Only update state if the modal is still open
        setPipelines(data);
      } catch (err) {
        // Only update state if the modal is still open
        setError(err.message || "Failed to load pipelines");
        console.error("Error loading pipelines:", err);
      } finally {
        setLoading(false);
      }
    };

    // Call the async function
    loadPipelines();
  }, [isOpen]);

  const filteredPipelines = pipelines.filter((pipeline) =>
    pipeline.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-9999">
      {/* Modal Container */}
      <div className="bg-primary-dark border-2 border-primary-tint rounded-lg shadow-xl w-11/12 max-w-4xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-primary-tint">
          <div className="flex items-center gap-3">
            <MdHistory className="w-8 h-8 text-tertiary-main" />
            <h2 className="text-2xl font-bold text-white">Pipeline History</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors p-1"
            aria-label="Close modal"
          >
            <MdClose className="w-6 h-6" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b border-primary-tint">
          <div className="relative">
            <MdSearch className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search pipelines..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-primary-shade border border-primary-tint rounded text-white placeholder-gray-400 focus:outline-none focus:border-tertiary-main"
            />
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin mb-4">
                  <MdHistory className="w-12 h-12 text-tertiary-main" />
                </div>
                <p className="text-gray-300">Loading pipelines...</p>
              </div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <p className="text-red-400 mb-4">Error: {error}</p>
                <button
                  id="history-btn"
                  className="px-4 py-2 bg-tertiary-main text-white rounded hover:bg-tertiary-tint transition-colors"
                >
                  Try Again
                </button>
              </div>
            </div>
          ) : pipelines.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-gray-400">
                <MdHistory className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>No pipelines found. Create your first pipeline!</p>
              </div>
            </div>
          ) : filteredPipelines.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-gray-400">
                <p>No pipelines match your search.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPipelines.map((pipeline) => (
                <PipelineCard
                  key={pipeline.id}
                  pipeline={pipeline}
                  onSelect={() => {
                    onSelectPipeline(pipeline);
                    onClose();
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-primary-tint flex justify-between items-center">
          <p className="text-gray-400 text-sm">
            {filteredPipelines.length} of {pipelines.length} pipelines
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * PipelineCard Component
 * Displays a single pipeline card with name and creation date
 */
function PipelineCard({ pipeline, onSelect }) {
  const nodeCount = pipeline.nodes ? pipeline.nodes.length : 0;
  const edgeCount = pipeline.edges ? pipeline.edges.length : 0;

  return (
    <button
      onClick={onSelect}
      className="bg-primary-shade border-2 border-primary-tint hover:border-tertiary-main rounded-lg p-4 transition-all duration-300 hover:shadow-lg hover:shadow-tertiary-main/50 text-left group"
    >
      {/* Card Header */}
      <h3 className="text-lg font-bold text-white mb-2 truncate group-hover:text-tertiary-main transition-colors">
        {pipeline.name}
      </h3>

      {/* Card Info */}
      <div className="space-y-2 mb-4">
        <p className="text-sm text-gray-400">
          Created: {formatDate(pipeline.createdAt)}
        </p>
        {pipeline.updatedAt && (
          <p className="text-xs text-gray-500">
            Updated: {formatDate(pipeline.updatedAt)}
          </p>
        )}
      </div>

      {/* Card Stats */}
      <div className="flex items-center justify-between pt-3 border-t border-primary-tint">
        <div className="flex gap-4 text-xs text-gray-400">
          <span>
            <span className="text-tertiary-main font-bold">{nodeCount}</span>{" "}
            nodes
          </span>
          <span>
            <span className="text-tertiary-main font-bold">{edgeCount}</span>{" "}
            connections
          </span>
        </div>
        <span className="text-xs text-gray-500 group-hover:text-tertiary-main transition-colors">
          Load →
        </span>
      </div>
    </button>
  );
}
