import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  base: "./",
  build: {
    outDir: "../site",
    emptyOutDir: false,
  },
  server: {
    port: 5173,
    proxy: {
      "/data": "http://localhost:8000",
      "/cities.json": "http://localhost:8000",
    },
  },
});
