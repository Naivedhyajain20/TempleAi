// Resolve the destination at build time. Keep browser requests same-origin.
const backend = process.env.SOMPATH_API_ORIGIN?.trim();
if (!backend && process.env.VERCEL_ENV === "production")
  throw Error(
    "Set SOMPATH_API_ORIGIN to the HTTPS Node service URL before deploying.",
  );
if (backend) {
  const url = new URL(backend);
  if (
    url.protocol !== "https:" ||
    backend !== url.origin ||
    [
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
      process.env.VERCEL_URL,
    ].includes(url.host)
  )
    throw Error(
      "Use a separate HTTPS backend origin without a path or trailing slash.",
    );
}

export default {
  async rewrites() {
    return {
      beforeFiles: backend
        ? [{ source: "/api/:path*", destination: backend + "/api/:path*" }]
        : [],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    // Only the offline pass reader needs an inline script.
    const policy = [
      "default-src 'none'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "script-src 'self' 'wasm-unsafe-eval' 'sha256-dEi8bgWFqVlHL4COl3BWDHr+mIPflVaWVcbOMmz1VG8='",
      "worker-src 'self' blob:",
      "connect-src 'self' blob:",
      "manifest-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob: https://*.tile.openstreetmap.org",
      "media-src 'self' blob:",
    ].join("; ");
    return [
      {
        source: "/:path*",
        headers: [
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Content-Security-Policy", value: policy }]
            : []),
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), geolocation=(self), microphone=()",
          },
        ],
      },
    ];
  },
  poweredByHeader: false,
};
