import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Base path defaults to "/" — the site is served from the custom domain
// pennymoments.com (see apps/landing/public/CNAME). For GitHub project
// pages instead, set VITE_BASE=/family-coin-companion/ in the workflow.
// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    base: env.VITE_BASE || "/",
  };
});
