// Escenario 3D: una figura articulada con su pesa y una cámara que rota. La figura viene de Oss! (repo bjj-journey).
import * as THREE from '../vendor/three.module.min.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { Movimiento } from './cuerpo.js';

// Orden de articulaciones de GrappleMap (izquierda, derecha).
const J = { toe: 0, heel: 2, ankle: 4, knee: 6, hip: 8, shoulder: 10, elbow: 12, wrist: 14, hand: 16, fingers: 18, core: 20, neck: 21, head: 22 };
// Miembros: [desde, hasta, radio desde, radio hasta, material]
const MIEMBROS = [
  ['heel', 'toe', 0.042, 0.032, 'piel'], ['ankle', 'heel', 0.042, 0.042, 'piel'], ['ankle', 'toe', 0.043, 0.03, 'piel'],
  ['knee', 'ankle', 0.061, 0.04, 'piel'], ['hip', 'knee', 0.093, 0.064, 'short'],
  ['shoulder', 'elbow', 0.066, 0.047, 'remera'], ['elbow', 'wrist', 0.047, 0.031, 'remera'],
  ['wrist', 'hand', 0.033, 0.038, 'piel'], ['hand', 'fingers', 0.037, 0.024, 'piel'],
];
const LADOS = 20;
const v = () => new THREE.Vector3();

