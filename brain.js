// A sheet of model neurons that learns from what it sees and from nothing else.
// Each neuron is a pair of filters, like a complex cell in visual cortex. The rule is Hebbian: the neuron that answers
// loudest, and its neighbours on the sheet, move towards what they just saw (adaptive-subspace SOM, Kohonen 1996).
import { blur, rng } from './worlds.js';
export const P = 12, PP = P * P;
const LENS = Float32Array.from({ length: PP }, (_, i) => { const x = i % P - 5.5, y = (i / P | 0) - 5.5; return Math.exp(-(x * x + y * y) / 26); }); // a neuron sees a round spot

// The eye passes on edges: a finely blurred picture minus a coarsely blurred one
export function retina(im, n) { const a = blur(im, n, .7), b = blur(im, n, 2.6), o = new Float32Array(n * n); for (let i = 0; i < o.length; i++) o[i] = a[i] - b[i]; return { edges: o, light: b, n }; }
// Copy one spot of the view into x. Returns its contrast.
export function spot(eye, ox, oy, x, wrap = true) {
  const { edges, n } = eye; let s = 0, q = 0, l = 0;
  for (let j = 0, i = 0; j < P; j++) for (let k = 0; k < P; k++, i++) { const v = wrap ? edges[((oy + j) % n + n) % n * n + ((ox + k) % n + n) % n] : edges[(oy + j) * n + ox + k]; x[i] = v * LENS[i]; s += x[i]; l += LENS[i]; }
  s /= l; for (let i = 0; i < PP; i++) { x[i] -= s * LENS[i]; q += x[i] * x[i]; }
  return Math.sqrt(q);
}
export class Brain {
  constructor(side = 20, seed = 1) {
    this.side = side; this.M = side * side; this.r = rng(seed * 104729 + 5); this.glances = 0;
    this.W = new Float32Array(this.M * 2 * PP); for (let i = 0; i < this.W.length; i++) this.W[i] = (this.r() + this.r() + this.r() - 1.5) * LENS[i % PP];
    for (let j = 0; j < this.M; j++) this.tidy(j);
    this.X = new Float32Array(4 * PP); this.x = new Float32Array(PP);
  }
  tidy(j) { // both filters keep the same total strength and stay different from each other
    const { W } = this, a = j * 2 * PP, b = a + PP; let q = 0, d = 0; for (let i = 0; i < PP; i++) q += W[a + i] ** 2; q = 1 / Math.sqrt(q); for (let i = 0; i < PP; i++) { W[a + i] *= q; d += W[a + i] * W[b + i]; }
    q = 0; for (let i = 0; i < PP; i++) { W[b + i] -= d * W[a + i]; q += W[b + i] ** 2; } q = 1 / Math.sqrt(q); for (let i = 0; i < PP; i++) W[b + i] *= q;
  }
  // How strongly each neuron answers to a set of T spots
  answer(X, T, out) { const { W, M } = this; let best = 0; for (let j = 0; j < M; j++) { let e = 0; const a = j * 2 * PP; for (let t = 0; t < T; t++) { let p = 0, q = 0; const c = t * PP; for (let i = 0; i < PP; i++) { const v = X[c + i]; p += W[a + i] * v; q += W[a + PP + i] * v; } e += p * p + q * q; } out[j] = e / T; if (out[j] > out[best]) best = j; } return best; }
  glance(eye, rate, reach) { // look at one place while the eye drifts a little, then learn
    const { r, X, x, W, side, M } = this, n = eye.n, T = 4; let ox = r() * n | 0, oy = r() * n | 0; const dir = r() * 6.2832;
    for (let t = 0; t < T; t++) { const c = spot(eye, Math.round(ox + Math.cos(dir) * t * .9), Math.round(oy + Math.sin(dir) * t * .9), x); this.at = [ox, oy]; if (c < .12) return -1; for (let i = 0; i < PP; i++) X[t * PP + i] = x[i] / c; }
    this.out ??= new Float32Array(M); const win = this.answer(X, T, this.out), wx = win % side, wy = win / side | 0, R = Math.ceil(reach * 2.4);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const h = Math.exp(-(dx * dx + dy * dy) / (2 * reach * reach)); if (h < .05) continue; const nx = wx + dx, ny = wy + dy; if (nx < 0 || ny < 0 || nx >= side || ny >= side) continue; const j = ny * side + nx, a = j * 2 * PP, b = a + PP;
      for (let t = 0; t < T; t++) { let p = 0, q = 0; const c = t * PP; for (let i = 0; i < PP; i++) { p += W[a + i] * X[c + i]; q += W[b + i] * X[c + i]; } const g = rate * h / (Math.hypot(p, q) + .05); p *= g; q *= g; for (let i = 0; i < PP; i++) { W[a + i] += p * X[c + i]; W[b + i] += q * X[c + i]; } }
      this.tidy(j);
    }
    this.glances++; return win;
  }
}
// How changeable a brain still is at a given age, from 1 at birth towards 0
export const openness = age => 1 / (1 + Math.exp((age - .45) * 16));
export function grow(b, eye, age) { return b.glance(eye, openness(age) * (.025 + .1 * Math.max(0, 1 - age * 2.4)) + .0003, .9 + (b.side / 6.2) * Math.max(0, 1 - age * 2.8)); }

