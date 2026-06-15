"use client";

import { ReactNode, useMemo } from "react";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { hasClerk, hasConvex } from "@/lib/runtime";

/**
 * AppProviders wraps the tree in Clerk (auth) and Convex (real-time DB) when
 * configured, and renders children bare in DEMO mode. This is what lets the
 * living canvas run with zero external services for the Phase 1 gate.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  let tree = children;

  // Convex: use Clerk-authenticated client when Clerk is present, plain public
  // client when only Convex is configured, and nothing in pure demo mode.
  if (hasConvex) {
    tree = <ConvexLayer>{tree}</ConvexLayer>;
  }

  if (hasClerk) {
    tree = <ClerkProvider>{tree}</ClerkProvider>;
  }

  return <>{tree}</>;
}

function ConvexLayer({ children }: { children: ReactNode }) {
  const client = useMemo(
    () => new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!),
    [],
  );

  if (hasClerk) {
    return (
      // `useAuth` cast bridges a known type skew between @clerk/nextjs 5 and
      // convex/react-clerk's expected UseAuth shape. Runtime behavior is the
      // standard Clerk + Convex integration.
      <ConvexProviderWithClerk client={client} useAuth={useAuth as never}>
        {children}
      </ConvexProviderWithClerk>
    );
  }

  // Convex configured but no Clerk — public/read-only Convex client.
  return <ConvexProvider client={client}>{children}</ConvexProvider>;
}
