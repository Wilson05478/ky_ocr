const { Router } = require("express");
const pipelineService = require("../services/pipelineService");
const { validate } = require("../validation/engine");
const { responseStatus } = require("../../../shared/src/constant");

const router = Router();

router.get("/", async (req, res) => {
  const pipelines = await pipelineService.getAll();
  res.json(pipelines);
});

router.get("/:id", async (req, res) => {
  const pipeline = await pipelineService.getById(req.params.id);
  if (!pipeline)
    return res
      .status(responseStatus.not_found)
      .json({ error: "Pipeline not found" });
  res.json(pipeline);
});

router.post("/", async (req, res) => {
  const pipeline = await pipelineService.create(req.body.name || "Untitled");
  res.status(responseStatus.created).json(pipeline);
});

router.put("/:id", async (req, res) => {
  const { name, nodes, edges } = req.body;

  const result = validate(nodes || [], edges || []);
  if (!result.valid) {
    return res.status(responseStatus.bad_request).json(result);
  }

  const pipeline = await pipelineService.save(req.params.id, {
    name: name || "Untitled",
    nodes: nodes || [],
    edges: edges || [],
  });

  res.json({ valid: true, pipeline });
});

module.exports = router;
