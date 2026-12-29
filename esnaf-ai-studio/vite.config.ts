import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
const api = 'http://127.0.0.1:8787';
export default defineConfig({ plugins: [react(), tailwindcss()], publicDir: false, build: { chunkSizeWarningLimit: 900, assetsInlineLimit: 0 }, server: { proxy: { '/api': api, '/d/': api, '/_site': api, '/sablon/': api } } });
