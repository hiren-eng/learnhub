import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev-only: allows loading the dev server over 127.0.0.1 as well as localhost.
  // Without this, Next blocks the cross-origin dev/HMR requests and client JS
  // never hydrates on the other host.
  allowedDevOrigins: ["127.0.0.1"],

  // The catalog and library moved to the URLs the product spec names
  // (/courses, /my-learning). Permanent so search engines and any link already
  // shared move with them — this platform teaches SEO; its own redirects
  // should be right.
  async redirects() {
    return [
      { source: "/explore", destination: "/courses", permanent: true },
      { source: "/explore/:slug", destination: "/courses/:slug", permanent: true },
      { source: "/my-courses", destination: "/my-learning", permanent: true },
    ];
  },
};

export default nextConfig;
