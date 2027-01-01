import type { NextConfig } from "next";

const isStaticExport = process.env.NEXT_OUTPUT === "export";

const nextConfig: NextConfig = {
  reactCompiler: true,
  ...(isStaticExport
    ? {
        output: "export" as const,
      }
    : {
        outputFileTracingExcludes: {
          "/soc": ["./public/**/*"],
          "/soc/[code]": ["./public/**/*"],
          "/states": ["./public/**/*"],
          "/states/[state]": ["./public/**/*"],
        },
        async redirects() {
          return [
            {
              source: "/find",
              destination: "/employers",
              permanent: true,
            },
          ];
        },

        // This function sets headers for your static files and app routes
        async headers() {
          return [
            {
              source: "/:path*",
              headers: [
                {
                  key: "X-Frame-Options",
                  value: "DENY",
                },
                {
                  key: "X-Content-Type-Options",
                  value: "nosniff",
                },
                {
                  key: "Referrer-Policy",
                  value: "strict-origin-when-cross-origin",
                },
                {
                  key: "Permissions-Policy",
                  value: "camera=(), microphone=(), geolocation=(self)",
                },
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000; includeSubDomains",
                },
                {
                  key: "Content-Security-Policy",
                  value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
                },
                {
                  key: "Content-Security-Policy-Report-Only",
                  value:
                    "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.tiles.mapbox.com https://api.mapbox.com https://www.google-analytics.com https://www.googletagmanager.com; font-src 'self' data:; connect-src 'self' https://api.mapbox.com https://events.mapbox.com https://*.tiles.mapbox.com https://raw.githubusercontent.com https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://cloudflareinsights.com; worker-src 'self' blob:; child-src blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
                },
              ],
            },
            {
              // TARGET 1: Versioned wage files (e.g., /jobs-2026-27/15-1252.json)
              // These effectively never change, so we cache them aggressively
              source: "/jobs-2026-27/:path*",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=31536000, immutable", // Cache for 1 year
                },
              ],
            },
            {
              // Parallel projected Feb 2027 estimate files (versioned by directory name)
              source: "/jobs-2027-est/:path*",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=31536000, immutable",
                },
              ],
            },
            {
              // TARGET 2: Images and Icons (svg, ico, png, etc)
              source: "/:all*(svg|jpg|png|ico)",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=31536000, immutable",
                },
              ],
            },
            {
              // Generated employer reference data updates quarterly when new DOL LCA data arrives
              // and is cache-busted with ?v=LCA_DATA_VERSION (mirrors public/_headers).
              source: "/db/:path*",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=31536000, immutable",
                },
              ],
            },
            {
              source: "/employer-profiles-index.json",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=86400",
                },
              ],
            },
            {
              // Small reference files are replaced by new names when data changes.
              source: "/:path*(soc_data|soc_search_index|counties).json",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=31536000, immutable",
                },
              ],
            },
            {
              // Versioned county geometry (GeoJSON legacy + TopoJSON v3)
              source: "/county-geometry-v2.geojson",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=31536000, immutable",
                },
              ],
            },
            {
              source: "/county-geometry-v3.topojson",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=31536000, immutable",
                },
              ],
            },
          ];
        },
      }),
};

export default nextConfig;
