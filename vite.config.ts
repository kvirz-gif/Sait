import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Relative asset paths work on both the custom domain and /Sait/ GitHub Pages URL.
  base: "./",
  plugins: [react()],
});
