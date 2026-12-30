import { defineConfig } from "vite";

export default defineConfig({
  base: "/geetcode/",
  build: {
    rollupOptions: {
      input: {
        main: "index.html",
        stats: "stats.html",
      },
    },
  },
});
