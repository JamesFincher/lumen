"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useAction } from "convex/react";
import { api } from "@convex/_generated/api";
import { BackgroundField } from "@/components/canvas/BackgroundField";
import { DemoOnlyNotice } from "@/components/common/DemoOnlyNotice";
import { isLive } from "@/lib/runtime";
import Link from "next/link";

export const dynamic = "force-dynamic";

const PRO_MONTHLY = process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_MONTHLY;
const PRO_ANNUAL = process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_ANNUAL;
const TEAM_MONTHLY = process.env.NEXT_PUBLIC_STRIPE_PRICE_TEAM_MONTHLY;

/** Upgrade to Pro / Team (FR-11.2 / FR-11.3) via Stripe Checkout. */
export default function UpgradePage() {
  if (!isLive) return <StaticNotice />;
  return <UpgradeInner />;
}

function UpgradeInner() {
  const { user, isLoaded } = useUser();
  const createCheckout = useAction(api.stripe.createCheckoutSession);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = async (priceId: string | undefined, label: string, mode: "subscription" | "payment") => {
    if (!priceId) {
      setError("This plan isn't available yet. We're rolling out upgrades — check back shortly.");
      return;
    }
    if (!user) {
      setError("Sign in to upgrade.");
      return;
    }
    setBusy(label);
    setError(null);
    try {
      const { url } = await createCheckout({
        priceId,
        clerkId: user.id,
        mode,
      });
      if (url) window.location.href = url;
    } catch {
      setError("Couldn't reach our billing provider. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <main className="relative min-h-[100dvh]">
      <BackgroundField />
      <div className="relative z-10 mx-auto max-w-4xl px-6 py-16">
        <div className="text-center">
          <h1 className="text-4xl font-semibold">
            <span className="text-aurora">Go further</span>
          </h1>
          <p className="mt-3 text-white/55">
            Unlimited boards, unlimited listening, pattern analysis, and weekly reports.
          </p>
        </div>

        {!isLoaded ? null : !user ? (
          <p className="mt-8 text-center text-sm text-white/50">Sign in to upgrade.</p>
        ) : (
          <div className="mt-12 grid gap-5 sm:grid-cols-3">
            <PlanCard
              name="Free"
              price="$0"
              tagline="Feel the magic"
              features={["1 board", "3 hrs listening/week", "7-day retention", "No patterns"]}
              cta="Current plan"
              disabled
            />
            <PlanCard
              name="Pro"
              price="$12.99"
              tagline="For serious thinkers"
              highlight
              features={["Unlimited boards", "Unlimited listening", "Pattern analysis", "Weekly reports", "No watermark"]}
              cta={busy === "pro" ? "Redirecting…" : "Upgrade to Pro"}
              loading={busy === "pro"}
              disabled={!PRO_MONTHLY}
              onClick={() => start(PRO_MONTHLY, "pro", "subscription")}
            />
            <PlanCard
              name="Team"
              price="$29.99"
              tagline="Per board · 25 seats"
              features={["Everything in Pro", "25 participants", "Advanced patterns", "Priority processing"]}
              cta={busy === "team" ? "Redirecting…" : "Get Team"}
              loading={busy === "team"}
              disabled={!TEAM_MONTHLY}
              onClick={() => start(TEAM_MONTHLY, "team", "subscription")}
            />
          </div>
        )}

        {error && (
          <p className="mt-6 text-center text-sm text-rose-300">{error}</p>
        )}

        <div className="mt-10 text-center">
          <Link href="/dashboard" className="text-sm text-white/45 hover:text-white/75">
            ← Back to boards
          </Link>
        </div>
      </div>
    </main>
  );
}

function PlanCard({
  name,
  price,
  tagline,
  features,
  cta,
  highlight,
  disabled,
  loading,
  onClick,
}: {
  name: string;
  price: string;
  tagline: string;
  features: string[];
  cta: string;
  highlight?: boolean;
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
}) {
  return (
    <div
      className={
        "glass rounded-3xl p-6 " +
        (highlight ? "border-fuchsia-400/40 shadow-[0_0_50px_rgba(168,85,247,0.2)]" : "")
      }
    >
      <div className="flex items-baseline justify-between">
        <h3 className="text-lg font-semibold text-white">{name}</h3>
        {highlight && (
          <span className="rounded-full bg-fuchsia-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-fuchsia-300">
            Popular
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-white/45">{tagline}</p>
      <p className="mt-4 text-3xl font-semibold text-white">
        {price}
        <span className="text-sm font-normal text-white/40">/mo</span>
      </p>
      <ul className="mt-5 space-y-2">
        {features.map((f) => (
          <li key={f} className="flex items-center gap-2 text-sm text-white/70">
            <span className="text-fuchsia-400">✦</span>
            {f}
          </li>
        ))}
      </ul>
      <button
        onClick={onClick}
        disabled={disabled || loading}
        className={
          "mt-6 w-full rounded-xl py-3 text-sm font-semibold transition " +
          (disabled
            ? "cursor-default bg-white/5 text-white/30"
            : highlight
              ? "bg-fuchsia-500/90 text-white hover:bg-fuchsia-500"
              : "border border-white/15 text-white/80 hover:bg-white/10")
        }
      >
        {cta}
      </button>
    </div>
  );
}

function StaticNotice() {
  return (
    <DemoOnlyNotice
      intent="Go further"
      detail="Pro and Team plans unlock unlimited boards, listening, pattern analysis, and weekly reports. The free board already runs the full living-canvas experience — feel it first."
    />
  );
}
