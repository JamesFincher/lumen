import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { stripeWebhook } from "./stripe";

/**
 * Convex HTTP API.
 *
 * Primary use: the Stripe webhook (must be an HTTP endpoint — webhooks can't be
 * mutations). Registered at https://<deployment>.convex.site/stripe/webhook.
 *
 * iOS companion note: the iOS app should use the official Convex Swift SDK
 * (live queries + mutations) against this same deployment rather than REST —
 * that's what gives it the same real-time "living board" experience. These HTTP
 * endpoints exist for webhooks and for any REST-only integrations.
 */
const http = httpRouter();

http.route({
  path: "/stripe/webhook",
  method: "POST",
  handler: stripeWebhook,
});

http.route({
  path: "/health",
  method: "GET",
  handler: httpAction(async () =>
    new Response(JSON.stringify({ ok: true, service: "lumen" }), {
      headers: { "Content-Type": "application/json" },
    }),
  ),
});

export default http;
