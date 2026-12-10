import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import basicSsl from "@vitejs/plugin-basic-ssl";

export default defineConfig({
  server: {
    host: true,
    proxy: {
      "/api": "http://127.0.0.1:8000",
      "/media": "http://127.0.0.1:8000",
    },
  },
  plugins: [react(), basicSsl(), VitePWA({
    registerType: "autoUpdate",
    manifest: {
      name: "SerrIA", short_name: "SerrIA", lang: "fr", start_url: "/", display: "standalone",
      background_color: "#fff8ec", theme_color: "#0f3d2e",
      icons: [
        { src: "icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    },
    workbox: { navigateFallback: "/index.html", navigateFallbackDenylist: [/^\/api/, /^\/admin/, /^\/media/] },
  })],
});