import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Proxy avoids CORS + lets cookies work on localhost
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { "/api": "http://localhost:8000" } },
});
