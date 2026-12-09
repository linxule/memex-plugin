#!/usr/bin/env node
// Make sure the Vectorize index exists with the right shape before deploy.
//
// The Deploy to Cloudflare button provisions bindings, but an index's
// dimensions/metric and its metadata indexes (what lets search filter by
// project, type and date inside the KNN) are created here. Idempotent: safe
// to run on every deploy.
import { execFileSync } from "node:child_process";
import { installation } from "./installation.ts";

const index = installation.vectorize?.find(v => v.binding === "VECTORIZE")?.index_name;
if (!index) process.exit(0); // keyword-only installation
const dims = Number(installation.vars?.VECTOR_DIMENSIONS ?? 768);
const metadata = { kind: "string", project: "string", type: "string", date: "number" };
function cf(...args) {
  return JSON.parse(execFileSync("cf", ["vectorize", ...args], { encoding: "utf8" }));
}

const indexes = cf("list");
const existing = indexes.find(item => item.name === index);
if (!existing) {
  cf("create", "--name", index, "--index-config-dimensions", String(dims), "--index-config-metric", "cosine");
} else if (existing.config.dimensions !== dims || existing.config.metric !== "cosine") {
  throw new Error(`Index ${index} is ${existing.config.dimensions}d/${existing.config.metric}, expected ${dims}d/cosine. Its data has not been changed.`);
}

const entries = cf("metadata-indexes", "list", "--index-name", index);
const indexed = new Set(entries.metadataIndexes.map(entry => entry.propertyName));
for (const [key, type] of Object.entries(metadata)) {
  if (!indexed.has(key)) cf("metadata-indexes", "create", index, "--property-name", key, "--index-type", type);
}
