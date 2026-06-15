"use client";

/**
 * Root error boundary — renders in place of <html> when the root layout itself
 * throws. Must define its own <html>/<<body> since the app shell is gone.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "1.5rem",
          background:
            "radial-gradient(1000px 700px at 20% 15%, rgba(74,158,255,0.10), transparent 60%), radial-gradient(900px 700px at 80% 25%, rgba(168,85,247,0.12), transparent 62%), linear-gradient(160deg, #0a0a1a 0%, #120a26 45%, #0a0a1a 100%)",
          color: "rgba(255,255,255,0.9)",
          fontFamily: "system-ui, -apple-system, sans-serif",
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: 420 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>✦</div>
          <h1 style={{ fontSize: 24, fontWeight: 600, margin: 0 }}>
            Lumen lost its footing
          </h1>
          <p style={{ marginTop: 12, fontSize: 14, color: "rgba(255,255,255,0.55)", lineHeight: 1.6 }}>
            A critical error occurred. Reload to return to your living board —
            your data is safe.
          </p>
          {error.digest && (
            <p style={{ marginTop: 12, fontFamily: "monospace", fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
              ref {error.digest}
            </p>
          )}
          <button
            onClick={reset}
            style={{
              marginTop: 24,
              padding: "12px 28px",
              borderRadius: 9999,
              border: "none",
              background: "rgba(217,70,239,0.9)",
              color: "white",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
