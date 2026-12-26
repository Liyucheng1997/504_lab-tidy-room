import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
export default defineConfig({ base: './', plugins: [viteSingleFile()], server: { port: 5504, strictPort: true }, build: { chunkSizeWarningLimit: 4000, target: 'es2022' } });
