import type { SceneKey } from '../../demo/chapters';

type Camera = readonly [x: number, y: number, z: number];
const center: Camera = [0, 0, 0];

export const viewpoints: Record<SceneKey, Camera> = {
  desktop: center,
  plan: [-0.24, 0.09, -0.08],
  cloud: [-0.05, -0.18, -0.18],
  tools: [0.22, -0.08, -0.12],
  team: [0.11, 0.17, 0.03],
  search: center,
  history: center,
  mobile: center,
};

export function lightProgress(elapsed: number, duration: number) {
  if (duration <= 0 || elapsed >= duration) return 1;
  const t = Math.max(0, elapsed / duration);
  return t * t * (3 - 2 * t);
}

export const perspective = `
uniform vec3 camera;

vec4 projectScene(vec3 world, float distanceToOrigin, vec2 lens) {
  vec3 eye = camera + vec3(0., 0., distanceToOrigin);
  vec3 back = normalize(vec3(camera.xy * .6, eye.z));
  vec3 right = normalize(cross(vec3(0., 1., 0.), back));
  vec3 up = cross(back, right);
  vec3 view = world - eye;
  vec2 plane = vec2(dot(view, right), dot(view, up));
  return vec4(plane * lens, 0., -dot(view, back));
}
`;
