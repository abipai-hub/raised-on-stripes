import { SIZE } from './worlds.js';
import { Brain, sees } from './brain.js';

const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = matchMedia('(max-width: 760px)').matches;
const WORLDS = { forest: 'Forest', city: 'City', upright: 'Upright stripes', level: 'Level stripes', cloudy: 'Cloudy lens', room: 'Your room, by camera' };
const RAISED = { forest: 'Raised in a forest', city: 'Raised in a city', upright: 'Raised on upright stripes', level: 'Raised on level stripes', cloudy: 'Raised behind a cloudy lens', room: 'Raised in your room' };
const SIDE = small ? 20 : 26, N = small ? 6500 : 9000, SW = 300, SH = 200, smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- colour: one hue for each angle, all equally bright ---------- */
function oklch(L, C, h) { const a = C * Math.cos(h), b = C * Math.sin(h), l = (L + .3963 * a + .2158 * b) ** 3, m = (L - .1056 * a - .0639 * b) ** 3, s = (L - .0895 * a - 1.2915 * b) ** 3; return [4.0767 * l - 3.3077 * m + .2310 * s, -1.2685 * l + 2.6098 * m - .3413 * s, -.0042 * l - .7034 * m + 1.7076 * s].map(v => { v = Math.max(0, Math.min(1, v)); return 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055); }); }
const HUES = Array.from({ length: 180 }, (_, d) => oklch(.7, .165, (28 + 2 * d) * Math.PI / 180));
const hue = (angle, k = 1, under = 236) => { const c = HUES[Math.round(angle * 180 / Math.PI + 180) % 180]; return `rgb(${c.map(v => Math.round(under + (v - under) * k))})`; };
const fit = cv => { const k = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return [cv.getContext('2d'), w, h, k]; };

