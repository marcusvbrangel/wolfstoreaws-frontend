import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath, URL } from "node:url";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "WOLFSTORE_");

  const catalogApiUrl = new URL(
    process.env.WOLFSTORE_CATALOG_API_URL ||
      env.WOLFSTORE_CATALOG_API_URL ||
      "https://o0s6q7xda3.execute-api.us-east-1.amazonaws.com/dev/catalog",
  );

  const catalogPath = catalogApiUrl.pathname.replace(/\/+$/, "");

  console.info(`[WolfStore] Backend: ${catalogApiUrl.href}`);

  return {
    plugins: [vue()],

    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },

    server: {
      host: "127.0.0.1",
      port: 5173,
      strictPort: true,

      proxy: {
        "/api/catalog": {
          target: catalogApiUrl.origin,
          changeOrigin: true,
          secure: true,
          timeout: 45000,
          proxyTimeout: 45000,

          rewrite: (path) => path.replace(/^\/api\/catalog/, catalogPath),
        },
      },
    },
  };
});
