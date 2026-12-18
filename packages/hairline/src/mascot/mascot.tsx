// Hairline Mascots — Free Starter (mascot) — https://hairlineui.com/mascots
// MIT License · https://opensource.org/licenses/MIT

"use client";

import * as React from "react";

/* ─────────────────────────────────────────────────────────
 * HAIRLINE MASCOT — Free MIT Starter (Munch · Plush Fur)
 *
 * One self-contained React + WebGL2 plush character with zero
 * Three.js and zero 3D assets. Supports 6 moods, cursor gaze,
 * hover-petting fur sweep, poke squish (+ 4x mischievous steam),
 * grab-and-fling stretch, off-screen sleep and reduced motion.
 *
 * Full pack (8 characters × Plush / Clay / Jelly × 9 moods +
 * mic reactivity): https://hairlineui.com/mascots
 * ───────────────────────────────────────────────────────── */

export type StarterMascotMood = "idle" | "thinking" | "happy" | "love" | "celebrate" | "error";

export interface StarterMascotProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  mood?: StarterMascotMood;
  /** Any CSS colour (defaults to coral #f26e7a; pass "var(--primary)" for theme primary). */
  color?: string;
  size?: number;
  interactive?: boolean;
  followCursor?: boolean;
  label?: string;
}

const MOOD_ID: Record<StarterMascotMood, number> = {
  idle: 0,
  thinking: 1,
  love: 2,
  celebrate: 3,
  error: 4,
  happy: 5,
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
precision mediump sampler3D;

out vec4 fragColor;

uniform vec2  uResolution;
uniform float uTime;
uniform int   uMood;
uniform vec3  uBaseColor;
uniform vec3  uAccentColor;
uniform float uDarkBg;
uniform sampler3D uNoiseTex;
uniform mat3  uRotMat;
uniform vec3  uTransform;
uniform vec2  uLook;
uniform float uJumpY;
uniform vec2  uStretch;
uniform float uWobbleAmp;
uniform float uWobblePhase;
uniform float uBlink;
uniform float uPetHappy;
uniform vec2  uPetPos;
uniform vec2  uPetDir;
uniform float uPetStrength;
uniform float uAngryFlush;

const float FUR_LEN = 0.132;

float noise3(vec3 p) { return texture(uNoiseTex, p * 0.125).g; }
float furStrands(vec3 p) { return texture(uNoiseTex, p * 0.125).r; }

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * h * k * (1.0 / 6.0);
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
float sdHeart2(vec2 p) {
  p.x = abs(p.x);
  p.y += 0.38;
  if (p.y + p.x > 1.0)
    return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  return sqrt(min(dot(p - vec2(0.0, 1.0), p - vec2(0.0, 1.0)),
                  dot(p - 0.5 * max(p.x + p.y, 0.0), p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
}
float sdStar5_2D(vec2 p, float r, float rf) {
  const vec2 k1 = vec2(0.809016994375, -0.587785252292);
  const vec2 k2 = vec2(-k1.x, k1.y);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}

vec3 toLocal(vec3 p) {
  p.y -= uTransform.x;
  float topMask = smoothstep(-0.75, 0.65, p.y);
  p.xy -= uStretch * (0.42 + 0.58 * topMask);
  p.y = (p.y + 0.62) * uTransform.y - 0.62;
  p.xz *= uTransform.z;
  if (uWobbleAmp > 0.001) {
    p.x += sin(p.y * 5.2 - uWobblePhase) * uWobbleAmp * 0.052;
    p.y += cos(p.x * 4.5 - uWobblePhase * 0.85) * uWobbleAmp * 0.030;
  }
  return uRotMat * p;
}

float sdCat(vec3 p, out float innerEar) {
  vec3 b = p - vec3(0.0, -0.07, 0.0);
  b.x /= (1.0 + 0.10 * (1.0 - smoothstep(-0.38, 0.32, b.y)));
  float dBody = sdEllipsoid(b, vec3(0.71, 0.64, 0.53));
  vec3 ep = vec3(abs(p.x), p.y, p.z);
  float earLift = (uMood == 4) ? -0.035 : 0.0;
  float dEar = sdRoundCone(ep, vec3(0.33, 0.30, 0.02), vec3(0.46, 0.61 + earLift, -0.01), 0.255, 0.135);
  float dInner = sdRoundCone(ep, vec3(0.36, 0.34, 0.23), vec3(0.44, 0.54 + earLift, 0.17), 0.11, 0.05);
  innerEar = (1.0 - smoothstep(-0.02, 0.11, dInner)) * smoothstep(0.05, 0.18, ep.z);
  return smin(dBody, dEar, 0.16);
}

float mapWorld(vec3 wp, out float innerEar) { return sdCat(toLocal(wp), innerEar); }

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

struct FaceEval { float mask; float furClear; float blush; vec3 color; float gloss; };

FaceEval evalFace(vec3 lp) {
  FaceEval f; f.mask = 0.0; f.furClear = 0.0; f.blush = 0.0; f.color = vec3(0.08, 0.05, 0.10); f.gloss = 0.0;
  float frontMask = smoothstep(0.02, 0.18, lp.z);
  if (frontMask <= 0.001) return f;
  vec2 gaze = uLook * vec2(0.062, 0.042) + (uMood == 1 ? vec2(0.068, 0.055) : vec2(0.0));
  vec2 fp = lp.xy - vec2(0.0, -0.05);
  float aa = 0.010;
  vec2 cheekP = vec2(abs(fp.x - gaze.x * 0.45) - 0.34, fp.y - gaze.y * 0.3 + 0.09);
  f.blush = (1.0 - smoothstep(0.15, 1.15, length(cheekP / vec2(0.115, 0.072)))) * 0.40 * (uMood == 2 || uMood == 5 || uPetHappy > 0.2 ? 1.55 : 0.9) * frontMask;

  vec2 ep = vec2(abs(fp.x - gaze.x * 0.75) - 0.21, fp.y - (0.045 + gaze.y * 0.75));
  float sideSign = sign(fp.x - gaze.x * 0.75);
  f.furClear = max(1.0 - smoothstep(0.085, 0.165, length(ep)), 1.0 - smoothstep(0.055, 0.125, length(fp - vec2(gaze.x * 0.55, -0.125 + gaze.y * 0.4)))) * frontMask;

  if (uPetHappy > 0.35 || uMood == 5) {
    f.mask = max(f.mask, 1.0 - smoothstep(-aa, aa, sdArc2(ep + vec2(0.0, 0.02), vec2(sin(1.05), cos(1.05)), 0.075, 0.020)));
    f.color = vec3(0.12, 0.07, 0.14); f.gloss = 0.25;
  } else if (uMood == 2) {
    float pulse = 1.0 + 0.08 * sin(uTime * 6.5);
    float dH = sdHeart2(ep / (0.125 * pulse)) * 0.125 * pulse;
    float outer = 1.0 - smoothstep(-aa, aa, dH - 0.013);
    float fill = 1.0 - smoothstep(-aa, aa, dH);
    if (outer > 0.01) {
      vec3 hc = mix(vec3(0.95, 0.13, 0.35), vec3(1.0, 0.42, 0.56), smoothstep(-0.07, 0.07, ep.y));
      hc = mix(hc, vec3(1.0), (1.0 - smoothstep(0.010, 0.032, length(ep - vec2(-0.034, 0.030)))) * 0.88);
      f.color = mix(vec3(0.45, 0.04, 0.16), hc, fill); f.mask = max(f.mask, outer); f.gloss = 0.85 * fill;
    }
  } else if (uMood == 3) {
    float pulse = 1.0 + 0.07 * sin(uTime * 8.0);
    float dS = sdStar5_2D(rot2(sin(uTime * 3.0) * 0.14 * sideSign) * ep, 0.115 * pulse, 0.48);
    float outer = 1.0 - smoothstep(-aa, aa, dS - 0.014);
    float fill = 1.0 - smoothstep(-aa, aa, dS);
    if (outer > 0.01) {
      vec3 gc = mix(vec3(1.0, 0.72, 0.06), vec3(1.0, 0.95, 0.48), smoothstep(-0.06, 0.08, ep.y));
      gc = mix(gc, vec3(1.0), (1.0 - smoothstep(0.008, 0.030, length(ep - vec2(-0.022, 0.025)))) * 0.88);
      f.color = mix(vec3(0.42, 0.24, 0.03), gc, fill); f.mask = max(f.mask, outer); f.gloss = 0.9 * fill;
    }
  } else {
    float dEye = sdEllipse2(ep, vec2(0.086, mix(0.104, 0.014, uBlink)));
    if (uMood == 4) dEye = max(dEye, (ep.y - 0.032) + (fp.x - gaze.x * 0.75) * sideSign * (-0.38) - 0.02);
    float eyeMask = 1.0 - smoothstep(-aa, aa, dEye);
    if (eyeMask > 0.005) {
      vec3 ec = vec3(0.06, 0.04, 0.09) + uBaseColor * (1.0 - smoothstep(-0.09, 0.02, ep.y)) * (1.0 - smoothstep(0.02, 0.085, length(ep - vec2(0.0, -0.04)))) * 0.24;
      float vis = 1.0 - smoothstep(0.55, 0.9, uBlink);
      float c1 = 1.0 - smoothstep(0.010, 0.028, length(ep - (vec2(-0.028, 0.034) + gaze * 0.06)));
      float c2 = 1.0 - smoothstep(0.005, 0.014, length(ep - (vec2(0.024, -0.028) + gaze * 0.06)));
      f.color = mix(ec, vec3(1.0), clamp(c1 + c2 * 0.85, 0.0, 1.0) * vis);
      f.mask = max(f.mask, eyeMask); f.gloss = 0.95 * eyeMask;
    }
    if (uMood == 4) {
      float dB = sdSegment2(vec2(abs(fp.x - gaze.x * 0.75), fp.y - gaze.y * 0.75), vec2(0.095, 0.115), vec2(0.325, 0.195)) - 0.021;
      float bm = 1.0 - smoothstep(-aa, aa, dB);
      f.furClear = max(f.furClear, (1.0 - smoothstep(0.01, 0.055, dB)) * frontMask);
      if (bm > f.mask) { f.color = vec3(0.22, 0.05, 0.08); f.gloss = 0.25; }
      f.mask = max(f.mask, bm);
    } else if (uMood == 1) {
      vec2 bp = fp - gaze * 0.75;
      float dB = min(sdSegment2(bp, vec2(-0.29, 0.195), vec2(-0.13, 0.205)), sdSegment2(bp, vec2(0.13, 0.235), vec2(0.29, 0.215))) - 0.016;
      float bm = 1.0 - smoothstep(-aa, aa, dB);
      f.furClear = max(f.furClear, (1.0 - smoothstep(0.01, 0.05, dB)) * frontMask);
      if (bm > f.mask) { f.color = vec3(0.18, 0.12, 0.23); f.gloss = 0.2; }
      f.mask = max(f.mask, bm);
    }
  }

  vec2 mp = fp - vec2(gaze.x * 0.6, -0.115 + gaze.y * 0.45);
  float dM = 1.0; bool openM = false;
  if (uMood == 4) dM = sdEllipse2(mp - vec2(0.0, 0.012), vec2(0.042, 0.022));
  else if (uMood == 1) dM = sdSegment2(mp, vec2(-0.02, -0.005), vec2(0.055, 0.015)) - 0.015;
  else if (uMood == 3 || uMood == 5 || uPetHappy > 0.35) { dM = max(sdCircle2(mp - vec2(0.0, 0.025), 0.078), mp.y - 0.018); openM = true; }
  else { vec2 sp = mp - vec2(0.0, 0.045); dM = sdArc2(vec2(sp.x, -sp.y), vec2(sin(0.95), cos(0.95)), 0.072, 0.016); }
  float mm = 1.0 - smoothstep(-aa, aa, dM);
  if (mm > 0.005) {
    vec3 mc = openM ? mix(vec3(0.22, 0.06, 0.12), vec3(0.96, 0.38, 0.48), (1.0 - smoothstep(0.02, 0.052, length(mp - vec2(0.0, -0.045)))) * 0.85) : vec3(0.13, 0.06, 0.11);
    if (mm > f.mask) { f.color = mc; f.gloss = openM ? 0.3 : 0.2; }
    f.mask = max(f.mask, mm);
  }
  f.mask *= frontMask;
  return f;
}

vec4 evalFloorShadow(vec3 ro, vec3 rd) {
  if (rd.y >= -0.001) return vec4(0.0);
  float t = (-0.88 - ro.y) / rd.y;
  if (t <= 0.0 || t > 9.0) return vec4(0.0);
  vec3 p = ro + rd * t;
  float hs = 1.0 + max(uJumpY, 0.0) * 1.15;
  float d = length((p.xz - vec2(uStretch.x * 0.52, 0.0)) / vec2(0.72 * hs, 0.48 * hs));
  float s = exp(-d * d * 3.0) * (0.24 / (1.0 + max(uJumpY, 0.0) * 1.6)) * mix(1.0, 1.45, uDarkBg);
  return vec4(mix(vec3(0.10, 0.09, 0.14), vec3(0.0), uDarkBg) * s, s);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);
  vec3 ro = vec3(0.0, 0.02, 3.38);
  vec3 rd = normalize(vec3(uv.x, uv.y - 0.02, -1.68));
  vec4 shadow = evalFloorShadow(ro, rd);

  vec3 oc = ro - vec3(uStretch.x * 0.6, uJumpY + uStretch.y * 0.6 - 0.05, 0.0);
  float b = dot(oc, rd);
  float disc = b * b - (dot(oc, oc) - 2.02);
  vec4 body = vec4(0.0);

  if (disc >= 0.0) {
    float hSpan = sqrt(disc);
    float t = max(0.45, -b - hSpan);
    float tEnd = min(5.2, -b + hSpan);
    float earM = 0.0; bool hit = false;
    for (int i = 0; i < 20; i++) {
      float dO = mapWorld(ro + rd * t, earM) - FUR_LEN;
      if (dO < 0.003) { hit = true; break; }
      t += max(dO * 0.85, 0.02);
      if (t > tEnd) break;
    }
    if (hit) {
      vec3 wpHit = ro + rd * t;
      vec3 Nbase = calcNormal(wpHit);
      FaceEval faceShell = evalFace(toLocal(wpHit));
      float shellFur = FUR_LEN * (1.0 - max(faceShell.furClear * 0.85, faceShell.mask));
      vec3 L1 = normalize(vec3(-0.55, 0.84, 0.72));
      vec3 L2 = normalize(vec3( 0.75, 0.35, 0.45));
      vec3 V = -rd;
      float facing = max(dot(Nbase, V), 0.0);
      float minAO = mix(0.46, 0.68, facing);
      float lightSum = clamp(dot(Nbase, L1) * 0.52 + 0.55, 0.0, 1.0) * 0.82 + clamp(dot(Nbase, L2) * 0.45 + 0.56, 0.0, 1.0) * 0.26 + clamp(-Nbase.y * 0.5 + 0.5, 0.0, 1.0) * 0.22;
      float rim = pow(1.0 - facing, 1.9);
      float dt = 0.0175;
      t += fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * dt * 0.82;
      vec3 accumCol = vec3(0.0); float accumAlpha = 0.0;

      for (int i = 0; i < 16; i++) {
        vec3 wp = ro + rd * t;
        vec3 lp = toLocal(wp);
        float acc = 0.0;
        float dCore = sdCat(lp, acc);
        if (dCore > FUR_LEN + 0.03 && i > 2) break;

        if (dCore <= 0.002) {
          vec3 N = calcNormal(wp);
          FaceEval face = evalFace(lp);
          vec3 bc = mix(uBaseColor, mix(uBaseColor, uAccentColor, 0.58), acc);
          bc = mix(bc, vec3(1.0, 0.42, 0.54), face.blush);
          bc = mix(bc, vec3(0.98, 0.24, 0.28), uAngryFlush * smoothstep(0.05, 0.55, lp.y) * 0.45);
          float d1 = clamp((dot(N, L1) + 0.46) / 1.46, 0.0, 1.0);
          float d2 = clamp((dot(N, L2) + 0.38) / 1.38, 0.0, 1.0);
          vec3 lit = mix(bc * bc * 0.52 + bc * 0.34, bc * 1.04, d1) * 0.88 + bc * d2 * 0.26;
          if (face.mask > 0.005) {
            vec3 fl = face.color + vec3(1.0) * pow(max(dot(N, normalize(L1 + V)), 0.0), 64.0) * face.gloss * 0.55;
            lit = mix(lit, fl, face.mask);
          }
          lit *= 1.0 - face.furClear * (1.0 - face.mask) * 0.18;
          accumCol = face.mask > 0.5 ? mix(accumCol + (1.0 - accumAlpha) * lit, lit, face.mask * 0.95) : accumCol + (1.0 - accumAlpha) * lit;
          accumAlpha = 1.0;
          break;
        }
        if (dCore < shellFur && faceShell.mask < 0.15) {
          float h = clamp(dCore / max(shellFur, 0.01), 0.0, 1.0);
          vec3 qSurf = lp - Nbase * dCore;
          vec2 rad = qSurf.xy - vec2(0.0, -0.06);
          vec3 comb = vec3(rad / max(length(rad), 0.14) * 0.072 * smoothstep(0.0, 0.35, length(rad)), 0.0);
          vec3 pet = vec3(uPetDir * 0.18, 0.0) * exp(-dot(qSurf.xy - uPetPos, qSurf.xy - uPetPos) * 5.5) * uPetStrength;
          vec3 clump = (texture(uNoiseTex, qSurf * 2.25).rgb - 0.5) * 0.036;
          vec3 qs = qSurf - (comb + vec3(0.0, -0.058, 0.0) + clump + pet) * (h * h);
          float ff = furStrands(qs * 72.0);
          float tg = noise3(qs * 22.0 + vec3(2.3, 4.1, 1.7));
          float thresh = mix(0.06, 0.80, pow(h, 0.84));
          float den = smoothstep(thresh, thresh + 0.24, mix(ff, ff * (0.68 + 0.48 * tg), 0.50));
          if (den > 0.01) {
            vec3 bc = mix(uBaseColor, mix(uBaseColor, uAccentColor, 0.58), acc);
            bc = mix(bc, vec3(1.0, 0.42, 0.54), faceShell.blush * (1.0 - h * 0.4));
            bc = mix(bc, vec3(0.98, 0.24, 0.28), uAngryFlush * smoothstep(0.05, 0.55, lp.y) * 0.45);
            float hPow = pow(h, 0.60);
            float ao = mix(minAO, 1.12, hPow);
            vec3 rt = mix(bc * bc * 0.58 + bc * 0.48, bc * 1.06, hPow);
            vec3 fc = rt * lightSum * ao;
            fc += mix(bc, vec3(1.0, 0.98, 0.96), 0.60) * rim * (0.30 + 0.46 * h);
            fc *= (0.94 + 0.12 * tg) * (1.0 - faceShell.furClear * 0.14 * (1.0 - h));
            float sa = clamp(den * (0.50 + 0.30 * (1.0 - h)), 0.0, 1.0);
            accumCol += (1.0 - accumAlpha) * fc * sa;
            accumAlpha += (1.0 - accumAlpha) * sa;
            if (accumAlpha > 0.94) break;
          }
        }
        t += dt;
      }
      body = vec4(accumCol, accumAlpha);
    }
  }

  if (body.a > 0.001) {
    vec3 u = body.rgb / body.a;
    u = clamp(u / (1.0 + 0.14 * max(u - 0.78, 0.0)), 0.0, 1.0);
    body.rgb = u * body.a;
  }
  fragColor = vec4(body.rgb + shadow.rgb * (1.0 - body.a), body.a + shadow.a * (1.0 - body.a));
}
`;

let starterNoiseVol: Uint8Array | null = null;
function getStarterNoise3D(): Uint8Array {
  if (starterNoiseVol) return starterNoiseVol;
  const C = 8, N = 32, total = C * C * C;
  const px = new Float32Array(total), py = new Float32Array(total), pz = new Float32Array(total), vg = new Float32Array(total);
  const h3 = (x: number, y: number, z: number, s: number) => {
    let h = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  for (let z = 0; z < C; z++) for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
    const i = (z * C + y) * C + x;
    px[i] = 0.08 + h3(x, y, z, 1) * 0.84; py[i] = 0.08 + h3(x, y, z, 2) * 0.84;
    pz[i] = 0.08 + h3(x, y, z, 3) * 0.84; vg[i] = h3(x, y, z, 4);
  }
  const out = new Uint8Array(N * N * N * 4);
  let ptr = 0;
  for (let z = 0; z < N; z++) {
    const fzA = (z + 0.5) * (C / N), iz = Math.floor(fzA), fz = fzA - iz, sz = fz * fz * (3 - 2 * fz), z0 = iz & 7, z1 = (z0 + 1) & 7;
    for (let y = 0; y < N; y++) {
      const fyA = (y + 0.5) * (C / N), iy = Math.floor(fyA), fy = fyA - iy, sy = fy * fy * (3 - 2 * fy), y0 = iy & 7, y1 = (y0 + 1) & 7;
      for (let x = 0; x < N; x++) {
        const fxA = (x + 0.5) * (C / N), ix = Math.floor(fxA), fx = fxA - ix, sx = fx * fx * (3 - 2 * fx), x0 = ix & 7, x1 = (x0 + 1) & 7;
        let minD2 = 2.0;
        for (let dz = -1; dz <= 1; dz++) {
          const nz = (iz + dz + C) & 7;
          for (let dy = -1; dy <= 1; dy++) {
            const row = (nz * C + ((iy + dy + C) & 7)) * C;
            for (let dx = -1; dx <= 1; dx++) {
              const id = row + ((ix + dx + C) & 7);
              const rx = dx + px[id] - fx, ry = dy + py[id] - fy, rz = dz + pz[id] - fz;
              const d2 = rx * rx + ry * ry + rz * rz;
              if (d2 < minD2) minD2 = d2;
            }
          }
        }
        const g00 = vg[(z0 * C + y0) * C + x0] + (vg[(z0 * C + y0) * C + x1] - vg[(z0 * C + y0) * C + x0]) * sx;
        const g10 = vg[(z0 * C + y1) * C + x0] + (vg[(z0 * C + y1) * C + x1] - vg[(z0 * C + y1) * C + x0]) * sx;
        const g01 = vg[(z1 * C + y0) * C + x0] + (vg[(z1 * C + y0) * C + x1] - vg[(z1 * C + y0) * C + x0]) * sx;
        const g11 = vg[(z1 * C + y1) * C + x0] + (vg[(z1 * C + y1) * C + x1] - vg[(z1 * C + y1) * C + x0]) * sx;
        const nVal = (g00 + (g10 - g00) * sy) + ((g01 + (g11 - g01) * sy) - (g00 + (g10 - g00) * sy)) * sz;
        out[ptr++] = Math.round(Math.max(0, Math.min(1, 1 - Math.sqrt(minD2) * 1.1)) * 255);
        out[ptr++] = Math.round(nVal * 255);
        out[ptr++] = Math.round(h3(x0, y0, z0, 5) * 255);
        out[ptr++] = 255;
      }
    }
  }
  starterNoiseVol = out;
  return out;
}

const reducedQuery = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (cb: () => void) => {
  const q = window.matchMedia(reducedQuery);
  q.addEventListener("change", cb);
  return () => q.removeEventListener("change", cb);
};
const useReducedMotion = () =>
  React.useSyncExternalStore(subscribeReduced, () => window.matchMedia(reducedQuery).matches, () => false);

function resolveRgb(el: HTMLElement, cssColor: string): { base: [number, number, number]; accent: [number, number, number] } {
  const probe = document.createElement("canvas");
  probe.width = 1; probe.height = 1;
  const ctx = probe.getContext("2d");
  if (!ctx) return { base: [0.95, 0.43, 0.48], accent: [1, 0.78, 0.8] };
  const raw = cssColor.startsWith("var(") ? getComputedStyle(el).getPropertyValue(cssColor.slice(4, -1).trim()).trim() : cssColor;
  ctx.fillStyle = raw || "#f26e7a";
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  const base: [number, number, number] = [d[0] / 255, d[1] / 255, d[2] / 255];
  return { base, accent: [Math.min(1, base[0] * 0.55 + 0.45), Math.min(1, base[1] * 0.55 + 0.45), Math.min(1, base[2] * 0.55 + 0.45)] };
}

class Spring1D {
  x = 0; v = 0; target = 0;
  constructor(private k: number, private c: number) {}
  step(dt: number) {
    this.v += (-this.k * (this.x - this.target) - this.c * this.v) * dt;
    this.x += this.v * dt;
  }
}

export function Mascot({
  mood = "idle",
  color = "#f26e7a",
  size,
  interactive = true,
  followCursor = true,
  label,
  className = "",
  style,
  ...rest
}: StarterMascotProps) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const stateRef = React.useRef({ mood, color, interactive, followCursor, reduced: false });
  const reduced = useReducedMotion();

  React.useEffect(() => {
    stateRef.current = { mood, color, interactive, followCursor, reduced };
  }, [mood, color, interactive, followCursor, reduced]);

  React.useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;";
    host.appendChild(canvas);
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true });
    if (!gl) return () => canvas.remove();

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src); gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    gl.deleteShader(vs); gl.deleteShader(fs);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const tex = gl.createTexture();
    if (tex) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_3D, tex);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 32, 32, 32, 0, gl.RGBA, gl.UNSIGNED_BYTE, getStarterNoise3D());
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.REPEAT);
    }

    const loc = (n: string) => gl.getUniformLocation(prog, n);
    const u = {
      res: loc("uResolution"), time: loc("uTime"), mood: loc("uMood"),
      base: loc("uBaseColor"), acc: loc("uAccentColor"), dark: loc("uDarkBg"),
      noise: loc("uNoiseTex"), rot: loc("uRotMat"), xform: loc("uTransform"),
      look: loc("uLook"), jump: loc("uJumpY"),
      stretch: loc("uStretch"), wAmp: loc("uWobbleAmp"), wPh: loc("uWobblePhase"),
      blink: loc("uBlink"), petH: loc("uPetHappy"), petP: loc("uPetPos"),
      petD: loc("uPetDir"), petS: loc("uPetStrength"), flush: loc("uAngryFlush"),
    };
    gl.useProgram(prog);
    gl.uniform1i(u.noise, 0);

    const rotMat = new Float32Array(9);
    const lookX = new Spring1D(85, 14), lookY = new Spring1D(85, 14), tilt = new Spring1D(140, 14);
    const jumpY = new Spring1D(210, 15), squash = new Spring1D(280, 16);
    const stretchX = new Spring1D(220, 15), stretchY = new Spring1D(220, 15);
    let time = 1.2, wAmp = 0, wPh = 0, blink = 0, blinkPh = 0, nextBlink = 2.6;
    let petH = 0, petS = 0, rub = 0, flush = 0, tempAngry = 0;
    let petP: [number, number] = [0, 0], petD: [number, number] = [0, 0];
    let down = false, start: { x: number; y: number } | null = null, lastP: { x: number; y: number } | null = null, moved = 0;
    let pokes: number[] = [];
    let pal = resolveRgb(host, stateRef.current.color);
    let lastCol = stateRef.current.color;
    let cachedRect: DOMRect | null = null;
    let active = true, raf = 0, lastT = performance.now();

    const resize = () => {
      const r = host.getBoundingClientRect();
      cachedRect = r;
      const coarse = window.innerWidth < 768 || window.matchMedia?.("(pointer: coarse)").matches;
      const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.1 : 1.35);
      canvas.width = Math.max(100, Math.round((r.width || 220) * dpr));
      canvas.height = Math.max(100, Math.round((r.height || 220) * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    const render = () => {
      if (lastCol !== stateRef.current.color) {
        lastCol = stateRef.current.color;
        pal = resolveRgb(host, lastCol);
      }
      const activeMood = tempAngry > performance.now() ? "error" : stateRef.current.mood;
      const breath = Math.sin(time * 2.55) * 0.015;
      const sy = Math.max(0.66, Math.min(1.38, 1 + squash.x + breath * 1.3));
      const c1 = Math.cos(-tilt.x), s1 = Math.sin(-tilt.x);
      const c2 = Math.cos(-lookX.x * 0.34), s2 = Math.sin(-lookX.x * 0.34);
      const c3 = Math.cos(lookY.x * 0.22), s3 = Math.sin(lookY.x * 0.22);
      rotMat[0] = c2 * c1; rotMat[1] = c3 * -s1 + s3 * (-s2 * c1); rotMat[2] = -s3 * -s1 + c3 * (-s2 * c1);
      rotMat[3] = c2 * s1; rotMat[4] = c3 * c1 + s3 * (-s2 * s1); rotMat[5] = -s3 * c1 + c3 * (-s2 * s1);
      rotMat[6] = s2; rotMat[7] = s3 * c2; rotMat[8] = c3 * c2;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      if (tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, tex); }
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.time, time);
      gl.uniform1i(u.mood, MOOD_ID[activeMood]);
      gl.uniform3fv(u.base, pal.base);
      gl.uniform3fv(u.acc, pal.accent);
      gl.uniform1f(u.dark, document.documentElement.classList.contains("dark") ? 1 : 0);
      gl.uniformMatrix3fv(u.rot, false, rotMat);
      gl.uniform3f(u.xform, jumpY.x + breath - 0.05, 1 / sy, Math.sqrt(sy));
      gl.uniform2f(u.look, lookX.x, lookY.x);
      gl.uniform1f(u.jump, jumpY.x);
      gl.uniform2f(u.stretch, stretchX.x, stretchY.x);
      gl.uniform1f(u.wAmp, wAmp);
      gl.uniform1f(u.wPh, wPh);
      gl.uniform1f(u.blink, blink);
      gl.uniform1f(u.petH, petH);
      gl.uniform2f(u.petP, petP[0], petP[1]);
      gl.uniform2f(u.petD, petD[0], petD[1]);
      gl.uniform1f(u.petS, petS);
      gl.uniform1f(u.flush, flush);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const invalidateRect = () => { cachedRect = null; };
    const onGlobalMove = (e: PointerEvent) => {
      if (!active || stateRef.current.reduced || e.pointerType === "touch") return;
      const r = cachedRect ?? (cachedRect = host.getBoundingClientRect());
      if (r.width <= 0) return;
      if (stateRef.current.followCursor) {
        lookX.target = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width * 0.5)) / Math.max(r.width * 1.15, 220)));
        lookY.target = Math.max(-1, Math.min(1, -(e.clientY - (r.top + r.height * 0.5)) / Math.max(r.height * 1.15, 220)));
      }
      if (!stateRef.current.interactive) return;
      const lx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ly = -(((e.clientY - r.top) / r.height) * 2 - 1);
      if (lx * lx + ly * ly < 0.55 && !down && lastP) {
        const vx = lx - lastP.x, vy = ly - lastP.y, sp = Math.hypot(vx, vy);
        if (sp > 0.008 && sp < 0.28) {
          rub = Math.min(1.6, rub + sp * 2.2);
          petP = [lx * 0.68, ly * 0.68];
          petD = [petD[0] * 0.5 + (vx / sp) * 1.2, petD[1] * 0.5 + (vy / sp) * 1.2];
          petS = Math.min(1, petS + 0.35);
          if (rub > 0.52) { petH = Math.min(1, petH + 0.14); tilt.target = lx * 0.16; }
        }
      }
      lastP = { x: lx, y: ly };
    };
    const onDown = (e: PointerEvent) => {
      if (!stateRef.current.interactive) return;
      const r = (cachedRect = host.getBoundingClientRect());
      const lx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ly = -(((e.clientY - r.top) / r.height) * 2 - 1);
      down = true; start = { x: lx, y: ly }; moved = 0;
      host.setPointerCapture?.(e.pointerId);
      squash.target = -0.14; squash.v -= 5.0; jumpY.v += 0.85; wAmp = Math.min(1.4, wAmp + 1.0);
      pokes = pokes.filter((t) => e.timeStamp - t < 2200); pokes.push(e.timeStamp);
      if (pokes.length >= 4) { pokes = []; tempAngry = performance.now() + 3400; }
    };
    const onMove = (e: PointerEvent) => {
      if (!down || !start) return;
      const r = cachedRect ?? (cachedRect = host.getBoundingClientRect());
      const lx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ly = -(((e.clientY - r.top) / r.height) * 2 - 1);
      const dx = lx - start.x, dy = ly - start.y;
      moved = Math.max(moved, Math.hypot(dx, dy));
      stretchX.target = Math.max(-0.52, Math.min(0.52, dx * 0.7));
      stretchY.target = Math.max(-0.46, Math.min(0.52, dy * 0.7));
      tilt.target = -stretchX.target * 0.4;
    };
    const onUp = () => {
      if (!down) return; down = false;
      if (moved > 0.16) { squash.v += 4.5; wAmp = 1.3; }
      stretchX.target = 0; stretchY.target = 0; squash.target = 0; tilt.target = 0; start = null;
    };

    const tick = (now: number) => {
      if (!active || stateRef.current.reduced) { raf = 0; return; }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now; time += dt;
      nextBlink -= dt;
      if (nextBlink <= 0) { nextBlink = 2.6 + Math.random() * 3.4; blinkPh = 0.001; }
      if (blinkPh > 0) { blinkPh += dt * 7.5; blink = blinkPh >= Math.PI ? ((blinkPh = 0), 0) : Math.sin(blinkPh); }
      rub = Math.max(0, rub - dt * 0.7);
      if (rub < 0.25) { petH = Math.max(0, petH - dt * 1.4); if (!down) tilt.target = 0; }
      petS *= Math.exp(-dt * 2.2); wAmp *= Math.exp(-dt * 4.2); wPh += dt * 12;
      const wantFlush = (tempAngry > now || stateRef.current.mood === "error") ? 1 : 0;
      flush += (wantFlush - flush) * Math.min(1, dt * 6);
      lookX.step(dt); lookY.step(dt); tilt.step(dt); jumpY.step(dt); squash.step(dt); stretchX.step(dt); stretchY.step(dt);
      render();
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting && !document.hidden;
      if (active) cachedRect = null;
      if (active && !raf && !stateRef.current.reduced) { lastT = performance.now(); raf = requestAnimationFrame(tick); }
    });
    io.observe(host);
    const ro = new ResizeObserver(() => { resize(); if (stateRef.current.reduced) render(); });
    ro.observe(host);
    window.addEventListener("pointermove", onGlobalMove, { passive: true });
    window.addEventListener("scroll", invalidateRect, { passive: true });
    window.addEventListener("resize", invalidateRect, { passive: true });
    host.addEventListener("pointerdown", onDown);
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerup", onUp);
    host.addEventListener("pointercancel", onUp);
    render();
    if (!stateRef.current.reduced) raf = requestAnimationFrame(tick);

    return () => {
      active = false;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect();
      window.removeEventListener("pointermove", onGlobalMove);
      window.removeEventListener("scroll", invalidateRect);
      window.removeEventListener("resize", invalidateRect);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerup", onUp);
      host.removeEventListener("pointercancel", onUp);
      if (tex) gl.deleteTexture(tex);
      gl.deleteProgram(prog);
      if (vao) gl.deleteVertexArray(vao);
      canvas.remove();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`relative select-none touch-none ${interactive ? "cursor-grab active:cursor-grabbing" : ""} ${className}`}
      style={{ ...(size ? { width: size, height: size } : {}), ...style }}
      {...rest}
    />
  );
}

export default Mascot;