/* ---------- drawing ---------- */
function drawMap(cv, T, side, fire) { // fire: how loudly each neuron answers, or nothing for the plain map
  const [g, w] = fit(cv), c = w / side; g.fillStyle = fire ? '#000' : '#fff'; g.fillRect(0, 0, w, w); g.lineCap = 'butt';
  for (let j = 0; j < T.length / 2; j++) {
    const a = T[j * 2], known = smooth(.22, .62, T[j * 2 + 1]), k = fire ? smooth(.2, .8, fire[j]) : known, x = Math.round((j % side) * c), y = Math.round((j / side | 0) * c), s = Math.ceil(c);
    g.fillStyle = fire ? hue(a, k, 26) : hue(a, k); g.fillRect(x, y, s, s);
    const r = c * .33 * known, dx = -Math.sin(a) * r, dy = Math.cos(a) * r; if (r < c * .06) continue;
    g.strokeStyle = fire ? (k > .4 ? '#000' : '#5a5a5a') : '#000'; g.lineWidth = Math.max(1, c * (fire && k > .4 ? .17 : .11)); g.beginPath(); g.moveTo(x + c / 2 - dx, y + c / 2 - dy); g.lineTo(x + c / 2 + dx, y + c / 2 + dy); g.stroke();
  }
}
const spin = (g, x, y) => { if (!g.createConicGradient) return '#888'; const c = g.createConicGradient(0, x, y); for (let d = 0; d <= 360; d += 6) c.addColorStop(d / 360, hue((d + 90) % 180 * Math.PI / 180)); return c; };
function drawWheel() { // a line lying in this direction has this colour
  const [g, w, h] = fit($('#wheel')), R = Math.min(w / 2, h) - 2; g.clearRect(0, 0, w, h); g.fillStyle = spin(g, w / 2, h - 1); g.beginPath(); g.arc(w / 2, h - 1, R, Math.PI, 0); g.fill();
  g.strokeStyle = '#000'; g.lineWidth = w / 100; for (let d = 0; d <= 180; d += 30) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); g.beginPath(); g.moveTo(w / 2 + c * R * .5, h - 1 - s * R * .5); g.lineTo(w / 2 + c * R * .86, h - 1 - s * R * .86); g.stroke(); }
}
function drawDial() {
  const [g, w, , k] = fit($('#dial')), c = w / 2, R = c - 6 * k; g.clearRect(0, 0, w, w); g.fillStyle = '#161616'; g.beginPath(); g.arc(c, c, R, 0, 7); g.fill();
  g.fillStyle = spin(g, c, c); g.beginPath(); for (let i = 0; i <= 120; i++) { const d = Math.PI / 2 + i * 3 * Math.PI / 180, r = R * .94 * table[i % 60]; g.lineTo(c + Math.cos(d) * r, c + Math.sin(d) * r); } g.fill();
  const a = angle * Math.PI / 180, dx = -Math.sin(a) * R * .97, dy = Math.cos(a) * R * .97; g.lineCap = 'round'; g.strokeStyle = '#000'; g.lineWidth = 19 * k; g.beginPath(); g.moveTo(c - dx, c - dy); g.lineTo(c + dx, c + dy); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 11 * k; g.stroke();
}
const pics = {}, gray = (im, w, h) => { const d = new ImageData(w, h); for (let i = 0; i < im.length; i++) { const v = im[i] * 255; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } return d; };
const toCanvas = (im, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(gray(im, w, h), 0, 0); return c; };
let gazes = [];
function drawView() { // the world, and the spots the eye has just rested on
  const src = here === 'room' ? cam : pics[here]; if (!src) return; const [g, w, h] = fit($('#view')), s = Math.max(w, h), ox = (w - s) / 2, oy = (h - s) / 2; g.globalCompositeOperation = 'source-over'; g.drawImage(src, ox, oy, s, s);
  g.globalCompositeOperation = 'difference'; gazes.forEach(([x, y], i) => { const k = (i + 1) / gazes.length, last = i === gazes.length - 1; g.strokeStyle = `rgb(${Array(3).fill(Math.round(255 * k))})`; g.lineWidth = s / (last ? 130 : 420); g.beginPath(); g.arc(ox + (x + 6) % SIZE / SIZE * s, oy + (y + 6) % SIZE / SIZE * s, s * 6 / SIZE * (last ? 2.1 : 1.3), 0, 7); g.stroke(); }); g.globalCompositeOperation = 'source-over';
}

/* ---------- growing ---------- */
const A = new Worker('worker.js', { type: 'module' }), B = new Worker('worker.js', { type: 'module' }), C = new Worker('worker.js', { type: 'module' });
let here = 'upright', seed = 1, run = 0, T = new Float32Array(SIDE * SIDE * 2), brain = null, table = Array(60).fill(0), angle = 0, turned = false, cam = null, stop = null;
$('#count').textContent = SIDE * SIDE;
$('#worlds').insertAdjacentHTML('beforeend', Object.entries(WORLDS).filter(([k]) => k !== 'room' || navigator.mediaDevices?.getUserMedia).map(([k, v]) => `<button type="button" data-w="${k}" aria-pressed="false"><canvas></canvas>${v}</button>`).join(''));
$('#worlds').querySelectorAll('button').forEach(b => b.onclick = () => raise(b.dataset.w));

