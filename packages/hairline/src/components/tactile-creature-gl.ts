// Hairline UI · context-window · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

/* ─────────────────────────────────────────────────────────
 * TACTILE CREATURE GL: zero-dependency WebGL2 SDF engine
 *
 * Renders one living creature in three tactile materials:
 *   plush  volumetric multi-shell fur that sweeps when petted
 *          and flattens smoothly against glass walls
 *   clay   velvety matte plasticine with optional 12fps boil
 *          and healing thumbprint craters where poked
 *   jelly  refracted gummy body with floating micro-bubbles,
 *          lagging spring-suspended eyes and floor caustics
 *
 * The SDF inflates continuously with `fullness` (0..1.15) and
 * presses smoothly against the stage's physical walls past ~75%,
 * gulps when fed, squeezes inward during compaction, bounces
 * on overflow, and sleeps when off-screen or reduced-motion.
 * ───────────────────────────────────────────────────────── */

export type ContextMaterial = "plush" | "clay" | "jelly";
export type ContextTone = "coral" | "lilac" | "peach" | "mint" | "sky" | "butter" | "primary";
export type CreatureMood = "idle" | "gulp" | "heavy" | "stuffed" | "compacting" | "relieved" | "rejected";

type Rgb = [number, number, number];

const TONE_PALETTES: Record<Exclude<ContextTone, "primary">, { base: Rgb; accent: Rgb }> = {
  coral:  { base: [0.95, 0.43, 0.48], accent: [1.0, 0.78, 0.80] },
  lilac:  { base: [0.68, 0.49, 0.96], accent: [0.91, 0.84, 1.0] },
  peach:  { base: [0.97, 0.57, 0.41], accent: [1.0, 0.84, 0.74] },
  mint:   { base: [0.28, 0.80, 0.70], accent: [0.76, 0.97, 0.92] },
  sky:    { base: [0.39, 0.72, 0.98], accent: [0.80, 0.92, 1.0] },
  butter: { base: [0.98, 0.80, 0.28], accent: [1.0, 0.95, 0.72] },
};

const MATERIAL_ID: Record<ContextMaterial, number> = { plush: 0, clay: 1, jelly: 2 };
const MOOD_ID: Record<CreatureMood, number> = {
  idle: 0,
  gulp: 1,
  heavy: 2,
  stuffed: 3,
  compacting: 4,
  relieved: 5,
  rejected: 6,
};

