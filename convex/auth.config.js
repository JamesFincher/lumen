/**
 * Convex <-> Clerk auth.
 *
 * After you create a Convex deployment and a Clerk app:
 *   1. In Clerk, create a JWT Template named "convex" (Convex's applicationID).
 *   2. Set CLERK_ISSUER here (or in env) to your Clerk Frontend API URL,
 *      e.g. https://abc123.clerk.accounts.dev
 *   3. Put that same issuer in NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY's domain.
 *
 * Until then, public queries/mutations run without auth (demo mode).
 */
export default {
  providers: [
    {
      domain: process.env.CLERK_ISSUER ?? "https://example.clerk.accounts.dev",
      applicationID: "convex",
    },
  ],
};
