import { viewpoints } from './aurora-camera.ts';
import type { SceneKey } from '../../demo/chapters';

export const profiles = {
  desktop: { name: 'Cobalt', hue: 259, folds: 62, turn: 1 },
  plan: { name: 'Vermilion', hue: 28, folds: 48, turn: -1 },
  cloud: { name: 'Glacier', hue: 184, folds: 73, turn: 1 },
  tools: { name: 'Amber', hue: 71, folds: 57, turn: -1 },
  team: { name: 'Orchid', hue: 310, folds: 88, turn: -1 },
  search: { name: 'Lagoon', hue: 219, folds: 37, turn: 1 },
  history: { name: 'Rose', hue: 352, folds: 66, turn: -1 },
  mobile: { name: 'Iris', hue: 281, folds: 90, turn: -1 },
} as const satisfies Record<SceneKey, { name: string; hue: number; folds: number; turn: 1 | -1 }>;

function rgb(L: number, C: number, hue: number) {
  const radians = (hue * Math.PI) / 180;
  const a = C * Math.cos(radians),
    b = C * Math.sin(radians);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function hex(L: number, chroma: number, hue: number) {
  let color = rgb(L, chroma, hue);
  while (chroma > 0.001 && color.some((v) => v < 0 || v > 1)) {
    chroma *= 0.92;
    color = rgb(L, chroma, hue);
  }
  return (
    '#' +
    color
      .map((v) => {
        const srgb = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
        return Math.round(Math.min(1, Math.max(0, srgb)) * 255)
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}

function softenChroma(hex: string) {
  const rgb = [1, 3, 5].map((index) => Number.parseInt(hex.slice(index, index + 2), 16));
  const gray = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  return (
    '#' +
    rgb
      .map((channel) =>
        Math.round(gray + (channel - gray) * 0.82)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

function spectrum(hue: number, arc: number, intensity: number) {
  const tone = (light: number, saturation: number, offset: number = 0) =>
    hex(light, saturation * intensity, hue + offset * arc);
  return [
    tone(0.48, 0.16, 0.2),
    tone(0.68, 0.16, 0),
    hex(0.9, 0.022, hue + 180),
    tone(0.818, 0.12, -0.7),
    tone(0.58, 0.165, -0.3),
    tone(0.34, 0.098, 1),
    tone(0.68, 0.16, 1),
  ].map(softenChroma);
}

const pixelBudget = 580_000;
export function lightBufferSize(width: number, height: number, bottom: number, side: number) {
  const outputWidth = width + 2 * side;
  const scale = Math.min(1, Math.sqrt(pixelBudget / (outputWidth * height)));
  const pixels = (length: number) => Math.max(1, Math.round(length * scale));
  return {
    width: pixels(width),
    height: pixels(height),
    canvasWidth: pixels(outputWidth),
    canvasHeight: pixels(height + bottom),
  };
}

const orbit = 174_000;
export function auroraSettings(
  scene: SceneKey,
  random: () => number = Math.random,
  origin?: readonly number[],
) {
  const base = profiles[scene];
  const hue = (base.hue + random() * 12 - 6 + 360) % 360;
  const arc = base.turn * (17 + random() * 17);
  const intensity = 0.83 + random() * 0.23;
  const colors = spectrum(hue, arc, intensity);
  return {
    camera: viewpoints[scene],
    hue,
    colors,
    arc,
    intensity,
    strands: Array.from({ length: 4 }, (_, i) =>
      origin ? origin[i] + (random() - 0.5) * 2.4 : random() * 2 * Math.PI,
    ),
    weights: [0.92 + random() * 0.12, 0.72 + random() * 0.32, 0.76 + random() * 0.44],
    structure: base.folds + (random() - 0.5) * 18,
    period: orbit * (0.96 + random() * 0.17),
  };
}

export type Sky = ReturnType<typeof auroraSettings>;

export function betweenSkies(start: Sky, next: Sky, amount: number): Sky {
  if (amount <= 0) return start;
  if (amount >= 1) return next;
  const lerp = (a: number, b: number) => a + (b - a) * amount;
  const hueDelta = next.hue - start.hue;
  const hue = start.hue + (hueDelta - 360 * Math.round(hueDelta / 360)) * amount;
  const arc = lerp(start.arc, next.arc);
  const intensity = lerp(start.intensity, next.intensity);
  return {
    ...next,
    camera: [
      lerp(start.camera[0], next.camera[0]),
      lerp(start.camera[1], next.camera[1]),
      lerp(start.camera[2], next.camera[2]),
    ],
    hue,
    arc,
    intensity,
    colors: spectrum(hue, arc, intensity),
    strands: start.strands.map((v, i) => lerp(v, next.strands[i])),
    weights: start.weights.map((v, i) => lerp(v, next.weights[i])),
    structure: lerp(start.structure, next.structure),
    period: lerp(start.period, next.period),
  };
}
