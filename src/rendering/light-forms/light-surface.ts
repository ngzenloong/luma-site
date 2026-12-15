import { vectorSurface } from './light-vector.ts';
import { sourceFor } from './light-geometry.ts';
import type { AgentId } from '../../demo/gallery.ts';
import type { Gallery } from '../../demo/plan.ts';
import { motionSettings } from '../../demo/plan.ts';

export type Pose = { x: number; y: number };
export type Surface = {
  engine: Gallery['engine'];
  draw: (x: number, y: number, scale: number, split: number) => void;
  dispose: () => void;
};
export function paint(surface: Surface, p: Gallery, x: number, y: number) {
  const power = motionSettings(p).amount;
  const r = Math.min(1, Math.hypot(x, y));
  const spread = p.motion === 'Refract' ? 0.054 * power : 0;
  const distance =
    p.motion === 'Follow' ? 0.096 * power : p.motion === 'Refract' ? 0.046 * power : 0;
  surface.draw(
    distance * x,
    distance * y,
    1 + (p.motion === 'Pulse' ? 0.14 : 0.028) * power * r,
    spread * (x + 0.4 * y),
  );
}
export function converge(p: Gallery, pose: Pose, target: Pose, elapsed: number) {
  const tau = target.x || target.y ? 80 : motionSettings(p).release;
  const fraction = tau ? 1 - Math.exp(-elapsed / tau) : 1;
  for (const axis of ['x', 'y'] as const) {
    pose[axis] += (target[axis] - pose[axis]) * fraction;
    if (Math.abs(pose[axis] - target[axis]) < 0.004) pose[axis] = target[axis];
  }
  return pose.x !== target.x || pose.y !== target.y;
}
function canvas2d(el: HTMLCanvasElement, image: HTMLCanvasElement): Surface {
  const ctx = el.getContext('2d')!;
  const size = el.width;
  const channels = () =>
    [0, 1, 2].map((channel) => {
      const layer = document.createElement('canvas');
      layer.width = layer.height = size;
      const c = layer.getContext('2d')!;
      c.drawImage(image, 0, 0, size, size);
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = ['#f00', '#0f0', '#00f'][channel];
      c.fillRect(0, 0, size, size);
      return layer;
    });
  let layers: HTMLCanvasElement[] | undefined;
  return {
    engine: 'Canvas 2D',
    draw(x, y, scale, split) {
      ctx.clearRect(0, 0, size, size);
      ctx.globalCompositeOperation = 'lighter';
      const offset = (1 - scale) * 0.5;
      if (!split)
        ctx.drawImage(image, (offset + x) * size, (offset + y) * size, size * scale, size * scale);
      else
        (layers ??= channels()).forEach((l, i) =>
          ctx.drawImage(
            l,
            (offset + x + split * (i - 1)) * size,
            (offset + y) * size,
            size * scale,
            size * scale,
          ),
        );
    },
    dispose() {},
  };
}
function webgl(el: HTMLCanvasElement, image: HTMLCanvasElement, agent: AgentId): Surface | null {
  const gl = el.getContext('webgl2', {
    alpha: false,
    antialias: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;
  const program = gl.createProgram()!;
  const shaders = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map((type, i) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(
      shader,
      i === 0
        ? `#version 300 es
 uniform vec4 pose;
 uniform float kind;
 out vec2 uv;
 out vec3 normal;
 out float height;
 float relief(vec2 p){
   float r=length(p), a=atan(p.y,p.x+.0001);
   if(kind<.5)return .22*cos(p.y*6.)+.5*abs(p.x);
   if(kind<1.5)return sqrt(max(0.,1.-r*r));
   if(kind<2.5)return .56*(1.-r)+.10*r*cos(12.*a);
   if(kind<3.5)return .52*cos(3.*p.y)*cos(2.*p.x);
   return .46*(1.-r)+.16*cos(6.*a)*r;
 }
 void main(){
   const vec2 offsets[6]=vec2[6](vec2(0.),vec2(1,0),vec2(0,1),vec2(0,1),vec2(1,0),vec2(1));
   int cell=gl_VertexID/6;
   uv=(vec2(cell%64,cell/64)+offsets[gl_VertexID%6])/64.;
   vec2 p=uv*2.-1.;
   height=relief(p);
   vec2 slope=vec2(relief(p+vec2(.02,0))-height, relief(p+vec2(0,.02))-height);
   normal=normalize(vec3(-slope,.052));
   vec2 tilt=pose.xy*1.7;
   float z=dot(p,tilt);
   vec2 projected=(p*pose.z + pose.xy*(1.1+1.35*height))/(1.+z*.45);
   gl_Position=vec4(projected.x,-projected.y,0.,1.);
 }`
        : `#version 300 es
 precision highp float;
 uniform sampler2D art;
 uniform vec4 pose;
 in vec2 uv;
 in vec3 normal;
 in float height;
 out vec4 color;
 void main(){
   vec2 d=vec2(pose.w,0.)*(.54+.65*height);
   vec3 base=vec3(texture(art,uv+d).r,texture(art,uv).g,texture(art,uv-d).b);
   vec3 light=normalize(vec3(6.*pose.xy+vec2(pose.w*5.,-.14),1.));
   float luminance=dot(base,vec3(.21,.72,.07));
   float energy=clamp(length(pose.xy)*8.+abs(pose.w)*11.+(pose.z-1.)*5.,0.,1.);
   float spec=pow(max(dot(normalize(normal),light),0.),10.);
   vec3 lit=base*(.88+.16*dot(normalize(normal),light))+.20*luminance*spec;
   color=vec4(mix(base,lit,energy),1.);
 }`,
    );
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  shaders.forEach((s) => gl.deleteShader(s));
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.uniform1f(
    gl.getUniformLocation(program, 'kind'),
    { engineering: 0, design: 1, content: 2, security: 3, qa: 4 }[agent],
  );
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  const uniform = gl.getUniformLocation(program, 'pose');
  return {
    engine: 'WebGL',
    draw(x, y, s, d) {
      gl.uniform4f(uniform, x, y, s, d);
      gl.clearColor(0.027, 0.027, 0.031, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 64 * 64 * 6);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
export function mountSurface(
  host: HTMLElement,
  agent: AgentId,
  engine: Gallery['engine'],
  size: number,
  onLost: () => void,
): Surface {
  const diameter = Math.max(100, host.clientWidth);
  if (engine === 'SVG') return vectorSurface(host, agent, diameter);
  const image = sourceFor(agent, size, diameter);
  const canvas = () => {
    const el = document.createElement('canvas');
    el.width = el.height = size;
    return el;
  };
  let el = canvas();
  let surface: Surface | null = null;
  if (engine === 'WebGL') {
    surface = webgl(el, image, agent);
    if (!surface) el = canvas();
  }
  const active = surface ?? canvas2d(el, image);
  const lost = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  el.addEventListener('webglcontextlost', lost);
  host.replaceChildren(el);
  return {
    ...active,
    dispose() {
      el.removeEventListener('webglcontextlost', lost);
      active.dispose();
      el.remove();
    },
  };
}

export function motionDriver(surface: Surface, continuous = false) {
  const pose = { x: 0, y: 0 },
    target = { x: 0, y: 0 };
  let pending = false;
  let draws = 0;
  return {
    get draws() {
      return draws;
    },
    get moving() {
      return pending;
    },
    input(x: number, y: number) {
      if (x === target.x && y === target.y) return;
      target.x = x;
      target.y = y;
      pending = true;
    },
    tick(elapsed: number, settings: Gallery) {
      if (!continuous && !pending) return;
      pending = converge(settings, pose, target, elapsed);
      paint(surface, settings, pose.x, pose.y);
      draws++;
    },
  };
}
