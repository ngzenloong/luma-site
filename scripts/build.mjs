import { writeFile } from 'node:fs/promises';
import { build } from 'vite';

const config = { configFile: false, logLevel: 'warn', oxc: { jsx: { runtime: 'automatic' } } };
const target = 'es2022';
await build({
  ...config,
  ssr: {
    noExternal: true,
    external: ['react', 'react-dom', 'react-dom/server', 'react/jsx-runtime'],
  },
  build: {
    target,
    copyPublicDir: false,
    ssr: 'src/app/document.tsx',
    outDir: 'node_modules/.luma',
    rolldownOptions: { output: { entryFileNames: 'document.mjs' } },
  },
});
const { render, publicPages } = await import('../node_modules/.luma/document.mjs');
const { output } = await build({
  ...config,
  build: {
    target,
    outDir: 'out',
    cssCodeSplit: false,
    rolldownOptions: { input: 'src/app/client.tsx' },
  },
});
const entry = output.find((file) => file.type === 'chunk' && file.isEntry);
const style = output.find((file) => file.fileName.endsWith('.css'));
if (!entry || !style) throw Error('Missing landing script or stylesheet');

await writeFile(
  'out/index.html',
  render({
    entry: '/' + entry.fileName,
    styles: '/' + style.fileName,
    preload: [...entry.imports, ...entry.dynamicImports].map((file) => '/' + file),
  }),
);

const sitemap = new URL('sitemap.xml', publicPages[0]);
await writeFile('out/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${sitemap}\n`);
await writeFile(
  'out/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${publicPages.map((url) => `  <url><loc>${url}</loc></url>`).join('\n')}
</urlset>
`,
);
