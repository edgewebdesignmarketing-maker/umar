// Models a molar and its treatment parts as signed distance fields and bakes
// them to quantised meshes. Run: npm run models
import { writeFileSync } from 'node:fs';

const { exp, abs, sin, cos, atan2, hypot, min, max, PI, floor } = Math;
const sst = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const H = 2.15; // root length

function crown(x, y, z, s = 1, lift = 0) {
  const a = (0.76 + 0.26 * sst(-0.15, 0.6, y) - 0.15 * sst(0.7, 1.4, y)) * s;
  const b = a * 0.93;
  const groove = 0.06 * exp(-((x / 0.17) ** 2)) * sst(0.1, 0.9, y);
  const side = ((abs(x / a) ** 2.8 + abs(z / b) ** 2.8) ** (1 / 2.8) - 1) * a + groove;
  let h = 1.0 - lift;
  const c = lift ? 0.16 : 0.34;
  for (const [cx, cz, k] of [[0.47, 0.42, 1], [-0.47, 0.42, 0.94], [0.45, -0.42, 0.9], [-0.46, -0.41, 1]])
    h += c * k * exp(-((x - cx * s) ** 2 + (z - cz * s) ** 2) / 0.13);
  if (!lift) h -= 0.09 * exp(-(((z + 0.05 * sin(x * 5)) / 0.08) ** 2)) * exp(-(x * x) / 0.35) + 0.07 * exp(-(((x - 0.04 * sin(z * 6)) / 0.08) ** 2)) * exp(-(z * z) / 0.3);
  return smax(smax(side, y - h, 0.34), -(y + 0.3), 0.3);
}
const axis = (t, s) => s * (0.37 + 0.34 * t - 0.27 * t ** 3);
function root(x, y, z, s) {
  const t = min(1, max(0, (0.1 - y) / H));
  const taper = Math.sqrt(max(0.0004, 1 - t ** 2.4));
  const rx = (0.43 - 0.2 * t) * taper, rz = (0.7 - 0.36 * t) * taper;
  const e = (hypot((x - axis(t, s)) / rx, z / rz) - 1) * min(rx, 0.4);
  return smax(max(e, 0.1 - H - y), y - 0.25, 0.2);
}
const roots = (x, y, z) => smin(root(x, y, z, 1), root(x, y, z, -1), 0.16);
const whole = (x, y, z) => smin(crown(x, y, z), roots(x, y, z), 0.22);
const hole = (x, y, z) => {
  const q = [abs(x - 0.02) - 0.4, abs(z) - 0.25, 0.62 - y];
  return hypot(...q.map((v) => max(v + 0.1, 0))) + min(max(...q) + 0.1, 0) - 0.1;
};
const cavity = (x, y, z) => smax(whole(x, y, z), -hole(x, y, z), 0.05);
const filling = (x, y, z) => smax(whole(x, y, z), hole(x, y, z) + 0.012, 0.04);
const cap = (x, y, z) => smax(smax(crown(x, y, z), 0.02 - y, 0.06), -(crown(x, y, z, 0.76, 0.2) - 0.03), 0.04);
const stump = (x, y, z) => smin(crown(x, y, z, 0.76, 0.2), smax(smin(crown(x, y, z), roots(x, y, z), 0.22), y - 0.02, 0.05), 0.05);
function pulp(x, y, z) {
  let d = (hypot(x / 0.44, (y - 0.3) / 0.24, z / 0.34) - 1) * 0.24;
  for (const s of [1, -1]) {
    d = smin(d, hypot(x - s * 0.3, z - 0.18, min(0, 0.68 - y) || max(0, 0.3 - y)) - 0.075, 0.15);
    const t = min(1, max(0, (0.1 - y) / H));
    const r = 0.105 - 0.075 * t;
    d = smin(d, max(hypot(x - axis(t, s), z * 0.8) - r, max(y - 0.3, 0.32 - H - y)), 0.12);
  }
  return d;
}
function screw(x, y, z) {
  const r = hypot(x, z), a = atan2(z, x) / (2 * PI);
  const t = min(1, max(0, -y / 2));
  const p = (y * 5.2 + a) - floor(y * 5.2 + a);
  const thread = 0.085 * (1 - abs(p * 2 - 1)) ** 1.1 * sst(-0.12, -0.3, y) * sst(-2.05, -1.8, y);
  const R = 0.41 - 0.11 * t ** 2 + thread;
  const flute = 0.07 * sst(-1.25, -1.5, y) * exp(-((abs(((a * 3 + 9) % 1) - 0.5) / 0.09) ** 2));
  return smax(smax(r - R + flute, y + 0.04, 0.05), -2.05 - y, 0.16) * 0.75;
}
const abutment = (x, y, z) => { const r = hypot(x, z);
  return smin(smax(smax(r - (0.4 - 0.13 * sst(0.1, 0.8, y)), y - 0.72, 0.08), -0.3 - y, 0.05), smax(r - 0.5 + 0.12 * sst(0, 0.16, y), abs(y - 0.05) - 0.08, 0.05), 0.04); };

