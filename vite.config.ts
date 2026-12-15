import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { featureAssets } from "./scripts/feature-assets.ts";

const base = process.env.BASE_PATH || "/";
export default defineConfig(({ command }) => ({
  base,
  publicDir: command === "build" ? false : "public",
  plugins: [
    featureAssets(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "prompt",
      includeAssets: [],
      manifest: {
        name: "EyeGym — A little rest for your eyes",
        short_name: "EyeGym",
        description: "Free, private, offline eye breaks.",
        theme_color: "#eff5f1",
        background_color: "#eff5f1",
        display: "standalone",
        start_url: base,
        scope: base,
        lang: "en",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "icon-maskable.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,wav,webmanifest}"],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: { target: "safari16" },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
}));
