// La barra de vidrio: abre cada sección en su inicio, conserva el ícono de la
// abierta, se puede deslizar, y no pierde lo que el cliente estaba haciendo.
//   node pruebas/barra-gota.mjs
import { createRequire } from 'module';
import path from 'node:path';
import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.gota';
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
if (!process.env.SINB) await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 5312, strictPort: true } });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const abre = async (ancho, extra = {}, antes) => {
  const ctx = await b.newContext({ viewport: { width: ancho, height: 800 }, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block', ...extra });
  await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  if (antes) await ctx.addInitScript(antes);
  const p = await ctx.newPage(); p.err = []; p.on('pageerror', e => p.err.push(e.message));
  await p.goto('http://localhost:5312/?muestra=1'); await p.locator('[data-barra-v2] button').first().waitFor({ state: 'attached', timeout: 25000 }); await p.waitForTimeout(2600);
  return p;
};
const donde = (p) => p.evaluate(() => { const a = document.querySelector('[data-activo="1"]'), n = a.closest('nav').getBoundingClientRect(), r = a.getBoundingClientRect(), g = window.__barra && window.__barra(); return { sec: a.closest('[role=group]').getAttribute('aria-label'), op: a.getAttribute('aria-label'), dif: g ? Math.abs(g.x - (r.left - n.left + r.width / 2)) : -1, quieta: g && g.quieta, alto: n.height }; });
// La gota ya frenó (con la máquina ocupada tarda más: se la espera).
const calma = (p) => p.waitForFunction(() => !window.__barra || (window.__barra() || {}).quieta, null, { timeout: 8000 }).catch(() => {});
const toca = async (p, sel, ms = 1200) => { await p.locator(sel).first().tap(); await p.waitForTimeout(ms); await calma(p); return donde(p); };
const SEC = (k) => `[data-seccion-boton="${k}"]`, OP = (n) => `[data-barra-v2] [data-activo][aria-label="${n}"]`;
const dedo = async (p, puntos) => { const c = await p.context().newCDPSession(p); const t = (type, x) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x: x.x, y: x.y }] }); await t('touchStart', puntos[0]); for (const q of puntos.slice(1)) { await t('touchMove', q); await p.waitForTimeout(30); } await t('touchEnd', null); await p.waitForTimeout(1200); await calma(p); };
const medio = (p, sel) => p.locator(sel).first().evaluate(e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });

