import { createApi } from "./server/api.mjs";
import { defineConfig, type ViteDevServer, type PreviewServer } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

function connect(server: ViteDevServer | PreviewServer) {
  const api = createApi(process.env.SOMPATH_DB);
  server.middlewares.use("/api", api);
  server.httpServer?.once("close", () => api.close());
}
export default defineConfig(({ mode }) => ({
  envDir: false,
  optimizeDeps: { include: ["onnxruntime-web/wasm"] },
  server: {
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/server/**", "**/*.sqlite*"] },
    host: "127.0.0.1",
    port: 8080,
    allowedHosts: [
      ".trycloudflare.com",
      "localhost",
      "127.0.0.1",
      ".ngrok-free.app",
      ".ngrok-free.dev",
    ],
  },
  plugins: [
    {
      name: "sompath-api",
      configureServer: connect,
      configurePreviewServer: connect,
    },
    react(),
    mode === "development" && componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
