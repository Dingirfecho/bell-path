// El camino: 12 semanas, 4 niveles de 3 semanas. De las respuestas del comienzo salen los días, las pesas y las repeticiones.
import { MOV } from './movimientos.js';
export const SEMANAS = 12, POR_NIVEL = 3;
export const PESAS = [6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32];

const REPS = { deadlift: 10, goblet: 8, floorpress: 6, row: 8, halo: 6, suitcase: 30, swing: 12, clean: 6, press: 5, lunge: 8, rdl1: 6, twist: 12, swing1: 10, highpull: 8, snatch: 6, pushpress: 6, windmill: 4, fig8: 10, thruster: 6, bottomsup: 3, pistol: 3, renegade: 5, cleanjerk: 5, getup: 1 };
const CALOR = [['halo'], ['halo', 'deadlift'], ['halo', 'goblet'], ['halo', 'swing']];
const DIAS = [
  [['goblet', 'row', 'deadlift', 'suitcase'], ['deadlift', 'floorpress', 'goblet', 'suitcase'], ['goblet', 'floorpress', 'row', 'deadlift'], ['deadlift', 'row', 'goblet', 'suitcase']],
  [['swing', 'press', 'goblet', 'twist'], ['clean', 'lunge', 'row', 'suitcase'], ['swing', 'rdl1', 'press', 'twist'], ['clean', 'swing', 'lunge', 'floorpress']],
  [['swing1', 'pushpress', 'rdl1', 'windmill'], ['highpull', 'lunge', 'row', 'fig8'], ['snatch', 'press', 'goblet', 'suitcase'], ['swing1', 'clean', 'windmill', 'fig8']],
  [['getup', 'cleanjerk', 'pistol', 'renegade'], ['thruster', 'snatch', 'bottomsup', 'twist'], ['getup', 'pistol', 'swing1', 'renegade'], ['cleanjerk', 'thruster', 'windmill', 'suitcase']],
];
// Uno más fácil para cada movimiento exigente.
export const FACIL = { swing: 'deadlift', clean: 'row', press: 'floorpress', lunge: 'goblet', rdl1: 'deadlift', twist: 'suitcase', swing1: 'swing', highpull: 'swing1', snatch: 'highpull', pushpress: 'press', windmill: 'halo', fig8: 'twist', thruster: 'goblet', bottomsup: 'press', pistol: 'lunge', renegade: 'row', cleanjerk: 'pushpress', getup: 'floorpress' };

export const total = (p) => SEMANAS * p.dias;
export const semanaDe = (p, n) => Math.floor(n / p.dias), diaDe = (p, n) => n % p.dias;
export const nivelDe = (p, n) => Math.min(3, Math.floor(semanaDe(p, n) / POR_NIVEL));
export const DESCANSO = { fuerza: 90, todo: 60, aire: 40 };

export function pesaPara(p, mov) {
  const l = [...p.pesas].sort((a, b) => a - b), fija = p.fijas?.[mov];
  if (l.includes(fija)) return fija;
  return { a: l.at(-1), b: l[Math.floor((l.length - 1) / 2)], c: l[0] }[MOV[mov].carga];
}
export function bloque(p, mov, semana, calor = false) {
  const w = semana % POR_NIVEL, d = MOV[mov];
  const f = (p.meta === 'fuerza' ? 0.8 : p.meta === 'aire' ? 1.25 : 1) * [1, 1, 1.2][w] * (p.ajuste || 1);
  let n = calor ? REPS[mov] : Math.max(1, Math.round(REPS[mov] * f));
  if (d.seg) n = Math.round(n / 5) * 5; else if (d.por === 2) n = Math.max(2, Math.round(n / 2) * 2);
  if (mov === 'getup') n = 1;
  return { mov, series: calor ? 1 : w ? 3 : 2, n, kg: pesaPara(p, mov), calor };
}
export function sesion(p, n) {
  const s = semanaDe(p, n), v = nivelDe(p, n);
  return [...CALOR[v].map((m) => bloque(p, m, s, true)), ...DIAS[v][diaDe(p, n)].map((m) => bloque(p, m, s))];
}
// Segundos que lleva una serie al ritmo de la figura.
export const durSerie = (b) => { const d = MOV[b.mov]; return d.seg ? b.n : b.n * d.k.reduce((t, q) => t + q.s, 0) / (d.por || 1); };
export function minutos(p, bloques) {
  let t = 0; for (const b of bloques) t += 20 + b.series * ((MOV[b.mov].lado ? 2 : 1) * (durSerie(b) + 3) + (MOV[b.mov].lado ? 12 : 0) + (b.calor ? 15 : DESCANSO[p.meta]));
  return Math.round(t / 60);
}