const VERT_SRC = `#version 300 es
precision highp float;
void main() {
  vec2 pos = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

out vec4 fragColor;

uniform vec2  uResolution;
uniform float uTime;
uniform int   uMaterial;      // 0 = plush, 1 = clay, 2 = jelly
uniform int   uMood;          // 0=idle, 1=gulp, 2=heavy, 3=stuffed, 4=compacting, 5=relieved, 6=rejected
uniform vec3  uBaseColor;
uniform vec3  uAccentColor;
uniform float uDarkBg;
uniform float uClayStep;

// Context-window driven continuous state
uniform float uFullness;      // 0.0 .. 1.15 continuous context fullness
uniform float uCompactSq;     // 0.0 .. 1.0 compaction squeeze inward
uniform float uGulpOpen;      // 0.0 .. 1.0 mouth open gulp impulse
uniform float uHoverRelief;   // 0.0 .. 1.0 eyeing remove/compact with hope

// Direct tactile physics
uniform vec2  uLook;
uniform float uTilt;
uniform float uJumpY;
uniform float uSquash;
uniform vec2  uStretch;
uniform float uWobbleAmp;
uniform float uWobblePhase;
uniform float uBlink;
uniform float uPetHappy;
uniform vec2  uPetPos;
uniform vec2  uPetDir;
uniform float uPetStrength;
uniform float uInnerOffsetX;
uniform float uInnerOffsetY;
uniform vec4  uDents[4];

const float FUR_LEN = 0.125;

float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

vec3 hash33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash13(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash13(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash13(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash13(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash13(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash13(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash13(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash13(i + vec3(1.0, 1.0, 1.0));
  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);
  return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
}

float furStrands(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  float minD = 1.0;
  for (int z = 0; z <= 1; z++) {
    for (int y = 0; y <= 1; y++) {
      for (int x = 0; x <= 1; x++) {
        vec3 g = vec3(float(x), float(y), float(z));
        vec3 o = hash33(i + g);
        vec3 r = g + o * 0.84 - f;
        minD = min(minD, dot(r, r));
      }
    }
  }
  return clamp(1.0 - sqrt(minD) * 1.15, 0.0, 1.0);
}

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * h * k * (1.0 / 6.0);
}

float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}

float sdEllipsoid(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}

float sdRoundCone(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 ba = b - a;
  float l2 = dot(ba, ba);
  float rr = r1 - r2;
  float a2 = l2 - rr * rr;
  float il2 = 1.0 / l2;
  vec3 pa = p - a;
  float y = dot(pa, ba);
  float z = y - l2;
  vec3 x = pa * l2 - ba * y;
  float x2 = dot(x, x);
  float y2 = y * y * l2;
  float z2 = z * z * l2;
  float k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

float sdCircle2(vec2 p, float r) { return length(p) - r; }

float sdEllipse2(vec2 p, vec2 r) {
  float k0 = length(p / r);
  float k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-4);
}

float sdSegment2(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

float sdArc2(vec2 p, vec2 sc, float ra, float rb) {
  p.x = abs(p.x);
  return ((sc.y * p.x > sc.x * p.y) ? length(p - sc * ra) : abs(length(p) - ra)) - rb;
}

// Compute glass alcove walls matching the stage aspect ratio
vec2 stageHalfSize() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  // Leave a crisp breathing lane along the top edge so status copy never collides with ears
  float hh = 0.78;
  float hw = min(1.36, hh * aspect * 0.88);
  return vec2(hw, hh);
}

// Continuous creature scale driven by context fullness & compaction squeeze
float bodyScale() {
  float f = clamp(uFullness - uHoverRelief * 0.045, 0.0, 1.15);
  // Nimble (0.64) at low context -> huge & overflowing (1.46) at 100% context
  float sc = mix(0.64, 1.44, pow(clamp(f, 0.0, 1.0), 0.85)) + max(f - 1.0, 0.0) * 0.28;
  // Compaction pulls the whole body inward tightly before releasing!
  sc *= mix(1.0, 0.62, uCompactSq);
  return sc;
}

// World point -> normalized character local space (before wall clamping)
vec3 toLocal(vec3 wp, out float scaleOut) {
  float t = (uMaterial == 1 && uClayStep > 0.5) ? floor(uTime * 12.0) / 12.0 : uTime;
  float sc = bodyScale();
  scaleOut = sc;

  vec3 p = wp;
  // Breathing gets faster & tighter when stuffed or compacting
  float breathRate = mix(2.3, 4.6, clamp(uFullness, 0.0, 1.0)) + uCompactSq * 7.0;
  float breathAmp = mix(0.016, 0.024, clamp(uFullness, 0.0, 1.0));
  float breath = sin(t * breathRate) * breathAmp;

  // Compacting vibration tremor
  if (uCompactSq > 0.02) {
    p.x += sin(uTime * 42.0) * 0.018 * uCompactSq;
    p.y += cos(uTime * 37.0) * 0.014 * uCompactSq;
  }

  // Anchor slightly lower so top status strip stays 100% clear even at 100% fullness
  float floorAnchor = mix(-0.26, -0.14, smoothstep(0.1, 0.9, uFullness));
  p.y -= (uJumpY + breath + floorAnchor);

  // Rubber-band drag shear
  float topMask = smoothstep(-0.72, 0.65, p.y);
  p.xy -= uStretch * (0.42 + 0.58 * topMask);

  // Volume-preserving squash & stretch
  float sy = clamp(1.0 + uSquash + breath * 1.4 - uCompactSq * 0.14, 0.66, 1.38);
  float sxz = 1.0 / sqrt(sy);
  vec3 pivot = vec3(0.0, -0.58 * sc, 0.0);
  p -= pivot;
  p.y /= sy;
  p.xz /= sxz;
  p += pivot;

  // Soft-body wave ripple (heavier / slower when stuffed, juicier on jelly)
  if (uWobbleAmp > 0.001) {
    float matMult = (uMaterial == 2) ? 1.55 : (uMaterial == 0 ? 0.72 : 0.62);
    float w = sin(p.y * 4.8 - uWobblePhase) * uWobbleAmp * matMult * 0.068;
    float w2 = cos(p.x * 4.2 - uWobblePhase * 0.85) * uWobbleAmp * matMult * 0.038;
    p.x += w;
    p.y += w2;
  }

  // Head tilt & 3D cursor gaze (tighter when wedged against walls!)
  float wallLock = 1.0 - 0.55 * smoothstep(0.75, 1.0, uFullness);
  p.xy = rot2(-uTilt * wallLock) * p.xy;
  float yaw = -uLook.x * 0.32 * wallLock;
  float pitch = uLook.y * 0.22 * wallLock;
  p.xz = rot2(yaw) * p.xz;
  p.yz = rot2(pitch) * p.yz;

  // Normalize into unit character space
  p /= sc;
  return p;
}

float sdCreatureUnit(vec3 lp, out float innerEarMask) {
  // Belly & cheeks puff plumper horizontally as context fills up!
  float puff = smoothstep(0.25, 1.0, uFullness);
  vec3 b = lp - vec3(0.0, -0.06, 0.0);
  float cheek = 1.0 + (0.10 + 0.16 * puff) * (1.0 - smoothstep(-0.38, 0.34, b.y));
  b.x /= cheek;

  vec3 bodyRadii = vec3(0.71 + 0.10 * puff, 0.63 + 0.05 * puff, 0.54 + 0.08 * puff);
  float dBody = sdEllipsoid(b, bodyRadii);

  // Chubby rounded ears (droop slightly outward when stuffed/pressed against ceiling!)
  vec3 ep = vec3(abs(lp.x), lp.y, lp.z);
  float earSplay = puff * 0.08;
  float earDrop = puff * 0.05 + (uMood == 3 || uMood == 6 ? 0.04 : 0.0);
  vec3 eBase = vec3(0.34 + earSplay * 0.4, 0.30, 0.02);
  vec3 eTip  = vec3(0.47 + earSplay, 0.61 - earDrop, -0.01);
  float dEar = sdRoundCone(ep, eBase, eTip, 0.25, 0.13);
  float d = smin(dBody, dEar, 0.16);

  // Soft blush inner ear region (solid, zero puncture)
  float dInner = sdRoundCone(ep, vec3(0.36 + earSplay * 0.4, 0.34, 0.23), vec3(0.45 + earSplay, 0.53 - earDrop, 0.17), 0.11, 0.05);
  innerEarMask = (1.0 - smoothstep(-0.02, 0.11, dInner)) * smoothstep(0.05, 0.18, ep.z);

  if (uMaterial == 1) {
    // Organic stop-motion hand-kneaded clay irregularity
    float boilT = (uClayStep > 0.5) ? floor(uTime * 10.0) * 1.37 : uTime * 0.22;
    float eyeProtect = 1.0 - 0.78 * (1.0 - smoothstep(0.14, 0.34, length(lp.xy - vec2(0.0, -0.03))));
    float lump = (noise3(lp * 3.1 + vec3(boilT * 0.05, 0.0, 0.0)) - 0.5) * 0.017;
    lump += (noise3(lp * 7.2 + vec3(0.0, boilT * 0.08, 1.7)) - 0.5) * 0.006;
    d += lump * eyeProtect;

    // Real viscoelastic cursor poke dents with displaced rim
    for (int i = 0; i < 4; i++) {
      vec4 dent = uDents[i];
      if (dent.w > 0.005) {
        float rad = 0.21 * (0.68 + 0.32 * dent.w);
        float dist = length(lp - dent.xyz);
        float crater = rad - dist;
        d = smax(d, crater * dent.w * 0.62, 0.085);
        float rim = exp(-pow((dist - rad * 1.08) / 0.09, 2.0));
        d -= rim * dent.w * 0.020;
      }
    }
  }

  return d;
}

// World-space SDF WITH smooth glass-wall squishing at high fullness!
float mapWorldFull(vec3 wp, out float innerEarMask, out float wallPress) {
  float sc;
  vec3 lp = toLocal(wp, sc);
  float d = sdCreatureUnit(lp, innerEarMask) * sc;

  // Stage physical glass alcove boundaries (left, right, ceiling, floor, front pane!)
  vec2 hs = stageHalfSize();
  float dWallX = abs(wp.x) - hs.x;
  float dWallT = wp.y - (hs.y - 0.12);
  float dWallB = -(hs.y + 0.08) - wp.y;
  float dWallF = wp.z - 0.74; // presses belly & cheeks softly against the front glass!
  float dBox = max(max(dWallX, max(dWallT, dWallB)), dWallF);

  // Measure how strongly the creature is being compressed against the glass here
  wallPress = smoothstep(-0.14, 0.02, dBox);

  // Smoothly flatten any bulging part against the stage glass walls!
  d = smax(d, dBox, 0.105);
  return d;
}

float mapWorld(vec3 wp, out float innerEarMask) {
  float wpPress;
  return mapWorldFull(wp, innerEarMask, wpPress);
}

vec3 calcNormal(vec3 wp) {
  float m;
  vec2 e = vec2(0.0028, -0.0028);
  return normalize(
    e.xyy * mapWorld(wp + e.xyy, m) +
    e.yyx * mapWorld(wp + e.yyx, m) +
    e.yxy * mapWorld(wp + e.yxy, m) +
    e.xxx * mapWorld(wp + e.xxx, m)
  );
}

float clayFingerprint(vec3 lp) {
  float boil = (uClayStep > 0.5) ? floor(uTime * 10.0) * 0.05 : 0.0;
  float total = 0.0;
  vec3 centers[3];
  centers[0] = vec3( 0.26,  0.26, 0.44);
  centers[1] = vec3(-0.36, -0.22, 0.40);
  centers[2] = vec3( 0.36, -0.24, 0.38);

  for (int i = 0; i < 3; i++) {
    vec3 dp = lp - centers[i];
    vec2 rdp = rot2(float(i) * 0.9 + 0.35) * dp.xy;
    float mask = exp(-(rdp.x * rdp.x * 16.0 + rdp.y * rdp.y * 9.0 + dp.z * dp.z * 12.0));
    float warp = noise3(lp * 7.5 + vec3(float(i) * 4.1, boil, 0.0)) * 0.075;
    float r = length(rdp * vec2(1.0, 1.65)) + warp;
    total += sin(r * 115.0 + float(i) * 2.0) * mask * 0.34;
  }

  for (int i = 0; i < 4; i++) {
    vec4 dent = uDents[i];
    if (dent.w > 0.02) {
      vec3 dp = lp - dent.xyz;
      vec2 rdp = rot2(0.45 + float(i) * 0.7) * dp.xy;
      float mask = exp(-(rdp.x * rdp.x * 24.0 + rdp.y * rdp.y * 16.0)) * dent.w * 1.15;
      float warp = noise3(lp * 9.5) * 0.04;
      float r = length(rdp * vec2(1.0, 1.55)) + warp;
      total += sin(r * 138.0) * mask;
    }
  }
  return total;
}

struct FaceEval {
  float mask;
  float furClear;
  float blush;
  vec3  color;
  float gloss;
};

FaceEval evalFace(vec3 lp, float frontZ) {
  FaceEval f;
  f.mask = 0.0;
  f.furClear = 0.0;
  f.blush = 0.0;
  f.color = vec3(0.08, 0.05, 0.10);
  f.gloss = 0.0;

  float frontMask = smoothstep(0.02, 0.18, frontZ);
  if (frontMask <= 0.001) return f;

  // Hovering remove/compact pulls gaze gently downward toward the controls
  vec2 gaze = uLook * vec2(0.062, 0.042) + vec2(0.0, -uHoverRelief * 0.065);
  vec2 fp = lp.xy - vec2(0.0, -0.04);
  float aa = 0.010;

  // Rosy cheek blushes (stronger when stuffed, petted, or relieved!)
  float stuffedHeat = smoothstep(0.70, 0.98, uFullness);
  vec2 cheekP = vec2(abs(fp.x - gaze.x * 0.45) - 0.35, fp.y - gaze.y * 0.3 + 0.09);
  float cheekDist = length(cheekP / vec2(0.12, 0.075));
  float blushBoost = 0.85 + 0.65 * max(uPetHappy, stuffedHeat) + (uMood == 5 ? 0.5 : 0.0);
  f.blush = (1.0 - smoothstep(0.15, 1.15, cheekDist)) * 0.40 * blushBoost * frontMask;

  vec2 ep = vec2(abs(fp.x - gaze.x * 0.75) - 0.215, fp.y - (0.045 + gaze.y * 0.75));
  float sideSign = sign(fp.x - gaze.x * 0.75);

  float clearEye = 1.0 - smoothstep(0.085, 0.165, length(ep));
  float clearMouth = 1.0 - smoothstep(0.055, 0.135, length(fp - vec2(gaze.x * 0.55, -0.125 + gaze.y * 0.4)));
  f.furClear = max(clearEye, clearMouth) * frontMask;

  bool happyEyes = (uPetHappy > 0.35 || uMood == 5);
  bool squeezeEyes = (uMood == 4); // compacting tight >< squeeze!
  bool angryState = (uMood == 3 || uMood == 6) && uHoverRelief < 0.45;

  if (squeezeEyes) {
    // Tight effort > < eyes pointing inward toward nose while compacting!
    vec2 sp = vec2(ep.x, ep.y);
    float dTop = sdSegment2(sp, vec2(0.055, 0.055), vec2(-0.058, 0.0)) - 0.019;
    float dBot = sdSegment2(sp, vec2(0.055, -0.055), vec2(-0.058, 0.0)) - 0.019;
    float m = 1.0 - smoothstep(-aa, aa, min(dTop, dBot));
    f.mask = max(f.mask, m);
    f.color = vec3(0.12, 0.07, 0.14);
    f.gloss = 0.25;
  } else if (happyEyes) {
    // Happy curved ^ ^ arcs (petted or freshly compacted relief!)
    vec2 sp = ep + vec2(0.0, 0.02);
    float dArc = sdArc2(sp, vec2(sin(1.05), cos(1.05)), 0.076, 0.020);
    float m = 1.0 - smoothstep(-aa, aa, dArc);
    f.mask = max(f.mask, m);
    f.color = vec3(0.12, 0.07, 0.14);
    f.gloss = 0.25;
  } else {
    // Glossy expressive bead eyes (widen eagerly on gulp or hover-relief!)
    float wideBoost = 1.0 + uGulpOpen * 0.18 + uHoverRelief * 0.12 + (uMood == 2 ? 0.07 : 0.0);
    float openH = mix(0.104 * wideBoost, 0.014, uBlink);
    vec2 eyeR = vec2(0.086 * (1.0 + uGulpOpen * 0.10), openH);
    vec2 pupilOffset = gaze * 0.18;
    float dEye = sdEllipse2(ep, eyeR);

    if (angryState) {
      float lidLine = (ep.y - 0.034) + (fp.x - gaze.x * 0.75) * sideSign * (-0.36);
      dEye = max(dEye, lidLine - 0.02);
    }

    float eyeMask = 1.0 - smoothstep(-aa, aa, dEye);
    if (eyeMask > 0.005) {
      vec3 eyeCol = vec3(0.06, 0.04, 0.09);
      float lowerIris = (1.0 - smoothstep(-0.09, 0.02, ep.y)) * (1.0 - smoothstep(0.02, 0.085, length(ep - vec2(0.0, -0.04))));
      eyeCol += uBaseColor * lowerIris * 0.24;

      float openVis = 1.0 - smoothstep(0.55, 0.9, uBlink);
      float c1 = 1.0 - smoothstep(0.010, 0.028, length(ep - (vec2(-0.028, 0.034) + pupilOffset * 0.35)));
      float c2 = 1.0 - smoothstep(0.005, 0.014, length(ep - (vec2(0.024, -0.028) + pupilOffset * 0.35)));
      eyeCol = mix(eyeCol, vec3(1.0), clamp(c1 + c2 * 0.85, 0.0, 1.0) * openVis);

      f.color = eyeCol;
      f.mask = max(f.mask, eyeMask);
      f.gloss = 0.95 * eyeMask;
    }

    // Angry/strained brows when stuffed/rejected; worried-hopeful brows when heavy or hovering remove
    if (angryState) {
      vec2 bp = vec2(abs(fp.x - gaze.x * 0.75), fp.y - gaze.y * 0.75);
      float dBrow = sdSegment2(bp, vec2(0.095, 0.115), vec2(0.320, 0.195)) - 0.020;
      float bMask = 1.0 - smoothstep(-aa, aa, dBrow);
      f.furClear = max(f.furClear, (1.0 - smoothstep(0.01, 0.055, dBrow)) * frontMask);
      if (bMask > f.mask) {
        f.color = vec3(0.22, 0.05, 0.08);
        f.gloss = 0.25;
      }
      f.mask = max(f.mask, bMask);
    } else if (uMood == 2 || uHoverRelief > 0.4) {
      // Gentle worried/hopeful tilted brows (\ / inverted -> / \)
      vec2 bp = vec2(abs(fp.x - gaze.x * 0.75), fp.y - gaze.y * 0.75);
      float dBrow = sdSegment2(bp, vec2(0.115, 0.215), vec2(0.305, 0.175)) - 0.016;
      float bMask = 1.0 - smoothstep(-aa, aa, dBrow);
      f.furClear = max(f.furClear, (1.0 - smoothstep(0.01, 0.05, dBrow)) * frontMask);
      if (bMask > f.mask) {
        f.color = vec3(0.19, 0.12, 0.22);
        f.gloss = 0.20;
      }
      f.mask = max(f.mask, bMask);
    }
  }

  // --- MOUTH ---
  vec2 mp = fp - vec2(gaze.x * 0.6, -0.115 + gaze.y * 0.45);
  float dMouth = 1.0;
  vec3 mouthCol = vec3(0.13, 0.06, 0.11);
  bool mouthOpen = false;

  if (uGulpOpen > 0.12) {
    // Big round gulping 'O' mouth eating incoming tokens!
    float rG = 0.032 + uGulpOpen * 0.062;
    dMouth = sdEllipse2(mp - vec2(0.0, 0.005), vec2(rG * 0.92, rG));
    mouthOpen = true;
  } else if (squeezeEyes) {
    // Tight wavy compaction effort mouth
    dMouth = sdEllipse2(mp - vec2(0.0, 0.01), vec2(0.048, 0.022));
  } else if (angryState) {
    // Pursed stuffed pout
    dMouth = sdEllipse2(mp - vec2(0.0, 0.012), vec2(0.042, 0.022));
  } else if (uMood == 2 && uHoverRelief < 0.35) {
    // Slightly tight worried 'o' when getting heavy
    dMouth = sdCircle2(mp - vec2(0.0, 0.005), 0.028);
  } else if (happyEyes) {
    // Big relieved open D-smile!
    float dCirc = sdCircle2(mp - vec2(0.0, 0.025), 0.078);
    dMouth = max(dCirc, mp.y - 0.018);
    mouthOpen = true;
  } else {
    vec2 sp = mp - vec2(0.0, 0.045);
    dMouth = sdArc2(vec2(sp.x, -sp.y), vec2(sin(0.95), cos(0.95)), 0.072, 0.016);
  }

  float mouthMask = 1.0 - smoothstep(-aa, aa, dMouth);
  if (mouthMask > 0.005) {
    if (mouthOpen) {
      float tongue = 1.0 - smoothstep(0.02, 0.055, length(mp - vec2(0.0, -0.045)));
      mouthCol = mix(vec3(0.20, 0.05, 0.11), vec3(0.96, 0.38, 0.48), tongue * 0.85);
    }
    if (mouthMask > f.mask) {
      f.color = mouthCol;
      f.gloss = mouthOpen ? 0.30 : 0.20;
    }
    f.mask = max(f.mask, mouthMask);
  }

  f.mask *= frontMask;
  return f;
}

vec3 studioLights(vec3 N, vec3 V, vec3 albedo, float roughness, float sssAmount, float ao, float specStrength) {
  vec3 L1 = normalize(vec3(-0.56, 0.82, 0.72));
  vec3 L2 = normalize(vec3( 0.76, 0.35, 0.45));
  vec3 L3 = normalize(vec3( 0.0, -0.95, 0.30));

  float wrap = 0.46;
  float diff1 = clamp((dot(N, L1) + wrap) / (1.0 + wrap), 0.0, 1.0);
  float diff2 = clamp((dot(N, L2) + 0.38) / 1.38, 0.0, 1.0);
  float bounce = clamp(dot(N, L3) * 0.5 + 0.5, 0.0, 1.0);

  vec3 shadowTint = albedo * albedo * 0.52 + albedo * 0.34;
  vec3 col = mix(shadowTint, albedo * vec3(1.06, 1.03, 0.99), diff1) * 0.89;
  col += albedo * vec3(0.88, 0.94, 1.06) * diff2 * 0.28;
  col += albedo * mix(vec3(1.0, 0.98, 0.96), vec3(0.55, 0.58, 0.70), uDarkBg) * bounce * 0.24;

  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.5);
  vec3 sssCol = mix(albedo, vec3(1.0, 0.93, 0.87), 0.44);
  col += sssCol * fresnel * sssAmount;

  vec3 H = normalize(L1 + V);
  float specPow = mix(96.0, 10.0, roughness);
  float spec = pow(max(dot(N, H), 0.0), specPow) * specStrength;
  col += vec3(1.0, 0.99, 0.97) * spec;

  return col * ao;
}

// --- Material 0: PLUSH FUR ---
vec4 renderPlush(vec3 ro, vec3 rd) {
  float t = 0.45;
  float maxT = 5.4;
  bool hitOuter = false;
  float earM = 0.0;
  for (int i = 0; i < 32; i++) {
    vec3 wp = ro + rd * t;
    float dOuter = mapWorld(wp, earM) - FUR_LEN;
    if (dOuter < 0.003) { hitOuter = true; break; }
    t += max(dOuter * 0.82, 0.02);
    if (t > maxT) break;
  }
  if (!hitOuter) return vec4(0.0);

  vec3 accumCol = vec3(0.0);
  float accumAlpha = 0.0;
  vec3 entryP = ro + rd * t;
  vec3 Nbase = calcNormal(entryP);

  const int STEPS = 24;
  float dt = 0.015;
  float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  t += jitter * dt * 0.85;

  vec3 L1 = normalize(vec3(-0.55, 0.84, 0.72));
  vec3 L2 = normalize(vec3( 0.75, 0.35, 0.45));
  vec3 V = -rd;
  float flushAmt = smoothstep(0.82, 1.0, uFullness) * 0.44 + (uMood == 6 ? 0.30 : 0.0);

  for (int i = 0; i < STEPS; i++) {
    vec3 wp = ro + rd * t;
    float innerEar = 0.0;
    float wallPress = 0.0;
    float dCore = mapWorldFull(wp, innerEar, wallPress);
    float sc;
    vec3 lp = toLocal(wp, sc);

    if (dCore > FUR_LEN + 0.03 && i > 2) break;

    FaceEval face = evalFace(lp, lp.z);
    float featureTrim = max(face.furClear * 0.85, face.mask);
    // Fur also compresses slightly where pressed flat against the glass walls!
    float localFurLen = FUR_LEN * (1.0 - featureTrim) * (1.0 - wallPress * 0.58);

    if (dCore <= 0.002) {
      vec3 N = calcNormal(wp);
      vec3 baseCol = mix(uBaseColor, mix(uBaseColor, uAccentColor, 0.58), innerEar);
      baseCol = mix(baseCol, vec3(1.0, 0.42, 0.54), face.blush);
      baseCol = mix(baseCol, vec3(0.98, 0.24, 0.28), clamp(flushAmt, 0.0, 0.55) * smoothstep(0.02, 0.55, lp.y));

      float coreTex = 0.90 + 0.10 * noise3(lp * 68.0);
      vec3 coreLit = studioLights(N, V, baseCol * coreTex, 0.90, 0.32, 0.88, 0.08);
      // Slight glossy glass-contact highlight where fur presses against glass walls
      coreLit += vec3(1.0) * wallPress * 0.07;

      if (face.mask > 0.005) {
        vec3 faceLit = face.color;
        if (face.gloss > 0.3) {
          vec3 H = normalize(L1 + V);
          faceLit += vec3(1.0) * pow(max(dot(N, H), 0.0), 64.0) * face.gloss * 0.55;
        }
        coreLit = mix(coreLit, faceLit, face.mask);
      }

      coreLit *= 1.0 - face.furClear * (1.0 - face.mask) * 0.18;

      if (face.mask > 0.5) {
        accumCol = mix(accumCol + (1.0 - accumAlpha) * coreLit, coreLit, face.mask * 0.95);
        accumAlpha = 1.0;
      } else {
        accumCol += (1.0 - accumAlpha) * coreLit;
        accumAlpha = 1.0;
      }
      break;
    }

    if (dCore < localFurLen && face.mask < 0.15) {
      float h = clamp(dCore / max(localFurLen, 0.01), 0.0, 1.0);
      vec3 N = Nbase;
      vec3 qSurf = lp - N * (dCore / max(sc, 0.2));

      vec2 radial = qSurf.xy - vec2(0.0, -0.05);
      float rLen = length(radial);
      vec3 outComb = vec3(radial / max(rLen, 0.14) * 0.070 * smoothstep(0.0, 0.35, rLen), 0.0);
      vec3 droop = vec3(0.0, -0.056, 0.0);
      vec3 clumpDir = (hash33(floor(qSurf * 18.0)) - 0.5) * 0.036;

      float petDist = length(qSurf.xy - uPetPos);
      float petInfluence = exp(-petDist * petDist * 5.2) * uPetStrength;
      vec3 petBend = vec3(uPetDir * 0.18, 0.0) * petInfluence;

      vec3 qStrand = qSurf - (outComb + droop + clumpDir + petBend) * (h * h);
      float fineFiber = furStrands(qStrand * 70.0);
      float tuftGroup = noise3(qStrand * 22.0 + vec3(2.3, 4.1, 1.7));
      float strandVal = mix(fineFiber, fineFiber * (0.68 + 0.48 * tuftGroup), 0.50);

      float thresh = mix(0.06, 0.80, pow(h, 0.84));
      float density = smoothstep(thresh, thresh + 0.24, strandVal);

      if (density > 0.01) {
        vec3 baseCol = mix(uBaseColor, mix(uBaseColor, uAccentColor, 0.58), innerEar);
        baseCol = mix(baseCol, vec3(1.0, 0.42, 0.54), face.blush * (1.0 - h * 0.4));
        baseCol = mix(baseCol, vec3(0.98, 0.24, 0.28), clamp(flushAmt, 0.0, 0.55) * smoothstep(0.02, 0.55, lp.y));

        float facing = max(dot(N, V), 0.0);
        float minAO = mix(0.46, 0.68, facing);
        float rootAO = mix(minAO, 1.12, pow(h, 0.58));
        vec3 rootTint = mix(baseCol * baseCol * 0.58 + baseCol * 0.48, baseCol * vec3(1.08, 1.06, 1.03), pow(h, 0.62));

        float diff1 = clamp(dot(N, L1) * 0.52 + 0.55, 0.0, 1.0);
        float diff2 = clamp(dot(N, L2) * 0.45 + 0.56, 0.0, 1.0);
        float bounce = clamp(-N.y * 0.5 + 0.5, 0.0, 1.0);
        float rim = pow(1.0 - facing, 1.9);

        vec3 fiberCol = rootTint * (diff1 * 0.82 + diff2 * 0.26 + bounce * 0.22) * rootAO;
        vec3 tipGlow = mix(baseCol, vec3(1.0, 0.98, 0.96), 0.60);
        fiberCol += tipGlow * rim * (0.30 + 0.46 * h);
        fiberCol *= (0.94 + 0.12 * tuftGroup);
        fiberCol *= 1.0 - face.furClear * 0.14 * (1.0 - h);

        float sampleAlpha = clamp(density * (0.46 + 0.28 * (1.0 - h)), 0.0, 1.0);
        accumCol += (1.0 - accumAlpha) * fiberCol * sampleAlpha;
        accumAlpha += (1.0 - accumAlpha) * sampleAlpha;
        if (accumAlpha > 0.97) break;
      }
    }

    t += dt;
  }

  return vec4(accumCol, accumAlpha);
}

// --- Material 1: STOP-MOTION CLAY ---
vec4 renderClay(vec3 ro, vec3 rd) {
  float t = 0.45;
  float maxT = 5.4;
  float earM = 0.0;
  float wallPress = 0.0;
  bool hit = false;

  for (int i = 0; i < 48; i++) {
    vec3 wp = ro + rd * t;
    float d = mapWorldFull(wp, earM, wallPress);
    if (d < 0.0018) { hit = true; break; }
    t += d * 0.78;
    if (t > maxT) break;
  }
  if (!hit) return vec4(0.0);

  vec3 wp = ro + rd * t;
  float sc;
  vec3 lp = toLocal(wp, sc);
  vec3 N = calcNormal(wp);
  vec3 V = -rd;
  vec3 L1 = normalize(vec3(-0.56, 0.82, 0.72));

  FaceEval face = evalFace(lp, lp.z);

  float fp0 = clayFingerprint(lp) * (1.0 - face.mask);
  float eps = 0.0045;
  vec3 fpGrad = vec3(
    clayFingerprint(lp + vec3(eps, 0.0, 0.0)) - fp0,
    clayFingerprint(lp + vec3(0.0, eps, 0.0)) - fp0,
    clayFingerprint(lp + vec3(0.0, 0.0, eps)) - fp0
  ) / eps;
  vec3 Nclay = normalize(N - fpGrad * 0.0038 * (1.0 - face.mask));

  float mDummy;
  float thick = clamp(-mapWorld(wp - N * 0.24, mDummy) * 2.8, 0.0, 1.0);
  float thinGlow = (1.0 - thick) * 0.52;
  float dAO1 = mapWorld(wp + N * 0.08, mDummy);
  float dAO2 = mapWorld(wp + N * 0.18, mDummy);
  float ao = clamp(0.48 + 0.52 * clamp((dAO1 / 0.08 + dAO2 / 0.18) * 0.5, 0.0, 1.0), 0.58, 1.0);

  float flushAmt = smoothstep(0.82, 1.0, uFullness) * 0.44 + (uMood == 6 ? 0.30 : 0.0);
  vec3 baseCol = mix(uBaseColor, mix(uBaseColor, uAccentColor, 0.52), earM);
  baseCol = mix(baseCol, vec3(1.0, 0.44, 0.52), face.blush);
  baseCol = mix(baseCol, vec3(0.96, 0.24, 0.26), clamp(flushAmt, 0.0, 0.55) * smoothstep(0.02, 0.55, lp.y));
  baseCol *= 0.965 + 0.055 * noise3(lp * 34.0);

  vec3 col = studioLights(Nclay, V, baseCol, 0.78, 0.22 + thinGlow * 0.34, ao, 0.09);
  float rimBack = pow(1.0 - max(dot(Nclay, V), 0.0), 2.4) * (0.30 + thinGlow);
  col += mix(baseCol, vec3(1.0, 0.80, 0.65), 0.42) * rimBack * 0.34;
  col *= 1.0 + fp0 * 0.026;
  // Subtle flattened sheen where clay presses against the glass pane
  col += vec3(1.0, 0.98, 0.96) * wallPress * 0.08;

  if (face.mask > 0.005) {
    vec3 Neye = normalize(mix(N, vec3(0.0, 0.0, 1.0), 0.35));
    vec3 H = normalize(L1 + V);
    vec3 H2 = normalize(normalize(vec3(0.75, 0.4, 0.5)) + V);
    float beadSpec = pow(max(dot(Neye, H), 0.0), 120.0) * 0.95 + pow(max(dot(Neye, H2), 0.0), 48.0) * 0.30;
    vec3 faceLit = face.color + vec3(1.0) * beadSpec * face.gloss;
    col = mix(col, faceLit, face.mask);
  }

  return vec4(col, 1.0);
}

// --- Material 2: TRANSLUCENT JELLY ---
vec4 renderJelly(vec3 ro, vec3 rd) {
  float t = 0.45;
  float maxT = 5.4;
  float earM = 0.0;
  float wallPress = 0.0;
  bool hit = false;

  for (int i = 0; i < 46; i++) {
    vec3 wp = ro + rd * t;
    float d = mapWorldFull(wp, earM, wallPress);
    if (d < 0.0018) { hit = true; break; }
    t += d * 0.82;
    if (t > maxT) break;
  }
  if (!hit) return vec4(0.0);

  vec3 wp = ro + rd * t;
  float sc;
  vec3 lp = toLocal(wp, sc);
  vec3 N = calcNormal(wp);
  vec3 V = -rd;
  vec3 L1 = normalize(vec3(-0.58, 0.85, 0.68));
  vec3 L2 = normalize(vec3( 0.78, 0.38, 0.42));

  vec3 refrDir = refract(rd, N, 1.0 / 1.33);
  vec2 innerOff = vec2(uInnerOffsetX, uInnerOffsetY);

  float mDummy;
  float thickness = 0.0;
  float bubbleGlow = 0.0;
  float innerCore = 0.0;
  for (int i = 1; i <= 7; i++) {
    float stepD = float(i) * 0.16;
    vec3 ip = wp + refrDir * stepD;
    float dIn = mapWorld(ip, mDummy);
    if (dIn < 0.0) {
      thickness += 0.16;
      float scIn;
      vec3 ilp = toLocal(ip, scIn) - vec3(innerOff * 0.42, 0.0);
      float bCell = furStrands(ilp * 10.5 + vec3(0.0, -uTime * 0.10, 0.0));
      bubbleGlow += smoothstep(0.84, 0.96, bCell) * 0.18;
      float coreDist = length(ilp - vec3(0.0, -0.07, -0.02));
      innerCore = max(innerCore, 1.0 - smoothstep(0.06, 0.42, coreDist));
    }
  }

  vec3 absorb = (1.0 - clamp(uBaseColor, 0.08, 0.95)) * 2.1 + vec3(0.20);
  vec3 transmittance = exp(-thickness * absorb);

  vec3 bgLight = mix(vec3(1.0, 0.99, 1.0), uBaseColor * 1.32 + vec3(0.18), 0.58);
  vec3 bgDark  = uBaseColor * 0.95 + vec3(0.10, 0.08, 0.16);
  vec3 transmitted = mix(bgLight, bgDark, uDarkBg) * transmittance;

  vec3 deepCandy = uBaseColor * mix(0.82, 0.72, uDarkBg);
  vec3 jellyBody = mix(deepCandy, transmitted, 0.62);

  vec3 candyGlow = mix(uBaseColor * 1.15, vec3(1.0, 0.97, 0.92), mix(0.35, 0.22, uDarkBg));
  jellyBody += candyGlow * innerCore * mix(0.32, 0.44, uDarkBg);
  jellyBody += vec3(1.0, 0.99, 0.97) * clamp(bubbleGlow, 0.0, 0.65) * 0.52;
  jellyBody = mix(jellyBody, mix(jellyBody, uAccentColor, 0.45), earM * 0.55);

  vec3 innerP = lp + vec3(refrDir.xy * 0.08, 0.0) - vec3(innerOff * 0.28, 0.0);
  FaceEval face = evalFace(innerP, lp.z);

  float flushAmt = smoothstep(0.82, 1.0, uFullness) * 0.48 + (uMood == 6 ? 0.30 : 0.0);
  jellyBody = mix(jellyBody, vec3(1.0, 0.36, 0.52), face.blush * 0.72);
  jellyBody = mix(jellyBody, vec3(1.0, 0.22, 0.25), clamp(flushAmt, 0.0, 0.55) * smoothstep(0.02, 0.55, lp.y));

  if (face.mask > 0.005) {
    vec3 suspendedCol = mix(face.color, jellyBody * 0.38 + face.color * 0.75, 0.10);
    jellyBody = mix(jellyBody, suspendedCol, face.mask * 0.97);
  }

  float diff = clamp(dot(N, L1) * 0.45 + 0.60, 0.0, 1.0);
  jellyBody *= (0.84 + 0.22 * diff);

  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.7);
  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);
  float specBroad = pow(max(dot(N, H1), 0.0), 28.0) * 0.34 * (1.0 - face.mask * 0.65);
  float specPin   = pow(max(dot(N, H1), 0.0), 150.0) * 0.72 * (1.0 - face.mask * 0.65);
  float specFill  = pow(max(dot(N, H2), 0.0), 42.0) * 0.22;

  vec3 rimCol = mix(uBaseColor * 1.35 + vec3(0.24), vec3(1.0), 0.44);
  vec3 col = jellyBody + rimCol * fresnel * mix(0.56, 0.80, uDarkBg) + vec3(1.0) * (specBroad + specPin + specFill + wallPress * 0.12);

  float alpha = clamp(0.84 + 0.16 * fresnel + thickness * 0.12, 0.0, 1.0);
  return vec4(col * alpha, alpha);
}

vec4 evalFloorShadow(vec3 ro, vec3 rd) {
  float floorY = -0.84;
  if (rd.y >= -0.001) return vec4(0.0);
  float t = (floorY - ro.y) / rd.y;
  if (t <= 0.0 || t > 9.0) return vec4(0.0);
  vec3 p = ro + rd * t;

  float sc = bodyScale();
  vec2 center = vec2(uStretch.x * 0.5, 0.0);
  float heightScale = sc * (1.0 + max(uJumpY, 0.0) * 1.1);
  float d = length((p.xz - center) / vec2(0.72 * heightScale, 0.46 * heightScale));
  float strength = exp(-d * d * 3.0) * (0.22 / (1.0 + max(uJumpY, 0.0) * 1.5));
  strength *= mix(1.0, 1.45, uDarkBg);

  vec3 shadowCol = mix(vec3(0.08, 0.08, 0.12), vec3(0.0, 0.0, 0.0), uDarkBg);
  if (uMaterial == 2) {
    float caustic = exp(-d * d * 4.8) * (0.28 / (1.0 + max(uJumpY, 0.0) * 1.3));
    vec3 glow = mix(uBaseColor, vec3(1.0), 0.22);
    vec3 premul = shadowCol * strength * 0.65 + glow * caustic * mix(0.48, 0.76, uDarkBg);
    return vec4(premul, clamp(strength * 0.72 + caustic * 0.40, 0.0, 0.60));
  }
  return vec4(shadowCol * strength, strength);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);
  vec3 ro = vec3(0.0, 0.02, 3.25);
  vec3 rd = normalize(vec3(uv.x, uv.y - 0.015, -1.66));

  vec4 shadow = evalFloorShadow(ro, rd);

  float sc = bodyScale();
  float boundR = max(1.18, sc * 1.25 + 0.26);
  vec3 bCenter = vec3(uStretch.x * 0.5, uJumpY + uStretch.y * 0.5 - 0.12, 0.0);
  vec3 oc = ro - bCenter;
  float b = dot(oc, rd);
  float c = dot(oc, oc) - boundR * boundR;

  vec4 body = vec4(0.0);
  if (b * b - c >= 0.0) {
    if (uMaterial == 0) body = renderPlush(ro, rd);
    else if (uMaterial == 1) body = renderClay(ro, rd);
    else body = renderJelly(ro, rd);
  }

  if (body.a > 0.001) {
    vec3 unpre = body.rgb / body.a;
    unpre = unpre / (1.0 + 0.14 * max(unpre - 0.78, 0.0));
    unpre = clamp(unpre, 0.0, 1.0);
    body.rgb = unpre * body.a;
  }

  vec3 outRgb = body.rgb + shadow.rgb * (1.0 - body.a);
  float outA  = body.a + shadow.a * (1.0 - body.a);
  fragColor = vec4(outRgb, outA);
}
`;

