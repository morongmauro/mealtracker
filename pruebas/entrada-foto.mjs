// LA ENTRADA CON FOTO (html.intro-foto, para todos en la app nueva):
//   · solo la ven los nombres de la lista y la muestra; los clientes, la de siempre y sin
//     descargar la foto
//   · la pesa se dibuja, sale el lema, el círculo sube y cae justo en el aro
//   · nunca deja la app tapada: sin foto, sin aro, movimiento reducido, al volver
//   node pruebas/entrada-foto.mjs      (FOTOS_DIR=carpeta guarda capturas y video)
import { build, preview } from 'vite';
import { createRequire } from 'node:module';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const raiz = path.resolve(import.meta.dirname, '..'), DIST = 'node_modules/.foto', F = process.env.FOTOS_DIR;
if (!process.env.YA) await build({ root: raiz, logLevel: 'error', build: { outDir: DIST, emptyOutDir: true } });
const srv = await preview({ root: raiz, logLevel: 'error', build: { outDir: DIST }, preview: { port: 5241, strictPort: true } });
const b = await chromium.launch();
let mal = 0; const ok = (c, t, x = '') => { if (!c) mal++; console.log(`  ${c ? 'ok ' : 'MAL'}  ${t}${c ? '' : '  ' + JSON.stringify(x)}`); };

async function abrir({ nombre = 'Mauro Morón', url = '/?muestra=1', sinFoto = false, video = false, lento = 0, tarda = 0, reducido = false, vp = { width: 390, height: 844 } } = {}) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: reducido ? 'reduce' : 'no-preference', ...(video && F ? { recordVideo: { dir: F, size: vp } } : {}) });
  await ctx.addInitScript((n) => {
    localStorage.setItem('mt:probarDireccionNueva', '1'); if (n) localStorage.setItem('mt:name', JSON.stringify(n));
    // Cada cuadro de la salida: dónde va el círculo que vuela.
    window.__vuelo = []; window.__cuadros = [];
    window.__juntas = []; const jun = () => { const f = document.querySelector('#splash2 .f-foto'), a = document.querySelector('#splash2 .f-asa'); if (f && a) window.__juntas.push([Math.round(performance.now()), +getComputedStyle(a).opacity, f.complete && f.naturalWidth ? +getComputedStyle(f).opacity : 0]); requestAnimationFrame(jun); }; requestAnimationFrame(jun);
    const mira = (t) => { window.__cuadros.push(t); const c = document.querySelector('[data-aro-llega]'); if (c) { const q = c.getBoundingClientRect(); const a = document.querySelector('[data-aro-disco]'); if (a && getComputedStyle(a).visibility !== 'hidden' && !document.querySelector('[data-entrada-aro]').style.opacity) window.__asoma = 1; window.__vuelo.push([q.left + q.width / 2, q.top + q.height / 2, q.width]); } requestAnimationFrame(mira); };
    requestAnimationFrame(mira);
  }, nombre);
  const p = await ctx.newPage(); const pedidas = [], errores = [];
  p.on('pageerror', e => errores.push(e.message));
  await ctx.route('**/*', async r => { const u = new URL(r.request().url());
    if (u.pathname === '/entrada-4.webp') { pedidas.push(1); if (sinFoto) return r.abort(); if (tarda) await new Promise(s => setTimeout(s, tarda)); }
    if (u.hostname !== 'localhost') return r.abort();
    if (u.pathname.startsWith('/api/')) return r.fulfill({ json: {} });
    return r.continue(); });
  if (lento) { const c = await ctx.newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: lento }); }
  await p.goto('http://localhost:5241' + url, { waitUntil: 'commit' });
  const lista = async (t = 12000) => p.waitForFunction(() => document.body && document.body.classList.contains('app-ready') && !document.querySelector('[data-entrada-aro]'), null, { timeout: t }).then(() => true, () => false);
  const fin = () => p.evaluate(() => { const s = document.getElementById('splash2'), a = document.querySelector('[data-aro-cabecera]'), d = document.querySelector('[data-aro-disco]')?.getBoundingClientRect(); return { splash: +getComputedStyle(s).opacity, aro: a ? +getComputedStyle(a).opacity : null, disco: d && [d.left + d.width / 2, d.top + d.height / 2, d.width], vuelo: window.__vuelo.at(-1), n: window.__vuelo.length, raiz: getComputedStyle(document.getElementById('root')).visibility }; });
  return { ctx, p, pedidas, errores, lista, fin };
}

