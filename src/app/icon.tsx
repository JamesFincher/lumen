import { ImageResponse } from "next/og";

/**
 * App icon (favicon). Generated at build via Next.js's ImageResponse so we get
 * a crisp branded orb at all sizes without shipping raster binaries. Matches
 * the on-canvas orb aesthetic: a glowing orb on the deep cosmic void.
 *
 * `runtime: edge` is the recommended runtime for ImageResponse.
 */
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#06060f",
          borderRadius: "22%",
        }}
      >
        <div
          style={{
            width: 260,
            height: 260,
            borderRadius: "9999px",
            background:
              "radial-gradient(circle at 38% 32%, #d8b4fe 0%, #8b5cf6 38%, #6d28d9 70%, #1a0a2e 100%)",
            boxShadow: "0 0 120px 24px rgba(168,85,247,0.55)",
            display: "flex",
          }}
        >
          <div
            style={{
              width: 70,
              height: 70,
              borderRadius: "9999px",
              background: "rgba(255,255,255,0.35)",
              marginLeft: 54,
              marginTop: 46,
              filter: "blur(2px)",
            }}
          />
        </div>
      </div>
    ),
    { ...size },
  );
}
