import { RiDeleteBin6Line } from "react-icons/ri";
import { useState } from "react";
import { handleSave } from "../helper/save";
import { clearCanvas } from "../helper/loadPipeline";
import HistoryModal from "./HistoryModal";

export function BottomBar({ onLoadPipeline }) {
  const [name, setName] = useState("");
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const handleChange = (e) => {
    setName(e.target.value);
  };

  const handleSaveClick = async () => {
    try {
      await handleSave(name);
      setName(""); // Clear input after successful save
    } catch (err) {
      console.error("Save error:", err);
    }
  };

  const handleClearClick = () => {
    // Use clearCanvas from loadPipeline to properly remove all nodes and connections
    clearCanvas();

    // Clear the input field
    setName("");

    console.log("Canvas cleared successfully");
  };

  const handleSelectPipeline = (pipeline) => {
    if (onLoadPipeline) {
      onLoadPipeline(pipeline);
    }
  };

  const buttons = [
    {
      name: "Clear",
      onClick: handleClearClick,
    },
    {
      name: "Save",
      onClick: handleSaveClick,
    },
    {
      name: "History",
      onClick: () => setIsHistoryOpen(true),
    },
  ];

  return (
    <>
      <HistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onSelectPipeline={handleSelectPipeline}
      />
      <div className="w-[75%] h-auto bg-primary-dark absolute bottom-0 right-[25%] pb-8 pr-8">
        <div className="h-full flex items-center justify-end text-white ">
          <div className="text-2xl">name:</div>
          <input
            className="mx-4 px-4 py-2 bg-primary-dark border-2 border-tertiary rounded-2xl text-gray-100 space-mono-bold focus:outline-none focus:ring-2 focus:ring-[#F791BE] focus:border-transparent transition-all duration-200"
            type="text"
            id="graph-name"
            value={name}
            onChange={handleChange}
          />
          {buttons.map((button, index) => (
            <button
              key={index}
              onClick={button.onClick}
              className="mx-4 px-8 py-4 bg-tertiary rounded-2xl hover:bg-[#F791BE] hover:scale-105 text-gray-100 hover:text-white space-mono-bold transition-all duration-200 hover:drop-shadow-[0_0_10px_#F791BE]"
            >
              {button.name}
            </button>
          ))}
        </div>
        <BottomRubbishBin />
      </div>
    </>
  );
}

export function BottomRubbishBin() {
  return (
    <div className="w-full h-auto bg-secondary-tint text-secondary opacity-70 absolute bottom-0 right-0 pt-4 pb-8 pr-8 bottom-bar border-t-4 border-dashed rubbish-bin">
      <div className="h-full flex items-center justify-center ">
        <RiDeleteBin6Line className="w-10 h-10" />
      </div>
    </div>
  );
}

export default BottomBar;