const casos = [
  async () => {
    const t = await abrir({ video: true }); const { p } = t;
    // Oscura desde el primer cuadro: el fondo de la página (la franja de abajo
    // del iPhone) y la foto ya atenuada; el lema sale con la pesa.
    await p.waitForFunction(() => window.__introDesde && document.querySelector('#splash2 .f-velo') && performance.now() - window.__introDesde > 20);
    const cero = await p.evaluate(() => { const g = (e) => getComputedStyle(e).backgroundColor; return [g(document.documentElement), g(document.body), g(document.getElementById('splash2')), +getComputedStyle(document.querySelector('#splash2 .f-velo')).opacity, /^linear-gradient/.test(getComputedStyle(document.querySelector('#splash2 .f-fondo')).backgroundImage)]; });
    ok(cero.slice(0, 3).every(c => c === 'rgb(24, 23, 22)') && cero[3] === 1 && cero[4], 'desde el primer instante todo es oscuro, también el fondo de la página', cero);
    if (F) await p.screenshot({ path: path.join(F, 'foto-cero.png') });
    await p.waitForFunction(() => performance.now() - window.__introDesde > 600);
    ok(await p.evaluate(() => +getComputedStyle(document.querySelector('#splash2 .f-l1')).opacity > 0.9), 'el lema se lee mientras se dibuja la pesa');
    await p.waitForFunction(() => window.__introDesde && performance.now() - window.__introDesde > 1300);
    const e = await p.evaluate(() => { const v = (s) => +getComputedStyle(document.querySelector('#splash2 ' + s)).opacity, c = (s) => { const r = document.querySelector('#splash2 ' + s).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)]; };
      return { foto: v('.f-foto'), velo: v('.f-velo'), l2: v('.f-l2'), nom: v('.f-nombre'), punto: v('.f-punto'), blob: getComputedStyle(document.querySelector('#splash2 .escena')).display, cl: c('.f-l1'), cn: c('.f-nombre path') }; });
    ok(e.foto > 0.99 && e.velo === 1 && e.l2 > 0.99 && e.nom > 0.99 && e.punto > 0.99, 'a los 1,3 s está todo: foto atenuada, pesa, lema y nombre', e);
    ok(e.blob === 'none', 'el blob de antes no sale'); ok(e.cl[0] >= 16 && e.cl[1] <= 374 && e.cn[3] < 760, 'el lema y el nombre caben', e);
    if (F) await p.screenshot({ path: path.join(F, 'foto-completa.png') });
    ok(await t.lista(), 'la app abre sola'); const ms = await p.evaluate(() => Math.round(performance.now() - window.__introDesde)); console.log('       abierta y con el aro puesto a los', ms, 'ms');
    await p.waitForTimeout(700); const f = await t.fin();
    ok(f.n > 6 && f.disco && Math.hypot(f.vuelo[0] - f.disco[0], f.vuelo[1] - f.disco[1]) < 1.5 && Math.abs(f.vuelo[2] - f.disco[2] - 8) < 1, 'el círculo de la pesa cae justo en el aro del Dash', f);
    const sale = await p.evaluate(() => [window.__vuelo[0][2], document.querySelector('#splash2 .f-pesa').getBoundingClientRect().width / 512 * 318, window.__asoma || 0]);
    ok(Math.abs(sale[0] - sale[1]) < 16 && !sale[2], 'despega del mismo tamaño y el aro del Dash no se asoma antes', sale);
    ok(f.splash < 0.02 && f.aro === 1 && f.raiz === 'visible', 'queda la app limpia, con su aro', f); ok(!(await p.evaluate(() => document.documentElement.classList.contains('foto-oscura'))), 'y el fondo vuelve a ser claro'); ok(!t.errores.length, 'sin errores', t.errores);
    if (F) await p.screenshot({ path: path.join(F, 'foto-dash.png') });
    // Volver tras 2 h: sale otra vez entera y otra vez se quita.
    await p.evaluate(() => { const real = Date.now; Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => window.__v || 'visible' }); window.__v = 'hidden'; document.dispatchEvent(new Event('visibilitychange')); Date.now = () => real() + 3 * 3600e3; window.__v = 'visible'; window.__vuelo.length = 0; document.dispatchEvent(new Event('visibilitychange')); });
    await p.waitForTimeout(1500); const v = await p.evaluate(() => ({ r: document.body.classList.contains('app-ready'), l: +getComputedStyle(document.querySelector('#splash2 .f-l1')).opacity, f: +getComputedStyle(document.querySelector('#splash2 .f-foto')).opacity, s: document.getElementById('splash2').className.toString() }));
    ok(!v.r && v.l > 0.99 && v.f > 0.99, 'al volver después de 2 horas sale de nuevo, completa', v);
    ok(await t.lista(), '…y vuelve a abrir la app'); await p.waitForTimeout(700); const g = await t.fin(); ok(g.splash < 0.02 && g.aro === 1 && g.n > 6, '…con su aro', g);
    await t.ctx.close();
  },
  async () => { const t = await abrir({ nombre: 'Sofía Prueba', url: '/' }); ok(await t.lista(), 'un cliente: también abre'); ok(await t.p.evaluate(() => document.documentElement.classList.contains('intro-foto')) && t.pedidas.length === 1, '…con la entrada de foto, como todos', t.pedidas); await t.ctx.close(); },
  async () => { const t = await abrir({ sinFoto: true }); ok(await t.lista(), 'si la foto no llega, la app abre igual'); await t.p.waitForTimeout(700); const f = await t.fin(); ok(f.splash < 0.02 && f.aro === 1, '…y limpia', f); await t.ctx.close(); },
  async () => { const t = await abrir({ url: '/' }); ok(await t.lista(), 'sin aro a la vista (aún sin entrar): solo se desvanece'); await t.p.waitForTimeout(700); ok((await t.fin()).splash < 0.02, '…y no tapa nada'); await t.ctx.close(); },
  // La foto y la pesa, juntas: la foto primero y, enseguida, la pesa encima.
  ...[0, 350].map((tarda) => async () => {
    const t = await abrir({ tarda }), { p } = t; await p.waitForFunction(() => window.__introDesde && performance.now() - window.__introDesde > 900);
    const j = await p.evaluate(() => { const i = window.__juntas.findIndex(x => x[1] > 0); const f = window.__juntas.find(x => x[2] > 0); return { cuadro: window.__juntas[i], adelanto: window.__juntas[i][0] - (f ? f[0] : 9e9) }; });
    ok(j.cuadro[2] === 1 && j.adelanto >= 0 && j.adelanto < 200, `cuando sale la pesa la foto ya está entera${tarda ? ' (foto lenta)' : ''}`, j); await t.ctx.close();
  }),
  async () => { const t = await abrir({ tarda: 1500 }); await t.p.waitForFunction(() => window.__introDesde); const e = await t.p.evaluate(() => Math.round(window.__introDesde)); ok(e < 1300, 'si la foto tarda demasiado, la entrada no la espera más de 0,9 s', e); ok(await t.lista(), '…y la app abre'); await t.ctx.close(); },
  async () => { const t = await abrir({ reducido: true }); ok(await t.lista(), 'con movimiento reducido no vuela nada'); await t.p.waitForTimeout(700); const f = await t.fin(); ok(f.n === 0 && f.splash < 0.02 && f.aro === 1, '…y abre limpia', f); await t.ctx.close(); },
  async () => { const t = await abrir({ vp: { width: 320, height: 568 } }); await t.p.waitForFunction(() => window.__introDesde && performance.now() - window.__introDesde > 1500); const c = await t.p.evaluate(() => { const r = (s) => document.querySelector('#splash2 ' + s).getBoundingClientRect(); return { l: r('.f-l1').left, d: r('.f-l1').right, pesa: r('.f-giro').bottom, lema: r('.f-l1').top, nom: r('.f-nombre').bottom }; }); ok(c.l >= 12 && c.d <= 308 && c.lema > c.pesa && c.nom < 568, 'teléfono chico (320): cabe y no se pisa', c); if (F) await t.p.screenshot({ path: path.join(F, 'foto-320.png') }); ok(await t.lista(), '…y abre'); await t.ctx.close(); },
];
for (const c of casos) await c();
{ // Teléfono lento, solo: que no se trabe mientras se dibuja.
  const t = await abrir({ lento: 4 }); ok(await t.lista(15000), 'en un teléfono lento también abre');
  const q = await t.p.evaluate(() => { const d = window.__introDesde, c = window.__cuadros.filter(x => x > d + 60 && x < d + 1500); let m = 0; for (let i = 1; i < c.length; i++) m = Math.max(m, c[i] - c[i - 1]); return Math.round(m); }); ok(q < 120, `…y no se traba al dibujarse (peor cuadro ${q} ms)`, q); await t.ctx.close(); }
await b.close(); srv.httpServer.close(); console.log(mal ? `\n${mal} MAL` : '\ntodo bien'); process.exit(mal ? 1 : 0);
