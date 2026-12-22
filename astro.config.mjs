// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// In production the Worker (src/worker.ts) serves every /blog/<slug>/ URL with the
// shared /blog/post/ page, and the page fetches the article from the CMS by slug.
// The dev server only knows the slugs listed in getStaticPaths, so mirror the Worker here
// and let any slug (for example a post newly published in the CMS) load locally.
const blogPostDevRewrite = {
  name: 'blog-post-dev-rewrite',
  /** @param {import('vite').ViteDevServer} server */
  configureServer(server) {
    server.middlewares.use((/** @type {import('http').IncomingMessage} */ req, _res, next) => {
      const match = req.url?.match(/^\/blog\/([^/?#]+)\/?(\?[^#]*)?$/);
      if (match && match[1] !== 'post') req.url = '/blog/post/' + (match[2] ?? '');
      next();
    });
  },
};

export default defineConfig({
  site: 'https://www.ralvie.ai',
  output: 'static',
  integrations: [react()],
  vite: {
    plugins: [tailwindcss(), blogPostDevRewrite],
    ssr: {
      external: ['three'],
    },
  },
});