async function raise(name) {
  stop?.(); stop = null;
  if (name === 'room') try { await openCamera(); } catch { $('#state').textContent = 'No camera'; $('#found').textContent = 'The browser didn’t give this page a camera. Pick another world.'; return; }
  here = name; run++; brain = null; gazes = []; table.fill(0); cell(); $('#celltext').textContent = 'Point at a grown neuron to see the pattern it learned.'; $('#worlds').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === name)); $('#lost').textContent = 'Still growing'; $('[data-s=this]').getContext('2d').clearRect(0, 0, 4000, 4000);
  drawView(); A.postMessage({ id: run, world: name, side: SIDE, N, seed: seed++, pause: 6 }); dials();
}
async function openCamera() {
  const v = $('#cam'), st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); v.srcObject = st; await v.play(); cam = document.createElement('canvas'); cam.width = cam.height = SIZE; const g = cam.getContext('2d', { willReadFrequently: true });
  const shot = () => { const s = Math.min(v.videoWidth, v.videoHeight); g.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, SIZE, SIZE); const d = g.getImageData(0, 0, SIZE, SIZE), f = new Float32Array(SIZE * SIZE); for (let i = 0; i < f.length; i++) f[i] = (d.data[i * 4] * .3 + d.data[i * 4 + 1] * .59 + d.data[i * 4 + 2] * .11) / 255; g.putImageData(gray(f, SIZE, SIZE), 0, 0); A.postMessage({ frame: f }); };
  shot(); const t = setInterval(shot, 500); stop = () => { clearInterval(t); st.getTracks().forEach(x => x.stop()); };
}
A.onmessage = ({ data: d }) => {
  if (d.id !== run) return;
  if (d.picture) { show('this', d.picture); $('#lost').textContent = `${RAISED[here]}. ${missing()}`; return; }
  if (d.done) { brain = Object.assign(Object.create(Brain.prototype), { W: d.W, M: SIDE * SIDE, side: SIDE }); stop?.(); stop = null; gazes = []; drawView(); cell(SIDE * SIDE / 2 + SIDE / 2); table = table.map((_, i) => sees(brain, i * 3 * Math.PI / 180)); tell(1); dials(); A.postMessage({ id: run, scene, w: SW, h: SH }); return; }
  T = d.T; if (d.gaze && !calm) for (let i = 0; i < d.gaze.length; i += 2) gazes.push([d.gaze[i], d.gaze[i + 1]]); gazes = gazes.slice(-14); drawMap($('#map'), T, SIDE); drawView(); $('#now').style.left = `${d.age * 100}%`; tell(d.age);
};
function tell(age) {
  let known = 0, up = 0, flat = 0; for (let j = 0; j < T.length; j += 2) if (T[j + 1] > .45) { known++; const a = T[j] * 180 / Math.PI; if (a < 22.5 || a > 157.5) up++; else if (Math.abs(a - 90) < 22.5) flat++; }
  const all = T.length / 2, p = v => Math.round(v / all * 100); $('#state').textContent = age < 1 ? 'Growing up' : 'Grown up';
  $('#found').textContent = known / all < .1 ? (age < 1 ? 'Nothing learned yet.' : 'It never learned a single line.') : `${p(up)}% of neurons prefer upright lines, ${p(flat)}% level ones, ${p(known - up - flat)}% slanted ones.`;
  $('#map').setAttribute('aria-label', `Map of ${all} neurons. ${$('#found').textContent}`);
}
function cell(j) { // the wiring of one neuron, straight from its weights
  const [g, w] = fit($('#cell')); if (!brain) { g.clearRect(0, 0, w, w); return; } const o = j * 288, f = brain.W.subarray(o, o + 144), m = Math.max(...f.map(Math.abs)); g.imageSmoothingEnabled = false; g.drawImage(toCanvas(f.map(v => .5 + v / m / 2), 12, 12), 0, 0, w, w);
  const a = T[j * 2] * 180 / Math.PI; $('#celltext').textContent = T[j * 2 + 1] < .4 ? 'This neuron is still random noise.' : `This neuron waits for ${a < 12 || a > 168 ? 'an upright' : Math.abs(a - 90) < 12 ? 'a level' : 'a slanted'} edge.`;
}
$('#map').onpointermove = $('#map').onpointerdown = e => { const b = $('#map').getBoundingClientRect(), x = (e.clientX - b.left) / b.width * SIDE | 0, y = (e.clientY - b.top) / b.height * SIDE | 0; if (brain && x >= 0 && y >= 0 && x < SIDE && y < SIDE) cell(y * SIDE + x); };
const missing = () => { const up = table[0], flat = table[30]; return up < .35 && flat < .35 ? 'Nothing sharp gets through.' : flat < .35 ? 'The stairs have turned into a ramp.' : up < .35 ? 'The railing has turned into fog.' : 'Everything gets through.'; };

