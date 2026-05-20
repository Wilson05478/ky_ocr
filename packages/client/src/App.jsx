import { SideBar } from "./components/SideBar";
import { BottomBar } from "./components/BottomBar";
import { loadPipelineIntoCanvas } from "./helper/loadPipeline";

function App() {
  const handleLoadPipeline = async (pipeline) => {
    try {
      await loadPipelineIntoCanvas(pipeline);
      console.log("Pipeline loaded successfully");
    } catch (err) {
      console.error("Error loading pipeline:", err);
      alert("Failed to load pipeline. See console for details.");
    }
  };

  return (
    <>
      <div className="flex h-screen bg-primary-dark overflow-hidden">
        <div className="flex-1 p-4 text-white">
          <BottomBar onLoadPipeline={handleLoadPipeline} />
        </div>
        <SideBar />
      </div>
    </>
  );
}

export default App;
