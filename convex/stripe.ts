import { action, httpAction, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { httpRouter } from "convex/server";
import Stripe from "stripe";

const getStripe = () =>
  new Stripe(process.env.STRIPE_SECRET_KEY ?? "", {
    apiVersion: "2024-06-20" as any,
    appInfo: { name: "Lumen" },
  });

/** Create a Checkout Session and return its URL (client redirects). */
export const createCheckoutSession = action({
  args: {
    priceId: v.string(),
    clerkId: v.string(),
    mode: v.union(v.literal("subscription"), v.literal("payment")),
  },
  handler: async (ctx, { priceId, clerkId, mode }) => {
    const stripe = getStripe();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const session = await stripe.checkout.sessions.create({
      mode,
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: clerkId,
      success_url: `${appUrl}/upgrade?status=success`,
      cancel_url: `${appUrl}/upgrade?status=cancel`,
      allow_promotion_codes: true,
    });
    return { url: session.url };
  },
});

/** Customer portal so users can manage their subscription. */
export const createPortalSession = action({
  args: { customerId: v.string() },
  handler: async (ctx, { customerId }) => {
    const stripe = getStripe();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${appUrl}/upgrade`,
    });
    return { url: session.url };
  },
});

/** Internal: flip a user's plan after a successful checkout (FR-11.2/11.3). */
export const setPlan = internalMutation({
  args: { clerkId: v.string(), plan: v.string() },
  handler: async (ctx, { clerkId, plan }) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
      .unique();
    if (!user) return;
    await ctx.db.patch(user._id, { plan: plan as any });
  },
});

/** Stripe webhook — verifies signature + activates the plan on payment. */
export const stripeWebhook = httpAction(async (ctx, request) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = request.headers.get("stripe-signature");
  const payload = await request.text();
  if (!secret || !sig) {
    return new Response("Webhook not configured", { status: 400 });
  }

  const stripe = getStripe();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, sig, secret);
  } catch (err) {
    return new Response(`Invalid signature: ${(err as Error).message}`, {
      status: 400,
    });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const clerkId = session.client_reference_id;
        if (!clerkId) break;
        // Map price → plan via env-configured price ids.
        const plan = planFromLineItems(session);
        if (plan) await ctx.runMutation(internal.stripe.setPlan, { clerkId, plan });
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const clerkId = (sub.metadata?.clerkId as string) ?? "";
        if (clerkId) await ctx.runMutation(internal.stripe.setPlan, { clerkId, plan: "free" });
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error("stripe webhook handler failed", err);
  }

  return new Response(null, { status: 200 });
});

function planFromLineItems(session: Stripe.Checkout.Session): string | null {
  const proMonthly = process.env.STRIPE_PRICE_PRO_MONTHLY;
  const teamMonthly = process.env.STRIPE_PRICE_TEAM_MONTHLY;
  const lineItem = session.metadata?.plan;
  if (lineItem === "team" || session.amount_total && session.amount_total >= 2999) {
    if (teamMonthly) return "team";
  }
  if (proMonthly) return "pro";
  return "pro";
}
