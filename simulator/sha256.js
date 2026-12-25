'use strict';
/** Small synchronous SHA-256, so the same simulator runs in Node and in the browser. Returns bytes. */
const K = new Uint32Array(64); const H0 = new Uint32Array(8);
(function init() {
  let n = 2; let i = 0;
  const frac = (x) => ((x - Math.floor(x)) * 0x100000000) | 0;
  while (i < 64) {
    let prime = true;
    for (let f = 2; f * f <= n; f++) if (n % f === 0) { prime = false; break; }
    if (prime) { if (i < 8) H0[i] = frac(Math.sqrt(n)); K[i++] = frac(Math.cbrt(n)); }
    n++;
  }
}());
function sha256(input) {
  const m = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const len = (((m.length + 8) >> 6) + 1) << 6;
  const b = new Uint8Array(len); b.set(m); b[m.length] = 0x80;
  const dv = new DataView(b.buffer);
  dv.setUint32(len - 8, Math.floor(m.length / 0x20000000)); dv.setUint32(len - 4, m.length << 3);
  const h = H0.slice(); const w = new Uint32Array(64);
  const r = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < len; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15]; const c = w[i - 2];
      w[i] = (w[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + w[i - 7] + (r(c, 17) ^ r(c, 19) ^ (c >>> 10))) | 0;
    }
    let [a, bb, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
    }
    [a, bb, c, d, e, f, g, hh].forEach((v, i) => { h[i] = (h[i] + v) | 0; });
  }
  const out = new Uint8Array(32); const ov = new DataView(out.buffer);
  h.forEach((v, i) => ov.setUint32(i * 4, v));
  return out;
}
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
module.exports = { sha256, hex };
