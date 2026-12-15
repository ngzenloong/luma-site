import { lightBufferSize, type Sky } from './aurora';
import {
  blurFragment,
  composeFragment,
  ribbonFragment,
  ribbonVertex,
  screenVertex,
} from './aurora-shaders';

type GL = WebGL2RenderingContext;
type Program = {
  object: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
};

type View = {
  phase: number;
  sky: Sky;
  pointer: readonly [number, number, number];
};

function program(gl: GL, vertex: string, fragment: string, names: string[]): Program {
  const object = gl.createProgram()!;
  for (const [kind, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(object, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(object);
  if (!gl.getProgramParameter(object, gl.LINK_STATUS)) {
    const reason = gl.getProgramInfoLog(object) ?? 'Aurora program unavailable';
    gl.deleteProgram(object);
    throw new Error(reason);
  }
  return {
    object,
    uniforms: Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(object, name)])),
  };
}

function mesh(gl: GL, vertices: Float32Array, indices?: Uint16Array) {
  const array = gl.createVertexArray()!;
  const buffer = gl.createBuffer()!;
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const index = indices && gl.createBuffer();
  if (index && indices) {
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  }
  return {
    array,
    destroy() {
      gl.deleteBuffer(buffer);
      if (index) gl.deleteBuffer(index);
      gl.deleteVertexArray(array);
    },
  };
}

function sheet() {
  const columns = 138;
  const rows = 22;
  const vertices = new Float32Array((columns + 1) * (rows + 1) * 2);
  const indices = new Uint16Array(columns * rows * 6);
  let point = 0;
  let triangle = 0;
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= columns; x++) {
      vertices[point++] = x / columns;
      vertices[point++] = y / rows;
      if (x === columns || y === rows) continue;
      const top = y * (columns + 1) + x;
      const bottom = top + columns + 1;
      indices.set([top, bottom, top + 1, top + 1, bottom, bottom + 1], triangle);
      triangle += 6;
    }
  }
  return { vertices, indices };
}

function target(gl: GL) {
  const texture = gl.createTexture()!;
  const frame = gl.createFramebuffer()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  return {
    texture,
    frame,
    size(w: number, h: number) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    },
    destroy() {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(frame);
    },
  };
}

function color(gl: GL, at: WebGLUniformLocation | null, hex: string) {
  const rgb = Number.parseInt(hex.slice(1), 16);
  gl.uniform3f(at, (rgb >> 16) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255);
}

export function auroraRenderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    depth: false,
    stencil: false,
    antialias: false,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  });
  if (!context) return;
  const gl: GL = context;
  const surface = program(gl, ribbonVertex, ribbonFragment, [
    'aspect',
    'phase',
    'folds',
    'shape',
    'weight',
    'camera',
    'pointer',
    'color',
    'shade',
    'pearl',
  ]);
  const blur = program(gl, screenVertex, blurFragment, ['source', 'delta']);
  const compose = program(gl, screenVertex, composeFragment, [
    'source',
    'haze',
    'crop',
    'resolution',
    'inlineSpill',
  ]);
  const { vertices, indices } = sheet();
  const ribbons = mesh(gl, vertices, indices);
  const screen = mesh(gl, new Float32Array([-1, -1, 3, -1, -1, 3]));
  const light = target(gl);
  const horizontal = target(gl);
  const haze = target(gl);
  gl.clearColor(0, 0, 0, 1);
  gl.blendFunc(gl.ONE, gl.ONE);
  let width = 1;
  let height = 1;
  let outputWidth = 1;
  let outputHeight = 1;
  let inlineSpill = 0;
  let lightWidth = 1;
  let lightHeight = 1;
  let hazeWidth = 1;
  let hazeHeight = 1;

  function resize(w: number, h: number, bottomSpill = 0, sideSpill = 0) {
    inlineSpill = sideSpill;
    outputWidth = w + 2 * sideSpill;
    outputHeight = h + bottomSpill;
    width = w;
    height = h;
    const size = lightBufferSize(w, h, bottomSpill, sideSpill);
    lightWidth = size.width;
    lightHeight = size.height;
    canvas.width = size.canvasWidth;
    canvas.height = size.canvasHeight;
    hazeWidth = Math.max(1, Math.round(lightWidth / 4));
    hazeHeight = Math.max(1, Math.round(lightHeight / 4));
    gl.activeTexture(gl.TEXTURE0);
    light.size(lightWidth, lightHeight);
    horizontal.size(hazeWidth, hazeHeight);
    haze.size(hazeWidth, hazeHeight);
  }

  function draw({ sky, phase, pointer }: View) {
    const shader = surface.uniforms;
    gl.bindFramebuffer(gl.FRAMEBUFFER, light.frame);
    gl.viewport(0, 0, lightWidth, lightHeight);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.useProgram(surface.object);
    gl.bindVertexArray(ribbons.array);
    gl.uniform1f(shader.aspect, width / height);
    gl.uniform1f(shader.phase, phase);
    gl.uniform1f(shader.folds, sky.structure / 100);
    gl.uniform4f(shader.shape, sky.strands[0], sky.strands[1], sky.strands[2], sky.strands[3]);
    gl.uniform3f(shader.weight, sky.weights[0], sky.weights[1], sky.weights[2]);
    gl.uniform3f(shader.camera, ...sky.camera);
    gl.uniform3f(shader.pointer, ...pointer);
    color(gl, shader.color, sky.colors[1]);
    color(gl, shader.shade, sky.colors[4]);
    color(gl, shader.pearl, sky.colors[2]);
    gl.drawElementsInstanced(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0, 3);
    gl.disable(gl.BLEND);

    gl.viewport(0, 0, hazeWidth, hazeHeight);
    gl.useProgram(blur.object);
    gl.bindVertexArray(screen.array);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(blur.uniforms.source, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, horizontal.frame);
    gl.bindTexture(gl.TEXTURE_2D, light.texture);
    gl.uniform2f(blur.uniforms.delta, 5 / hazeWidth, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, haze.frame);
    gl.bindTexture(gl.TEXTURE_2D, horizontal.texture);
    gl.uniform2f(blur.uniforms.delta, 0, 4 / hazeHeight);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function present(left: number, top: number, right: number, bottom: number) {
    const output = compose.uniforms;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(compose.object);
    gl.bindVertexArray(screen.array);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, light.texture);
    gl.uniform1i(output.source, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, haze.texture);
    gl.uniform1i(output.haze, 1);
    gl.uniform4f(output.crop, left, top, right, bottom);
    gl.uniform4f(output.resolution, width, height, outputWidth, outputHeight);
    gl.uniform1f(output.inlineSpill, inlineSpill);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return {
    resize,
    draw,
    present,
    suspend(...crop: Parameters<typeof present>) {
      // A jump can expose the canvas before the next observer callback. Keep a
      // small copy of the last view while releasing the working textures.
      canvas.width = Math.max(1, Math.round(canvas.width / 4));
      canvas.height = Math.max(1, Math.round(canvas.height / 4));
      present(...crop);
      for (const buffer of [light, horizontal, haze]) buffer.size(1, 1);
    },
    destroy() {
      ribbons.destroy();
      screen.destroy();
      for (const buffer of [light, horizontal, haze]) buffer.destroy();
      for (const shader of [surface, blur, compose]) gl.deleteProgram(shader.object);
    },
  };
}
