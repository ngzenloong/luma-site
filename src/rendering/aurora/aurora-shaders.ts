import { perspective } from './aurora-camera';

export const ribbonVertex = `#version 300 es
layout(location=0) in vec2 samplePoint;
uniform float aspect, phase, folds;
uniform vec4 shape;
uniform vec3 weight;
${perspective}
uniform vec3 pointer;
out vec2 ribbon;
out vec3 lighting;

void main() {
  float u = samplePoint.x;
  float t = samplePoint.y;
  float layer = float(gl_InstanceID);
  float longitude = (u - .5) * 3.5;
  float time = phase;
  float wave = .51 * sin(shape.x + 2.7 * time) + .22 * sin(shape.w - 4.1 * time);
  float wavelet = sin(11. * longitude + shape.y + 3.4 * time);
  float drift = .055 * sin(2.8 * longitude - 4.7 * time + shape.w + layer)
              + .032 * sin(5.1 * longitude + 6.4 * time + shape.x - layer);
  float crest = -.245 + .73 * longitude
    + (.213 + .07 * folds) * cos(longitude * 4.35 - 2.35 + wave)
    + .07 * wavelet;
  float fold = sin(4. * longitude - 1.1 + shape.z * .48 + 1.85 * time);
  float depth = .33 + .51 * fold + .17 * sin(9. * longitude + shape.x + time) - layer * .84;
  float twist = .19 + .46 * cos(longitude * 5. - 2.5 + wave) + layer * .13;
  float height = (t-.35) * (2.48 + .30 * fold);
  float slope = layer < .5 ? crest : (layer < 1.5 ? -.08 - .33 * longitude + .26 * fold : crest - .34);
  vec3 world = vec3(
    1.6 * (longitude * 2.22 + height * (.17 + .038 * wavelet)),
    (slope + drift) * 2.1 + height * cos(twist),
    depth + height * sin(twist)
  );
  float portrait = 1. - smoothstep(.36, 1.55, aspect);
  vec2 framing = layer < .5 ? vec2(-1.26, 1.03) :
    (layer < 1.5 ? vec2(.66, -.22) : vec2(.32, -.25));
  world.xy += portrait * framing;
  vec2 lens = 2.7 * max(1., aspect / 2.25) * vec2(1. / aspect, 1.);
  vec4 point = projectScene(world, 5.85, lens);
  vec2 screen = point.xy / point.w;
  vec2 displacement = (screen - pointer.xy) * vec2(aspect, 1.);
  float reach = exp(-dot(displacement, displacement) * 5.15);
  world.y += pointer.z * reach * (.122 - .36 * displacement.y);
  world.z += pointer.z * reach * .24;
  gl_Position = projectScene(world, 5.85, lens);
  lighting = vec3(weight[gl_InstanceID] * (1. + .18 * pointer.z * reach), fold, layer);
  ribbon = samplePoint;
}
`;

export const ribbonFragment = `#version 300 es
precision highp float;
uniform vec3 color, shade, pearl;
uniform vec4 shape;
uniform float phase;
in vec2 ribbon;
in vec3 lighting;
out vec4 result;

void main() {
  float x=(ribbon.x-.5)*3.5;
  float t=ribbon.y;
  float layer=lighting.z;
  float offset=t-.35-.02*sin(9.*x+shape.z+phase);
  float distance=abs(offset);
  float crest=exp(-distance*distance*420.);
  float halo=exp(-distance*distance*43.);
  float curtain=exp(-distance*(offset<0.?19.:5.));
  float thread=x+.017*sin(8.*x+shape.w+phase)+.013*t;
  float filaments=.82+.068*sin(thread*92.+shape.y)+.025*cos(thread*174.+phase);
  float pool=.59+.41*cos(4.8*x-2.58+.68*sin(shape.w+3.3*phase));
  float highlight = .20 + .80 * pool;
  float layerWeight=layer<.5?1.:(layer<1.5?.42:.36);
  float energy=lighting.x*layerWeight*(.84+.16*lighting.y)*filaments;
  float shadeStrength=.19+.24*highlight;
  vec3 radiance=shade*curtain*shadeStrength + color*halo*(.20+.33*highlight)
    + mix(color,pearl,.59)*crest*(.20+.42*highlight);
  vec3 ambient = mix(shade,pearl,.23) * (.055 + .044*highlight) * exp(-distance*distance*13.);
  radiance += ambient - radiance * .135;
  result = vec4(radiance * energy * smoothstep(0.,.15,t) * (1.-smoothstep(.8,1.,t)), 1.);
}
`;

export const screenVertex = `#version 300 es
layout(location=0) in vec2 vertex;
out vec2 uv;
void main() {
  uv = vertex * .5 + .5;
  gl_Position = vec4(vertex, 0., 1.);
}
`;

export const blurFragment = `#version 300 es
precision mediump float;
uniform sampler2D source;
uniform vec2 delta;
in vec2 uv;
out vec4 result;
void main() {
  vec3 c = texture(source, uv).rgb * .22;
  c += (texture(source, uv + delta * 1.38).rgb + texture(source, uv - delta * 1.38).rgb) * .30;
  c += (texture(source, uv + delta * 3.28).rgb + texture(source, uv - delta * 3.28).rgb) * .09;
  result = vec4(c, 1.);
}
`;

export const composeFragment = `#version 300 es
precision highp float;
uniform sampler2D source, haze;
uniform vec4 crop;
uniform vec4 resolution;
uniform float inlineSpill;

in vec2 uv;
out vec4 result;
vec2 sceneUV(vec2 pixel) {
  return vec2((pixel.x - inlineSpill) / resolution.x, 1. - pixel.y / resolution.y);
}
void main() {
  vec2 pixel = vec2(uv.x, 1. - uv.y) * resolution.zw;
  vec2 projected = sceneUV(pixel);
  vec3 glow = texture(haze, projected).rgb;
  vec3 exact = texture(source, projected).rgb;
  vec2 nearest = clamp(pixel, crop.xy, crop.zw);
  vec2 separation = pixel - nearest;
  float d = length(separation);
  float boundary = 1. - step(.01, d);
  vec2 edgeUV = sceneUV(nearest);
  float reach = clamp(resolution.y * .28, 118., 236.);
  float attenuation = pow(1. - smoothstep(0., reach, d), 1.35);
  vec2 scatter = mix(edgeUV, projected, .39);
  float spread = max(0., separation.y) * .4 / resolution.x;
  vec3 edge = texture(haze, scatter).rgb * .5 +
    .25 * (texture(haze, scatter+vec2(spread,0.)).rgb + texture(haze, scatter-vec2(spread,0.)).rgb);
  vec3 reflected = mix(glow, edge, .64) * .43 * attenuation;
  vec3 radiance = mix(reflected, exact + glow * .36, boundary);
  float gray = dot(radiance, vec3(.2126, .7152, .0722));
  float noise = fract(sin(dot(gl_FragCoord.xy, vec2(17.109, 93.53))) * 41432.) - .5;
  radiance = max(vec3(0.), mix(vec3(gray), radiance, .87) * .92 + noise * .005 * smoothstep(.005, .03, gray));
  float coverage = max(radiance.r, max(radiance.g, radiance.b));
  result = vec4(radiance, mix(coverage, 1., boundary));
}
`;
