/** The product name lives here once, so renaming it is a one-line change. */
export const SITE_NAME = "Stepdown";
export const SITE_DESCRIPTION = "Find out what you could save on LLM API costs with a cheaper model, caching, batch pricing or routing.";

/** Vercel sets this to the production domain. Link previews need full URLs, not relative ones. */
export const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";
