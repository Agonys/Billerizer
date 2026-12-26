import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// The browser talks to one origin: Vite serves the app and passes /api on to the API.
const server = {
  port: Number(process.env.WEB_PORT ?? 3000),
  // APP_URL and the Google client name this port, so never move to another one.
  strictPort: true,
  proxy: { '/api': { target: `http://localhost:${process.env.API_PORT ?? 3001}` } },
};

export default defineConfig({
  plugins: [
    tailwindcss(),
    // A single-page app: every address gets the same file, the router does the rest.
    sveltekit({ adapter: adapter({ fallback: 'index.html' }) }),
  ],
  server,
  preview: server,
});
