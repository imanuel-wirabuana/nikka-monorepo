// Hairline UI · tide-footer · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

/* ─────────────────────────────────────────────────────────
 * TIDE water (React-free)
 *
 *   Ripples   a height field covering the sea, stepped with the
 *             two-buffer wave equation; its rows are in
 *             perspective (they bunch up towards the horizon), so
 *             rings flatten into ellipses the further away they are
 *   renderer  one WebGL 1 shader draws a side view: the letters
 *             stand on the horizon, solid ink with a lit top edge;
 *             below, the sea is rows of fine ink lines, close at
 *             the horizon and opening out towards you, lifted by
 *             the waves, thicker on the slopes in shadow, tinted
 *             on the crests; the wordmark's reflection is drawn
 *             into the lines (thicker, tinted), and the waves
 *             bend and break it
 * The field is uploaded as an 8-bit texture each frame (a few
 * kilobytes) and filtered smooth on the GPU.
 * ───────────────────────────────────────────────────────── */

export class Ripples {
  readonly w: number;
  readonly h: number;
  private cur: Float32Array;
  private prev: Float32Array;
  readonly bytes: Uint8Array;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.cur = new Float32Array(w * h);
    this.prev = new Float32Array(w * h);
    this.bytes = new Uint8Array(w * h);
  }

  /** A round push into the water at (x, y) in cells. */
  drop(x: number, y: number, radius: number, strength: number) {
    const r = Math.max(1, radius);
    const x0 = Math.max(1, Math.floor(x - r));
    const x1 = Math.min(this.w - 2, Math.ceil(x + r));
    const y0 = Math.max(1, Math.floor(y - r));
    const y1 = Math.min(this.h - 2, Math.ceil(y + r));
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        const d = Math.hypot(i - x, j - y) / r;
        if (d >= 1) continue;
        this.cur[j * this.w + i] -= strength * (Math.cos(d * Math.PI) * 0.5 + 0.5);
      }
  }

  /** One step of the wave equation; returns the field's energy so a caller can tell when it's calm. */
  step(damping = 0.986) {
    const { w, h, cur, prev } = this;
    let energy = 0;
    for (let j = 1; j < h - 1; j++) {
      let k = j * w + 1;
      for (let i = 1; i < w - 1; i++, k++) {
        const n = ((cur[k - 1] + cur[k + 1] + cur[k - w] + cur[k + w]) * 0.5 - prev[k]) * damping;
        prev[k] = n;
        energy += n * n;
      }
    }
    this.prev = cur;
    this.cur = prev;
    return energy;
  }

  /** The field as bytes, 128 being still water. */
  encode(gain = 90) {
    const { cur, bytes } = this;
    for (let k = 0; k < cur.length; k++) {
      const v = 128 + cur[k] * gain;
      bytes[k] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
    return bytes;
  }
}

const VERTEX = `attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAGMENT = `precision highp float;
uniform sampler2D uField;
uniform sampler2D uMask;
uniform vec2 uRes;
uniform vec2 uGrid;
uniform float uLines;
uniform float uScale;
uniform float uHorizon;
uniform float uSeaEnd;
uniform float uRise;
uniform float uTime;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uCrest;

