import { defineConfig } from 'vite';

export default defineConfig({
  appType: 'mpa',
  optimizeDeps: { entries: ['src/app/client.tsx'] },
  server: { host: '127.0.0.1', port: 3000, strictPort: true },
  preview: { host: '127.0.0.1', port: 3000, strictPort: true, cors: false },
  build: { outDir: 'out' },
  plugins: [
    {
      name: 'luma-document',
      configureServer(server) {
        return () =>
          server.middlewares.use(async (req, res, next) => {
            const path = req.url?.split('?')[0];
            if (path !== '/' && path !== '/index.html') return next();
            try {
              const { render } = await server.ssrLoadModule('/src/app/document.tsx');
              const html = await server.transformIndexHtml(
                '/',
                render({ entry: '/src/app/client.tsx' }),
              );
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.end(html);
            } catch (error) {
              next(error);
            }
          });
      },
    },
  ],
});
