import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// base relatif supaya jalan di GitHub Pages (subfolder) maupun hosting lain
export default defineConfig({ base: "./", plugins: [react(), tailwindcss()] });
