import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
    // OneDrive can lock large public images while syncing; watching them
    // crashes the dev server on Windows. They are copied on build anyway.
    watch: {
      ignored: [
        '**/public/buddhaimage.jpg',
        '**/public/buddhaimage.png',
        '**/public/imagesbud.jpg',
      ],
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