float field(vec2 p) { return texture2D(uField, p).r * 2.0 - 1.0; }
// The water's height at (x, row): the simulated rings plus a slow swell.
float sea(vec2 p) {
  return field(p) + 0.1 * sin(p.x * 13.0 + p.y * 9.0 + uTime * 0.9) * sin(p.x * 3.7 - p.y * 2.0 - uTime * 0.45);
}
float band(float v, float width) {
  float d = abs(fract(v) - 0.5);
  return 1.0 - smoothstep(width - 0.08, width + 0.08, d);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float y = 1.0 - uv.y;
  float span = uSeaEnd - uHorizon;
  // The letters rise out of the water (uRise, from the top of the plate's height); the sun stays put.
  vec4 m = texture2D(uMask, vec2(uv.x, y - uRise));
  float sun = texture2D(uMask, vec2(uv.x, y)).b;
  vec3 col = uPaper;

  if (y < uHorizon) {
    // The sky: faint ruled lines just above the horizon, fading upwards, kept off the letters by their rim.
    float fade = clamp(1.0 - (uHorizon - y) / (span * 1.1), 0.0, 1.0);
    float sky = band((uHorizon - y) * uRes.y / (9.0 * uScale), 0.06) * 0.13 * (1.0 - m.g) * fade * fade;
    col = mix(col, uInk, sky);
    // A low sun behind the name, engraved in fine lines.
    float disc = band(gl_FragCoord.y / (3.2 * uScale), 0.16) * sun * (1.0 - m.g);
    col = mix(col, uCrest, disc * 0.42);
  } else if (y < uSeaEnd) {
    // The sea: rows of lines in perspective, close at the horizon and opening out towards you,
    // lifted by the waves. The grid runs in the same rows, so rings flatten with distance.
    float depth = (y - uHorizon) / span;
    float row = pow(depth, 0.68);
    vec2 p = vec2(uv.x, row);
    vec2 cell = 1.0 / uGrid;
    float h = sea(p);
    float dx = sea(p + vec2(cell.x, 0.0)) - sea(p - vec2(cell.x, 0.0));
    float dy = sea(p + vec2(0.0, cell.y)) - sea(p - vec2(0.0, cell.y));
    float v = (row + h * 0.022) * uLines;
    // The reflections, mirrored in the horizon: swayed gently by the swell and torn by the rings' slopes.
    float sway = (0.001 + 0.004 * depth) * sin(row * 20.0 + uTime * 1.3) + 0.0012 * sin(row * 47.0 - uTime * 2.1);
    vec2 ref = vec2(uv.x + sway + dx * 0.08, uHorizon - (y - uHorizon) + dy * 0.08 + h * 0.012);
    float away = 1.0 - smoothstep(0.45, 1.0, depth);
    float refl = texture2D(uMask, ref - vec2(0.0, uRise)).r * away;
    float glow = texture2D(uMask, ref).b * (1.0 - refl) * away;
    float shade = clamp(0.4 - dy * 6.0 + abs(h) * 0.5, 0.0, 1.0);
    float width = (0.08 + 0.16 * shade) * (0.5 + 0.5 * depth) + refl * 0.2 + glow * 0.12;
    float line = band(v, width);
    float crest = smoothstep(0.12, 0.5, h);
    vec3 ink = mix(uInk, uCrest, max(max(crest, refl * 0.3), glow * 0.85));
    // Like the bottom of an engraving, the sea fades out into the paper before the caption.
    float fade = 1.0 - smoothstep(0.72, 1.0, depth);
    col = mix(col, ink, line * (0.26 + 0.5 * depth + refl * 0.2 + glow * 0.15) * fade);
  }
  // The horizon: one fine line.
  col = mix(col, uInk, (1.0 - smoothstep(0.0, 1.2 * uScale, abs(y - uHorizon) * uRes.y)) * 0.3);

  // The letters stand on the horizon (only what is above the water): solid ink, lit along their top edges.
  if (y < uHorizon) {
    float above = texture2D(uMask, vec2(uv.x, y - uRise - 1.6 * uScale / uRes.y)).r;
    float edge = clamp(m.r - above, 0.0, 1.0);
    col = mix(col, mix(uInk, uCrest, 0.2), m.r);
    col = mix(col, mix(uCrest, uPaper, 0.35), edge * 0.85);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export type Rgb = [number, number, number];

export function createTide(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: "low-power" });
  if (!gl) return null;
  const shader = (type: number, source: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "program");
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const texture = (unit: number) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const fieldTex = texture(0);
  const maskTex = texture(1);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const u = (n: string) => gl.getUniformLocation(program, n);
  const at = { res: u("uRes"), grid: u("uGrid"), lines: u("uLines"), scale: u("uScale"), horizon: u("uHorizon"), seaEnd: u("uSeaEnd"), rise: u("uRise"), time: u("uTime"), paper: u("uPaper"), ink: u("uInk"), crest: u("uCrest") };
  gl.uniform1i(u("uField"), 0);
  gl.uniform1i(u("uMask"), 1);
  let grid: [number, number] = [1, 1];

  return {
    /** Sizes the canvas (device pixels), the number of lines in the sea, and where the horizon and the end of the sea are (0 top to 1 bottom). */
    layout(width: number, height: number, dpr: number, lines: number, horizon: number, seaEnd: number) {
      gl.uniform1f(at.horizon, horizon);
      gl.uniform1f(at.seaEnd, seaEnd);
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(at.res, width, height);
      gl.uniform1f(at.lines, lines);
      gl.uniform1f(at.scale, dpr);
    },
    /** The letters (red), the rim of paper round them (green) and the sun (blue), at the canvas's size. */
    mask(image: HTMLCanvasElement) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, maskTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    },
    colors(paper: Rgb, ink: Rgb, crest: Rgb) {
      gl.uniform3f(at.paper, ...paper);
      gl.uniform3f(at.ink, ...ink);
      gl.uniform3f(at.crest, ...crest);
    },
    /** Uploads the field and draws a frame at a time in seconds (for the swell), the letters lowered by rise (a fraction of the height). */
    draw(bytes: Uint8Array, w: number, h: number, time: number, rise = 0) {
      gl.uniform1f(at.time, time);
      gl.uniform1f(at.rise, rise);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fieldTex);
      if (grid[0] !== w || grid[1] !== h) {
        grid = [w, h];
        gl.uniform2f(at.grid, w, h);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, w, h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
      } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(fieldTex);
      gl.deleteTexture(maskTex);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

export type Tide = NonNullable<ReturnType<typeof createTide>>;

/** A CSS colour (any space the browser knows) as 0..1 RGB, read through a 1px canvas. */
export function readColor(css: string, fallback: Rgb): Rgb {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const ctx = c.getContext("2d");
  if (!ctx || !css) return fallback;
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}
