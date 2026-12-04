import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    headers: {
      "Content-Security-Policy": "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; script-src * 'unsafe-inline' 'unsafe-eval' data: blob:; script-src-elem * 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src * 'unsafe-inline'; img-src * data: blob:; style-src * 'unsafe-inline'; frame-src *;"
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom"],
  },
  optimizeDeps: {
    include: ["react", "react-dom", "@tanstack/react-query", "react-router-dom"],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router-dom", "@tanstack/react-query", "axios"],
          "vendor-mui": ["@mui/material", "@mui/icons-material", "@mui/lab", "@emotion/react", "@emotion/styled"],
          "vendor-motion": ["framer-motion"],
          "vendor-table": ["react-data-table-component", "styled-components"],
          "vendor-firebase": ["firebase/app", "firebase/auth"],
          "vendor-xlsx": ["xlsx-js-style"],
          "vendor-emoji": ["emoji-picker-react"],
          "vendor-socket": ["socket.io-client"],
        },
      },
    },
  },
})
