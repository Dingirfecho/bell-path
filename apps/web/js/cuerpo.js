// Del gesto a las articulaciones. Cada movimiento son unas pocas posturas clave (movimientos.js);
// acá se interpolan y la cinemática inversa resuelve codos y rodillas, así los huesos nunca cambian de largo
// y los pies y las manos quedan donde tienen que estar.
import * as THREE from '../vendor/three.module.min.js';

const V = (a) => new THREE.Vector3(...a), R = Math.PI / 180;
// Medidas en metros.
export const M = { muslo: 0.42, pierna: 0.42, brazo: 0.29, ante: 0.27, puno: 0.34, torso: 0.48, cad: 0.1, hom: 0.185 };
const PARADO = { p: [0, 0.912, 0], t: 0, l: 0, g: 0, cg: 0, cl: 0, h: 0, hy: 0, tw: 0, fl: [0.15, 0.08, 0, 12, 0], fr: [-0.15, 0.08, 0, -12, 0], kl: null, kr: null, el: [0.5, -0.5, -0.7], er: [-0.5, -0.5, -0.7] };
const LIBRE = { hl: [0.09, -0.6, 0.06], hr: [-0.09, -0.6, 0.06] };

const euler = (t, g, l) => new THREE.Quaternion().setFromEuler(new THREE.Euler(t * R, g * R, l * R, 'YXZ'));

// Cuerpo a partir de los números de una postura: pelvis, hombros, pies.
function tronco(n) {
  const q = euler(n.t, n.g, n.l).multiply(euler(0, n.tw, 0)), pel = V(n.p), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q), x = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
  const pecho = pel.clone().addScaledVector(up, M.torso), cx = new THREE.Vector3(1, 0, 0).applyQuaternion(euler(0, n.cg, n.cl));
  return { q, pel, up, x, pecho, cx, sl: pecho.clone().addScaledVector(x, M.hom), sr: pecho.clone().addScaledVector(x, -M.hom) };
}
const ancla = (c, a) => (a === 'L' ? c.sl : a === 'R' ? c.sr : c.pecho);

/* Postura clave resuelta. Campos:
   s: segundos hasta la siguiente · paso: número de paso que empieza · p: pelvis · t,g,l: torso adelante, giro, costado (grados)
   cg,cl: giro y ladeo de la cadera · h,hy: cabeza · tw: torsión del torso sobre su eje · fl,fr: tobillo x,y,z, punta afuera, talón arriba · kl,kr,el,er: hacia dónde van rodillas y codos
   b: manija de la pesa; bw: en el piso o el mundo, bo: desde el hombro del ancla · d: hacia dónde cuelga ('a' = sigue al brazo) · ax: eje de la manija
   m: quién agarra ('2' dos manos, 'L','R', 'c' por los cuernos, '' nadie) · hl,hr: mano libre desde su hombro · wl,wr: mano libre en el mundo */
function resolver(k, previa) {
  const n = { ...PARADO, ...previa, ...k };
  for (const q of ['bw', 'bo']) if (k.bw || k.bo) if (!k[q]) delete n[q];
  for (const s of ['l', 'r']) if (k['h' + s]) delete n['w' + s]; else if (k['w' + s]) delete n['h' + s];
  const c = tronco(n), a = n.m === 'L' ? 'L' : n.m === 'R' ? 'R' : (n.an || 'C'), o = ancla(c, a);
  const mango = n.bw ? V(n.bw) : o.clone().add(V(n.bo || [0, -0.6, 0]));
  const d = n.d === 'a' ? mango.clone().sub(o).normalize() : V(n.d || [0, -1, 0]).normalize();
  const ax = V(n.ax || [1, 0, 0]);
  const mano = (s) => {
    const lado = s === 'l' ? 1 : -1;
    if (agarra(n, s)) return punto(n.m, mango, d, ax, lado);
    if (n['w' + s]) return V(n['w' + s]);
    return c['s' + s].clone().add(V(n['h' + s] || LIBRE['h' + s]));
  };
  return { n, c, mango, d, ax, ml: mano('l'), mr: mano('r'), mundo: !!n.bw, a };
}
const agarra = (n, s) => n.m === '2' || n.m === 'c' || n.m === s.toUpperCase();
function punto(m, mango, d, ax, lado) {
  const x = ax.clone().addScaledVector(d, -ax.dot(d)).normalize(), r = mango.clone();
  if (m === '2') r.addScaledVector(x, lado * 0.034);
  if (m === 'c') r.addScaledVector(x, lado * 0.07).addScaledVector(d, 0.045);
  return r;
}

