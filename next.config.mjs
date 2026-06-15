/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Convex serves its client bundle; allow it as an image/asset origin if needed.
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**.convex.cloud" }],
  },
  // PWA-friendly headers
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // Allow mic capture in an installed PWA
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
