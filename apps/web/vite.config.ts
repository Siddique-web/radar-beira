import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const api = process.env.VITE_PROXY_TARGET ?? 'http://localhost:4000';
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, port: 5173,
    proxy: {
      '/api': api, '/uploads': api, '/demo': api,
      '/socket.io': { target: api, ws: true }
    }
  }
});