export class Movimiento {
  constructor(def) {
    this.def = def; this.k = []; let previa = {};
    for (const q of def.k) { const r = resolver(q, previa); previa = { ...r.n }; delete previa.s; delete previa.paso; this.k.push({ ...r, s: q.s, paso: q.paso }); }
    this.t = [0]; for (const q of this.k) this.t.push(this.t.at(-1) + q.s);
    this.dur = this.t.at(-1);
    // Vectores de números por postura, para interpolar todo igual.
    this.num = this.k.map((q, i) => this.vector(q, i));
  }
  vector({ n, c, mango, d, ax, ml, mr, a }) {
    const pol = (p, o) => { const v = p.clone().sub(o), l = v.length() || 1e-4; return [...v.divideScalar(l).toArray(), l]; };
    const rod = (k, f) => k || [Math.sin(f[3] * R), 0, Math.cos(f[3] * R)];
    return [...n.p, n.t, n.g, n.l, n.cg, n.cl, n.h, n.hy, ...n.fl, ...n.fr, ...rod(n.kl, n.fl), ...rod(n.kr, n.fr), ...n.el, ...n.er, // 0..31
      ...pol(mango, ancla(c, a)), ...mango.toArray(), ...d.toArray(), ...ax.toArray(), // 32..44
      ...pol(ml, c.sl), ...ml.toArray(), ...pol(mr, c.sr), ...mr.toArray(), n.tw]; // 45..59
  }
  paso(t) { let p = 0; for (let i = 0; i < this.k.length && this.t[i] <= t + 1e-6; i++) if (this.k[i].paso != null) p = this.k[i].paso; return p; }
  inicioPaso(p) { const i = this.k.findIndex((q) => q.paso === p); return i < 0 ? 0 : this.t[i]; }
  // Cúbica monótona y periódica: pasa de largo en las posturas de paso y frena sola en los extremos.
  en(t) {
    t = ((t % this.dur) + this.dur) % this.dur;
    const N = this.k.length; let i = 0; while (i < N - 1 && t >= this.t[i + 1]) i++;
    const j = (i + 1) % N, A = this.num[(i - 1 + N) % N], B = this.num[i], C = this.num[j], D = this.num[(j + 1) % N];
    const h = this.k[i].s, h0 = this.k[(i - 1 + N) % N].s, h1 = this.k[j].s, u = (t - this.t[i]) / h, u2 = u * u, u3 = u2 * u;
    const pend = (m0, m1) => (m0 * m1 <= 0 ? 0 : (2 * m0 * m1) / (m0 + m1));
    const r = B.map((b, q) => {
      const m = (C[q] - b) / h, mb = pend((b - A[q]) / h0, m), mc = pend(m, (D[q] - C[q]) / h1);
      return (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * h * mb + (3 * u2 - 2 * u3) * C[q] + (u3 - u2) * h * mc;
    });
    return this.armar(r, this.k[i], this.k[j], u);
  }
  armar(r, K, Q, u) {
    const c = tronco({ p: r.slice(0, 3), t: r[3], g: r[4], l: r[5], cg: r[6], cl: r[7], tw: r[59] });
    const v3 = (i) => V(r.slice(i, i + 3)), deDonde = (i, o) => v3(i).normalize().multiplyScalar(r[i + 3]).add(o);
    const mismo = K.a === Q.a, aa = deDonde(32, ancla(c, K.a));
    let mango = K.mundo && Q.mundo ? v3(36) : mismo ? aa : aa.lerp(deDonde(32, ancla(c, Q.a)), u);
    if (!mismo && !(K.mundo && Q.mundo)) mango = v3(36);
    const d = v3(39).normalize(), ax = v3(42);
    const J = Array.from({ length: 23 }, () => new THREE.Vector3()), falta = [];
    for (const [s, lado, o, i, ic, ie] of [['l', 1, c.sl, 0, 45, 26], ['r', -1, c.sr, 1, 52, 29]]) {
      const a = agarra(K.n, s), b = agarra(Q.n, s); let meta;
      if (a && b) meta = punto(K.n.m, mango, d, ax, lado).lerp(punto(Q.n.m, mango, d, ax, lado), u);
      else if (K.n['w' + s] && Q.n['w' + s]) meta = v3(ic + 4);
      else if (a || b) { // suelta o toma la pesa a mitad de camino
        const libre = deDonde(ic, o), g = punto((a ? K : Q).n.m, mango, d, ax, lado), w = a ? THREE.MathUtils.smoothstep(u, 0, 1) : 1 - THREE.MathUtils.smoothstep(u, 0, 1);
        meta = g.lerp(libre, w * w);
      } else meta = deDonde(ic, o);
      const pecho = o.clone(); pecho.y += 0.045 * Math.max(0, meta.clone().sub(o).normalize().y);
      const polo = v3(ie).applyQuaternion(c.q), mano = new THREE.Vector3();
      const codo = ik(pecho, meta, M.brazo, M.puno, polo, mano);
      J[10 + i].copy(pecho); J[12 + i].copy(codo); J[16 + i].copy(mano); J[14 + i].copy(codo).lerp(mano, M.ante / M.puno);
      const f = mano.clone().sub(codo).normalize(); J[18 + i].copy(mano).addScaledVector(f, 0.022);
      if (a && b) falta.push(mano.clone().sub(meta));
    }
    for (const f of falta) mango.addScaledVector(f, 1 / falta.length); // la pesa va donde llega la mano
    for (const [lado, i, f, ik0] of [[1, 0, 10, 20], [-1, 1, 15, 23]]) {
      const cad = c.pel.clone().addScaledVector(c.cx, lado * M.cad), tob = v3(f), q = euler(r[f + 4], r[f + 3], 0), real = new THREE.Vector3();
      const rod = ik(cad, tob, M.muslo, M.pierna, v3(ik0), real);
      J[8 + i].copy(cad); J[6 + i].copy(rod); J[4 + i].copy(real);
      J[2 + i].set(0, -0.038, -0.05).applyQuaternion(q).add(real); J[i].set(0, -0.048, 0.16).applyQuaternion(q).add(real);
    }
    J[20].copy(c.pel).addScaledVector(c.up, 0.2); J[21].copy(c.pecho).addScaledVector(c.up, 0.065);
    const cab = c.q.clone().multiply(euler(r[8], r[9], 0)); J[22].set(0, 0.15, 0.018).applyQuaternion(cab).add(J[21]);
    return { J, cab, mango, d, ax };
  }
}
// Dos huesos entre a y b; `polo` dice hacia dónde se dobla.
function ik(a, b, l1, l2, polo, llega) {
  const e = b.clone().sub(a); let L = e.length() || 1e-4; e.divideScalar(L);
  L = Math.min(l1 + l2 - 0.002, Math.max(Math.abs(l1 - l2) + 0.01, L)); llega.copy(a).addScaledVector(e, L);
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = polo.clone().addScaledVector(e, -polo.dot(e)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1).addScaledVector(e, -e.z); p.normalize();
  return a.clone().addScaledVector(e, x).addScaledVector(p, y);
}
