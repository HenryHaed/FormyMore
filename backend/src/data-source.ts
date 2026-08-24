import "reflect-metadata";
import { DataSource } from "typeorm";
import dotenv from "dotenv";
import { entities } from "./entities";

dotenv.config();

export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  username: process.env.DB_USERNAME || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_DATABASE || "FormyMore",
  synchronize: process.env.DB_SYNC === "true" || process.env.NODE_ENV === "development",
  logging: process.env.DB_LOGGING === "true" || process.env.NODE_ENV === "development",
  entities,
  migrations: [__dirname + "/migrations/**/*.{ts,js}"],
});