class LocalSpring {
  x: number;
  v = 0;
  target: number;
  k: number;
  c: number;
  constructor(value = 0, stiffness = 220, damping = 17) {
    this.x = value;
    this.target = value;
    this.k = stiffness;
    this.c = damping;
  }
  impulse(dv: number) {
    if (Number.isFinite(dv)) this.v += dv;
  }
  step(dt: number) {
    const f = -this.k * (this.x - this.target) - this.c * this.v;
    this.v += f * dt;
    this.x += this.v * dt;
    if (!Number.isFinite(this.x)) {
      this.x = this.target;
      this.v = 0;
    }
    return this.x;
  }
}

interface Particle {
  kind: "steam" | "sparkle" | "crumb";
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  color: string;
  life: number;
  maxLife: number;
}

/** Resolves a CSS colour (including shadcn --primary) into normalized [0..1] RGB for WebGL. */
function resolvePrimaryRgb(el: HTMLElement): { base: Rgb; accent: Rgb } {
  if (typeof document === "undefined") return TONE_PALETTES.coral;
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const ctx = probe.getContext("2d");
  if (!ctx) return TONE_PALETTES.coral;
  const raw = getComputedStyle(el).getPropertyValue("--primary").trim();
  ctx.fillStyle = raw || "#305dde";
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  const base: Rgb = [d[0] / 255, d[1] / 255, d[2] / 255];
  // If theme primary is near-black or near-white (default monochrome shadcn), blend a tasteful coral-violet lift
  const sat = Math.max(...base) - Math.min(...base);
  if (sat < 0.08) return TONE_PALETTES.coral;
  const accent: Rgb = [
    Math.min(1, base[0] * 0.55 + 0.45),
    Math.min(1, base[1] * 0.55 + 0.45),
    Math.min(1, base[2] * 0.55 + 0.45),
  ];
  return { base, accent };
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) throw new Error("Failed to create shader");
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s) || "Unknown shader error";
    gl.deleteShader(s);
    throw new Error(log);
  }
  return s;
}

