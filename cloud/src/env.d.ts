import type { OAuthHelpers } from "@cloudflare/workers-oauth-provider";

// Secrets (set by the Deploy button prompt, `wrangler secret put`, or .dev.vars)
// and the helper the OAuth provider injects. Bindings and vars come from
// `cf workers types` (.cloudflare/types/index.d.ts).
interface MemexSecrets {
  OWNER_PASSWORD: string;
  SYNC_TOKEN: string;
  CONSENT_SECRET: string;
  GEMINI_API_KEY?: string;
  PUBLIC_URL?: string; // optional var, see wrangler.jsonc
  OAUTH_PROVIDER: OAuthHelpers;
}

declare global {
  interface Env extends MemexSecrets {}
  namespace Cloudflare {
    interface Env extends MemexSecrets {}
  }
}

export {};
