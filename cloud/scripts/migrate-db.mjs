import { execFileSync } from "node:child_process";
import { database, localDatabaseId, installation } from "./installation.ts";

const local = process.argv.includes("--local");
let id = database.database_id;
if (!id && local) id = localDatabaseId;
if (!id) {
  // The deploy button may provision without writing back an ID. Use the actual
  // deployed binding, not a database with a matching display name.
  const read = args => JSON.parse(execFileSync("cf", args, { encoding: "utf8" }));
  const { deployments } = read(["workers", "deployments", "list", "--worker", installation.name]);
  const active = deployments[0]?.versions ?? [];
  if (active.length !== 1) throw new Error("Cannot resolve DB from a split deployment; set DB.database_id in wrangler.jsonc.");
  const version = read(["workers", "versions", "get", active[0].version_id, "--worker", installation.name]);
  id = version.bindings.find(binding => binding.type === "d1" && binding.name === database.binding)?.database_id;
  if (!id) throw new Error("Could not resolve the deployed DB binding; set DB.database_id in wrangler.jsonc.");
}
execFileSync("cf", ["d1", "migrations", "apply", id, "--dir", database.migrations_dir ?? "migrations",
  "--table", database.migrations_table ?? "d1_migrations",
  ...(database.migrations_pattern ? ["--pattern", database.migrations_pattern] : []),
  ...(local ? ["--local", "--mode", "local"] : [])], { stdio: "inherit" });