export interface TactileCreatureOptions {
  material: ContextMaterial;
  tone: ContextTone;
  fullness: number;
  mood: CreatureMood;
  reduced: boolean;
  onPokeAnnoyed?: () => void;
}

export class TactileCreatureEngine {
  private host: HTMLElement;
  private glCanvas: HTMLCanvasElement;
  private fxCanvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private fx: CanvasRenderingContext2D | null = null;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private u: Record<string, WebGLUniformLocation | null> = {};

  private material: ContextMaterial;
  private tone: ContextTone;
  private palette: { base: Rgb; accent: Rgb } = TONE_PALETTES.coral;
  private mood: CreatureMood;
  private reduced: boolean;
  private darkBg = false;
  private onPokeAnnoyed?: () => void;

  private fullnessSpring: LocalSpring;
  private compactSqSpring = new LocalSpring(0, 140, 15);
  private gulpSpring = new LocalSpring(0, 190, 14);
  private hoverReliefSpring = new LocalSpring(0, 110, 14);
  private lookX = new LocalSpring(0, 85, 14);
  private lookY = new LocalSpring(0, 85, 14);
  private tilt = new LocalSpring(0, 140, 14);
  private jumpY = new LocalSpring(0, 210, 15);
  private squash = new LocalSpring(0, 260, 16);
  private stretchX = new LocalSpring(0, 220, 15);
  private stretchY = new LocalSpring(0, 220, 15);
  private innerX = new LocalSpring(0, 95, 7.5);
  private innerY = new LocalSpring(0, 95, 7.5);

