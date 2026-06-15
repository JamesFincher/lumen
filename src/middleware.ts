import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { hasClerk } from "@/lib/runtime";

/**
 * Auth gate for signed-in-only routes. In DEMO mode (no Clerk key) the guard is
 * a no-op — every route is open, which is exactly what makes the canvas demo
 * runnable with zero config. Once Clerk is wired up, `/dashboard`, `/onboarding`
 * and `/upgrade` require a session.
 */
const isProtected = createRouteMatcher([
  "/dashboard(.*)",
  "/onboarding(.*)",
  "/upgrade(.*)",
  "/b/create(.*)",
]);

// Clerk middleware when configured; identity pass-through otherwise.
const clerk = clerkMiddleware((auth, req) => {
  if (isProtected(req)) auth().protect();
});

const noop = () => NextResponse.next();

export default hasClerk ? clerk : noop;

export const config = {
  matcher: [
    // Skip Next internals, static files, and webhook/edge-heavy routes.
    "/((?!_next|.*\\..*|manifest.webmanifest|icon.svg|favicon.ico|api/stripe/webhook).*)",
  ],
};