class Figura {
  constructor(escena) {
    this.mat = {
      piel: new THREE.MeshStandardMaterial({ roughness: 0.62 }),
      remera: new THREE.MeshStandardMaterial({ roughness: 0.78 }),
      short: new THREE.MeshStandardMaterial({ roughness: 0.85 }),
      pelo: new THREE.MeshStandardMaterial({ roughness: 0.9 }),
      cinta: new THREE.MeshStandardMaterial({ roughness: 0.7 }),
      ojo: new THREE.MeshStandardMaterial({ color: 0x15110f, roughness: 0.4 }),
    };
    this.grupo = new THREE.Group();
    escena.add(this.grupo);
    this.p = Array.from({ length: 23 }, v);
    this.partes = [];
    for (const [a, b, ra, rb, m] of MIEMBROS) for (const lado of [0, 1]) {
      // El cilindro mide 1 y se estira hasta la articulación siguiente.
      const tubo = this.malla(new THREE.CylinderGeometry(rb, ra, 1, 18, 1, true), m);
      const ini = this.malla(new THREE.SphereGeometry(ra, 18, 12), m);
      const fin = this.malla(new THREE.SphereGeometry(rb, 18, 12), m);
      this.partes.push({ a: J[a] + lado, b: J[b] + lado, tubo, ini, fin });
    }
    this.cuello = this.malla(new THREE.CylinderGeometry(0.052, 0.062, 1, 18, 1, true), 'piel');
    // Torso: anillos entre la cadera y el cuello, recalculados en cada cuadro.
    this.anillos = 13;
    const g = (this.torsoGeo = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((this.anillos * LADOS + 2) * 3), 3));
    const idx = [], base = this.anillos * LADOS, ult = (this.anillos - 1) * LADOS;
    for (let k = 0; k < LADOS; k++) idx.push(base, k, (k + 1) % LADOS);
    for (let i = 0; i < this.anillos - 1; i++) for (let k = 0; k < LADOS; k++) {
      const a = i * LADOS + k, b = i * LADOS + (k + 1) % LADOS;
      idx.push(a, a + LADOS, b, b, a + LADOS, b + LADOS);
    }
    for (let k = 0; k < LADOS; k++) idx.push(base + 1, ult + (k + 1) % LADOS, ult + k);
    g.setIndex(idx);
    // La tapa y los tres tramos de abajo van con el color del short.
    const short = LADOS * 3 + 3 * LADOS * 6;
    g.addGroup(0, short, 1);
    g.addGroup(short, idx.length - short, 0);
    this.torso = new THREE.Mesh(g, [this.mat.remera, this.mat.short]);
    this.torso.castShadow = this.torso.receiveShadow = true;
    this.torso.frustumCulled = false;
    this.mat.remera.side = this.mat.short.side = THREE.DoubleSide;
    this.grupo.add(this.torso);
    // Cabeza con cara mínima, para que se entienda hacia dónde mira.
    this.cabeza = new THREE.Group();
    const craneo = this.malla(new THREE.SphereGeometry(0.1, 28, 20), 'piel', this.cabeza);
    craneo.scale.set(0.86, 1.16, 1);
    const pelo = this.malla(new THREE.SphereGeometry(0.104, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), 'pelo', this.cabeza);
    pelo.scale.set(0.9, 1.16, 1.03); pelo.rotation.x = -0.42; pelo.position.y = 0.006;
    const nariz = this.malla(new THREE.ConeGeometry(0.015, 0.036, 10), 'piel', this.cabeza);
    nariz.position.set(0, -0.012, 0.103); nariz.rotation.x = 0.35;
    for (const s of [-1, 1]) {
      const ojo = this.malla(new THREE.SphereGeometry(0.0105, 10, 8), 'ojo', this.cabeza);
      ojo.position.set(s * 0.032, 0.018, 0.09);
      const oreja = this.malla(new THREE.SphereGeometry(0.022, 12, 10), 'piel', this.cabeza);
      oreja.scale.set(0.45, 1, 0.75); oreja.position.set(s * 0.087, 0, -0.004);
    }
    this.grupo.add(this.cabeza);
    this.t = { x: v(), y: v(), z: v(), a: v(), b: v(), c: v(), m: new THREE.Matrix4(), up: new THREE.Vector3(0, 1, 0) };
  }
  malla(geo, m, padre = this.grupo) {
    const x = new THREE.Mesh(geo, this.mat[m]);
    x.castShadow = x.receiveShadow = true;
    padre.add(x);
    return x;
  }
  vestir(c) { for (const k in c) this.mat[k].color.set(c[k]); }
  tender(tubo, a, b) {
    const { c, up } = this.t;
    c.subVectors(b, a);
    const l = c.length() || 1e-4;
    tubo.position.addVectors(a, b).multiplyScalar(0.5);
    tubo.scale.set(1, l, 1);
    tubo.quaternion.setFromUnitVectors(up, c.divideScalar(l));
  }
  posar() {
    const p = this.p, t = this.t;
    for (const q of this.partes) {
      q.ini.position.copy(p[q.a]); q.fin.position.copy(p[q.b]);
      this.tender(q.tubo, p[q.a], p[q.b]);
    }
    const pelvis = v().addVectors(p[8], p[9]).multiplyScalar(0.5);
    const homb = v().addVectors(p[10], p[11]).multiplyScalar(0.5);
    const cad = v().subVectors(p[8], p[9]).normalize();
    const hom = v().subVectors(p[10], p[11]).normalize();
    const eje0 = v().subVectors(p[20], pelvis).normalize();
    // Espina: debajo de la pelvis, pelvis, core, hombros, base del cuello.
    const curva = new THREE.CatmullRomCurve3([
      pelvis.clone().addScaledVector(eje0, -0.1), pelvis, p[20].clone(), homb.clone().lerp(p[21], 0.35), p[21].clone(),
    ]);
    // [avance, medio ancho, medio fondo]
    const perfil = [[0, 0.07, 0.06], [0.08, 0.135, 0.1], [0.17, 0.165, 0.118], [0.26, 0.16, 0.112], [0.36, 0.146, 0.102], [0.46, 0.146, 0.102],
      [0.56, 0.158, 0.11], [0.65, 0.172, 0.118], [0.73, 0.18, 0.118], [0.8, 0.17, 0.106], [0.87, 0.135, 0.088], [0.94, 0.085, 0.068], [1, 0.058, 0.055]];
    const pos = this.torsoGeo.attributes.position, tan = v(), cen = v(), lado = v(), fr = v();
    perfil.forEach(([u, w, d], i) => {
      curva.getPoint(u, cen); curva.getTangent(u, tan);
      lado.copy(cad).lerp(hom, THREE.MathUtils.smoothstep(u, 0.15, 0.8));
      lado.addScaledVector(tan, -lado.dot(tan)).normalize();
      fr.crossVectors(lado, tan).normalize();
      for (let k = 0; k < LADOS; k++) {
        const an = (k / LADOS) * Math.PI * 2, co = Math.cos(an), se = Math.sin(an);
        // Superelipse: más caja que tubo.
        const e = Math.pow(Math.pow(Math.abs(co), 2.6) + Math.pow(Math.abs(se), 2.6), -1 / 2.6);
        pos.setXYZ(i * LADOS + k,
          cen.x + lado.x * co * w * e + fr.x * se * d * e,
          cen.y + lado.y * co * w * e + fr.y * se * d * e,
          cen.z + lado.z * co * w * e + fr.z * se * d * e);
      }
      if (i === 0) pos.setXYZ(this.anillos * LADOS, cen.x, cen.y, cen.z);
      if (i === this.anillos - 1) pos.setXYZ(this.anillos * LADOS + 1, cen.x, cen.y, cen.z);
    });
    pos.needsUpdate = true;
    this.torsoGeo.computeVertexNormals();
    this.tender(this.cuello, p[21], p[22]);
    this.cabeza.quaternion.copy(this.cab);
    this.cabeza.position.copy(p[22]);
  }
}