  private time = 1.7;
  private wobbleAmp = 0;
  private wobblePhase = 0;
  private blink = 0;
  private blinkPhase = 0;
  private nextBlink = 2.6;
  private petHappy = 0;
  private petPos: [number, number] = [0, 0];
  private petDir: [number, number] = [0, 0];
  private petStrength = 0;
  private rubAccum = 0;
  private dents: [number, number, number, number][] = [
    [0, 0, 0.5, 0],
    [0, 0, 0.5, 0],
    [0, 0, 0.5, 0],
    [0, 0, 0.5, 0],
  ];
  private dentCursor = 0;
  private pokeTimes: number[] = [];

  private pointerDown = false;
  private dragStart: { x: number; y: number } | null = null;
  private lastPtr: { x: number; y: number } | null = null;
  private dragMoved = 0;

  private particles: Particle[] = [];
  private particleTimer = 0;
  private dpr = 1;
  private raf = 0;
  private lastFrame = 0;
  private active = true;
  private disposed = false;

  private ro: ResizeObserver | null = null;
  private mo: MutationObserver | null = null;
  private cleanups: (() => void)[] = [];

  constructor(host: HTMLElement, opts: TactileCreatureOptions) {
    this.host = host;
    this.material = opts.material;
    this.tone = opts.tone;
    this.mood = opts.mood;
    this.reduced = opts.reduced;
    this.onPokeAnnoyed = opts.onPokeAnnoyed;
    this.fullnessSpring = new LocalSpring(opts.fullness, 72, 11);

    this.glCanvas = document.createElement("canvas");
    this.glCanvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;";
    this.fxCanvas = document.createElement("canvas");
    this.fxCanvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;";
    host.appendChild(this.glCanvas);
    host.appendChild(this.fxCanvas);

    this.fx = this.fxCanvas.getContext("2d");
    this._syncTheme();
    this._initGl();
    this._bindEvents();
    this.resize();
    this.render();
    if (!this.reduced) this._startLoop();
  }