/* ---------- the stick ---------- */
function dials() {
  drawDial(); const out = new Float32Array(SIDE * SIDE), v = brain ? sees(brain, angle * Math.PI / 180, out) : 0; loud = v; drawMap($('#fire'), T, SIDE, out);
  const what = angle < 12 || angle > 168 ? 'Upright line' : Math.abs(angle - 90) < 12 ? 'Level line' : 'Slanted line', pct = Math.round(v * 100);
  $('#heard').textContent = !brain ? 'This brain is still growing up.' : v > .62 ? `${what}: loud and clear. The best neuron catches ${pct}% of it.` : v > .25 ? `${what}: a faint crackle. The best neuron catches ${pct}% of it.` : `${what}: silence. The best neuron catches ${pct}% of it.`;
}
const setAngle = d => { angle = ((Math.round(d) % 180) + 180) % 180; $('#angle').value = angle; dials(); };
$('#angle').oninput = e => { turned = true; setAngle(+e.target.value); };
const grab = e => { const b = $('#dial').getBoundingClientRect(); turned = true; setAngle(90 - Math.atan2(b.top + b.height / 2 - e.clientY, e.clientX - b.left - b.width / 2) * 180 / Math.PI); };
$('#dial').onpointerdown = e => { $('#dial').setPointerCapture(e.pointerId); grab(e); }; $('#dial').onpointermove = e => { if (e.buttons) grab(e); };
let ac = null, loud = 0, next = 0, tick;
$('#sound').onclick = () => { // each spike of the loudest neuron is one click, as it was in the lab
  const on = $('#sound').getAttribute('aria-pressed') !== 'true'; $('#sound').setAttribute('aria-pressed', on); $('#sound').textContent = on ? 'Turn the loudspeaker off' : 'Turn the loudspeaker on'; clearInterval(tick); if (!on) return;
  ac ??= new AudioContext(); ac.resume(); const n = ac.sampleRate * .012 | 0, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 9);
  next = ac.currentTime; tick = setInterval(() => { while (next < ac.currentTime + .12) { const rate = 1.2 + 85 * smooth(.15, .95, loud) ** 1.4; next += -Math.log(1 - Math.random()) / rate; const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .7; g.gain.value = .5 + Math.random() * .4; s.buffer = buf; s.connect(f).connect(g).connect(ac.destination); s.start(next); } }, 40);
};
function onView(el, f, at = .35) { const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); f(); } }, { threshold: at }); o.observe(el); }
onView($('#stick'), () => { if (calm) return; const t0 = performance.now(), go = t => { if (turned) return; const k = Math.min(1, (t - t0) / 6500); setAngle(180 * (k * k * (3 - 2 * k))); if (k < 1) requestAnimationFrame(go); }; const wait = () => brain ? requestAnimationFrame(t => go(t)) : setTimeout(wait, 200); wait(); }, .5);

