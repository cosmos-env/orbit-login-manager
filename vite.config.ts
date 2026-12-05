import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig({
  plugins: [solid()],
  server: { port: 5174, strictPort: true },
  build: {
    target: "safari13",
    lib: {
      entry: "src/index.tsx",
      formats: ["es"],
      fileName: "orbit-login-manager",
    },
    rollupOptions: {
      external: ["solid-js", "solid-js/web"],
    },
  },
});
