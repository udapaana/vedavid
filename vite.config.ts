import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sveltekit()],
  optimizeDeps: { exclude: ['shlesha'] },
  build: { target: 'esnext' },
  server: { watch: { ignored: ['**/static/data/**'] } }
});
