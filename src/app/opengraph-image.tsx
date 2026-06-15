import { ImageResponse } from "next/og";

/**
 * Open Graph / social share image (1200×630). Echoes the landing aesthetic:
 * wordmark + tagline over the cosmic gradient with a hero orb. Satori (the
 * renderer) is strict about CSS, so gradients use explicit geometry and every
 * multi-child div is a flex container.
 */
export const alt = "Lumen — your conversations, alive";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          padding: "0 90px",
          background: "linear-gradient(160deg, #0a0a1a 0%, #120a26 50%, #0a0a1a 100%)",
          color: "white",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Hero orb, top-right */}
        <div
          style={{
            position: "absolute",
            right: 90,
            top: 150,
            width: 200,
            height: 200,
            borderRadius: "9999px",
            background:
              "radial-gradient(circle at 36% 30%, #d8b4fe 0%, #8b5cf6 40%, #6d28d9 72%, #1a0a2e 100%)",
            boxShadow: "0 0 100px 20px rgba(168,85,247,0.5)",
            display: "flex",
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: "9999px",
              background: "rgba(255,255,255,0.4)",
              marginLeft: 42,
              marginTop: 38,
            }}
          />
        </div>
        {/* Smaller accent orbs */}
        <div
          style={{
            position: "absolute",
            right: 320,
            top: 110,
            width: 40,
            height: 40,
            borderRadius: "9999px",
            background: "#4a9eff",
            boxShadow: "0 0 40px 6px rgba(74,158,255,0.6)",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 200,
            top: 400,
            width: 28,
            height: 28,
            borderRadius: "9999px",
            background: "#22c55e",
            boxShadow: "0 0 30px 5px rgba(34,197,94,0.5)",
          }}
        />

        <div style={{ display: "flex", fontSize: 96, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1 }}>
          Lumen
        </div>
        <div style={{ display: "flex", fontSize: 44, fontWeight: 600, marginTop: 18, color: "rgba(255,255,255,0.92)" }}>
          Your conversations, alive.
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 26,
            marginTop: 20,
            color: "rgba(255,255,255,0.5)",
            maxWidth: 620,
            lineHeight: 1.4,
          }}
        >
          A living board that turns meetings, brainstorms, and voice notes into a growing constellation of ideas.
        </div>
      </div>
    ),
    { ...size },
  );
}
