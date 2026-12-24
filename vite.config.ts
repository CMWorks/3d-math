import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
    plugins: [react()],
    build: {
        // three.js, math.js and KaTeX are large, and the first screen needs all of them.
        chunkSizeWarningLimit: 2000,
    },
});
