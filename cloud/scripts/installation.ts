import { readFileSync } from "node:fs";
import { URL } from "node:url";
import { parse, type ParseError } from "jsonc-parser";

// Deploy-to-Cloudflare writes the actual resource IDs into this file in each copy.
type Route = string | { pattern: string; custom_domain?: boolean; zone_name?: string; zone_id?: string };
type Database = {
  binding: string; database_name: string; database_id?: string;
  migrations_dir?: string; migrations_pattern?: string; migrations_table?: string;
};
type Installation = {
  name: string; main: string; account_id?: string; workers_dev?: boolean;
  compatibility_date: string; compatibility_flags: string[];
  routes?: Route[]; observability?: { enabled: boolean }; vars: Record<string, string>;
  d1_databases: Database[]; kv_namespaces: { binding: string; id?: string }[];
  vectorize?: { binding: string; index_name: string }[];
};
const errors: ParseError[] = [];
export const installation: Installation = parse(
  readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8"), errors, { allowTrailingComma: true }
);
if (errors.length) throw new Error("Invalid installation settings in wrangler.jsonc");
const configuredDb = installation.d1_databases.find(entry => entry.binding === "DB");
if (!configuredDb) throw new Error("Missing DB installation in wrangler.jsonc.");
export const database = configuredDb;

// cf's local migration command requires a UUID even before a remote database exists.
// Both local development and local migrations use this ID in their private state directory.
export const localDatabaseId = database.database_id ?? "00000000-0000-4000-8000-000000000001";
