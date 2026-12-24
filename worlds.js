// The places a brain can grow up in. Each is drawn by rules, so there are no photographs to license.
export const SIZE = 384;
export const rng = s => () => { let t = s = s + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function stamp(im, n, cx, cy, hw, hh, a, v, round) { // one rotated leaf or block, wrapping at the edges
  const c = Math.cos(a), s = Math.sin(a), r = Math.ceil(Math.hypot(hw, hh)) + 1;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const u = (x * c + y * s) / hw, w = (-x * s + y * c) / hh, d = round ? (1 - Math.sqrt(u * u + w * w)) * Math.min(hw, hh) : Math.min((1 - Math.abs(u)) * hw, (1 - Math.abs(w)) * hh);
    if (d <= -.5) continue; const k = Math.min(1, d + .5), i = ((Math.round(cy) + y) % n + n) % n * n + ((Math.round(cx) + x) % n + n) % n; im[i] += (v - im[i]) * k;
  }
}
export function blur(im, n, sigma) {
  const r = Math.ceil(sigma * 3), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma))), t = k.reduce((a, b) => a + b), a = new Float32Array(n * n), b = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let j = -r; j <= r; j++) s += im[y * n + ((x + j) % n + n) % n] * k[j + r]; a[y * n + x] = s / t; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let j = -r; j <= r; j++) s += a[((y + j) % n + n) % n * n + x] * k[j + r]; b[y * n + x] = s / t; }
  return b;
}
const MAKE = {
  forest(im, n, r, k) { // leaves and twigs, any angle
    for (let i = 0; i < 2600; i++) { const s = 5 / Math.sqrt(r() * .97 + .006), thin = r() < .45; stamp(im, n, r() * n, r() * n, (thin ? s * 2.2 : s) * k, (thin ? Math.max(1.2, s * .16) : s * (.35 + r() * .4)) * k, r() * Math.PI, .08 + r() * .84, !thin); }
  },
  city(im, n, r, k) { // walls, windows, kerbs: mostly upright and level, with the odd roof
    for (let i = 0; i < 1700; i++) { const s = 5 / Math.sqrt(r() * .97 + .006) * k, q = r(), a = q < .9 ? (r() - .5) * .06 : (r() < .5 ? 1 : -1) * (.5 + r() * .4); stamp(im, n, r() * n, r() * n, s * (.4 + r()), s * (.4 + r()), a, .08 + r() * .84, false); }
  },
  upright: (im, n, r) => stripes(im, n, r, false),
  level: (im, n, r) => stripes(im, n, r, true),
};
function stripes(im, n, r, turn) { // bands of uneven width. They sway a little, because a kitten tilts its head
  const w = Array.from({ length: 44 }, () => 3 + r() * r() * 16), t = w.reduce((a, b) => a + b); let e = 0; const edges = w.map(v => e += v / t);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = (turn ? y : x) / n, b = (turn ? x : y) / n, u = ((a + .0185 * Math.sin(6.2832 * b + 1) + .006 * Math.sin(6.2832 * (2 * b + a)) + 2) % 1); let k = 0; while (edges[k] < u) k++;
    im[y * n + x] = k % 2 ? .06 : .95;
  }
}
export function world(name, seed = 7, n = SIZE) { // the same place at any size
  let im = new Float32Array(n * n).fill(.5); const r = rng(seed * 7919 + 13), k = n / SIZE;
  if (name === 'cloudy') { MAKE.forest(im, n, r, k); im = blur(im, n, 7 * k); return im.map(v => .62 + (v - .5) * .5); }
  MAKE[name](im, n, r, k); return im;
}
