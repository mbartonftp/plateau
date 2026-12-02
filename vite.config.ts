import { defineConfig } from "vitest/config";

// The site is served from https://mbartonftp.github.io/plateau/
export default defineConfig({
  base: "/plateau/",
  build: { target: "es2020" },
  test: { environment: "node" }
});
