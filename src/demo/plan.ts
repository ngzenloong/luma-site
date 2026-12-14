export const choices = {
  art: ['Halo', 'Prism', 'Flare'],
  motion: ['Follow', 'Refract', 'Pulse'],
  engine: ['WebGL', 'Canvas 2D', 'SVG'],
} as const;
export type Decision = keyof typeof choices;
export type Plan = { [K in Decision]: (typeof choices)[K][number] };
export type Gallery = Plan & { edit: 'Original' | 'Soft' | 'Less' };
export const defaults: Gallery = {
  art: 'Halo',
  motion: 'Follow',
  engine: 'WebGL',
  edit: 'Original',
};
export const keys: Decision[] = ['art', 'motion', 'engine'];
export const less = { Follow: 'Less travel', Refract: 'Less separation', Pulse: 'Smaller pulse' };
export const hints = {
  Follow: 'Drag to guide the light.',
  Refract: 'Drag sideways to split the colors.',
  Pulse: 'Move toward the center to expand the glow.',
};
export const rendererFile = { 'Canvas 2D': 'canvas2d', SVG: 'svg', WebGL: 'webgl' };
export function motionSettings(p: Gallery) {
  return { amount: p.edit === 'Less' ? 0.48 : 1, release: p.edit === 'Soft' ? 280 : 0 };
}
