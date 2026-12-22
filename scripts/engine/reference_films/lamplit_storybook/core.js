// lamplit_storybook · small helpers, the palette, shared light, and the camera. No dependencies.
// Everything is a pure function of time: draw(t) may be called in any order.
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const $ = (s) => document.getElementById(s);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, p) => a + (b - a) * p;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const sm = (p) => p * p * (3 - 2 * p);
const io = (p) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const oc = (p) => 1 - Math.pow(1 - p, 3);
const ic = (p) => p * p * p;
const ex = (p) => p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);        // expo out
const ei = (p) => p <= 0 ? 0 : Math.pow(2, 10 * p - 10);        // expo in
const eio = (p) => p <= 0 ? 0 : p >= 1 ? 1 : p < .5 ? Math.pow(2, 20 * p - 10) / 2 : (2 - Math.pow(2, -20 * p + 10)) / 2;
const ob = (p, s = 1.7) => { p = clamp(p); return 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2); };
const ring = (x, f = 16, d = 6) => x <= 0 ? 0 : Math.exp(-d * x) * Math.sin(f * x);
const add = (id, html) => $(id).insertAdjacentHTML('beforeend', html);
const set = (id, a, v) => { const e = typeof id === 'string' ? $(id) : id; if (e) e.setAttribute(a, v); };
const tf = (id, v) => set(id, 'transform', v);
const op = (id, v) => { const e = typeof id === 'string' ? $(id) : id; if (!e) return; e.setAttribute('opacity', v.toFixed(3)); e.style.display = v <= 0.001 ? 'none' : ''; };
const show = (id, on) => { const e = typeof id === 'string' ? $(id) : id; if (e) e.style.display = on ? '' : 'none'; };
const f1 = (v) => (+v).toFixed(1), f2 = (v) => (+v).toFixed(2);
// a stadium (capsule) between two points
const cap = (x1, y1, x2, y2, w1, w2 = w1) => { const a = Math.atan2(y2 - y1, x2 - x1), n = a + Math.PI / 2, c = Math.cos(n), s = Math.sin(n);
  const r1 = w1 / 2, r2 = w2 / 2;
  return `M${f2(x1 + c * r1)} ${f2(y1 + s * r1)} L${f2(x2 + c * r2)} ${f2(y2 + s * r2)} A${r2} ${r2} 0 0 0 ${f2(x2 - c * r2)} ${f2(y2 - s * r2)} L${f2(x1 - c * r1)} ${f2(y1 - s * r1)} A${r1} ${r1} 0 0 0 ${f2(x1 + c * r1)} ${f2(y1 + s * r1)}Z`; };
const P = { navy: '#0F1E2E', ocean: '#18344A', slate: '#2C5E7A', teal: '#1B998B', tealD: '#137369', tealL: '#3FC4B4', cyan: '#38B6FF', coral: '#E84A5F', coralD: '#B8354A', coralL: '#FF8A96',
  amber: '#F4B942', amberD: '#C98F22', amberL: '#FFD772', cream: '#F5EFE6', creamD: '#D8CFC0', skin: '#E8A87C', skinD: '#C98763', hair: '#26222E', jeans: '#2C5E7A', jeansD: '#1F4660',
  iron: '#16283A', wood: '#C98F4A', woodD: '#9A6630', woodL: '#E2AE6A' };
// light that every scene shares: vignette, lamp halo, lamp cone, grain
function sharedDefs() { add('defs', `
  <radialGradient id="vig" cx="50%" cy="50%" r="72%"><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#050b12" stop-opacity=".5"/></radialGradient>
  <radialGradient id="glowA"><stop offset="0" stop-color="${P.amberL}" stop-opacity=".85"/><stop offset=".45" stop-color="${P.amber}" stop-opacity=".35"/><stop offset="1" stop-color="${P.amber}" stop-opacity="0"/></radialGradient>
  <radialGradient id="lampG"><stop offset="0" stop-color="#FFE2A0" stop-opacity=".75"/><stop offset=".5" stop-color="#F4B942" stop-opacity=".2"/><stop offset="1" stop-color="#F4B942" stop-opacity="0"/></radialGradient>
  <linearGradient id="coneG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE2A0" stop-opacity=".32"/><stop offset="1" stop-color="#FFE2A0" stop-opacity="0"/></linearGradient>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix type="saturate" values="0"/></filter>`); }
const blinkAt = (t, ph = 0, period = 3.3) => ((t + ph) % period) < 0.12;
// ---------------- the camera ----------------
// a camera is {x, y, z, r}: the world point at the centre of the frame, the zoom, and the roll in degrees
const camTf = (c) => `translate(960 540) rotate(${f2(c.r || 0)}) scale(${(+c.z).toFixed(5)}) translate(${(-c.x).toFixed(4)} ${(-c.y).toFixed(4)})`;
// travel between two framings: zoom in log scale; the focus moves in step with the visible span (a zoom through, not a slide)
function travel(p, A, B) {
  const z = Math.exp(lerp(Math.log(A.z), Math.log(B.z), p));
  const w = Math.abs(1 / B.z - 1 / A.z) < 1e-9 ? p : (1 / z - 1 / A.z) / (1 / B.z - 1 / A.z);
  return { x: lerp(A.x, B.x, w), y: lerp(A.y, B.y, w), z, r: lerp(A.r || 0, B.r || 0, p) };
}
const settle = (u) => u <= 0 ? 0 : u >= 4 ? 1 : 1 - (1 + 4.2 * u) * Math.exp(-4.2 * u);        // off the mark at once, then one long glide in
// where an element sits in a world group: centre, scale, rotation (deg), from the live transforms
function inWorld(el, worldG) {
  const e = typeof el === 'string' ? $(el) : el, w = typeof worldG === 'string' ? $(worldG) : worldG;
  const m = w.getCTM().inverse().multiply(e.getCTM()), b = e.getBBox();
  const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
  return { x: m.a * cx + m.c * cy + m.e, y: m.b * cx + m.d * cy + m.f, s: Math.hypot(m.a, m.b), a: Math.atan2(m.b, m.a) * 180 / Math.PI, w: b.width, h: b.height };
}
// a framing that fills the frame with a circle of radius r (world units)
const coverCircle = (x, y, r, roll = 0, k = 1.1) => ({ x, y, z: k * Math.hypot(960, 540) / r, r: roll });