// La pesa: origen en el centro de la manija, el cuerpo cuelga hacia -y.
class Pesa {
  constructor(escena) {
    this.grupo = new THREE.Group(); escena.add(this.grupo);
    this.pintura = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.05 });
    this.acero = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.32, metalness: 0.55 });
    const perfil = []; // bola con la base plana
    for (let a = -58; a <= 90; a += 6) perfil.push(new THREE.Vector2(Math.cos(a * Math.PI / 180) * 0.098, Math.sin(a * Math.PI / 180) * 0.098));
    perfil.unshift(new THREE.Vector2(0.046, -0.088), new THREE.Vector2(0, -0.088));
    perfil.sort((p, q) => p.y - q.y || p.x - q.x);
    const bola = new THREE.Mesh(new THREE.LatheGeometry(perfil, 40), this.pintura); bola.position.y = -0.15;
    const V = (x, y) => new THREE.Vector3(x, y, 0);
    const curva = new THREE.CatmullRomCurve3([V(-0.058, -0.095), V(-0.075, -0.05), V(-0.07, -0.012), V(-0.045, 0), V(0.045, 0), V(0.07, -0.012), V(0.075, -0.05), V(0.058, -0.095)]);
    const asa = new THREE.Mesh(new THREE.TubeGeometry(curva, 48, 0.0165, 14), this.acero);
    for (const m of [bola, asa]) { m.castShadow = m.receiveShadow = true; this.grupo.add(m); }
    for (const z of [-1, 1]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.006, 32), this.acero); d.rotation.x = Math.PI / 2; d.position.set(0, -0.15, z * 0.093); this.grupo.add(d); }
  }
  poner(mango, d, ax) {
    const y = d.clone().negate(), x = ax.clone().addScaledVector(y, -ax.dot(y)).normalize(), z = new THREE.Vector3().crossVectors(x, y);
    this.grupo.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); this.grupo.position.copy(mango);
  }
}

