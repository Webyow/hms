import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const appDir = path.dirname(fileURLToPath(import.meta.url));
const repoDir = path.resolve(appDir, '../..');
export default defineConfig({
  root: appDir,
  plugins: [react()],
  resolve: { alias: {
    '@medicore/data': path.resolve(repoDir, 'packages/data/src/index.js'),
    '@medicore/ui': path.resolve(repoDir, 'packages/ui/src/index.jsx')
  }},
  server: { host: '0.0.0.0', port: 5173, strictPort: true },
  preview: { host: '0.0.0.0', port: 4173 },
  build: { outDir: path.resolve(repoDir, 'dist'), emptyOutDir: true, sourcemap: true }
});
