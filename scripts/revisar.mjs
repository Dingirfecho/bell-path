// Revisa que los seis idiomas tengan las mismas claves, que el plan use movimientos que existen
// y que en cada movimiento nada atraviese el piso ni salte de golpe. Uso: node scripts/revisar.mjs
import { MOV } from '../apps/web/js/movimientos.js';
import { Movimiento, M } from '../apps/web/js/cuerpo.js';
import { sesion, total, minutos, FACIL } from '../apps/web/js/plan.js';
let mal = 0; const no = (t) => { mal++; console.log('✗', t); };
const claves = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? claves(v, p + k + '.') : [p + k + ':' + (String(v).match(/\{\w+\}/g) || []).sort().join('')]));
const en = claves((await import('../apps/web/textos/en.js')).default);
for (const l of ['es', 'pt', 'fr', 'el', 'hi']) { const o = claves((await import(`../apps/web/textos/${l}.js`)).default); for (const k of en) if (!o.includes(k)) no(`${l} falta ${k}`); for (const k of o) if (!en.includes(k)) no(`${l} sobra ${k}`); }
const T = (await import('../apps/web/textos/en.js')).default;
for (const [n, d] of Object.entries(MOV)) {
  const m = new Movimiento(d), pasos = Math.max(...d.k.map((q) => q.paso ?? 0)) + 1; if (T.mov[n].p.length !== pasos) no(`${n}: ${pasos} pasos, ${T.mov[n].p.length} textos`);
  let bajo = 1, pesa = 1, salto = 0, antes = null; const N = Math.ceil(m.dur * 60);
  for (let i = 0; i <= N; i++) { const q = m.en(m.dur * i / N); q.J.forEach((p, j) => { if (!isFinite(p.x + p.y + p.z)) no(`${n}: NaN`); bajo = Math.min(bajo, p.y); if (antes) salto = Math.max(salto, p.distanceTo(antes[j])); }); pesa = Math.min(pesa, q.mango.y + q.d.y * 0.15 - 0.09); antes = q.J; }
  if (bajo < -0.005) no(`${n}: articulación bajo el piso ${bajo.toFixed(3)}`); if (pesa < -0.015) no(`${n}: pesa bajo el piso ${pesa.toFixed(3)}`); if (salto > 0.13) no(`${n}: salto de ${salto.toFixed(3)} m en un cuadro`);
}
for (const [a, b] of Object.entries(FACIL)) if (!MOV[a] || !MOV[b]) no(`fácil ${a}`);
for (const dias of [2, 3, 4]) for (const meta of ['fuerza', 'todo', 'aire']) { const p = { dias, meta, pesas: [8, 16], ajuste: 1 }, t = []; for (let n = 0; n < total(p); n++) { for (const b of sesion(p, n)) if (!(b.n > 0 && b.kg)) no(`plan ${n} ${b.mov}`); t.push(minutos(p, sesion(p, n))); } console.log(dias, meta, 'minutos', Math.min(...t), 'a', Math.max(...t)); }
console.log(mal ? `${mal} problemas` : 'Todo bien'); process.exit(mal ? 1 : 0);