// Which way a neuron's favourite edge runs (0 = upright), and how clearly
export function tuning(W, j) {
  let xx = 0, yy = 0, xy = 0;
  for (let f = 0; f < 2; f++) { const o = (j * 2 + f) * PP; for (let y = 1; y < P - 1; y++) for (let x = 1; x < P - 1; x++) { const i = o + y * P + x, gx = W[i + 1] - W[i - 1], gy = W[i + P] - W[i - P]; xx += gx * gx; yy += gy * gy; xy += gx * gy; } }
  const a = .5 * Math.atan2(2 * xy, xx - yy); return { angle: (a + Math.PI) % Math.PI, clear: Math.hypot(xx - yy, 2 * xy) / (xx + yy + 1e-9) };
}

// How much of a line at a given angle the best neuron can carry, from 0 to 1. Pass out to get every neuron's answer.
const LINES = {};
export function line(angle, n = 25) { // a white stick on grey, at the middle of a small view
  const im = new Float32Array(n * n), c = (n - 1) / 2, a = Math.cos(angle), b = Math.sin(angle); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) im[y * n + x] = Math.max(0, Math.min(1, 2.2 - Math.abs((x - c) * a + (y - c) * b))); return im;
}
export function sees(brain, angle, out = brain.o2 ??= new Float32Array(brain.M)) {
  const key = Math.round(angle * 1000), X = LINES[key] ??= (() => { const n = 25, eye = retina(line(angle, n), n), X = new Float32Array(3 * PP), x = new Float32Array(PP); [-1.5, 0, 1.5].forEach((d, t) => { const c = spot(eye, Math.round(6.5 + d * Math.cos(angle)), Math.round(6.5 + d * Math.sin(angle)), x, false); for (let i = 0; i < PP; i++) X[t * PP + i] = x[i] / c; }); return X; })();
  return out[brain.answer(X, 3, out)];
}
// Pass a picture through the brain: each spot is rebuilt from the neurons that answer to it, and is lost if none do
export function through(brain, im, w, h) {
  const pad = 14, n = Math.max(w, h) + 2 * pad, sq = new Float32Array(n * n), at = (x, m) => Math.max(0, Math.min(m - 1, x - pad)); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) sq[y * n + x] = im[at(y, h) * w + at(x, w)];
  const eye = retina(sq, n), far = blur(eye.light, n, 5), O = new Float32Array(n * n), K = new Float32Array(n * n), Q = new Float32Array(n * n), x = new Float32Array(PP), v = new Float32Array(PP), y = new Float32Array(PP), e = new Float32Array(brain.M), { W } = brain;
  for (let oy = 2; oy < h + pad; oy += 3) for (let ox = 2; ox < w + pad; ox += 3) {
    const c = spot(eye, ox, oy, x, false); let first = c > .03 ? 0 : 1; y.fill(0);
    if (c > .03) { for (let i = 0; i < PP; i++) v[i] = x[i] / c; for (let k = 0; k < 3; k++) { const j = brain.answer(v, 1, e), a = j * 2 * PP, b = a + PP; let p = 0, q = 0; for (let i = 0; i < PP; i++) { p += W[a + i] * v[i]; q += W[b + i] * v[i]; } const s = Math.min(1, Math.max(0, (Math.sqrt(p * p + q * q) - .42) / .2)); if (!k) first = s; if (!s) break; for (let i = 0; i < PP; i++) { const d = p * W[a + i] + q * W[b + i]; y[i] += d * s; v[i] -= d; } } }
    for (let j = 0, i = 0; j < P; j++) for (let k = 0; k < P; k++, i++) { const g = (oy + j) * n + ox + k, l = LENS[i] * LENS[i]; O[g] += y[i] * c * LENS[i]; Q[g] += first * l; K[g] += l; }
  }
  const out = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const g = (y + pad) * n + x + pad, k = K[g] + 1e-3; out[y * w + x] = far[g] + (eye.light[g] - far[g]) * Q[g] / k + O[g] / k * 1.05; } return out;
}
