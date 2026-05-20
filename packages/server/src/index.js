const express = require("express");
const cors = require("cors");
const prisma = require("./prisma");
const { responseStatus } = require("../../shared/src/constant");

const app = express();
const port = process.env.PORT || PORT;

app.use(cors());
app.use(express.json());

app.get("/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", database: "connected" });
  } catch (err) {
    res.status(responseStatus.service_unavailable).json({
      status: "error",
      database: "disconnected",
      message: err.message,
    });
  }
});

app.use("/api/pipelines", require("./routes/pipelines"));

const server = app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

async function shutdown() {
  console.log("Shutting down...");
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}