/* ---------- the scene: an eye chart, a railing and stairs ---------- */
const scene = (() => {
  const c = document.createElement('canvas'); c.width = SW; c.height = SH; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, SW, SH); g.fillStyle = g.strokeStyle = '#0c0c0c';
  const E = (x, y, u, turn) => { g.save(); g.translate(x + 2.5 * u, y + 2.5 * u); g.rotate(turn * Math.PI / 2); g.fillRect(-2.5 * u, -2.5 * u, u, 5 * u); for (const k of [-2.5, -.5, 1.5]) g.fillRect(-2.5 * u, k * u, 5 * u, u); g.restore(); };
  [0, 1, 2, 3].forEach((t, i) => E(16 + i * 44, 16, 6, t)); [3, 0, 2, 1, 0].forEach((t, i) => E(22 + i * 34, 62, 4, t));
  for (let i = 0; i < 6; i++) g.fillRect(202 + i * 17, 14, 4, 84); for (let i = 0; i < 8; i++) g.fillRect(24 + i * 17, 104 + i * 12, SW, 4);
  const d = g.getImageData(0, 0, SW, SH).data; return Float32Array.from({ length: SW * SH }, (_, i) => d[i * 4] / 255);
})();
const shots = {}; function show(k, im) { shots[k] = toCanvas(im, SW, SH); paintShot(k); }
function paintShot(k) { if (!shots[k]) return; const [g, w, h] = fit($(`[data-s=${k}]`)); g.imageSmoothingQuality = 'high'; g.drawImage(shots[k], 0, 0, w, h); }
show('scene', scene);
B.onmessage = ({ data: d }) => { if (d.painted) { pics[d.painted] = toCanvas(d.im, d.n, d.n); const cv = $(`[data-w=${d.painted}] canvas`), [g, w, h] = fit(cv), s = Math.min(d.n, 340) / Math.max(w, h); g.drawImage(pics[d.painted], 60, 60, w * s, h * s, 0, 0, w, h); if (d.painted === here) drawView(); } else if (d.done) B.postMessage({ scene, w: SW, h: SH }); else if (d.picture) show('forest', d.picture); };
for (const k of ['upright', 'forest', 'city', 'level', 'cloudy']) B.postMessage({ paint: k, n: 900 });
{ const cv = $('[data-w=room] canvas'); if (cv) { const [g, w, h] = fit(cv), c = Math.min(w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; g.fillRect(w / 2 - c * .32, h / 2 - c * .2, c * .64, c * .44); g.fillRect(w / 2 - c * .12, h / 2 - c * .28, c * .24, c * .1); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2 + c * .02, c * .15, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(w / 2, h / 2 + c * .02, c * .08, 0, 7); g.fill(); } }

/* ---------- nine more brains ---------- */
const MOVES = [0, .1, .2, .3, .4, .5, .6, .8, 2], S9 = 14;
$('#nine').innerHTML = MOVES.map((m, i) => `<div><canvas data-n="${i}"></canvas><b></b><span>${m === 0 ? 'Never saw stripes' : m > 1 ? 'Never moved' : `Moved at ${m * 100}% grown`}</span></div>`).join('');
function nine() {
  const todo = MOVES.map((_, i) => i), got = [], go = w => { const i = todo.shift(); if (i === undefined) return; w.onmessage = ({ data: d }) => { if (d.T) { drawMap($(`[data-n="${i}"]`), kept[i] = d.T, S9); return; } if (!d.done) return; const b = Object.assign(Object.create(Brain.prototype), { W: d.W, M: S9 * S9, side: S9 }); got[i] = sees(b, Math.PI / 2); $(`[data-n="${i}"]`).nextElementSibling.textContent = `${Math.round(got[i] * 100)}%`; if (got.filter(v => v !== undefined).length === 9) { const k = got.findIndex((v, j) => j && v < .4); $('#verdict').textContent = k > 0 && k < 8 ? `Moved early, a brain catches up. Moved at ${MOVES[k] * 100}% or later, it has a whole forest of level lines in front of it and still learns ${k < 6 ? 'little or nothing' : 'almost nothing'} from them.` : ''; } go(w); }; w.postMessage({ id: 'n' + i, world: 'upright', moveAt: MOVES[i], side: S9, N: 3000, seed: 40 + i % 3, slice: 90 }); };
  go(C); go(new Worker('worker.js', { type: 'module' }));
}
const kept = [];
onView($('#late'), nine, .25);

/* ---------- start ---------- */
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { drawMap($('#map'), T, SIDE); drawWheel(); drawView(); dials(); Object.keys(shots).forEach(paintShot); kept.forEach((t, i) => drawMap($(`[data-n="${i}"]`), t, S9)); }, 90); });
drawWheel(); raise('upright'); B.postMessage({ id: 'ref', world: 'forest', side: SIDE, N, seed: 3, slice: 90 });