  private _syncTheme() {
    this.darkBg = document.documentElement.classList.contains("dark");
    this.palette = this.tone === "primary" ? resolvePrimaryRgb(this.host) : TONE_PALETTES[this.tone];
  }

  private _initGl() {
    const gl = this.glCanvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
    if (!gl) return;
    try {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      const prog = gl.createProgram();
      if (!prog) return;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.deleteProgram(prog);
        return;
      }
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      this.gl = gl;
      this.program = prog;
      this.vao = vao;
      [
        "uResolution", "uTime", "uMaterial", "uMood", "uBaseColor", "uAccentColor",
        "uDarkBg", "uClayStep", "uFullness", "uCompactSq", "uGulpOpen", "uHoverRelief",
        "uLook", "uTilt", "uJumpY", "uSquash", "uStretch", "uWobbleAmp", "uWobblePhase",
        "uBlink", "uPetHappy", "uPetPos", "uPetDir", "uPetStrength",
        "uInnerOffsetX", "uInnerOffsetY", "uDents",
      ].forEach((name) => {
        this.u[name] = gl.getUniformLocation(prog, name);
      });
    } catch {
      this.gl = null;
    }
  }

  private _bindEvents() {
    const onGlobalMove = (e: PointerEvent) => {
      if (this.reduced) return;
      const rect = this.host.getBoundingClientRect();
      if (rect.width <= 0) return;
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = (e.clientX - cx) / Math.max(rect.width * 1.15, 220);
      const dy = -(e.clientY - cy) / Math.max(rect.height * 1.3, 180);
      this.lookX.target = Math.max(-1, Math.min(1, dx));
      this.lookY.target = Math.max(-1, Math.min(1, dy));

      const lx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ly = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      const inside = lx * lx * 0.6 + ly * ly < 0.65;
      if (inside && !this.pointerDown && this.mood !== "compacting") {
        if (this.lastPtr) {
          const vx = lx - this.lastPtr.x;
          const vy = ly - this.lastPtr.y;
          const speed = Math.hypot(vx, vy);
          if (speed > 0.008 && speed < 0.30) {
            this.rubAccum = Math.min(1.6, this.rubAccum + speed * 2.3);
            this.petPos = [lx * 0.72, ly * 0.56];
            this.petDir = [
              this.petDir[0] * 0.5 + (vx / Math.max(speed, 0.01)) * 1.2,
              this.petDir[1] * 0.5 + (vy / Math.max(speed, 0.01)) * 1.2,
            ];
            this.petStrength = Math.min(1.0, this.petStrength + 0.36);
            if (this.rubAccum > 0.52) {
              this.petHappy = Math.min(1.0, this.petHappy + 0.16);
              this.tilt.target = lx * 0.14;
            }
          }
        }
      }
      this.lastPtr = { x: lx, y: ly };
    };

    const onDown = (e: PointerEvent) => {
      const rect = this.host.getBoundingClientRect();
      const lx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ly = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      this.pointerDown = true;
      this.dragStart = { x: lx, y: ly };
      this.dragMoved = 0;
      this.host.setPointerCapture?.(e.pointerId);
      this.squash.target = -0.14;
      this._pokeAt(lx, ly, e.timeStamp);
    };

    const onMove = (e: PointerEvent) => {
      if (!this.pointerDown || !this.dragStart) return;
      const rect = this.host.getBoundingClientRect();
      const lx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ly = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      const dx = lx - this.dragStart.x;
      const dy = ly - this.dragStart.y;
      const dist = Math.hypot(dx, dy);
      this.dragMoved = Math.max(this.dragMoved, dist);

      const pullX = Math.max(-0.46, Math.min(0.46, dx * 0.65));
      const pullY = Math.max(-0.36, Math.min(0.42, dy * 0.58));
      this.stretchX.target = pullX;
      this.stretchY.target = pullY;
      this.innerX.target = pullX * 0.65;
      this.innerY.target = pullY * 0.65;
      this.squash.target = Math.min(0.24, dist * 0.28 - 0.08);
      this.tilt.target = -pullX * 0.38;
      this.petPos = [lx * 0.70, ly * 0.54];
      this.petDir = [dx * 2.4, dy * 2.4];
      this.petStrength = 1.0;
    };

    const onUp = () => {
      if (!this.pointerDown) return;
      this.pointerDown = false;
      if (this.dragMoved > 0.14) {
        this.innerX.impulse(-this.stretchX.x * 13.5);
        this.innerY.impulse(-this.stretchY.x * 13.5);
        this.squash.impulse(4.4);
        this.wobbleAmp = 1.3;
      }
      this.stretchX.target = 0;
      this.stretchY.target = 0;
      this.innerX.target = 0;
      this.innerY.target = 0;
      this.squash.target = 0;
      this.tilt.target = 0;
      this.dragStart = null;
    };

    window.addEventListener("pointermove", onGlobalMove, { passive: true });
    this.host.addEventListener("pointerdown", onDown);
    this.host.addEventListener("pointermove", onMove);
    this.host.addEventListener("pointerup", onUp);
    this.host.addEventListener("pointercancel", onUp);
    this.cleanups.push(() => {
      window.removeEventListener("pointermove", onGlobalMove);
      this.host.removeEventListener("pointerdown", onDown);
      this.host.removeEventListener("pointermove", onMove);
      this.host.removeEventListener("pointerup", onUp);
      this.host.removeEventListener("pointercancel", onUp);
    });

    this.ro = new ResizeObserver(() => {
      this.resize();
      if (this.reduced) this.render();
    });
    this.ro.observe(this.host);

    this.mo = new MutationObserver(() => {
      this._syncTheme();
      if (this.reduced) this.render();
    });
    this.mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
  }

  private _pokeAt(nx: number, ny: number, stamp: number) {
    this.squash.impulse(-5.0);
    this.jumpY.impulse(0.75);
    this.wobbleAmp = Math.min(1.4, this.wobbleAmp + 1.0);
    this.innerX.impulse(-nx * 4.8);
    this.innerY.impulse(-ny * 4.8);
    this.tilt.impulse(-nx * 2.5);

    const sc = Math.max(0.65, 0.64 + 0.8 * Math.min(1, this.fullnessSpring.x));
    const zApprox = Math.sqrt(Math.max(0.06, 0.56 * 0.56 - (nx * 0.55) ** 2 - (ny * 0.45) ** 2));
    this.dents[this.dentCursor] = [(nx * 0.72) / sc, (ny * 0.52) / sc, zApprox, 1.0];
    this.dentCursor = (this.dentCursor + 1) % 4;

    this.petPos = [nx * 0.68, ny * 0.52];
    this.petDir = [nx * 1.4, ny * 1.4];
    this.petStrength = 1.0;

    this.pokeTimes = this.pokeTimes.filter((t) => stamp - t < 2200);
    this.pokeTimes.push(stamp);
    if (this.pokeTimes.length >= 4) {
      this.pokeTimes = [];
      this._spawnSteam(5);
      this.onPokeAnnoyed?.();
    }
    if (this.reduced) this.render();
  }

  setProps(next: {
    material: ContextMaterial;
    tone: ContextTone;
    fullness: number;
    mood: CreatureMood;
    hoverRelief: boolean;
    reduced: boolean;
  }) {
    const matChanged = next.material !== this.material;
    const toneChanged = next.tone !== this.tone;
    const prevMood = this.mood;

    this.material = next.material;
    this.tone = next.tone;
    this.mood = next.mood;
    this.reduced = next.reduced;
    this.fullnessSpring.target = next.fullness;
    this.compactSqSpring.target = next.mood === "compacting" ? 1 : 0;
    this.hoverReliefSpring.target = next.hoverRelief ? 1 : 0;

    if (toneChanged) this._syncTheme();
    if (matChanged) {
      this.squash.impulse(-3.0);
      this.wobbleAmp = Math.max(this.wobbleAmp, 0.85);
    }
    if (prevMood !== "compacting" && next.mood === "compacting") {
      this._spawnSteam(3);
    }
    if (prevMood === "compacting" && next.mood === "relieved") {
      this.jumpY.impulse(2.8);
      this.squash.impulse(4.2);
      this.wobbleAmp = 1.1;
      this._spawnSparkles(18);
      this._spawnSteam(4);
    }
    if (this.reduced) {
      this.fullnessSpring.x = next.fullness;
      this.compactSqSpring.x = next.mood === "compacting" ? 1 : 0;
      this.hoverReliefSpring.x = next.hoverRelief ? 1 : 0;
      this.render();
    }
  }

  /** Triggered when a file/item is fed into the context window. */
  triggerGulp(weight = 0.25) {
    this.gulpSpring.x = Math.max(this.gulpSpring.x, 0.95);
    this.gulpSpring.target = 0;
    this.jumpY.impulse(1.4 + weight * 1.4);
    this.squash.impulse(3.2 + weight * 2.5);
    this.wobbleAmp = Math.min(1.4, this.wobbleAmp + 0.75 + weight * 0.5);
    this.innerY.impulse(-3.2);
    if (this.reduced) this.render();
  }

  /** Triggered when an item is dropped from context. */
  triggerRelief() {
    this.jumpY.impulse(2.0);
    this.squash.impulse(3.0);
    this.wobbleAmp = Math.min(1.2, this.wobbleAmp + 0.7);
    this.petHappy = Math.max(this.petHappy, 0.85);
    this._spawnSparkles(8);
    if (this.reduced) this.render();
  }

  /** Triggered when a file bounces off an already-stuffed context window. */
  triggerReject() {
    this.tilt.impulse(5.5);
    this.stretchX.impulse(3.8);
    this.squash.impulse(-4.5);
    this.wobbleAmp = 1.4;
    this.innerX.impulse(5.5);
    this._spawnSteam(6);
    if (this.reduced) this.render();
  }

  setActive(active: boolean) {
    this.active = active;
    if (active && !this.reduced && !this.raf && !this.disposed) {
      this._startLoop();
    } else if (!active && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  resize() {
    const rect = this.host.getBoundingClientRect();
    const w = Math.max(120, Math.round(rect.width || 360));
    const h = Math.max(100, Math.round(rect.height || 200));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (this.glCanvas.width !== pw || this.glCanvas.height !== ph) {
      this.glCanvas.width = pw;
      this.glCanvas.height = ph;
      this.fxCanvas.width = pw;
      this.fxCanvas.height = ph;
      this.gl?.viewport(0, 0, pw, ph);
    }
    this.dpr = dpr;
  }

  private _spawnSteam(count: number) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: "steam",
        x: 0.5 + (Math.random() - 0.5) * 0.26,
        y: 0.20 + (Math.random() - 0.5) * 0.08,
        vx: (Math.random() - 0.5) * 0.14,
        vy: -0.22 - Math.random() * 0.14,
        size: 12 + Math.random() * 14,
        rot: 0,
        vrot: 0,
        color: "",
        life: 0,
        maxLife: 0.95 + Math.random() * 0.45,
      });
    }
  }

  private _spawnSparkles(count: number) {
    const cols = ["#305dde", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6"];
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.2;
      const spd = 0.28 + Math.random() * 0.48;
      this.particles.push({
        kind: "sparkle",
        x: 0.5 + (Math.random() - 0.5) * 0.24,
        y: 0.36 + (Math.random() - 0.5) * 0.12,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.12,
        size: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        color: cols[i % cols.length],
        life: 0,
        maxLife: 0.85 + Math.random() * 0.55,
      });
    }
  }

  private _startLoop() {
    this.lastFrame = performance.now();
    const tick = (now: number) => {
      if (this.disposed || !this.active || this.reduced) {
        this.raf = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this._step(dt);
      this.render();
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private _step(dt: number) {
    this.time += dt;

    // Periodic steam when stuffed >= 88% or rejected
    this.particleTimer += dt;
    if ((this.mood === "stuffed" || this.mood === "rejected") && this.particleTimer > 0.34) {
      this.particleTimer = 0;
      this._spawnSteam(1);
    }

    // Natural blinking
    this.nextBlink -= dt;
    if (this.nextBlink <= 0) {
      this.nextBlink = 2.4 + Math.random() * 3.2;
      this.blinkPhase = 0.001;
    }
    if (this.blinkPhase > 0) {
      this.blinkPhase += dt * 7.8;
      if (this.blinkPhase >= Math.PI) {
        this.blinkPhase = 0;
        this.blink = 0;
      } else {
        this.blink = Math.sin(this.blinkPhase);
      }
    }

    this.rubAccum = Math.max(0, this.rubAccum - dt * 0.72);
    if (this.rubAccum < 0.25) {
      this.petHappy = Math.max(0, this.petHappy - dt * 1.4);
      if (!this.pointerDown) this.tilt.target = 0;
    }
    this.petStrength *= Math.exp(-dt * 2.2);
    this.wobbleAmp *= Math.exp(-dt * (this.material === "jelly" ? 2.4 : 4.2));
    this.wobblePhase += dt * (this.material === "jelly" ? 14.5 : 11.5);

    for (let i = 0; i < 4; i++) {
      if (this.dents[i][3] > 0) {
        this.dents[i][3] = Math.max(0, this.dents[i][3] - dt * 0.26);
      }
    }

    this.fullnessSpring.step(dt);
    this.compactSqSpring.step(dt);
    this.gulpSpring.step(dt);
    this.hoverReliefSpring.step(dt);
    this.lookX.step(dt);
    this.lookY.step(dt);
    this.tilt.step(dt);
    this.jumpY.step(dt);
    this.squash.step(dt);
    this.stretchX.step(dt);
    this.stretchY.step(dt);
    this.innerX.step(dt);
    this.innerY.step(dt);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === "sparkle") {
        p.vy += 0.85 * dt;
        p.vx *= Math.exp(-dt * 1.4);
        p.rot += p.vrot * dt;
      } else {
        p.vx += Math.sin(this.time * 4 + i) * 0.05 * dt;
        p.size += 11 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  render() {
    const gl = this.gl;
    if (gl && this.program && this.vao) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.program);
      gl.bindVertexArray(this.vao);

      gl.uniform2f(this.u.uResolution, this.glCanvas.width, this.glCanvas.height);
      gl.uniform1f(this.u.uTime, this.time);
      gl.uniform1i(this.u.uMaterial, MATERIAL_ID[this.material]);
      gl.uniform1i(this.u.uMood, MOOD_ID[this.mood]);
      gl.uniform3fv(this.u.uBaseColor, this.palette.base);
      gl.uniform3fv(this.u.uAccentColor, this.palette.accent);
      gl.uniform1f(this.u.uDarkBg, this.darkBg ? 1.0 : 0.0);
      gl.uniform1f(this.u.uClayStep, 1.0);

      gl.uniform1f(this.u.uFullness, this.fullnessSpring.x);
      gl.uniform1f(this.u.uCompactSq, this.compactSqSpring.x);
      gl.uniform1f(this.u.uGulpOpen, Math.max(0, this.gulpSpring.x));
      gl.uniform1f(this.u.uHoverRelief, this.hoverReliefSpring.x);

      gl.uniform2f(this.u.uLook, this.lookX.x, this.lookY.x);
      gl.uniform1f(this.u.uTilt, this.tilt.x);
      gl.uniform1f(this.u.uJumpY, this.jumpY.x);
      gl.uniform1f(this.u.uSquash, this.squash.x);
      gl.uniform2f(this.u.uStretch, this.stretchX.x, this.stretchY.x);
      gl.uniform1f(this.u.uWobbleAmp, this.wobbleAmp);
      gl.uniform1f(this.u.uWobblePhase, this.wobblePhase);
      gl.uniform1f(this.u.uBlink, this.blink);
      gl.uniform1f(this.u.uPetHappy, this.petHappy);
      gl.uniform2f(this.u.uPetPos, this.petPos[0], this.petPos[1]);
      gl.uniform2f(this.u.uPetDir, this.petDir[0], this.petDir[1]);
      gl.uniform1f(this.u.uPetStrength, this.petStrength);
      gl.uniform1f(this.u.uInnerOffsetX, this.innerX.x);
      gl.uniform1f(this.u.uInnerOffsetY, this.innerY.x);

      const dentFlat = new Float32Array(16);
      for (let i = 0; i < 4; i++) {
        dentFlat[i * 4 + 0] = this.dents[i][0];
        dentFlat[i * 4 + 1] = this.dents[i][1];
        dentFlat[i * 4 + 2] = this.dents[i][2];
        dentFlat[i * 4 + 3] = this.dents[i][3];
      }
      gl.uniform4fv(this.u.uDents, dentFlat);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // 2D overlay particles (steam puffs & compaction sparkles)
    const ctx = this.fx;
    if (!ctx) return;
    const w = this.fxCanvas.width;
    const h = this.fxCanvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!this.particles.length) return;
    const s = this.dpr;
    for (const p of this.particles) {
      const prog = p.life / p.maxLife;
      const alpha = Math.sin(Math.min(1, prog * 3.5) * Math.PI * 0.5) * (1 - prog * prog);
      const px = p.x * w;
      const py = p.y * h;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      if (p.kind === "steam") {
        const rad = p.size * s;
        const grad = ctx.createRadialGradient(px, py, rad * 0.1, px, py, rad);
        const col = this.darkBg ? "235, 238, 248" : "108, 110, 124";
        grad.addColorStop(0, `rgba(${col}, 0.58)`);
        grad.addColorStop(0.55, `rgba(${col}, 0.24)`);
        grad.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.translate(px, py);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        const cw = p.size * s;
        const ch = cw * (0.45 + 0.35 * Math.abs(Math.cos(p.rot * 2)));
        ctx.fillRect(-cw * 0.5, -ch * 0.5, cw, ch);
      }
      ctx.restore();
    }
  }

  dispose() {
    this.disposed = true;
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
    this.ro?.disconnect();
    this.mo?.disconnect();
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
    if (this.gl) {
      if (this.program) this.gl.deleteProgram(this.program);
      if (this.vao) this.gl.deleteVertexArray(this.vao);
    }
    this.glCanvas.remove();
    this.fxCanvas.remove();
  }
}
