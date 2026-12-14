import "reflect-metadata";
import { DataSource, DataSourceOptions } from "typeorm";
import dotenv from "dotenv";
import { entities } from "./entities";

dotenv.config();

function buildOptions(): DataSourceOptions {
  const synchronize =
    process.env.DB_SYNC === "true" ||
    (process.env.NODE_ENV !== "production" && process.env.DB_SYNC !== "false");
  const logging =
    process.env.DB_LOGGING === "true" ||
    (process.env.NODE_ENV !== "production" && process.env.DB_LOGGING !== "false");

  const common = {
    type: "postgres" as const,
    synchronize,
    logging,
    entities,
    migrations: [__dirname + "/migrations/**/*.{ts,js}"],
  };

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl) {
    const useSsl =
      process.env.DB_SSL === "true" ||
      databaseUrl.includes("sslmode=require") ||
      process.env.VERCEL === "1";
    return {
      ...common,
      url: databaseUrl,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    };
  }

  return {
    ...common,
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 5432,
    username: process.env.DB_USERNAME || "postgres",
    password: process.env.DB_PASSWORD || "postgres",
    database: process.env.DB_DATABASE || "FormyMore",
  };
}

export const AppDataSource = new DataSource(buildOptions());