const VISTAS = { frente: [0.55, 0.3, 1], lado: [-1, 0.2, 0.28], atras: [-0.6, 0.35, -1], arriba: [0.02, 1, 0.15], alto: [0.75, 0.75, 0.9] };
export class Escenario {
  constructor(lienzo, { alCambiar, alRepetir } = {}) {
    this.lienzo = lienzo; this.alCambiar = alCambiar || (() => {}); this.alRepetir = alRepetir || (() => {});
    this.r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.escena = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(34, 1, 0.05, 60);
    this.escena.add(new THREE.HemisphereLight(0xffffff, 0x9a948c, 1.7));
    const sol = new THREE.DirectionalLight(0xffffff, 2.3);
    sol.position.set(-2.2, 4.5, 2.6); sol.castShadow = true;
    sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 5; sol.shadow.normalBias = 0.02;
    Object.assign(sol.shadow.camera, { left: -2.4, right: 2.4, top: 2.6, bottom: -2.4, near: 0.5, far: 10 });
    this.escena.add(sol);
    this.piso = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshStandardMaterial({ roughness: 0.95 }));
    this.piso.rotation.x = -Math.PI / 2; this.piso.receiveShadow = true; this.escena.add(this.piso);
    this.fig = new Figura(this.escena); this.pesa = new Pesa(this.escena);
    this.ctl = new OrbitControls(this.cam, lienzo);
    Object.assign(this.ctl, { enableDamping: true, dampingFactor: 0.12, minDistance: 1.4, maxDistance: 7, enablePan: false, maxPolarAngle: Math.PI / 2 - 0.03 });
    this.ctl.addEventListener('change', () => this.pedir());
    this.velocidad = 1; this.tiempo = 0; this.andando = false; this.espejo = false; this.hechos = {};
    new ResizeObserver(() => this.medir()).observe(lienzo.parentElement);
    this.medir();
  }
  medir() {
    const { clientWidth: w, clientHeight: h } = this.lienzo.parentElement;
    if (!w || !h) return;
    this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    if (this.mov && !this.tocada) this.vista(this.cual); this.pedir();
  }
  colores({ fondo, piso, pesa, ropa }) {
    this.escena.background = new THREE.Color(fondo); this.escena.fog = new THREE.Fog(fondo, 6, 13);
    this.piso.material.color.set(piso); this.pesa.pintura.color.set(pesa); this.fig.vestir(ropa); this.pedir();
  }
  cargar(nombre, def, espejo = false) {
    this.mov = this.hechos[nombre] ||= new Movimiento(def); this.nombre = nombre; this.espejo = espejo; this.def = def;
    // El encuadre abarca todo el recorrido del movimiento.
    if (!this.mov.caja) { const c = this.mov.caja = new THREE.Box3(); for (let i = 0; i < 24; i++) { const q = this.mov.en(this.mov.dur * i / 24); q.J.forEach((p) => c.expandByPoint(p)); c.expandByPoint(q.mango.clone().addScaledVector(q.d, 0.25)); } }
    this.tocada = false; this.vista(def.vista); this.ir(0);
  }
  ir(t) {
    const m = this.mov, q = m.en(t); this.tiempo = ((t % m.dur) + m.dur) % m.dur;
    const P = this.fig.p;
    if (this.espejo) {
      const par = (j) => (j >= 20 ? j : j ^ 1);
      q.J.forEach((p, j) => P[par(j)].set(-p.x, p.y, p.z));
      const f = ({ x, y, z, w }) => new THREE.Quaternion(x, -y, -z, w);
      this.fig.cab = f(q.cab); for (const k of ['mango', 'd', 'ax']) q[k].x *= -1;
    } else { q.J.forEach((p, j) => P[j].copy(p)); this.fig.cab = q.cab; }
    this.fig.posar(); this.pesa.poner(q.mango, q.d, q.ax);
    this.alCambiar(this.tiempo, m.paso(this.tiempo)); this.pedir();
  }
  tocar(si) { this.andando = si; this.antes = 0; if (this.mov) this.alCambiar(this.tiempo, this.mov.paso(this.tiempo)); this.pedir(); }
  vista(cual) {
    this.cual = cual; const c = this.mov.caja, t = c.getCenter(new THREE.Vector3()), s = c.getSize(new THREE.Vector3()); t.x *= this.espejo ? -1 : 1;
    const dir = new THREE.Vector3(...VISTAS[cual]).normalize(); if (this.espejo) dir.x *= -1;
    const ancho = Math.abs(dir.z) * s.x + Math.abs(dir.x) * s.z + 0.35, alto = s.y + 0.3 + Math.abs(dir.y) * 0.5, k = 2 * Math.tan(this.cam.fov * Math.PI / 360);
    const d = Math.max(alto / k, ancho / k / this.cam.aspect) + 0.45;
    this.ctl.target.copy(t); this.cam.position.copy(dir.multiplyScalar(Math.min(6.9, d)).add(t)); this.ctl.update(); this.pedir();
  }
  girar(ang, alza = 0) {
    const o = this.cam.position.clone().sub(this.ctl.target), s = new THREE.Spherical().setFromVector3(o);
    s.theta += ang; s.phi = Math.min(Math.PI / 2 - 0.03, Math.max(0.08, s.phi + alza)); this.tocada = true;
    this.cam.position.copy(o.setFromSpherical(s).add(this.ctl.target)); this.ctl.update(); this.pedir();
  }
  zoom(f) {
    const o = this.cam.position.clone().sub(this.ctl.target); this.tocada = true;
    o.setLength(Math.min(7, Math.max(1.4, o.length() * f))); this.cam.position.copy(o.add(this.ctl.target)); this.ctl.update(); this.pedir();
  }
  pedir() { if (!this.pend) { this.pend = true; requestAnimationFrame((h) => this.cuadro(h)); } }
  cuadro(h) {
    this.pend = false;
    if (this.andando && this.mov) {
      const dt = this.antes ? Math.min(0.1, (h - this.antes) / 1000) : 0; this.antes = h;
      const t = this.tiempo + dt * this.velocidad, D = this.mov.dur, por = this.def.por || 1;
      const rep = (x) => Math.floor(x / (D / por) + 1e-9), nuevas = rep(t) - rep(this.tiempo);
      this.ir(t); if (nuevas > 0) this.alRepetir(nuevas);
    }
    this.ctl.update(); this.r.render(this.escena, this.cam);
    if (this.andando) this.pedir();
  }
}
