// Saca las capturas de las tiendas de la app real, en los seis idiomas y los tres tamaños que piden.
// Necesita Playwright:  npx -p playwright node store/make-screenshots.cjs [es en ...] [iphone ipad android]
const { chromium } = require('playwright');
const { mkdirSync, readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { extname, join } = require('node:path');

const WEB = join(__dirname, '../apps/web');
const MEDIDAS = { iphone: [440, 956, 3], ipad: [1032, 1376, 2], android: [400, 800, 2.7] }; // 1320 × 2868, 2064 × 2752, 1080 × 2160
const pedido = process.argv.slice(2), solo = (todo) => { const x = todo.filter((k) => pedido.includes(k)); return x.length ? x : todo; };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer((q, r) => {
  try { const p = join(WEB, q.url.split('?')[0]), b = readFileSync(p); r.writeHead(200, { 'content-type': TIPOS[extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); }
});

// Una persona de ejemplo en la semana 6, con cinco pesas: cada pantalla sale con el color de la que usa.
const HOY = new Date(), dia = (n) => { const d = new Date(HOY - n * 864e5); return d.toISOString().slice(0, 10); };
const PLAN = { ajuste: 1, fijas: { swing: 24, snatch: 20, windmill: 12, getup: 16, halo: 12, deadlift: 28 }, pesas: [12, 16, 20, 24, 28], dias: 3, meta: 'todo', desde: 0 };
const DIARIO = Array.from({ length: 15 }, (_, n) => ({ f: dia(33 - n * 2.3 | 0), n, t: { s: (n / 3 | 0) + 1, d: n % 3 + 1 }, kg: 1180 + n * 96 + (n % 3) * 210, min: 18 + (n * 7) % 9, series: 14 }));

// [archivo, página, paso que muestra la figura, cuánto más allá del comienzo de ese paso, página previa que deja figura y color]
const ESCENAS = [
  ['1-sesion', 'session', 2, 0.3],
  ['2-movimiento', 'move-snatch', 2, 0.35],
  ['3-hoy', 'today', 2, 0.3],
  ['4-camino', 'path', 2, 0.2, 'move-getup'],
  ['5-molino', 'move-windmill', 2, 0.1],
  ['6-diario', 'log', 0, 0.1, 'move-deadlift'],
];

async function sacar(browser, medida, idioma) {
  const [width, height, deviceScaleFactor] = MEDIDAS[medida];
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, reducedMotion: 'reduce' }), page = await ctx.newPage();
  await ctx.addInitScript(([l, p, d]) => { for (const [k, v] of Object.entries({ idioma: l, plan: p, diario: d, mudo: true })) localStorage.setItem('kb.' + k, JSON.stringify(v)); }, [idioma, PLAN, DIARIO]);
  const dir = join(__dirname, 'screenshots', idioma, medida); mkdirSync(dir, { recursive: true });
  await page.goto(`http://localhost:${server.address().port}/index.html#today`);
  await page.waitForFunction(() => window.bell?.mov, null, { timeout: 60000 });
  for (const [archivo, ancla, paso, mas, antes] of ESCENAS) {
    if (ancla === 'session') { // salta el calentamiento, arranca los swings y los deja en la séptima repetición
      for (const b of ['#empezar', '#bSalta', '#bSalta', '#bVa']) await page.click(b);
      await page.waitForSelector('#bHecha', { timeout: 30000 });
      await page.evaluate(() => { bell.tocar(false); bell.alRepetir(7 - document.getElementById('cifra').textContent); });
    } else { if (antes) { await page.evaluate((h) => { location.hash = h; }, antes); await page.waitForTimeout(300); } await page.evaluate((h) => { location.hash = h; }, ancla); await page.waitForTimeout(500); }
    await page.evaluate(([p, m]) => { bell.tocar(false); if (p != null) bell.ir(bell.mov.inicioPaso(p) + m); document.activeElement?.blur(); scrollTo(0, 0); }, [paso, mas]);
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(600);
    await page.screenshot({ path: join(dir, `${archivo}.jpg`), type: 'jpeg', quality: 88, timeout: 60000 });
    if (ancla === 'session') { await page.reload(); await page.waitForFunction(() => window.bell?.mov, null, { timeout: 60000 }); }
  }
  await ctx.close();
}

server.listen(0, async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const m of solo(Object.keys(MEDIDAS))) for (const l of solo(['en', 'es', 'pt', 'fr', 'el', 'hi'])) await sacar(browser, m, l);
  await browser.close(); server.close();
});
