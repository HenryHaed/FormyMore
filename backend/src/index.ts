import "reflect-metadata";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { AppDataSource } from "./data-source";
import { entities } from "./entities";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "formymore-backend",
    database: AppDataSource.isInitialized ? "connected" : "disconnected",
    entities: entities.length,
  });
});

AppDataSource.initialize()
  .then(() => {
    const tableNames = AppDataSource.entityMetadatas.map((m) => m.tableName).sort();
    console.log("Database connected:", process.env.DB_DATABASE || "FormyMore");
    console.log(`Tables synced (${tableNames.length}):`, tableNames.join(", "));
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Database connection error:", error);
    process.exit(1);
  });
