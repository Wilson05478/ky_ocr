export function Node({ node, nodeType, nodeName }) {
  return (
    <div className="relative w-fit">
      <div
        className="
            p-4 h-30 w-30 rounded-full flex items-center justify-center text-4xl text-white node-container hover:scale-110 
            before:content-[''] before:absolute before:-inset-3 before:rounded-full before:border-4 before:border-dashed before:pointer-events-none
            draggable
            relative
            "
        data-node-type={nodeType}
        data-node-name={nodeName}
        style={{
          backgroundColor: node.color,
          "--border-color": node.color,
        }}
      >
        {node.icon}
      </div>
      {<NodeRefPoint />}
    </div>
  );
}

export function NodeRefPoint() {
  return (
    <>
      <div className="w-4 h-4 bg-white rounded-full node-ref-point node-ref-point-right pointer-events-none cursor-grab" />
      <div className="w-4 h-4 bg-white rounded-full node-ref-point node-ref-point-left pointer-events-none cursor-grab" />
      <div className="w-4 h-4 bg-white rounded-full node-ref-point node-ref-point-top pointer-events-none cursor-grab" />
      <div className="w-4 h-4 bg-white rounded-full node-ref-point node-ref-point-bottom pointer-events-none cursor-grab" />
    </>
  );
}

export default Node;
