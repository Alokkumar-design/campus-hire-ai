import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  root: "client",
  plugins: [react()],
  build: { outDir: "../dist", emptyOutDir: true },
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:3001",
        // Keep the browser's Host header so same-origin checks on the API
        // see localhost:5173 instead of the proxy target localhost:3001.
        changeOrigin: false,
      },
    },
  },
});
