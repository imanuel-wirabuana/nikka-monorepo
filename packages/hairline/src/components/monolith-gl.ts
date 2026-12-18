// Hairline UI · monolith-footer · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

/*
 * Relief lettering, in WebGL 1. The mask carries the name twice: the sharp face in red and a
 * blurred copy in green that serves as a height field. Its slope gives every letter a bevel lit
 * by one moving light; a short march toward the light casts each letter's shadow on the plate.
 * Dark plates get a fine brushed grain, light ones a stone grain.
 */

export type Rgb = [number, number, number];

const VERTEX = `attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAGMENT = `precision highp float;
uniform sampler2D uMask;
uniform vec2 uRes;
uniform float uScale;
uniform float uTime;
uniform float uReveal;
uniform vec2 uLight;
uniform float uLightActive;
uniform float uBayTop;
uniform float uIsDark;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uAccent;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float y = 1.0 - uv.y;

  // Overhead studio light coordinates (sweeps lazily when idle, follows pointer when active)
  vec2 idleLight = vec2(0.5 + 0.34 * sin(uTime * 0.40), uBayTop + (1.0 - uBayTop) * (0.28 + 0.1 * cos(uTime * 0.30)));
  vec2 lightPos = mix(idleLight, uLight, uLightActive);
  lightPos.x = mix(0.08, lightPos.x, uReveal);

  float aspect = uRes.x / max(1.0, uRes.y);
  vec2 delta = vec2((lightPos.x - uv.x) * aspect, lightPos.y - y);
  float dist = length(delta);

  // Subtle architectural gallery floor pool of light inside the lower relief bay
  // No band: the light simply falls off with distance, so the plate stays one surface.
  float inBay = smoothstep(uBayTop - 0.3, uBayTop + 0.12, y);
  float pool = exp(-dist * dist * 3.0) * inBay * uReveal;

  vec3 warmGlow = vec3(0.98, 0.92, 0.82);
  vec3 floorBase = uPaper;
  vec3 poolTint = uIsDark > 0.5
    ? mix(uPaper, mix(uAccent, warmGlow, 0.28), 0.22)
    : mix(uPaper, vec3(1.0, 0.99, 0.96), 0.58);
  vec3 col = mix(floorBase, poolTint, pool * (uIsDark > 0.5 ? 0.95 : 0.78));

  // Sample relief mask: R = crisp face, G = blurred bevel heightfield
  vec4 m = texture2D(uMask, vec2(uv.x, y));
  float face = m.r;

  // A soft cast shadow: march toward the light, each pixel starting at its own random offset
  // so the steps dissolve into a smooth falloff instead of stacked copies of the letters.
  float shadow = 0.0;
  if (inBay > 0.01 && face < 0.95) {
    vec2 stepDir = normalize(vec2(lightPos.x - uv.x, (lightPos.y - y) * 1.15) + vec2(0.0001));
    vec2 texStep = stepDir * vec2(0.0034, 0.0078);
    float jitter = hash(gl_FragCoord.xy);
    for (int i = 0; i < 14; i++) {
      float fi = (float(i) + jitter) / 14.0;
      vec2 sUv = clamp(vec2(uv.x, y) + texStep * (float(i) + jitter), 0.0, 1.0);
      shadow += texture2D(uMask, sUv).r * (1.0 - fi * 0.8) * 0.14;
    }
    shadow = clamp(shadow, 0.0, 0.85) * (1.0 - face) * uReveal;
    vec3 shadowCol = uIsDark > 0.5 ? uPaper * 0.25 : mix(uInk, uAccent, 0.12);
    col = mix(col, shadowCol, shadow * (uIsDark > 0.5 ? 0.8 : 0.3));
  }

  // Sculpted 3D letter relief strictly masked to crisp letter silhouette (zero outer halo)
  if (face > 0.02) {
    vec2 e = vec2(2.2 * uScale / uRes.x, 2.2 * uScale / uRes.y);
    float hL = texture2D(uMask, vec2(clamp(uv.x - e.x, 0.0, 1.0), y)).g;
    float hR = texture2D(uMask, vec2(clamp(uv.x + e.x, 0.0, 1.0), y)).g;
    float hU = texture2D(uMask, vec2(uv.x, clamp(y - e.y, 0.0, 1.0))).g;
    float hD = texture2D(uMask, vec2(uv.x, clamp(y + e.y, 0.0, 1.0))).g;

    vec3 normal = normalize(vec3((hL - hR) * 5.4, (hU - hD) * 5.4, 0.36));
    // A high light: the faces catch it, the chamfers facing it flare, the far ones fall dark.
    vec3 lightDir = normalize(vec3(delta.x, -delta.y, 0.95));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 halfVec = normalize(lightDir + viewDir);

    float ndl = max(0.0, dot(normal, lightDir));
    float spec = pow(max(0.0, dot(normal, halfVec)), 30.0);
    float bevelEdge = clamp(length(vec2(hL - hR, hU - hD)) * 3.9, 0.0, 1.0);

    // CNC brushed titanium in dark, carved warm travertine stone in light
    // Brushed metal on dark plates, pale stone on light ones: the faces always read apart from the plate.
    vec3 bodyDark = uIsDark > 0.5
      ? mix(uPaper, uInk, 0.16)
      : mix(uPaper, uInk, 0.2);
    vec3 bodyLit = uIsDark > 0.5
      ? mix(uPaper, mix(uInk, uAccent, 0.22), 0.58)
      : mix(uPaper, vec3(1.0), 0.85);
    vec3 rimCol = uIsDark > 0.5
      ? mix(uAccent, warmGlow, 0.5)
      : mix(uAccent, vec3(1.0), 0.55);

    vec3 letterCol = mix(bodyDark, bodyLit, clamp(0.1 + 0.9 * ndl * (0.55 + 0.45 * pool), 0.0, 1.0));
    letterCol = mix(letterCol, rimCol, clamp((spec * 0.8 + bevelEdge * ndl * 0.35) * (0.4 + 0.6 * pool), 0.0, 1.0) * (uIsDark > 0.5 ? 1.0 : 0.6));
    float undercut = max(0.0, -dot(normal, lightDir)) * bevelEdge;
    letterCol = mix(letterCol, uIsDark > 0.5 ? vec3(0.015, 0.013, 0.012) : mix(uInk, uAccent, 0.22), undercut * (uIsDark > 0.5 ? 0.76 : 0.42));

    float blend = smoothstep(0.08, 0.88, face) * uReveal;
    col = mix(col, letterCol, blend);
  }

  // Anisotropic horizontal CNC brushed-titanium grain (dark) vs carved mineral travertine grain (light)
  if (uIsDark > 0.5) {
    float brushLine = (hash(vec2(floor(gl_FragCoord.y / max(1.0, uScale)), floor(gl_FragCoord.x / (36.0 * uScale)))) - 0.5) * 0.022;
    float fineNoise = (hash(gl_FragCoord.xy) - 0.5) * 0.015;
    col += brushLine + fineNoise;
  } else {
    float stone = (hash(floor(gl_FragCoord.xy / max(1.0, 1.5 * uScale))) - 0.5) * 0.022;
    col += stone;
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export function readMonolithRgb(css: string, fallback: Rgb): Rgb {
  if (typeof document === "undefined" || !css) return fallback;
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const ctx = c.getContext("2d");
  if (!ctx) return fallback;
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

export function createMonolithRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {
    antialias: false,
    alpha: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;

  const compile = (type: number, source: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };

  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "program");
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const maskTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, maskTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const u = (n: string) => gl.getUniformLocation(program, n);
  const at = {
    res: u("uRes"),
    scale: u("uScale"),
    time: u("uTime"),
    reveal: u("uReveal"),
    light: u("uLight"),
    lightActive: u("uLightActive"),
    bayTop: u("uBayTop"),
    isDark: u("uIsDark"),
    paper: u("uPaper"),
    ink: u("uInk"),
    accent: u("uAccent"),
  };
  gl.uniform1i(u("uMask"), 0);

  return {
    layout(width: number, height: number, dpr: number, bayTopFrac: number) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(at.res, width, height);
      gl.uniform1f(at.scale, dpr);
      gl.uniform1f(at.bayTop, bayTopFrac);
    },
    mask(image: HTMLCanvasElement) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, maskTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    },
    colors(paper: Rgb, ink: Rgb, accent: Rgb, isDark: boolean) {
      gl.uniform3f(at.paper, ...paper);
      gl.uniform3f(at.ink, ...ink);
      gl.uniform3f(at.accent, ...accent);
      gl.uniform1f(at.isDark, isDark ? 1 : 0);
    },
    draw(time: number, reveal: number, lx: number, ly: number, active: number) {
      gl.uniform1f(at.time, time);
      gl.uniform1f(at.reveal, reveal);
      gl.uniform2f(at.light, lx, ly);
      gl.uniform1f(at.lightActive, active);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(maskTex);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

export type MonolithRenderer = NonNullable<ReturnType<typeof createMonolithRenderer>>;
