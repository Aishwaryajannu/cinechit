import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Lets `npm run dev` serve the files in api/ the same way Vercel does.
function localApi() {
  return {
    name: 'local-api',
    configureServer(server) {
      Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), ''));
      for (const name of ['create-user', 'tmdb', 'share']) {
        server.middlewares.use(`/api/${name}`, async (req, res) => {
          res.status = (code) => { res.statusCode = code; return res; };
          res.json = (body) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
          try {
            let raw = '';
            for await (const chunk of req) raw += chunk;
            req.body = raw ? JSON.parse(raw) : {};
            const { default: handler } = await server.ssrLoadModule(`/api/${name}.js`);
            await handler(req, res);
          } catch (e) {
            res.status(500).json({ error: e.message });
          }
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApi()],
  server: {
    proxy: {
      '/tmdb-img': { target: 'https://image.tmdb.org', changeOrigin: true, rewrite: (p) => p.replace('/tmdb-img', '/t/p') },
    },
  },
});
