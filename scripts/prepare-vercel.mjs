import { access, cp, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import manifest from '../package.json' with { type: 'json' };
import vercel from '../vercel.json' with { type: 'json' };

const { outputDirectory: staticRoot, routes } = vercel;
const output = '.vercel/output';

const localAssets = new Set(routes.map(({ dest }) => dest).filter((dest) => dest?.startsWith('/')));
await Promise.all([...localAssets].map((asset) => access(join(staticRoot, asset.slice(1)))));
await mkdir('.vercel', { recursive: true });
const staging = await mkdtemp('.vercel/output-');

try {
  await cp(staticRoot, join(staging, 'static'), {
    recursive: true,
    filter: (path) => {
      const name = basename(path);
      return !name.startsWith('.') && name !== 'node_modules' && !name.endsWith('.map');
    },
  });
  const policy = join(staging, 'functions', 'api', 'analytics-policy.func');
  await mkdir(policy, { recursive: true });
  await cp('api/analytics-policy.mjs', join(policy, 'index.mjs'));
  await writeFile(
    join(policy, '.vc-config.json'),
    JSON.stringify(
      { runtime: 'nodejs' + manifest.engines.node, handler: 'index.mjs', launcherType: 'Nodejs' },
      null,
      2,
    ) + '\n',
  );
  await writeFile(
    join(staging, 'config.json'),
    JSON.stringify({ version: 3, routes }, null, 2) + '\n',
  );
  await rm(output, { recursive: true, force: true });
  await rename(staging, output);
} finally {
  await rm(staging, { recursive: true, force: true });
}
