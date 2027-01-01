import { MOV } from './movimientos.js';
import { PESAS, SEMANAS, POR_NIVEL, FACIL, DESCANSO, total, semanaDe, diaDe, nivelDe, pesaPara, bloque, sesion, minutos } from './plan.js';

/* ---------- Guardado: queda en el aparato ---------- */
const memoria = {};
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem('kb.' + k)) ?? d; } catch { return memoria[k] ?? d; } };
const anotar = (k, v) => { memoria[k] = v; try { localStorage.setItem('kb.' + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } self.NATIVA?.copiar(); };

const IDIOMAS = { en: 'English', es: 'Español', pt: 'Português', fr: 'Français', el: 'Ελληνικά', hi: 'हिन्दी' };
const V = new URL(import.meta.url).search;
const elegido = leer('idioma') || (navigator.languages || []).map((l) => l.slice(0, 2)).find((l) => Object.hasOwn(IDIOMAS, l)) || 'en';
const idioma = Object.hasOwn(IDIOMAS, elegido) ? elegido : 'en';
const T = (await import(`../textos/${idioma}.js${V}`)).default, ui = T.ui;
document.documentElement.lang = idioma;
const $ = (id) => document.getElementById(id);
const f = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const num = (n) => n.toLocaleString(idioma);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let plan = leer('plan', null), diario = leer('diario', []);
const guardarPlan = () => anotar('plan', plan);

/* ---------- Colores: los de las pesas de competición ---------- */
const OSC = '#17130f';
const COLOR = { // campo: el panel · pesa · fondo y piso de la escena
  6: ['#f6c3d6', OSC, '#f2a9c5', '#fbe3ec', '#fdf0f5'], 8: ['#f18fb5', OSC, '#ee6fa0', '#fad3e1', '#fde6ee'], 12: ['#1c4fae', '#fff', '#2260d2', '#c5d5f1', '#dbe6f8'],
  16: ['#f4bd14', OSC, '#f2b400', '#f8e0a0', '#fcedc4'], 20: ['#5b2d92', '#fff', '#7138b0', '#d8c8ea', '#e8def3'], 24: ['#176b3c', '#fff', '#1f8a4d', '#bfe0cb', '#d8eee0'],
  28: ['#ee7320', OSC, '#f0701a', '#fbd3b5', '#fde5d3'], 32: ['#b3261b', '#fff', '#cf2d20', '#f3c6c0', '#f9dedb'],
};
const colorDe = (kg) => COLOR[kg] || COLOR[kg - 2]; // las intermedias llevan el color de la anterior
let kgActual = null;
function pintar(kg) {
  if (kg === kgActual) return; kgActual = kg;
  const [campo, tinta, pesa, fondo, piso] = colorDe(kg), r = document.documentElement;
  r.dataset.campo = tinta === '#fff' ? 'oscuro' : 'claro'; r.style.setProperty('--campo', campo); r.style.setProperty('--escena', fondo);
  document.querySelector('meta[name=theme-color]').content = campo; self.NATIVA?.barra(tinta === '#fff');
  esce?.colores({ fondo, piso, pesa, ropa: { piel: '#c48a62', pelo: '#2a1a12', remera: '#1b1917', short: '#55535a' } });
  $('kilos').innerHTML = `<i style="background:${pesa}"></i>${kg} kg`;
}

/* ---------- Escena ---------- */
let esce = null, enPantalla = null, ladoIzq = false;
const quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const ICONO = { play: '<path d="M6 3.5v17l14-8.5z"/>', pausa: '<path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/>' };
const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONO[k]}</svg>`;
function alCambiar(t, paso) {
  if (!enPantalla) return;
  const k = esce.andando ? 'pausa' : 'play';
  if ($('bPlay').dataset.k !== k) { $('bPlay').dataset.k = k; $('bPlay').innerHTML = svg(k); $('bPlay').setAttribute('aria-label', ui[k]); }
  if (document.activeElement !== $('barra') || esce.andando) $('barra').value = t / esce.mov.dur;
  const txt = T.mov[enPantalla].p[paso];
  if ($('tecPaso').dataset.t !== txt) { $('tecPaso').dataset.t = txt; $('tecPaso').textContent = txt; for (const li of document.querySelectorAll('[data-paso]')) li.toggleAttribute('data-aca', +li.dataset.paso === paso); }
}
function mostrar(mov, izq = false, andar = !quieto()) {
  const igual = enPantalla === mov && ladoIzq === izq; enPantalla = mov; ladoIzq = izq;
  $('tecNombre').textContent = T.mov[mov].n; $('tecPaso').dataset.t = '';
  $('lienzo').setAttribute('aria-label', f(ui.lienzo, { m: T.mov[mov].n }));
  if (!esce) { $('tecPaso').textContent = T.mov[mov].p[0]; return; }
  if (!igual) esce.cargar(mov, MOV[mov], izq);
  esce.tocar(andar);
}
const VEL = [1, 0.5, 0.25];
function armarMandos() {
  $('botones').innerHTML = `<button class="play" id="bPlay"></button><input type="range" id="barra" min="0" max="1" step="0.002" value="0" aria-label="${ui.recorrido}"><button class="vel" id="bVel"></button>`;
  const vel = () => { const v = esce?.velocidad ?? 1; $('bVel').textContent = { 1: '1×', 0.5: '½×', 0.25: '¼×' }[v]; $('bVel').setAttribute('aria-label', `${ui.velocidad}: ${$('bVel').textContent}`); };
  $('camara').innerHTML = ['frente', 'lado', 'atras', 'arriba'].map((k) => `<button data-vista="${k}">${k === 'lado' ? ui.lado2 : ui[k]}</button>`).join('') + `<button data-zoom="0.85" aria-label="${ui.acercar}">+</button><button data-zoom="1.18" aria-label="${ui.alejar}">−</button>`;
  $('bPlay').onclick = () => (ses?.fase === 'serie' ? pausar() : esce?.tocar(!esce.andando));
  $('barra').oninput = (e) => { if (esce?.mov) { esce.tocar(false); esce.ir(Math.min(0.999, +e.target.value) * esce.mov.dur); } };
  $('bVel').onclick = () => { if (esce) { esce.velocidad = VEL[(VEL.indexOf(esce.velocidad) + 1) % 3]; vel(); } }; vel();
  $('camara').onclick = (e) => { const b = e.target.closest('button'); if (b && esce) b.dataset.vista ? esce.vista(b.dataset.vista) : esce.zoom(+b.dataset.zoom); };
  $('lienzo').onkeydown = (e) => {
    const g = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key];
    if (g) { e.preventDefault(); esce?.girar(...g); } if (e.key === ' ') { e.preventDefault(); if (!ses || ses.fase === 'lista') esce?.tocar(!esce.andando); }
  };
}

/* ---------- Pantallas ---------- */
const cant = (b) => MOV[b.mov].seg ? f(ui.seg, { n: b.n }) : f(ui.reps, { n: b.n });
const detalle = (b) => `${b.series > 1 ? b.series + ' × ' : ''}${cant(b)}${MOV[b.mov].lado ? ' ' + ui.porLado : ''}`;
const mus = (m) => MOV[m].mus.map((k) => ui.mus[k]).join(', ');
const titulo = (n) => f(ui.semanaDia, { s: semanaDe(plan, n) + 1, d: diaDe(plan, n) + 1 });
const hechas = () => new Set(diario.map((d) => d.n).filter((n) => n != null));
const siguiente = () => { const h = hechas(); let n = plan.desde * plan.dias; while (n < total(plan) && h.has(n)) n++; return Math.min(n, total(plan) - 1); };
const chip = (grupo, v, t, on, extra = '') => `<button type="button" class="chip" data-g="${grupo}" data-v="${v}" aria-pressed="${on}"${extra}>${t}</button>`;
const punto = (kg) => `<i style="background:${colorDe(kg)[2]}"></i>${kg} kg`;

let resp = null;
function vInicio() {
  resp ||= plan ? { ...plan, pesas: [...plan.pesas], nivel: null } : { nivel: 0, dias: 3, meta: 'todo', pesas: [8] };
  const nuevo = !plan;
  return `<h1>${nuevo ? ui.hola : ui.ajustes}</h1>${nuevo ? `<p class="lead">${ui.holaTxt}</p>` : ''}
  <h2>${ui.qPesas}</h2><p class="baj">${ui.qPesasTxt}</p><div class="chips">${PESAS.map((k) => chip('pesas', k, punto(k), resp.pesas.includes(k))).join('')}</div>
  <h2>${ui.qNivel}</h2><div class="chips alto">${ui.niveles0.map((t, i) => chip('nivel', i, t, resp.nivel === i)).join('')}</div>${nuevo ? '' : `<p class="baj">${ui.qNivelTxt}</p>`}
  <h2>${ui.qMeta}</h2><div class="chips">${['fuerza', 'todo', 'aire'].map((k) => chip('meta', k, ui.metas[k], resp.meta === k)).join('')}</div>
  <h2>${ui.qDias}</h2><div class="chips">${[2, 3, 4].map((k) => chip('dias', k, k, resp.dias === k)).join('')}</div>
  <p class="aviso">${ui.cuidado}</p><p><button class="boton" id="guardar">${nuevo ? ui.armar : ui.guardar}</button></p><p class="baj"><a href="privacidad.html#${idioma}">${ui.privacidad}</a></p>`;
}
function elegirResp(b) {
  const { g, v } = b.dataset;
  if (g === 'pesas') { const k = +v, i = resp.pesas.indexOf(k); if (i < 0) resp.pesas.push(k); else if (resp.pesas.length > 1) resp.pesas.splice(i, 1); pintar(Math.max(...resp.pesas)); } else resp[g] = g === 'meta' ? v : +v;
  for (const c of document.querySelectorAll(`[data-g=${g}]`)) c.setAttribute('aria-pressed', g === 'pesas' ? resp.pesas.includes(+c.dataset.v) : String(resp[g]) === c.dataset.v);
}
function guardarResp() {
  const { nivel, ...r } = resp, cambiaDias = plan && plan.dias !== r.dias;
  const sem = plan ? semanaDe(plan, siguiente()) : 0;
  if (cambiaDias) diario = diario.map((d) => ({ ...d, n: null })); // la numeración cambia: lo hecho queda en el diario
  plan = { ajuste: 1, fijas: {}, ...r, desde: nivel != null ? nivel * POR_NIVEL : cambiaDias ? sem : plan?.desde ?? 0 };
  if (nivel != null || cambiaDias) plan.desde = Math.min(plan.desde, SEMANAS - 1);
  anotar('diario', diario); guardarPlan(); resp = null; location.hash = 'today'; if (ruta() === 'today') pintarVista();
}
function vHoy(n = siguiente()) {
  const bl = sesion(plan, n), fin = hechas().size && hechas().has(n);
  const fila = (b) => `<li><a href="#move-${b.mov}"><span>${T.mov[b.mov].n}<em>${detalle(b)}</em></span><small class="kg">${punto(b.kg)}</small></a></li>`;
  return `<p class="donde">${ui.nivel} ${nivelDe(plan, n) + 1}: ${ui.niveles[nivelDe(plan, n)]}</p><h1>${titulo(n)}</h1>
  <p class="lead">${f(ui.resumen, { m: minutos(plan, bl), e: bl.length })}</p>
  <div class="acciones"><button class="boton grande" id="empezar" data-n="${n}">${fin ? ui.repetir : ui.empezar}</button></div>
  <h2>${ui.calor}</h2><ul class="lista">${bl.filter((b) => b.calor).map(fila).join('')}</ul>
  <h2>${ui.trabajo}</h2><ul class="lista">${bl.filter((b) => !b.calor).map(fila).join('')}</ul><p class="baj" style="margin-top:14px">${f(ui.descansoTxt, { s: DESCANSO[plan.meta] })}</p>`;
}
function vCamino() {
  const h = hechas(), ya = siguiente();
  return `<h1>${ui.camino}</h1><p class="lead">${ui.caminoTxt}</p>` + ui.niveles.map((t, v) => {
    const movs = Object.keys(MOV).filter((m) => MOV[m].nivel === v + 1);
    return `<section class="tramo"><h2><b>${v + 1}</b>${t}</h2><p class="baj">${movs.map((m) => `<a href="#move-${m}">${T.mov[m].n}</a>`).join(', ')}</p>
    ${Array.from({ length: POR_NIVEL }, (_, i) => v * POR_NIVEL + i).map((s) => `<div class="sem"><span>${f(ui.semana, { s: s + 1 })}</span>${Array.from({ length: plan.dias }, (_, d) => { const n = s * plan.dias + d; return `<a href="#day-${n + 1}" class="dia${h.has(n) ? ' hecho' : ''}${n === ya ? ' aca' : ''}" aria-label="${titulo(n)}${h.has(n) ? ', ' + ui.hecho : ''}">${h.has(n) ? '✓' : d + 1}</a>`; }).join('')}</div>`).join('')}</section>`;
  }).join('');
}
const vMovs = () => `<h1>${ui.movs}</h1><p class="lead">${ui.movsTxt}</p>` + ui.niveles.map((t, v) => `<h2>${ui.nivel} ${v + 1}: ${t}</h2><ul class="lista">${Object.keys(MOV).filter((m) => MOV[m].nivel === v + 1).map((m) => `<li><a href="#move-${m}"><span>${T.mov[m].n}</span><small>${mus(m)}</small></a></li>`).join('')}</ul>`).join('');
function vMov(m) {
  const t = T.mov[m], kg = pesaPara(plan, m), sale = Object.keys(FACIL).filter((k) => FACIL[k] === m);
  return `<a class="volver" href="#moves">← ${ui.movs}</a><h1>${t.n}</h1><p class="donde">${mus(m)}</p>
  <ol class="pasos">${t.p.map((p, i) => `<li data-paso="${i}"><button>${p}</button></li>`).join('')}</ol>
  <p class="ojo"><b>${ui.ojo}</b> ${t.e}</p>
  ${MOV[m].lado ? `<h2>${ui.lado}</h2><div class="chips">${chip('lado', 'r', ui.der, !ladoIzq)}${chip('lado', 'l', ui.izq, ladoIzq)}</div>` : ''}
  <h2>${ui.tuPesa}</h2><div class="chips">${[...plan.pesas].sort((a, b) => a - b).map((k) => chip('kg', k, punto(k), k === kg)).join('')}</div>
  ${FACIL[m] || sale.length ? `<h2>${ui.relacion}</h2><ul class="lista">${FACIL[m] ? `<li><a href="#move-${FACIL[m]}"><span>${T.mov[FACIL[m]].n}</span><small>${ui.masFacil}</small></a></li>` : ''}${sale.map((k) => `<li><a href="#move-${k}"><span>${T.mov[k].n}</span><small>${ui.masDificil}</small></a></li>`).join('')}</ul>` : ''}`;
}
const dia = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function vDiario() {
  const kg = diario.reduce((t, d) => t + d.kg, 0), min = diario.reduce((t, d) => t + d.min, 0), hoy = new Date(), con = new Set(diario.map((d) => d.f));
  const lunes = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - ((hoy.getDay() + 6) % 7) - 28);
  const cal = Array.from({ length: 35 }, (_, i) => { const d = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i), k = dia(d); return `<span class="${con.has(k) ? 'si' : ''}${k === dia(hoy) ? ' hoy' : ''}${d > hoy ? ' luego' : ''}" title="${d.toLocaleDateString(idioma)}">${d.getDate()}</span>`; }).join('');
  return `<h1>${ui.diario}</h1><div class="cifras"><p><b>${num(diario.length)}</b>${ui.sesiones}</p><p><b>${num(Math.round(kg))}</b>${ui.kgMov}</p><p><b>${num(min)}</b>${ui.minutos}</p></div>
  <h2>${ui.cinco}</h2><div class="cal">${cal}</div>
  ${diario.length ? `<h2>${ui.ultimas}</h2><ul class="lista">${diario.map((d, i) => [d, i]).reverse().slice(0, 30).map(([d, i]) => `<li class="reg"><span>${d.t ? esc(f(ui.semanaDia, d.t)) : ''}<em>${new Date(d.f + 'T12:00').toLocaleDateString(idioma, { weekday: 'long', day: 'numeric', month: 'long' })}</em></span><small>${num(Math.round(d.kg))} kg, ${d.min} min</small><button data-borrar="${i}" aria-label="${ui.borrar}">×</button></li>`).join('')}</ul>` : `<p class="baj" style="margin-top:22px">${ui.vacio}</p>`}
  <p style="margin-top:34px"><a class="boton linea" href="#setup">${ui.ajustes}</a></p><p class="baj"><a href="privacidad.html#${idioma}">${ui.privacidad}</a></p>`;
}

/* ---------- Sesión: la figura marca el ritmo y cuenta ---------- */
let ses = null, reloj = 0, audio = null, vela = null;
function pip(hz = 660, ms = 120, vol = 0.25) {
  if (leer('mudo', false) || !audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.frequency.value = hz; o.type = 'triangle'; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + ms / 1000);
}
const pantallaViva = async (si) => { if (self.NATIVA) return self.NATIVA.pantalla(si); try { if (si) vela ||= await navigator.wakeLock.request('screen'); else { await vela?.release(); vela = null; } } catch { vela = null; } };
function empezar(n) {
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* sin sonido */ }
  ses = { n, bl: sesion(plan, n), i: 0, s: 0, lado: 0, fase: 'lista', kg: 0, t0: Date.now(), series: 0 };
  pantallaViva(true); if (ruta() === 'session') pintarVista(); else location.hash = 'session';
}
const B = () => ses.bl[ses.i], dosLados = () => !!MOV[B().mov].lado;
function fase(x) {
  clearInterval(reloj); ses.fase = x; ses.pausa = false; const b = B();
  if (esce) esce.velocidad = 1; armarVel();
  if (x === 'lista') mostrar(b.mov, false);
  if (x === 'cuenta') {
    mostrar(b.mov, dosLados() && ses.lado === 1, false); esce?.ir(0); ses.q = 3; pip();
    reloj = setInterval(() => { if (--ses.q > 0) { pip(); cifra(); } else { pip(990, 260); fase('serie'); } }, 1000);
  }
  if (x === 'serie') {
    ses.c = 0; if (esce) { esce.ir(0); esce.tocar(true); }
    const d = MOV[b.mov];
    if (d.seg) { ses.hasta = Date.now() + b.n * 1000; contarSeg(); } else if (!esce) reloj = setInterval(() => repetir(1), d.k.reduce((t, q) => t + q.s, 0) * 1000 / (d.por || 1));
  }
  if (x === 'descanso') {
    const otroLado = dosLados() && ses.lado === 1; mostrar(b.mov, otroLado);
    ses.hasta = Date.now() + (otroLado ? 12 : b.calor ? 15 : DESCANSO[plan.meta]) * 1000; let ult = null;
    reloj = setInterval(() => { const r = Math.ceil((ses.hasta - Date.now()) / 1000); if (r !== ult) { ult = r; if (r <= 3 && r > 0) pip(); cifra(); } if (r <= 0) { pip(990, 260); fase('serie'); } }, 200);
  }
  if (x === 'fin') { esce?.tocar(false); pantallaViva(false); cerrarSesion(); }
  pintarVista();
}
function contarSeg() { let ult = null; clearInterval(reloj); reloj = setInterval(() => { const r = Math.ceil((ses.hasta - Date.now()) / 1000); if (r !== ult) { ult = r; cifra(); if (r <= 3 && r > 0) pip(); } if (r <= 0) finSerie(); }, 200); }
function repetir(k) {
  if (!ses || ses.fase !== 'serie' || ses.pausa || MOV[B().mov].seg) return;
  ses.c += k; cifra(); if (ses.c >= B().n) finSerie(); else pip(ses.c >= B().n - 2 ? 780 : 520, 80, 0.18);
}
function finSerie(entera = true) {
  const b = B(), seg = MOV[b.mov].seg; pip(440, 380);
  if (!seg) ses.kg += b.kg * (entera ? b.n : ses.c); ses.series++;
  if (dosLados() && ses.lado === 0) { ses.lado = 1; return fase('descanso'); }
  ses.lado = 0; if (++ses.s < b.series) return fase('descanso');
  saltar();
}
function saltar() { ses.s = 0; ses.lado = 0; if (++ses.i < ses.bl.length) fase('lista'); else { ses.i = ses.bl.length - 1; if (ses.series) fase('fin'); else salir(); } }
function cerrarSesion() {
  const reg = { f: dia(new Date()), n: ses.n, t: { s: semanaDe(plan, ses.n) + 1, d: diaDe(plan, ses.n) + 1 }, kg: ses.kg, min: Math.max(1, Math.round((Date.now() - ses.t0) / 60000)), series: ses.series };
  diario.push(reg); ses.reg = reg; anotar('diario', diario);
}
function salir() { clearInterval(reloj); ses = null; pantallaViva(false); esce?.tocar(false); location.hash = 'today'; }
function pausar() {
  ses.pausa = !ses.pausa; const seg = MOV[B().mov].seg;
  if (ses.pausa) { ses.resta = ses.hasta - Date.now(); if (seg) clearInterval(reloj); } else if (seg) { ses.hasta = Date.now() + ses.resta; contarSeg(); }
  esce?.tocar(!ses.pausa); pintarVista();
}
function cifra() {
  const e = $('cifra'); if (!e || !ses) return; const b = B(), resta = () => Math.max(0, Math.ceil(((ses.pausa ? Date.now() + ses.resta : ses.hasta) - Date.now()) / 1000));
  e.textContent = ses.fase === 'cuenta' ? ses.q : ses.fase === 'descanso' ? resta() : MOV[b.mov].seg ? resta() : ses.c;
  const p = $('avance'); if (p) p.style.width = (ses.fase === 'serie' ? 100 * (MOV[b.mov].seg ? 1 - resta() / b.n : ses.c / b.n) : 0) + '%';
}
function vSesion() {
  if (ses.fase === 'fin') {
    const r = ses.reg;
    return `<h1>${ui.terminaste}</h1><div class="cifras"><p><b>${num(r.series)}</b>${ui.seriesH}</p><p><b>${num(Math.round(r.kg))}</b>${ui.kgMov}</p><p><b>${num(r.min)}</b>${ui.minutos}</p></div>
    <h2>${ui.comoFue}</h2><p class="baj">${ui.comoFueTxt}</p><div class="chips alto">${['facil', 'bien', 'duro'].map((k) => `<button class="chip" data-fue="${k}">${ui.fue[k]}</button>`).join('')}</div>`;
  }
  const b = B(), t = T.mov[b.mov], lado = dosLados() ? (ses.lado ? ui.izq : ui.der) : '', tira = `<div class="tira" aria-label="${f(ui.ejN, { a: ses.i + 1, b: ses.bl.length })}">${ses.bl.map((_, i) => `<i class="${i < ses.i ? 'ya' : i === ses.i ? 'aca' : ''}"></i>`).join('')}</div>`;
  const arriba = `<div class="barraS"><button class="volver" id="bSalir">${ui.salir}</button><button class="volver" id="bMudo" aria-pressed="${leer('mudo', false)}">${leer('mudo', false) ? ui.sinSonido : ui.conSonido}</button></div>${tira}`;
  if (ses.fase === 'lista') return `${arriba}<p class="donde">${b.calor ? ui.calor : f(ui.ejN, { a: ses.i + 1, b: ses.bl.length })}</p><h1>${t.n}</h1><p class="lead">${detalle(b)}</p>
    <div class="chips" style="margin-top:16px">${[...plan.pesas].sort((a, c) => a - c).map((k) => chip('kgs', k, punto(k), k === b.kg)).join('')}</div>
    <div class="acciones"><button class="boton grande" id="bVa">${ui.va}</button></div>
    <ol class="pasos">${t.p.map((p, i) => `<li data-paso="${i}"><button>${p}</button></li>`).join('')}</ol><p class="ojo"><b>${ui.ojo}</b> ${t.e}</p>
    <div class="acciones">${FACIL[b.mov] ? `<button class="boton linea" id="bFacil">${f(ui.cambiar, { m: T.mov[FACIL[b.mov]].n })}</button>` : ''}<button class="boton linea" id="bSalta">${ui.saltar}</button></div>`;
  const serie = b.series > 1 ? f(ui.serieN, { a: ses.s + 1, b: b.series }) : '', sub = [serie, lado].filter(Boolean).join(', ');
  const que = ses.fase === 'descanso' ? (ses.lado ? ui.cambiaLado : ui.descansa) : ses.fase === 'cuenta' ? ui.listo : MOV[b.mov].seg ? ui.segundos : f(ui.de, { n: b.n });
  return `${arriba}<h1 class="chico">${t.n}</h1><p class="donde">${sub || '&nbsp;'}</p>
    <div class="contador ${ses.fase}"><b id="cifra" role="timer"></b><span>${que}</span></div><div class="avance"><i id="avance"></i></div>
    <div class="acciones centro">${ses.fase === 'serie' ? `<button class="boton linea" id="bPausa">${ses.pausa ? ui.seguir : ui.pausa}</button><button class="boton" id="bHecha">${ui.serieHecha}</button>` : ses.fase === 'descanso' ? `<button class="boton linea" id="bMas">+15 s</button><button class="boton" id="bYa">${ui.yaVoy}</button>` : ''}</div>
    ${ses.fase === 'descanso' ? `<p class="ojo"><b>${ui.ojo}</b> ${t.e}</p>` : ''}`;
}
const armarVel = () => { const b = $('bVel'); if (b) b.textContent = '1×'; };

/* ---------- Rutas ---------- */
const ruta = () => location.hash.slice(1) || 'today';
function pintarVista() {
  let r = ruta();
  if (ses && r !== 'session' && ses.fase !== 'fin') { clearInterval(reloj); ses.fase = 'lista'; } // volvió a mirar algo: la sesión espera en el ejercicio
  if (ses && r !== 'session' && ses.fase === 'fin') ses = null;
  if (!ses) pantallaViva(false);
  if (!plan && r !== 'setup') r = 'setup'; if (r === 'session' && !ses) r = 'today';
  const m = r.startsWith('move-') && MOV[r.slice(5)] ? r.slice(5) : null, d = /^day-(\d+)$/.exec(r)?.[1];
  const nd = d && plan ? Math.min(total(plan), Math.max(1, +d)) - 1 : null;
  document.body.classList.toggle('sesion', r === 'session'); document.body.classList.toggle('nuevo', !plan);
  document.body.classList.toggle('contando', r === 'session' && ['cuenta', 'serie'].includes(ses.fase));
  let html, demo, kg;
  if (r === 'setup') { html = vInicio(); demo = 'swing'; kg = Math.max(...resp.pesas); }
  else if (r === 'session') { html = vSesion(); kg = B().kg; }
  else if (m) { if (enPantalla !== m) ladoIzq = false; demo = m; kg = pesaPara(plan, m); html = vMov(m); }
  else if (r === 'path') html = vCamino(); else if (r === 'moves') html = vMovs(); else if (r === 'log') html = vDiario();
  else { const n = nd ?? siguiente(); html = vHoy(n); demo = sesion(plan, n).find((b) => !b.calor).mov; kg = pesaPara(plan, demo); }
  if (r !== 'session' && ses && ses.fase === 'lista') html = `<p class="sigue"><a class="boton" href="#session">${ui.volverSesion}</a></p>` + html;
  $('contenido').innerHTML = html; pintar(kg ?? kgActual ?? Math.max(...plan.pesas));
  if (demo) mostrar(demo, m ? ladoIzq : false); else if (r === 'session') { if (ses.fase === 'lista' && enPantalla !== B().mov) mostrar(B().mov); cifra(); } else if (!enPantalla) mostrar('swing');
  const tab = m ? 'moves' : d ? 'path' : r; for (const a of document.querySelectorAll('nav a')) a.hash === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (esce?.mov) { $('tecPaso').dataset.t = ''; alCambiar(esce.tiempo, esce.mov.paso(esce.tiempo)); }
  const clave = r === 'session' ? `s${ses.i}${ses.fase === 'lista'}` : r; if (clave !== pintarVista.ant) { pintarVista.ant = clave; scrollTo(0, 0); }
}
$('contenido').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return; const id = b.id, D = b.dataset;
  if (id === 'guardar') return guardarResp(); if (id === 'empezar') return empezar(+D.n);
  if (id === 'bVa') return fase('cuenta'); if (id === 'bSalir') return salirPreguntando(b); if (id === 'bSalta') return saltar(); if (id === 'bHecha') return finSerie(false); if (id === 'bYa') return fase('cuenta'); if (id === 'bPausa') return pausar();
  if (id === 'bMas') { ses.hasta += 15000; return cifra(); }
  if (id === 'bMudo') { anotar('mudo', !leer('mudo', false)); b.textContent = leer('mudo', false) ? ui.sinSonido : ui.conSonido; return b.setAttribute('aria-pressed', leer('mudo', false)); }
  if (id === 'bFacil') { const a = B(); ses.bl[ses.i] = { ...bloque(plan, FACIL[a.mov], semanaDe(plan, ses.n), a.calor), series: a.series }; return fase('lista'); }
  if (D.fue) { plan.ajuste = Math.min(1.5, Math.max(0.7, (plan.ajuste || 1) * { facil: 1.1, bien: 1, duro: 0.9 }[D.fue])); guardarPlan(); ses = null; location.hash = 'log'; return; }
  if (D.borrar != null) { if (!b.classList.contains('seguro')) { b.classList.add('seguro'); b.textContent = ui.borrar; return; } diario.splice(+D.borrar, 1); anotar('diario', diario); return pintarVista(); }
  if (D.g === 'lado') { mostrar(enPantalla, D.v === 'l'); return marcar('lado', D.v); }
  if (D.g === 'kg') { (plan.fijas ||= {})[enPantalla] = +D.v; guardarPlan(); pintar(+D.v); return marcar('kg', D.v); }
  if (D.g === 'kgs') { B().kg = +D.v; (plan.fijas ||= {})[B().mov] = +D.v; guardarPlan(); pintar(+D.v); return marcar('kgs', D.v); }
  if (D.g) return elegirResp(b);
  const li = b.closest('[data-paso]'); if (li && esce?.mov) { esce.tocar(false); esce.ir(esce.mov.inicioPaso(+li.dataset.paso) + 0.001); scrollTo({ top: 0, behavior: 'smooth' }); }
};
const marcar = (g, v) => document.querySelectorAll(`[data-g=${g}]`).forEach((c) => c.setAttribute('aria-pressed', c.dataset.v === v));
function salirPreguntando(b) { // dos toques para no perder la sesión sin querer; si hubo series, quedan guardadas
  if (!b.classList.contains('seguro')) { b.classList.add('seguro'); b.textContent = ses.series ? ui.salirGuardar : ui.salirSeguro; return; }
  if (ses.series) { clearInterval(reloj); fase('fin'); } else salir();
}

/* ---------- Arranque ---------- */
document.title = T.titulo; $('marca').textContent = T.marca;
$('tabs').innerHTML = [['today', ui.hoy], ['path', ui.camino], ['moves', ui.movs], ['log', ui.diario]].map(([h, t]) => `<a href="#${h}">${t}</a>`).join('');
$('idioma').innerHTML = Object.entries(IDIOMAS).map(([k, t]) => `<option value="${k}"${k === idioma ? ' selected' : ''}>${t}</option>`).join('');
$('idioma').setAttribute('aria-label', ui.idioma); $('idioma').onchange = (e) => { anotar('idioma', e.target.value); location.reload(); };
armarMandos();
try { const { Escenario } = await import(`./escena.js${V}`); esce = window.bell = new Escenario($('lienzo'), { alCambiar, alRepetir: repetir }); } catch (e) { console.error(e); $('sin3d').textContent = ui.sin3d; $('sin3d').hidden = false; }
addEventListener('hashchange', pintarVista);
document.addEventListener('visibilitychange', () => { if (!document.hidden && ses) { vela = null; pantallaViva(true); } });
pintarVista();
