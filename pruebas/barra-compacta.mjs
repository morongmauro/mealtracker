// La vista compacta con la barra de vidrio: los mismos tres botones de siempre
// (Entreno, Comida con Chat | Recetas, y Más), y el encabezado de Entreno con el
// aro de la vista completa.   node pruebas/barra-compacta.mjs
import { createRequire } from 'module';
import path from 'node:path';
import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.compacta-nueva', F = process.env.FOTOS_DIR;
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
if (!process.env.SINB) await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 5327, strictPort: true } });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const abre = async (ancho, antes) => {
  const ctx = await b.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  if (antes) await ctx.addInitScript(antes);
  const p = await ctx.newPage(); p.err = []; p.on('pageerror', e => p.err.push(e.message));
  await p.goto('http://localhost:5327/?muestra=1'); await p.locator('[data-barra-v2] button').first().waitFor({ state: 'attached', timeout: 25000 });
  await p.evaluate(() => { localStorage.setItem('mt:vistaApp', JSON.stringify({ modo: 'compacta', desde: new Date().toISOString(), por: 'cliente' })); window.dispatchEvent(new Event('storage')); });
  await p.locator('[data-barra-compacta] [data-compacta-boton]').first().waitFor({ state: 'attached', timeout: 15000 }); await p.waitForTimeout(2600);
  return p;
};
const calma = (p) => p.waitForFunction(() => !window.__barra || (window.__barra() || {}).quieta, null, { timeout: 8000 }).catch(() => {});
const ver = async (p) => { await calma(p); return p.evaluate(() => { const n = document.querySelector('[data-barra-gota] nav').getBoundingClientRect(), a = [...document.querySelectorAll('[data-barra-gota] [data-activo="1"]')].find(x => x.hasAttribute('aria-current')) || document.querySelector('[data-barra-gota] [data-activo="1"]'), r = a.getBoundingClientRect(), g = window.__barra(); return { op: a.getAttribute('aria-label'), dif: Math.abs(g.x - (r.left - n.left + r.width / 2)), botones: [...document.querySelectorAll('[data-compacta-boton]')].map(x => x.dataset.compactaBoton).join(), dentro: [...document.querySelectorAll('[data-barra-gota] nav button')].every(e => { const q = e.getBoundingClientRect(); return q.width >= 28 && q.left >= n.left - 1 && q.right <= n.right + 1; }), ancho: document.documentElement.scrollWidth }; }); };
const B = (p, k) => p.locator(`[data-compacta-boton="${k}"]`).first();

await Promise.all([
  ...[390, 320].map(async (ancho) => {
    const p = await abre(ancho), t = ancho + ' · ', foto = (n) => (F ? p.screenshot({ path: path.join(F, `compacta-${ancho}-${n}.png`) }) : null);
    const toca = async (l, ms = 1500) => { await l.tap(); await p.waitForTimeout(ms); return ver(p); };
    let x = await toca(B(p, 'comida')); await foto('chat');
    ok(t + 'los tres botones de siempre, en el mismo orden', x.botones === 'entreno,comida,mas' && x.dentro && x.ancho <= ancho, JSON.stringify(x));
    ok(t + 'Comida abre en el chat y la gota queda en «Chat»', x.op === 'Chat' && x.dif < 1.5, JSON.stringify(x));
    x = await toca(p.locator('[data-comida-sub="recetas"]')); ok(t + '«Recetas» a un toque', x.op === 'Recetas' && x.dif < 1.5, JSON.stringify(x));
    x = await toca(B(p, 'entreno'), 2000); await foto('entreno');
    const cab = p.locator('[data-cabeza-compacta]').first();
    ok(t + 'Entreno: título, aro con su cifra y Hoy | Calendario', x.op === 'Entrenamiento' && x.dif < 1.5 && await cab.locator('[data-aro-centro]').isVisible() && await cab.locator('[data-compacta-opcion]').count() === 2, JSON.stringify(x));
    await cab.locator('[data-compacta-opcion="mes"]').tap(); await p.waitForTimeout(1500); await foto('calendario');
    ok(t + '«Calendario» abre el mes', await p.locator('[data-compacta-opcion="mes"]').first().getAttribute('aria-selected') === 'true');
    x = await toca(B(p, 'mas')); await foto('mas'); ok(t + '«Más» abre sus secciones', x.op === 'Más' && await p.locator('[data-hoja-mas]').isVisible(), JSON.stringify(x));
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    if (await p.locator('[data-hoja-mas]').isVisible().catch(() => false)) await p.locator('[aria-label="Cerrar"]:visible').last().tap();
    await p.waitForTimeout(1200); x = await ver(p);
    ok(t + 'al cerrar «Más» la barra vuelve a donde estabas', x.op === 'Entrenamiento' && x.dif < 1.5, JSON.stringify(x));
    await toca(B(p, 'mas')); await p.locator('[data-mas="dash"]').tap(); await p.waitForTimeout(1800); x = await ver(p); await foto('dash');
    ok(t + 'Más → Tu progreso abre el Dash y marca «Más»', x.op === 'Más' && x.dif < 1.5 && !(await p.locator('[data-hoja-mas]').isVisible().catch(() => false)), JSON.stringify(x));
    ok(t + 'sin errores', !p.err.length, p.err.join(' | '));
  }),
  (async () => {
    const p = await abre(390, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...x) { return /webgl/.test(t) ? null : g.call(this, t, ...x); }; });
    await B(p, 'comida').tap(); await p.waitForTimeout(1200);
    ok('sin vidrio en el teléfono: sale la barra anterior, con sus tres botones', await p.locator('[data-barra-gota]').count() === 0 && await p.locator('[data-barra-compacta] [data-compacta-boton]').count() === 3 && await p.locator('[data-comida-sub="chat"][data-activo="1"]').isVisible());
  })(),
]);
await b.close(); srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
