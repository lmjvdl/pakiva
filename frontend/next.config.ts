import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: [
      "camera=()", "microphone=()", "geolocation=()", "payment=(self)", "usb=()", "serial=()", "bluetooth=()",
      "midi=()", "magnetometer=()", "gyroscope=()", "accelerometer=()", "display-capture=()", "interest-cohort=()",
    ].join(", "),
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "Origin-Agent-Cluster", value: "?1" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  // Content-Security-Policy is set per request in src/proxy.ts because it carries a nonce.
];

/**
 * Crawlers that get page metadata (title, canonical, robots, Open Graph) inside the initial <head> instead of
 * streamed after the body. Next.js's default list plus Googlebot (left out by default because it runs JS) and
 * crawlers common in Iran, so canonical/title of dynamic listing pages are visible without rendering.
 */
const htmlLimitedBots =
  /Googlebot|[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|TelegramBot|SkypeUriPreview|Yeti|googleweblight|torob|SemrushBot|AhrefsBot/i;

const mediaUrl = new URL(process.env.NEXT_PUBLIC_MEDIA_URL ?? "http://localhost:8000");

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  skipTrailingSlashRedirect: true,
  reactStrictMode: true,
  compress: true,
  htmlLimitedBots,
  images: {
    formats: ["image/avif", "image/webp"],
    // Next 16 only serves whitelisted qualities; 75 is the framework default, 85 our storefront default, 95 for hero/logos.
    qualities: [75, 85, 95],
    // Blocked in production (SSRF guard) unless the media host intentionally resolves to a private address.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production" || process.env.IMAGE_ALLOW_PRIVATE_HOST === "true",
    remotePatterns: [
      {
        protocol: mediaUrl.protocol.replace(":", "") as "http" | "https",
        hostname: mediaUrl.hostname,
        port: mediaUrl.port,
        pathname: "/media/**",
      },
    ],
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // The worker script must always be revalidated so updates reach installed clients.
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "text/javascript; charset=utf-8" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