await Promise.all([
  ...[320, 360, 390, 430].map(async (w) => {
    const p = await abre(w), v = [await donde(p)];
    for (const k of ['entreno', 'comida', 'aprende', 'dash']) v.push(await toca(p, SEC(k)));
    ok(`${w}: cada sección abre en su inicio`, v.map(x => x.op).join() === 'Dash,Hoy,Hoy,Cápsulas,Dash', v.map(x => x.op).join());
    ok(`${w}: la gota queda en la opción abierta, 66 de alto`, v.every(x => x.dif >= 0 && x.dif < 1 && x.quieta && x.alto === 66), JSON.stringify(v));
    const cortos = [];
    for (const k of ['entreno', 'comida', 'aprende']) { await toca(p, SEC(k), 500); cortos.push(...await p.evaluate(() => { const b = [...document.querySelectorAll('[data-barra-v2] nav button')].map(e => e.getBoundingClientRect()), n = document.querySelector('[data-barra-v2] nav').getBoundingClientRect(); return b.filter((r, i) => r.left < n.left - 0.5 || r.right > n.right + 0.5 || (i && r.left < b[i - 1].right - 0.6)).length ? ['encima'] : []; }), ...((await p.locator('[data-icono-seccion]').count()) === 1 ? [] : ['sin ícono'])); }
    ok(`${w}: nada se encima, nada se sale y el ícono sigue`, !cortos.length && !p.err.length, JSON.stringify([cortos, p.err]));
  }),
  (async () => {
    const p = await abre(390);
    // Siempre al inicio, aunque la dejara en otra opción.
    await toca(p, SEC('comida')); await toca(p, OP('Recetas')); await toca(p, SEC('entreno')); let v = await toca(p, SEC('comida'));
    ok('vuelve a Hoy aunque la dejara en Recetas', v.op === 'Hoy', v.op);
    await toca(p, OP('Calendario')); v = await toca(p, '[data-icono-seccion]'); ok('tocar el ícono de la sección abierta vuelve a Hoy', v.op === 'Hoy', v.op);
    // Dos toques seguidos terminan en el último.
    await p.locator(OP('Recetas')).tap(); await p.waitForTimeout(80); v = await toca(p, SEC('entreno')); ok('dos toques seguidos quedan en el último', v.sec === 'Entrenamiento' && v.dif < 1, JSON.stringify(v));
    // La barra se abre al soltar, sin esperar a que el teléfono arme la pantalla.
    await toca(p, SEC('dash')); const cd = await p.context().newCDPSession(p); await cd.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.evaluate(() => { window.__r = null; let t0 = 0, barra = 0; addEventListener('pointerup', () => { t0 = performance.now(); }, { once: true, capture: true });
      const m = () => { const t = performance.now(); if (t0 && !barra && window.__barra().abre[1] > 4) barra = t - t0; if (document.querySelector('[role=group][aria-label="Entrenamiento"]')) { window.__r = [Math.round(barra), Math.round(t - t0)]; return; } requestAnimationFrame(m); }; requestAnimationFrame(m); });
    await p.locator(SEC('entreno')).first().tap(); await p.waitForFunction(() => window.__r, null, { timeout: 8000 }); const r1 = await p.evaluate(() => window.__r);
    await cd.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await calma(p);
    ok('la barra se abre al soltar el dedo, antes de que llegue la pantalla', r1[0] > 0 && r1[0] < r1[1], JSON.stringify(r1)); console.log(`       empieza a los ${r1[0]} ms; la pantalla llega a los ${r1[1]} ms (procesador 4 veces más lento)`);
    // Deslizar el dedo: cambia al soltar.
    const a = await medio(p, OP('Hoy')), g = await medio(p, OP('Galería')); await dedo(p, [a, { x: a.x + 30, y: a.y }, { x: (a.x + g.x) / 2, y: a.y }, g]); v = await donde(p);
    ok('deslizar hasta Galería y soltar la abre', v.op === 'Galería' && v.dif < 1, JSON.stringify(v));
    await dedo(p, [g, { x: g.x - 40, y: g.y }, { x: g.x - 60, y: g.y }, g]); v = await donde(p); ok('deslizar y arrepentirse no cambia nada', v.op === 'Galería' && v.dif < 1, JSON.stringify(v));
    // Teclado.
    await p.locator(SEC('comida')).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(1200); await calma(p); v = await donde(p); ok('con teclado también', v.sec === 'Alimentación' && v.op === 'Hoy', JSON.stringify(v));
    // Lo que escribió en el chat sigue ahí.
    await toca(p, OP('Chat')); const caja = p.locator('.msg-input:visible, textarea:visible').first(); let texto = '';
    if (await caja.count()) { await caja.tap(); await p.keyboard.type('dos huevos y'); await caja.evaluate(e => e.blur()); await p.waitForTimeout(600); await toca(p, SEC('entreno')); await toca(p, SEC('comida')); await toca(p, OP('Chat')); texto = await p.locator('.msg-input, textarea').first().evaluate(e => e.value || e.innerText); }
    ok('lo que iba escribiendo en el chat no se pierde', /dos huevos y/.test(texto), JSON.stringify(texto));
    // La rutina abierta sigue abierta al volver.
    await toca(p, SEC('entreno')); await p.getByRole('button', { name: /Empezar la rutina/ }).first().tap(); await p.waitForTimeout(2200);
    const enRutina = () => p.locator('[data-avance-rutina]').count(); const antes = await enRutina(), conBarra = await p.locator(SEC('comida')).isVisible();
    if (conBarra) { await toca(p, SEC('comida')); await toca(p, SEC('entreno'), 2000); }
    ok('si iba en una rutina, vuelve a ella', antes === 1 && conBarra && (await enRutina()) === 1, JSON.stringify([antes, conBarra, await enRutina()]));
    // Si el teléfono le quita la memoria al dibujo, se repone solo.
    await toca(p, SEC('dash')); await p.evaluate(() => { const c = document.querySelector('[data-vidrio-barra]'); c.setAttribute('data-viejo', ''); c.getContext('webgl').getExtension('WEBGL_lose_context').loseContext(); }); await p.waitForTimeout(900);
    v = await donde(p); ok('si el teléfono borra el dibujo, vuelve solo', (await p.locator('[data-vidrio-barra]:not([data-viejo])').count()) === 1 && v.dif < 1, JSON.stringify(v));
    ok('sin errores', !p.err.length, p.err.join());
  })(),
  (async () => { const p = await abre(390, { reducedMotion: 'reduce' }); const v = await toca(p, SEC('comida'), 250); ok('sin movimiento: el cambio es directo', v.op === 'Hoy' && v.dif < 1 && v.quieta, JSON.stringify(v)); })(),
  (async () => { const p = await abre(390, {}, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...x) { return /webgl/.test(t) ? null : g.call(this, t, ...x); }; }); ok('sin vidrio en el teléfono: sale la barra anterior', (await p.locator('[data-lente-barra]').count()) === 1 && !p.err.length, p.err.join()); })(),
]);
await b.close(); srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
