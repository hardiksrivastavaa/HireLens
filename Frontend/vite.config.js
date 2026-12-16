import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
  // ApexCharts alone is ~1 MB; it only loads with the Dashboard page.
  build: { chunkSizeWarningLimit: 1100 },
});
