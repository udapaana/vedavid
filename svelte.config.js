import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
export default {
  preprocess: vitePreprocess(),
  kit: {
    // Every page is one shell, and the texts are files: Cloudflare serves both by itself, and only /api/* runs code.
    // These two are for Cloudflare Pages. A Worker reads the same from wrangler.jsonc.
    adapter: adapter({ routes: { include: ['/api/*'], exclude: [] }, fallback: 'spa' })
  }
};
