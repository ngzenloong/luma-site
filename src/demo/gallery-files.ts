import { hints, keys, motionSettings, rendererFile, type Gallery } from './plan.ts';

export const fileOrder = ['plan', 'gallery', 'motion', 'labels', 'renderer', 'tests'] as const;
export type FileId = (typeof fileOrder)[number];

function diff(path: string, after: string[], before: string[] = []) {
  const rows = after.flatMap((line, i) =>
    before[i] === line
      ? [{ kind: ' ', line }]
      : [...(i < before.length ? [{ kind: '-', line: before[i] }] : []), { kind: '+', line }],
  );
  return {
    path,
    before,
    after,
    rows,
    adds: rows.filter((r) => r.kind === '+').length,
    removes: rows.filter((r) => r.kind === '-').length,
  };
}
export type FileView = ReturnType<typeof diff>;
export type GalleryFiles = Record<FileId, FileView>;

function motionSource(effect: Gallery['motion'], amount: number, release: number, fixed: boolean) {
  return [
    "export const effect = '" + effect + "'",
    'const strength = ' + amount,
    'const releaseMs = ' + release,
    '',
    'function update(input) {',
    '  draw(effect, input, strength)',
    fixed ? '  if (moving()) requestFrame()' : '  requestFrame()',
    '}',
    ...(fixed ? ['', 'onInput(wake)'] : []),
  ];
}

export function galleryFiles(p: Gallery, fixed = true, answered = keys.length): GalleryFiles {
  const { amount, release } = motionSettings(p);
  const plan = [
    '# Living Light',
    '- Show five studies, one at a time.',
    '- Open with ' + p.art + '.',
    '- ' + p.motion + ' · ' + hints[p.motion],
    '- Render with ' + p.engine + '.',
    '- Verify rest, wake and reduced motion.',
  ];
  const file = rendererFile[p.engine];
  return {
    plan: diff('PLAN.md', plan.slice(0, answered >= keys.length ? plan.length : 2 + answered)),
    gallery: diff('Gallery.tsx', [
      "import { createSurface } from './render/" + file + "'",
      "import { studies } from './art'",
      '',
      "const first = '" + p.art + "'",
      'const pieces = order(studies, first)',
      '',
      'export function Gallery() {',
      '  return <Stage pieces={pieces}',
      '    render={createSurface}',
      '    onKeyDown={navigate} />',
      '}',
    ]),
    motion: diff(
      'motion.ts',
      motionSource(p.motion, amount, release, fixed),
      motionSource(p.motion, 1, 0, false),
    ),
    labels: diff('labels.ts', [
      "export const title = 'Living Light'",
      "export const hint = '" + hints[p.motion] + "'",
      "export const next = 'Next artwork'",
      "export const back = 'Previous artwork'",
    ]),
    renderer: diff('render/' + file + '.ts', [
      "import { project } from '../geometry'",
      '',
      'export function createSurface(node) {',
      ...{
        WebGL: [
          "  const gl = node.getContext('webgl2')",
          '  const program = link(gl, vertex, fragment)',
          '  return pose => draw(gl, program, pose)',
        ],
        'Canvas 2D': [
          "  const ctx = node.getContext('2d')",
          '  return pose => paint(ctx, project(pose))',
        ],
        SVG: ["  const form = node.querySelector('g')", '  return pose => transform(form, pose)'],
      }[p.engine],
      '}',
    ]),
    tests: diff('gallery.test.ts', [
      "test('idle gallery sleeps', async () => {",
      '  await moveAndRelease()',
      '  await settled()',
      '  expect(await idleDraws(1000)).toBe(0)',
      '  expect(await wakeOnTouch()).toBe(true)',
      '})',
      '',
      "test('local input only', () => {",
      '  expect(savedCoordinates()).toBe(0)',
      '})',
    ]),
  };
}
