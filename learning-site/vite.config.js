import { defineConfig } from 'vite';

export default defineConfig({
  base: '/nanovllm/',
  server: { port: 5187, strictPort: true },
  build: { chunkSizeWarningLimit: 1800 },
});
