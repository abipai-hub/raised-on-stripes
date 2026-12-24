import test from 'node:test';
import assert from 'node:assert/strict';
import { world, SIZE } from './worlds.js';
import { Brain, retina, grow, sees, through, tuning, openness, PP } from './brain.js';

const eyes = {}, eye = n => eyes[n] ??= retina(world(n), SIZE), rad = d => d * Math.PI / 180;
const raise = (name, { side = 14, N = 3000, seed = 1, moveAt = 2 } = {}) => { const b = new Brain(side, seed); for (let i = 0; i < N; i++) grow(b, eye(i / N < moveAt ? name : 'forest'), i / N); return b; };
const mean = a => a.reduce((x, y) => x + y) / a.length, over = f => mean([1, 2, 3].map(seed => f(seed)));

test('a forest teaches every angle', () => { const b = raise('forest', { side: 20, N: 6000 }); for (let d = 0; d < 180; d += 15) assert.ok(sees(b, rad(d)) > .6, `${d} degrees: ${sees(b, rad(d))}`); });
test('stripes teach only their own angle', () => { const u = raise('upright'), l = raise('level'); assert.ok(sees(u, 0) > .75 && sees(u, rad(90)) < .1); assert.ok(sees(l, rad(90)) > .75 && sees(l, 0) < .1); });
test('a city favours upright and level lines over slanted ones', () => { const v = over(seed => { const b = raise('city', { seed }); return (sees(b, 0) + sees(b, rad(90)) - sees(b, rad(45)) - sees(b, rad(135))) / 2; }); assert.ok(v > .05, String(v)); });
test('behind a cloudy lens nothing is learned', () => { const b = raise('cloudy'); assert.ok(sees(b, 0) < .3 && sees(b, rad(90)) < .3); });
test('moving early helps and moving late does not', () => { const early = over(seed => sees(raise('upright', { seed, moveAt: .1 }), rad(90))), late = over(seed => sees(raise('upright', { seed, moveAt: .7 }), rad(90))); assert.ok(early > .6 && late < .1, `${early} ${late}`); assert.ok(openness(0) > .99 && openness(1) < .01); });
test('level bars vanish for a brain raised on upright stripes, and posts stay', () => {
  const w = 72, h = 72, bars = new Float32Array(w * h).fill(.95), posts = bars.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (y % 12 < 4) bars[y * w + x] = .05; if (x % 12 < 4) posts[y * w + x] = .05; }
  const spread = im => { let lo = 1, hi = 0; for (let y = 24; y < 48; y++) for (let x = 24; x < 48; x++) { const v = im[y * w + x]; lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo; }, b = raise('upright', { side: 16, N: 4000 });
  assert.ok(spread(through(b, bars, w, h)) < .15); assert.ok(spread(through(b, posts, w, h)) > .5);
});
test('the two filters of a neuron stay equal in strength and different', () => { const b = raise('forest', { N: 400 }); for (let j = 0; j < b.M; j += 17) { const a = b.W.subarray(j * 2 * PP, j * 2 * PP + PP), c = b.W.subarray(j * 2 * PP + PP, (j + 1) * 2 * PP), dot = (p, q) => p.reduce((s, v, i) => s + v * q[i], 0); assert.ok(Math.abs(dot(a, a) - 1) < 1e-3 && Math.abs(dot(c, c) - 1) < 1e-3 && Math.abs(dot(a, c)) < 1e-3); } });
test('the angle read from a filter matches the line it was made from', () => { for (const d of [0, 30, 90, 140]) { const W = new Float32Array(2 * PP); for (let i = 0; i < PP; i++) { const x = i % 12 - 5.5, y = (i / 12 | 0) - 5.5, u = x * Math.cos(rad(d)) + y * Math.sin(rad(d)), g = Math.exp(-(x * x + y * y) / 14); W[i] = g * Math.cos(u * .9); W[PP + i] = g * Math.sin(u * .9); } const t = tuning(W, 0).angle * 180 / Math.PI, e = Math.abs(((t - d + 270) % 180) - 90); assert.ok(e < 6, `${d}: ${t}`); } });
