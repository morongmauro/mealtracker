// La barra de respaldo (teléfonos que no pueden dibujar el vidrio, ver
// BarraGota.jsx). El lente de la barra de abajo: queda siempre sobre la opción abierta, no tapa
// los nombres de al lado y nada cambia de lugar ni de alto.
//   node pruebas/barra-lente.mjs
import { createRequire } from 'module';
import path from 'node:path';
import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.lente';
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
if (!process.env.SINB) await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 5247, strictPort: true } });
const b = await chromium.launch();
const mide = (p) => p.evaluate(() => {
  const n = document.querySelector('[data-barra-v2] nav'), N = n.getBoundingClientRect(), c = (e) => e.getBoundingClientRect(), l = c(n.querySelector('[data-lente-barra]')), a = n.querySelector('[data-activo="1"]'), A = c(a);
  const letra = (e) => { const q = document.createRange(); q.selectNodeContents(e); return q.getBoundingClientRect(); };
  return { op: a.getAttribute('aria-label') || a.textContent, centro: Math.abs(l.left + l.width / 2 - A.left - A.width / 2), alto: N.height, dentro: l.top >= N.top && l.bottom <= N.bottom && l.left >= N.left && l.right <= N.right, cubre: l.left <= letra(a).left + 1 && l.right >= letra(a).right - 1,
    tapa: [...n.querySelectorAll('[data-activo="0"]')].filter(e => { const q = letra(e); return q.right > l.left + 1.5 && q.left < l.right - 1.5; }).map(e => e.textContent), orden: [...n.querySelectorAll('[data-seccion-boton], [data-icono-seccion], .bv2-grupo')].length };
});
await Promise.all([320, 360, 390, 430].map(async (ancho) => {
  const ctx = await b.newContext({ viewport: { width: ancho, height: 800 }, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...x) { return /webgl/.test(t) ? null : g.call(this, t, ...x); }; });
  const p = await ctx.newPage(), err = []; p.on('pageerror', e => err.push(e.message));
  await p.goto('http://localhost:5247/?muestra=1'); await p.locator('[data-lente-barra]').waitFor({ state: 'attached', timeout: 25000 }); await p.waitForTimeout(2400);
  const vistas = [await mide(p)];
  for (const k of ['entreno', 'comida', 'aprende']) { await p.locator(`[data-seccion-boton="${k}"]`).first().click(); await p.waitForTimeout(1100); vistas.push(await mide(p)); }
  await p.locator('[data-seccion-boton="comida"]').first().click(); await p.waitForTimeout(700);
  // A medio viaje también lo sigue: dos toques seguidos terminan en el último.
  await p.locator('[data-barra-v2]').getByRole('button', { name: 'Recetas', exact: true }).first().click(); await p.waitForTimeout(90);
  await p.locator('[data-barra-v2]').getByRole('button', { name: 'Hoy', exact: true }).first().click(); await p.waitForTimeout(1300); vistas.push(await mide(p));
  await p.locator('[data-barra-v2]').getByRole('button', { name: 'Recetas', exact: true }).first().click(); await p.waitForTimeout(1300); vistas.push(await mide(p));
  ok(`${ancho}: el lente queda centrado y cubre la opción abierta`, vistas.every(v => v.centro < 5 && v.cubre && v.dentro), JSON.stringify(vistas));
  ok(`${ancho}: la barra sigue de 66 de alto`, vistas.every(v => Math.round(v.alto) === 66), JSON.stringify(vistas.map(v => v.alto)));
  if (ancho >= 360) ok(`${ancho}: no tapa el nombre de al lado`, vistas.every(v => !v.tapa.length), JSON.stringify(vistas.map(v => [v.op, v.tapa])));
  ok(`${ancho}: dos toques seguidos quedan en el último, sin errores`, /Hoy/.test(vistas[4].op) && /Recetas/.test(vistas[5].op) && !err.length, JSON.stringify([vistas[4].op, vistas[5].op, err]));
  await ctx.close();
}));
await b.close(); srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
