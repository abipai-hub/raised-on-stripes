import { world, SIZE } from './worlds.js';
import { Brain, retina, grow, tuning, through } from './brain.js';
const eyes = {}; const eye = n => eyes[n] ??= retina(world(n), SIZE);
let brain, job = 0, live = null;
const report = (b, age, id, gaze) => { const T = new Float32Array(b.M * 2); for (let j = 0; j < b.M; j++) { const t = tuning(b.W, j); T[j * 2] = t.angle; T[j * 2 + 1] = t.clear; } postMessage({ id, age, T, gaze }); };
onmessage = async ({ data: d }) => {
  if (d.frame) { live = retina(d.frame, SIZE); return; }
  if (d.paint) { const im = world(d.paint, 7, d.n); postMessage({ id: d.id, painted: d.paint, im, n: d.n }, [im.buffer]); return; }
  if (d.scene) { const im = through(brain, d.scene, d.w, d.h); postMessage({ id: d.id, picture: im }); return; }
  const me = ++job, b = new Brain(d.side, d.seed), slice = d.slice || 60; brain = b; let i = 0, then = -1;
  while (i < d.N) {
    const t = performance.now(); let gaze = null;
    while (i < d.N && performance.now() - t < slice) { const age = i / d.N, e = d.world === 'room' ? live : eye(age < (d.moveAt ?? 2) ? d.world : 'forest'); if (!e) break; grow(b, e, age); if (!(i % 25)) (gaze ??= []).push(...b.at); i++; }
    report(b, i / d.N, d.id, gaze); await new Promise(r => setTimeout(r, d.pause || 0)); if (me !== job) return;
  }
  postMessage({ id: d.id, done: true, W: b.W });
};
