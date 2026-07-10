import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base: "./" makes asset paths relative, so the same build works on
// Vercel, Netlify, and GitHub Pages without extra configuration.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
});
