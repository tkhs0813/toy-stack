import { defineConfig } from "vite";
import { resolve } from "node:path";
import { toyStackJsx } from "../packages/vite-plugin/src";

export default defineConfig({
  plugins: [toyStackJsx()],
  resolve: {
    alias: {
      "@toy-stack/reactivity": resolve(
        __dirname,
        "../packages/reactivity/src/index.ts",
      ),
      "@toy-stack/vdom": resolve(__dirname, "../packages/vdom/src/index.ts"),
      "@toy-stack/router": resolve(
        __dirname,
        "../packages/router/src/index.ts",
      ),
    },
  },
});
