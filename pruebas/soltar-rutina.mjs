// ARRASTRAR UNA RUTINA A UN DÍA QUE YA TIENE: sale la hoja con lo mismo que al
// tocar el día (intercambiarlas, las dos, o solo la que llega). Con el dedo,
// en el mes, sobre la vista de muestra (la lógica real, en memoria).
//   node pruebas/soltar-rutina.mjs      (FOTOS=carpeta guarda las pantallas)
import { build, preview } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const raiz = path.resolve(import.meta.dirname, '..');
const FOTOS = process.env.FOTOS;
if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let mal = 0;
const ok = (c, t, x = '') => { if (!c) mal++; console.log(`  ${c ? 'ok ' : 'MAL'} ${t}${!c && x ? ' → ' + JSON.stringify(x).slice(0, 300) : ''}`); };
const DIST = 'node_modules/.soltar';
if (!process.env.YA) await build({ root: raiz, logLevel: 'error', build: { outDir: DIST, emptyOutDir: true } });
const srv = await preview({ root: raiz, logLevel: 'error', build: { outDir: DIST }, preview: { port: 5212, strictPort: true } });
const b = await chromium.launch();

// En la muestra siempre es jueves: L Cuádriceps y M Empuje hechas, hoy J
// Glúteo, V Hombro. X, S y D libres.
const [X, J, V, S, L2] = ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-04'];
async function calendario() {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  await ctx.clock.install({ time: new Date('2026-12-28T10:40:00-05:00') });
  const p = await ctx.newPage();
  const errores = []; p.on('pageerror', e => errores.push(e.message));
  await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? (r.request().url().includes('/api/') ? r.fulfill({ json: { ok: false } }) : r.continue()) : r.abort()));
  await p.goto('http://localhost:5212/?muestra=1'); await p.waitForTimeout(3500);
  await p.locator('[data-seccion-boton="entreno"]').first().click(); await p.waitForTimeout(1200);
  await p.locator('[data-barra-v2]').getByRole('button', { name: 'Calendario', exact: true }).first().click(); await p.waitForTimeout(1800);
  const cdp = await ctx.newCDPSession(p);
  const celda = (f) => p.locator(`[data-calendario-v2] [data-fecha="${f}"]`).first();
  const dia = (f) => celda(f).innerText().then(t => t.replace(/\s+/g, ' ').trim());
  const arrastrar = async (de, a) => {
    await celda(de).scrollIntoViewIfNeeded(); await p.waitForTimeout(200);
    const o = await celda(de).locator('[data-chip]').first().boundingBox(), d = await celda(a).boundingBox();
    const P = (x, y) => [{ x, y, id: 1 }];
    const x0 = o.x + o.width / 2, y0 = o.y + o.height / 2, x1 = d.x + d.width / 2, y1 = d.y + d.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: P(x0, y0) }); await p.waitForTimeout(550);
    for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: P(x0 + (x1 - x0) * i / 6, y0 + (y1 - y0) * i / 6) });
    await p.waitForTimeout(150);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(900);
  };
  const tocar = async (k) => { await p.locator(`[data-soltar="${k}"]`).click({ timeout: 5000 }); await p.waitForTimeout(k === 'solo' ? 500 : 2200); };
  return { ctx, p, dia, arrastrar, tocar, errores, hoja: () => p.locator('[data-hoja-soltar]'), foto: async (n) => { if (FOTOS) await p.screenshot({ path: path.join(FOTOS, n + '.png') }); } };
}
const caso = async (t, f) => { const c = await calendario(); try { await f(c); ok(!c.errores.length, `${t}: sin errores`, c.errores); } catch (e) { ok(false, t, e.message); await c.foto('fallo-' + t.slice(0, 12)); } await c.ctx.close(); };

await Promise.all([
  caso('la hoja', async (c) => {
    console.log('   ', await c.dia(J), '|', await c.dia(V), '|', await c.dia(X));
    await c.arrastrar(V, J);
    ok(await c.hoja().count() === 1, 'al soltar sobre un día con rutina sale la hoja');
    const k = await c.p.locator('[data-soltar]').evaluateAll(e => e.map(x => x.dataset.soltar));
    ok(k.join() === 'intercambiar,las_dos,solo', 'con las tres opciones', k);
    await c.foto('1-hoja');
    await c.tocar('intercambiar');
    ok(/Upper/i.test(await c.dia(J)) && /Lower/i.test(await c.dia(V)), 'intercambiarlas', [await c.dia(J), await c.dia(V)]);
  }),
  caso('hacer las dos', async (c) => {
    await c.arrastrar(V, J); await c.tocar('las_dos');
    await c.foto('2-las-dos');
    const j = await c.dia(J), v = await c.dia(V);
    ok(/Lower/i.test(j) && /Upper/i.test(j) && !/Upper/i.test(v), 'las dos ese día y el viernes libre', [j, v]);
  }),
  caso('solo la que llega', async (c) => {
    await c.arrastrar(V, J); await c.tocar('solo');
    await c.foto('3-solo');
    const k = await c.p.locator('[data-soltar]').evaluateAll(e => e.map(x => x.dataset.soltar));
    ok(k.includes(S) && k.at(-1) === 'quitar', 'pregunta qué pasa con la otra', k);
    await c.tocar(S);
    ok(/Upper/i.test(await c.dia(J)) && /Lower/i.test(await c.dia(S)) && !/Upper/i.test(await c.dia(V)), 'la otra pasa al sábado', [await c.dia(J), await c.dia(S), await c.dia(V)]);
  }),
  caso('no hacerla esta semana', async (c) => {
    await c.arrastrar(V, J); await c.tocar('solo'); await c.tocar('quitar');
    ok(/Upper/i.test(await c.dia(J)) && !/Upper/i.test(await c.dia(V)) && !/Lower/i.test(await c.dia(S)), 'queda solo la que llegó', [await c.dia(J), await c.dia(V)]);
  }),
  caso('día libre y día ya hecho', async (c) => {
    await c.arrastrar(V, S);
    const si = c.p.locator('[data-confirmar] button').last(); if (await si.count()) { await si.click(); await c.p.waitForTimeout(1500); }
    ok(await c.hoja().count() === 0 && /Upper/i.test(await c.dia(S)), 'a un día libre se mueve de una, sin preguntar', await c.dia(S));
    await c.arrastrar(J, '2026-12-29');
    const k = await c.p.locator('[data-soltar]').evaluateAll(e => e.map(x => x.dataset.soltar));
    ok(k.join() === 'las_dos', 'a un día ya hecho solo se puede sumar', k);
    await c.foto('4-ya-hecho');
  }),
]);
await b.close(); await srv.close?.(); srv.httpServer?.close?.();
console.log(mal ? `\n${mal} MAL` : '\ntodo bien');
process.exit(mal ? 1 : 0);
