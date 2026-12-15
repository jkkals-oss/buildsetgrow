import { createTransport } from "./assessmentLifecycle.mjs";

// Only independently verified, reviewed literal URLs belong here.
// A build variable alone must never authorize a destination.
const approvedEndpoints = Object.freeze([]);
const route =
  /^https:\/\/[a-z0-9]{20}\.supabase\.co\/functions\/v1\/generate-assessment-recommendations$/;
const sites = ["https://buildsetgrow.com", "https://www.buildsetgrow.com"];

export function resolveTransport(
  { mode, endpoint, disabled, origin },
  approved = approvedEndpoints,
) {
  if (disabled !== undefined && disabled !== "false") return undefined;
  if (
    mode === "fixture" && !endpoint &&
    /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin)
  ) {
    return { mode, url: "/__fixtures/assessment" };
  }
  if (
    mode === "production" && sites.includes(origin) &&
    typeof endpoint === "string" && route.test(endpoint) &&
    approved.includes(endpoint)
  ) {
    return { mode, url: endpoint };
  }
}

export function bindAssessment(env, browser) {
  const target = resolveTransport({
    mode: env.VITE_ASSESSMENT_TRANSPORT,
    endpoint: env.VITE_ASSESSMENT_ENDPOINT,
    disabled: env.VITE_ASSESSMENT_DISABLED,
    origin: browser.location.origin,
  });
  if (!target || typeof browser.fetch !== "function") return { mode: "local" };
  return {
    mode: target.mode,
    transport: createTransport(target.url, browser.fetch.bind(browser)),
  };
}
