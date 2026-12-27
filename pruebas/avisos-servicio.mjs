// El servicio de avisos no arranca en el teléfono (con el permiso ya dado): el
// panel de Avisos no se queda en «Verificando…» y la app lo vuelve a arrancar.
//   node pruebas/avisos-servicio.mjs      (ROOT=… prueba otra copia de la app)
import { createRequire } from 'module'; import path from 'node:path'; import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = process.env.ROOT || path.join(import.meta.dirname, '..'), PUERTO = Number(process.env.PUERTO || 5266), outDir = 'node_modules/.avisos-serv', D = process.env.FOTOS_DIR;
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };

// ── La lógica, con un teléfono de mentira ──
if (!process.env.ROOT) {
  const M = await import('../src/avisosTelefono.js'); let sw;
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { get serviceWorker() { return sw; } } });
  const tel = ({ arranca = true, falla = 0, sub = null, subscribe = async () => ({ nueva: 1 }) }) => { let reg = null, n = 0; const t = { registros: 0, quitados: 0 };
    sw = { ready: new Promise(() => {}), getRegistration: async () => reg, register: async () => { t.registros++; if (n++ < falla) throw new Error('red'); reg = { active: arranca === true || t.registros >= arranca ? {} : null, unregister: async () => { t.quitados++; reg = null; return true; }, pushManager: { getSubscription: async () => sub, subscribe } }; return reg; } }; return t; };
  let t = tel({}); ok('no estaba registrado: lo registra y suscribe', !!(await M.suscribir(async () => 'k')) && t.registros === 1);
  await Promise.all([
    (async () => { const a = tel({ falla: 1 }); ok('el primer registro falla: lo intenta otra vez', !!(await M.suscribir(async () => 'k')) && a.registros === 2); })(),
  ]);
  t = tel({ arranca: 2 }); const t0 = Date.now(); ok('se quedó a medias: lo quita, lo registra de nuevo y queda', !!(await M.suscribir(async () => 'k')) && t.quitados === 1 && Date.now() - t0 < 8000);
  t = tel({ arranca: 99 }); const t1 = Date.now(); ok('no arranca nunca: contesta que no, con su código', (await M.suscribir(async () => 'k')) === null && M.ultimoFallo() === 'A1' && Date.now() - t1 < 15000, M.ultimoFallo());
  t = tel({ sub: { ya: 1 } }); await M.suscribir(async () => { throw 1; }); ok('si ya estaba suscrito, no pide nada', M.ultimoFallo() === '' && await M.suscrito());
  tel({ subscribe: async () => { throw new Error('push service error'); } }); ok('el teléfono no deja suscribir: código A3', (await M.suscribir(async () => 'k')) === null && M.ultimoFallo() === 'A3');
  tel({}); ok('sin red para la clave: código A4', (await M.suscribir(async () => { throw new Error('x'); })) === null && M.ultimoFallo() === 'A4');
}

// ── El panel, en la app ──
await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: PUERTO, strictPort: true } });
const b = await chromium.launch();
const caso = async (modo, f) => {
  const ctx = await b.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  await ctx.addInitScript((m) => {
    const N = function () {}; N.permission = 'granted'; N.requestPermission = async () => 'granted'; window.Notification = N; window.PushManager = window.PushManager || function () {};
    let reg = null; window.__reg = 0;
    const listo = m === 'nunca' ? new Promise(() => {}) : null;
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: listo || new Promise(() => {}), addEventListener() {}, removeEventListener() {}, getRegistration: async () => reg,
      register: async () => { window.__reg++; reg = { active: m === 'nunca' ? null : {}, unregister: async () => { reg = null; return true; }, pushManager: { getSubscription: async () => ({ toJSON: () => ({}) }), subscribe: async () => ({}) } }; return reg; } } });
  }, modo);
  const p = await ctx.newPage(), err = []; p.on('pageerror', e => err.push(e.message));
  try { await p.goto(`http://localhost:${PUERTO}/?muestra=1`); await p.locator('[data-barra-v2]').waitFor({ timeout: 40000 }); await p.waitForTimeout(1500); await p.locator('[data-campanita]').first().dispatchEvent('click'); await p.locator('[data-push-estado]').waitFor({ timeout: 8000 }); await f(p); ok(`${modo}: sin errores`, !err.length, err.join(' | ')); }
  catch (e) { ok(`${modo} se cortó: ${e.message.split('\n')[0]}`, false); }
  await ctx.close();
};
const estado = (p) => p.locator('[data-push-estado]').innerText();
await Promise.all([
  caso('nunca', async p => {
    await p.waitForTimeout(6500); ok('el servicio no arranca: a los 6 segundos ya no dice «Verificando…»', !/Verificando/.test(await estado(p)), await estado(p));
    const boton = p.getByRole('button', { name: 'Activar notificaciones' });
    if (await boton.count()) { await boton.click(); await p.locator('[data-sin-conexion]').waitFor({ timeout: 27000 }).catch(() => {}); ok('al tocar, dice qué pasa y deja intentar de nuevo', (await p.locator('[data-sin-conexion]').count()) === 1 && await p.getByRole('button', { name: 'Intentar de nuevo' }).isEnabled()); }
    if (D) await p.screenshot({ path: `${D}/avisos-servicio.png` });
    await p.locator('[aria-label="Cerrar"]').last().tap(); await p.waitForTimeout(700); ok('y la ventana se cierra con la X', (await p.locator('[data-avisos-coach]').count()) === 0);
    await p.locator('[data-seccion-boton="comida"]').tap(); await p.waitForTimeout(700); ok('y la app sigue respondiendo', await p.evaluate(() => !!document.querySelector('[data-barra-v2] [aria-label="Alimentación"][role="group"]')));
  }),
  caso('arranca', async p => { await p.waitForTimeout(6500); ok('el servicio arranca solo aunque la página no avise: «Activadas»', /Activadas/.test(await estado(p)), `${await estado(p)} · registros ${await p.evaluate(() => window.__reg)}`); }),
]);
await b.close(); srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
