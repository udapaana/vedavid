import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
export default {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter({
      // Every page is one shell, and the texts are files: Cloudflare serves both by itself.
      // Only what a reader sends, and what a paṇḍita reads, comes to the Function, and is counted as a request to it.
      routes: { include: ['/api/*'], exclude: [] },
      fallback: 'spa'
    })
  }
};
