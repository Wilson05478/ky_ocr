import { Node } from "./nodes/Node";
import { ImUpload } from "react-icons/im";
import { MdDocumentScanner } from "react-icons/md";
import { BsReverseLayoutTextWindowReverse } from "react-icons/bs";
import { MdEmail } from "react-icons/md";
import { LuImageUpscale } from "react-icons/lu";
import { FaCodeMerge } from "react-icons/fa6";
import { IoIosMan } from "react-icons/io";
import { MdTextFields } from "react-icons/md";
import { FaImage } from "react-icons/fa";

const nodes = [
  {
    name: "File Upload",
    icon: <ImUpload />,
    color: "#FD8083",
    inputs: [],
    outputs: ["PDF"],
  },
  {
    name: "Image Upload",
    icon: <FaImage />,
    color: "#2CFF05",
    inputs: [],
    outputs: ["Image"],
  },
  {
    name: "OCR",
    icon: <MdDocumentScanner />,
    color: "#498099",
    inputs: ["PDF", "Image"],
    outputs: ["Text"],
  },
  {
    name: "Summarize",
    icon: <BsReverseLayoutTextWindowReverse />,
    color: "#30C087",
    inputs: ["Text"],
    outputs: ["Text"],
  },
  {
    name: "Email",
    icon: <MdEmail />,
    color: "#00D9FF",
    inputs: ["Text", "EmailAddress"],
    outputs: [],
  },
  {
    name: "Image Resize",
    icon: <LuImageUpscale />,
    color: "#CCCC00",
    inputs: ["Image"],
    outputs: ["Image"],
  },
  {
    name: "Document Merger",
    icon: <FaCodeMerge />,
    color: "#9D00FF",
    inputs: ["Document"],
    outputs: ["Document"],
  },
  {
    name: "Human Review",
    icon: <IoIosMan />,
    color: "#FF006E",
    inputs: ["Text"],
    outputs: ["Text"],
  },
  {
    name: "Text Correction",
    icon: <MdTextFields />,
    color: "#FF6B35",
    inputs: ["Text"],
    outputs: ["Text"],
  },
];

export function SideBar() {
  return (
    <div className="side-bar w-[25%] h-screen bg-primary-dark neon-left-border-box text-white p-4">
      <div className="mb-12 text-4xl space-mono-bold-italic">NODES</div>
      <div className="grid grid-cols-2 gap-4">
        {nodes.map((node, index) => (
          <div key={index} className="flex flex-col items-center">
            <Node
              node={node}
              nodeType={node.name.toLowerCase().replace(/\s+/g, "_")}
              nodeName={node.name}
            />
            <div className="mt-4 mb-4 text-normal">{node.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default SideBar;
