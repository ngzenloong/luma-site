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
const { render } = await import('../node_modules/.luma/document.mjs');
const { output } = await build({
  ...config,
  build: {
    target,
    outDir: 'out',
    cssCodeSplit: false,
    rolldownOptions: { input: 'src/app/client.tsx' },
  },
});
const scripts = output.filter((file) => file.type === 'chunk');
const entry = scripts.find((file) => file.isEntry);
const style = output.find((file) => file.fileName.endsWith('.css'));
if (!entry || !style) throw Error('Missing landing script or stylesheet');

await writeFile(
  'out/index.html',
  render({
    entry: '/' + entry.fileName,
    styles: '/' + style.fileName,
    preload: scripts.filter((file) => !file.isEntry).map((file) => '/' + file.fileName),
  }),
);
