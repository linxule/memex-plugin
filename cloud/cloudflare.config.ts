import { bindings, defineConfig, triggers } from "cf/config";
import { installation as site, database, localDatabaseId } from "./scripts/installation.ts";

const routes = site.routes ?? [];
const vector = site.vectorize?.find(v => v.binding === "VECTORIZE");
const kv = site.kv_namespaces.find(k => k.binding === "OAUTH_KV");
if (!kv) throw new Error("Missing OAUTH_KV installation in wrangler.jsonc.");
export default defineConfig(({ mode }) => ({
  accountId: site.account_id,
  worker: {
    name: site.name,
    entrypoint: site.main,
    compatibilityDate: site.compatibility_date,
    compatibilityFlags: site.compatibility_flags,
    observability: site.observability,
    workersDev: site.workers_dev,
    domains: routes.flatMap(r => typeof r !== "string" && r.custom_domain ? [r.pattern] : []),
    triggers: routes.filter(r => typeof r === "string" || !r.custom_domain).map(r => triggers.fetch(
      typeof r === "string" ? { pattern: r } : { pattern: r.pattern, zone: r.zone_name ?? r.zone_id }
    )),
    env: {
      ...Object.fromEntries(Object.entries(site.vars ?? {}).map(([k, v]) =>
        [k, bindings.text(v)])),
      VECTOR_DIMENSIONS: bindings.text(site.vars.VECTOR_DIMENSIONS ?? "768"),
      DB: bindings.d1({ name: database.database_name, id: mode === "local" ? localDatabaseId : database.database_id }),
      OAUTH_KV: bindings.kv({ id: kv.id }),
      ...(vector ? { VECTORIZE: bindings.vectorize({ name: vector.index_name }) } : {}),
    },
  },
}));
