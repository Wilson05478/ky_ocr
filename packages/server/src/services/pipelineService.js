const prisma = require("../prisma");

async function getAll() {
  return prisma.pipeline.findMany({ orderBy: { updatedAt: "desc" } });
}

async function getById(id) {
  return prisma.pipeline.findUnique({
    where: { id },
    include: { nodes: true, edges: true },
  });
}

async function save(id, { name, nodes, edges }) {
  return prisma.$transaction(async (tx) => {
    await tx.node.deleteMany({ where: { pipelineId: id } });
    await tx.edge.deleteMany({ where: { pipelineId: id } });

    const pipeline = await tx.pipeline.update({
      where: { id },
      data: {
        name,
        nodes: {
          create: nodes.map((n) => ({
            id: n.id,
            type: n.type,
            label: n.label,
            positionX: n.position.x,
            positionY: n.position.y,
            data: n.data || {},
          })),
        },
        edges: {
          create: edges.map((e) => ({
            id: e.id,
            sourceNodeId: e.source,
            targetNodeId: e.target,
            sourceHandle: e.sourceHandle || "",
            targetHandle: e.targetHandle || "",
          })),
        },
      },
      include: { nodes: true, edges: true },
    });

    return pipeline;
  });
}

async function create(name) {
  return prisma.pipeline.create({
    data: { name, nodes: { create: [] }, edges: { create: [] } },
    include: { nodes: true, edges: true },
  });
}

module.exports = { getAll, getById, save, create };
