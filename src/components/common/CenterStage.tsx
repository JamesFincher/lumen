import { ReactNode } from "react";
import { BackgroundField } from "@/components/canvas/BackgroundField";

interface Props {
  children: ReactNode;
  /** Narrow the content column. */
  narrow?: boolean;
}

/**
 * Shared full-viewport layout for standalone pages (landing, notices, errors).
 * Pins the cosmic background behind a centered content column so every
 * off-canvas screen shares the same dreamy staging as the living board.
 */
export function CenterStage({ children, narrow }: Props) {
  return (
    <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-6 py-16">
      <BackgroundField />
      <div
        className={`relative z-10 w-full text-center ${
          narrow ? "max-w-md" : "max-w-xl"
        }`}
      >
        {children}
      </div>
    </main>
  );
}
