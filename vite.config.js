import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import path from "path";

export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [vue()],
  build: {
    outDir: "dist",
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.html"),
      },
      output: {
        entryFileNames: "assets/[name].js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name].[ext]",
      },
    },
    minify: mode === "debug" ? false : "terser", //false for debugging
    terserOptions: {
      compress: {
        // 只删调试日志，保留 console.warn/error。
        // 正式版出问题时 drop_console:true 会把所有报错抹成 void 0，无法排查。
        pure_funcs: ["console.log"],
        drop_debugger: true,
      },
    },
  },
  server: {
    port: 3000,
    cors: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
