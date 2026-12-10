import "dotenv/config";
import { defineConfig } from "prisma/config";

const databaseUrl = process.env["ADMIN_BOOTSTRAP_DATABASE_URL"];

if (!databaseUrl) {
  throw new Error("ADMIN_BOOTSTRAP_DATABASE_URL is required for the isolated baseline config");
}

const database = new URL(databaseUrl);
const databaseName = decodeURIComponent(database.pathname.replace(/^\//, ""));
const databaseUser = decodeURIComponent(database.username);

if (
  !["127.0.0.1", "localhost", "::1"].includes(database.hostname) ||
  database.port !== "55432" ||
  databaseName !== "upea_test" ||
  databaseUser !== "upea_test"
) {
  throw new Error("Baseline migrations are restricted to the local upea_test database");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/baseline-migrations" },
  datasource: { url: databaseUrl },
});