// Naive surface nets.
function nets(f, n, lo, hi, flag) {
  const st = lo.map((l, i) => (hi[i] - l) / n[i]);
  const N = n.map((v) => v + 1), at = (i, j, k) => i + N[0] * (j + N[1] * k);
  const g = new Float32Array(N[0] * N[1] * N[2]);
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++)
    g[at(i, j, k)] = f(lo[0] + i * st[0], lo[1] + j * st[1], lo[2] + k * st[2]);
  const vid = new Int32Array(g.length).fill(-1), P = [], I = [];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
    let c = 0, s = [0, 0, 0];
    const v = (q) => g[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) {
      const A = v(q), B = v(q | b); if ((A < 0) === (B < 0)) continue;
      const t = A / (A - B); c++;
      s[0] += (q & 1) + (b === 1 ? t : 0); s[1] += ((q >> 1) & 1) + (b === 2 ? t : 0); s[2] += (q >> 2) + (b === 4 ? t : 0);
    }
    if (c) { vid[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + s[0] / c) * st[0], lo[1] + (j + s[1] / c) * st[1], lo[2] + (k + s[2] / c) * st[2]); }
  }
  for (let k = 1; k < n[2]; k++) for (let j = 1; j < n[1]; j++) for (let i = 1; i < n[0]; i++) {
    const a = g[at(i, j, k)] < 0, d = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (let e = 0; e < 3; e++) {
      const b = g[at(i + d[e][0], j + d[e][1], k + d[e][2])] < 0; if (a === b) continue;
      const u = d[(e + 1) % 3], w = d[(e + 2) % 3];
      const V = (p, q) => vid[at(i - p * u[0] - q * w[0], j - p * u[1] - q * w[1], k - p * u[2] - q * w[2])];
      const [A, B, C, D] = [V(0, 0), V(1, 0), V(1, 1), V(0, 1)];
      if (min(A, B, C, D) < 0) continue;
      if (a) I.push(A, B, C, A, C, D); else I.push(A, C, B, A, D, C);
    }
  }
  const nv = P.length / 3, nor = new Int8Array(nv * 4), pos = new Int16Array(nv * 3), e = 0.012;
  for (let i = 0; i < nv; i++) {
    let [x, y, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    const gr = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)];
    const l = hypot(...gr) || 1;
    gr.forEach((v, q) => { nor[i * 4 + q] = Math.round((v / l) * 127); });
    nor[i * 4 + 3] = flag && flag(x, y, z) ? 127 : 0;
    [x, y, z].forEach((v, q) => { pos[i * 3 + q] = Math.round((v / 3) * 32767); });
  }
  if (nv > 65535) throw new Error('too many vertices');
  return { pos, nor, idx: new Uint16Array(I), P, nv };
}
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const box = [[-1.2, -2.3, -1.15], [1.2, 1.55, 1.15]], top = [[-1.2, -0.1, -1.15], [1.2, 1.55, 1.15]];
const parts = {
  tooth: [whole, [40, 64, 38], ...box],
  cavity: [cavity, [46, 74, 44], ...box, (x, y, z) => hole(x, y, z) < 0.035],
  filling: [filling, [30, 24, 20], [-0.5, 0.5, -0.36], [0.55, 1.5, 0.36]],
  cap: [cap, [40, 28, 38], ...top],
  stump: [stump, [36, 60, 34], ...box],
  pulp: [pulp, [32, 62, 20], [-0.95, -2.2, -0.5], [0.95, 0.95, 0.5]],
  screw: [screw, [28, 88, 28], [-0.6, -2.2, -0.6], [0.6, 0.06, 0.6]],
  abutment: [abutment, [22, 26, 22], [-0.6, -0.4, -0.6], [0.6, 0.85, 0.6]],
};
const out = {}; let toothP;
for (const [name, [f, n, lo, hi, flag]] of Object.entries(parts)) {
  const m = nets(f, n, lo, hi, flag); if (name === 'tooth') toothP = m;
  out[name] = { p: b64(m.pos), n: b64(m.nor), i: b64(m.idx) };
  console.log(name, m.nv, 'vertices', m.idx.length / 3, 'triangles');
}

// The logo's net: farthest-point nodes on the surface, joined to near neighbours.
const P = toothP.P, nv = toothP.nv, nodes = [0], d2 = new Float32Array(nv).fill(1e9);
const D = (a, b) => (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2;
while (nodes.length < 250) {
  let best = 0; const l = nodes[nodes.length - 1];
  for (let i = 0; i < nv; i++) { d2[i] = min(d2[i], D(i, l)); if (d2[i] > d2[best]) best = i; }
  nodes.push(best);
}
// Voronoi adjacency over the mesh gives a clean surface triangulation.
const own = new Int32Array(nv);
for (let i = 0; i < nv; i++) { let b = 0, bd = 1e9; nodes.forEach((q, k) => { const v = D(i, q); if (v < bd) { bd = v; b = k; } }); own[i] = b; }
const edges = new Set();
for (let t = 0; t < toothP.idx.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
  const x = own[toothP.idx[t + a]], y = own[toothP.idx[t + b]]; if (x !== y) edges.add(x < y ? x * 1000 + y : y * 1000 + x);
}
out.net = {
  nodes: nodes.flatMap((q) => [0, 1, 2].map((k) => +P[q * 3 + k].toFixed(3))),
  edges: [...edges].flatMap((e) => [floor(e / 1000), e % 1000]),
};
console.log('net', nodes.length, 'nodes', edges.size, 'edges');
writeFileSync(new URL('../src/three/teeth.json', import.meta.url), JSON.stringify(out));
