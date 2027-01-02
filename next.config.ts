import type { NextConfig } from "next";
import { version as firebaseVersion } from "firebase/package.json";

const browserEnv = {
  API_BASE_URL: process.env.API_BASE_URL,
  SOCKET_URL: process.env.SOCKET_URL,
  GOOGLE_MAPS_API_KEY: process.env.GOOGLE_MAPS_API_KEY,
  BASE_API: process.env.BASE_API,
  DEFAULT_PRODUCT_IMAGE: process.env.DEFAULT_PRODUCT_IMAGE,
  FIREBASE_API_KEY: process.env.FIREBASE_API_KEY,
  FIREBASE_AUTH_DOMAIN: process.env.FIREBASE_AUTH_DOMAIN,
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
  FIREBASE_STORAGE_BUCKET: process.env.FIREBASE_STORAGE_BUCKET,
  FIREBASE_MESSAGING_SENDER_ID: process.env.FIREBASE_MESSAGING_SENDER_ID,
  FIREBASE_APP_ID: process.env.FIREBASE_APP_ID,
  FIREBASE_VAPID_KEY: process.env.FIREBASE_VAPID_KEY,
};

// Without it the panel would be built against localhost and go live broken.
if (!browserEnv.API_BASE_URL) {
  throw new Error("API_BASE_URL is not set.");
}

const nextConfig: NextConfig = {
  images: {
    /**
     * Vercel's image optimizer is off.
     *
     * On 26 Sep 2026 every `/_next/image` request on
     * `test.vendor-food.deligo.pt` answered **402
     * `OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED`** — the project's optimization
     * quota was spent — so every product picture rendered as a broken box, the
     * new ones worst of all: an image already in the CDN cache still appeared,
     * one saved that day had never been optimized and never could be.
     *
     * The source images are already WebP served from our own storage, so the
     * optimizer was buying resizing and edge caching, not format conversion.
     * Turning it off trades those for images that load. Remove this line once
     * the quota is raised, and keep `remotePatterns` either way — it is what
     * allows the hosts in the first place.
     */
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },

  // ✅ Fix for Turbopack + Webpack conflict (Next.js 16+)
  turbopack: {},

  // Next copies these into the client bundle at build time: the browser needs
  // them, and their names have no NEXT_PUBLIC_ prefix. They are all public, so
  // never add a secret (JWT, DeepL, email password) here.
  env: {
    ...browserEnv,
    // The installed Firebase version
    FIREBASE_SDK_VERSION: firebaseVersion,
  },

  // ✅ Webpack config to inject Firebase version dynamically
  webpack: (config, { isServer, webpack }) => {
    if (!isServer) {
      config.plugins.push(
        new webpack.DefinePlugin({
          FIREBASE_VERSION: JSON.stringify(firebaseVersion),
        })
      );
    }

    return config;
  },

  // Optional but recommended: Better headers for SW file
  async headers() {
    return [
      {
        source: "/firebase-messaging-sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
        ],
      },
    ];
  },
};

export default nextConfig;