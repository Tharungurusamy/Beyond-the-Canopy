import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // Pre-bundling makes the spectrogram plugin look for Node workers, which logs a warning.
  optimizeDeps: { exclude: ["wavesurfer.js"] },
  server: { port: 5173, strictPort: true },
})
