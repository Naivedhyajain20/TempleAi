export default {
  env: {
    NEXT_PUBLIC_SOMPATH_POLL:
      process.env.VERCEL || process.env.DATABASE_URL ? "1" : "0",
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
