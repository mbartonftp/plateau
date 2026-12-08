import { copyFileSync } from "node:fs";
import { defineConfig } from "vitest/config";

// mbartonftp.github.io/plateau/ is now only a forwarding page to https://geogames-tau.vercel.app/plateau/.
// 404.html is the same page, so every old link forwards.
export default defineConfig({
  base: "/plateau/",
  build: { target: "es2020" },
  plugins: [{
    name: "forward-everywhere",
    apply: "build",
    closeBundle() { copyFileSync("dist/index.html", "dist/404.html"); }
  }],
  test: { environment: "node" }
});
