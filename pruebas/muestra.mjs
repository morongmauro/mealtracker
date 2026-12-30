// LA MUESTRA PARA UN INTERESADO (src/muestra): el botón del Dash del coach, la
// app llena en cualquier fecha, que se pueda usar, que NADA llegue al servidor,
// y que al salir la cuenta del coach siga igual. Con la app compilada.
//   node pruebas/muestra.mjs            (FOTOS=carpeta guarda las pantallas)
import { build, preview } from 'vite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const raiz = path.resolve(import.meta.dirname, '..');
const centro = path.resolve(raiz, '../centrorecursosentrenametodo');
const FOTOS = process.env.FOTOS;
if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let mal = 0;
const ok = (c, t, x = '') => { if (!c) mal++; console.log(`  ${c ? 'ok ' : 'MAL'} ${t}${!c && x ? ' → ' + JSON.stringify(x).slice(0, 260) : ''}`); };

const DIST = 'node_modules/.muestra';
if (!process.env.YA) await build({ root: raiz, logLevel: 'error', build: { outDir: DIST, emptyOutDir: true } });
const js = fs.readdirSync(path.join(raiz, DIST, 'assets')).filter(f => f.endsWith('.js')).map(f => [f, fs.readFileSync(path.join(raiz, DIST, 'assets', f), 'utf8')]);
const { AUTHORIZED_CLIENTS } = await import('../api/_clients.js');
const nombres = AUTHORIZED_CLIENTS.filter(n => !/mauro/i.test(n));
ok(nombres.length > 3 && !js.some(([, t]) => nombres.some(n => t.includes(n))), 'ningún nombre de cliente va en el código de la app');
ok(!js.some(([, t]) => /setVapidDetails|COACH_PASSWORD|SERVICE_KEY\b.{0,3}process/.test(t)), 'ni nada de llaves o avisos del servidor');
const trozo = js.find(([, t]) => t.includes('Sofía Muestra'));
const html = fs.readFileSync(path.join(raiz, DIST, 'index.html'), 'utf8');
ok(trozo && !html.includes(trozo[0]), 'la muestra va aparte: los clientes no la descargan', trozo && trozo[0]);

const srv = await preview({ root: raiz, logLevel: 'error', build: { outDir: DIST }, preview: { port: 5211, strictPort: true } });
const b = await chromium.launch();
const TIPOS = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };

async function abrir(fecha, url = '/?muestra=1', antes = null) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  await ctx.clock.install({ time: new Date(fecha) });
  if (antes) await ctx.addInitScript(antes);
  const p = await ctx.newPage();
  const fugas = [], errores = [], chat = [];
  p.on('pageerror', e => errores.push(e.message));
  await ctx.route('**/*', async r => {
    const q = r.request(), u = new URL(q.url());
    if (u.hostname === 'localhost') {
      if (u.pathname === '/api/resources') return r.fulfill({ json: { url: 'https://centro.test/', training: true } });
      if (u.pathname === '/api/chat') { chat.push(JSON.parse(q.postData() || '{}')); return r.fulfill({ json: { content: [{ type: 'text', text: JSON.stringify({ intent: 'log_meal', meal: 'cena', log_date: null, items: [{ name: 'Tilapia', amount: '170 g', kcal: 218, p: 44, c: 0, g: 4.6, fiber: 0, omega3: 0, sugar: 0, needs_quantity: false }], message: null }) }] } }); }
      if (u.pathname.startsWith('/api/')) { fugas.push(`${q.method()} ${u.pathname} ${String(q.postData() || '').slice(0, 80)}`); return r.fulfill({ json: { ok: false } }); }
      return r.continue();
    }
    // Las portadas de las cápsulas son imágenes públicas: no llevan datos de nadie.
    if (/\/capsulas\/portadas\/mini\/[\w-]+\.jpg$/.test(u.pathname) && u.hostname === 'centrorecursosentrenametodo.vercel.app') return r.fulfill({ body: fs.readFileSync(path.join(centro, u.pathname)), contentType: 'image/jpeg' });
    if (u.hostname === 'centro.test') {
      const f = path.join(centro, u.pathname === '/' ? 'index.html.html' : decodeURIComponent(u.pathname));
      return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ body: fs.readFileSync(f), contentType: TIPOS[path.extname(f)] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' });
    }
    if (/ytimg/.test(u.hostname)) return r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#8B8F80"/></svg>' });
    if (/supabase\.co|vercel\.app/.test(u.hostname) && u.pathname !== '/estilo-app.js') fugas.push(`${q.method()} ${u.href.slice(0, 120)}`);
    return r.abort();
  });
  await p.goto('http://localhost:5211' + url);
  return { ctx, p, fugas, errores, chat, foto: async (n, o = {}) => { if (FOTOS) await p.screenshot({ path: path.join(FOTOS, n + '.png'), ...o }); } };
}
const texto = (p) => p.evaluate(() => document.body.innerText);

const seccion = async (p, id) => { await p.locator(`[data-seccion-boton="${id}"]`).first().click(); await p.waitForTimeout(1300); };
const sub = async (p, nombre) => { await p.locator('[data-barra-v2]').getByRole('button', { name: nombre, exact: true }).first().click(); await p.waitForTimeout(1300); };
const visible = (p, sel = 'body') => p.evaluate((q) => {
  const v = [...document.querySelectorAll('[data-view]')].find(e => e.getClientRects().length && getComputedStyle(e).display !== 'none' && e.checkVisibility({ visibilityProperty: true }) && getComputedStyle(e).contentVisibility !== 'hidden');
  return ((q === 'body' ? null : document.querySelector(q)) || v || document.body).innerText;
}, sel);
const VACIO = /sin datos|aún no hay|todav[ií]a no (hay|tienes)|no pude cargar|cuando (registres|entrenes|anotes)|nada por aquí/i;

// ── 1. Igual cualquier día que se abra ──
const FECHAS = (process.env.FECHAS || '2026-12-28T06:40:00-05:00,2027-01-03T21:30:00-05:00,2027-03-03T12:00:00-05:00').split(',');
await Promise.all(FECHAS.map(async (fecha) => {
  const m = await abrir(fecha);
  await m.p.waitForTimeout(3500);
  await m.p.locator('[data-hoy-nombres]', { hasText: 'Lower Body' }).waitFor({ timeout: 12000 }).catch(() => {});
  const d = await texto(m.p), t = fecha.slice(0, 10);
  ok(/Sof[ií]a/.test(d) && /Hoy\s+Lower Body/.test(d), `${t}: entra directo al Dash, con rutina para hoy`, d.slice(-600));
  ok(!VACIO.test(d), `${t}: ninguna gráfica vacía en el Dash`, (d.match(new RegExp(`.{0,60}(${VACIO.source}).{0,60}`, 'i')) || [])[0]);
  ok(/rutinas: 2\/4/.test(await m.p.evaluate(() => [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')).join(' '))), `${t}: la semana va 2 de 4`);
  ok(await m.p.locator('[data-pantalla-resumen]').count() === 0, `${t}: no se abre ninguna ventana sola`);
  ok(!m.fugas.length && !m.errores.length, `${t}: nada llegó al servidor y sin errores`, [m.fugas, m.errores]);
  await m.ctx.close();
}));

// ── 2. El recorrido, con fotos ──
{
  const m = await abrir('2026-12-28T10:40:00-05:00'), { p } = m;
  await p.waitForTimeout(3500);
  await m.foto('1-dash');
  const vista = p.locator('[data-view="dash"]').first();
  for (let i = 1; i < 4; i++) { await vista.evaluate((e, k) => { (e.scrollHeight > e.clientHeight ? e : document.scrollingElement).scrollTo(0, 760 * k); }, i).catch(() => {}); await p.waitForTimeout(350); await m.foto(`1-dash-${i}`); }
  await seccion(p, 'entreno'); await m.foto('2-entreno-hoy');
  for (const n of ['Calendario', 'Galería']) { await sub(p, n).catch(e => ok(false, n, e.message)); await m.foto(`2-entreno-${n}`); }
  await seccion(p, 'comida'); await m.foto('3-comida-hoy');
  for (const n of ['Chat', 'Recetas', 'Calendario']) { await sub(p, n).catch(e => ok(false, n, e.message)); await m.foto(`3-comida-${n}`); }
  await seccion(p, 'aprende'); await p.waitForTimeout(3000); await m.foto('4-aprende');
  const mc = p.frames().find(f => /centro\.test/.test(f.url()));
  const ap = mc ? await mc.evaluate(() => [document.body.innerText, localStorage.getItem('em_client'), document.body.classList.contains('locked')]) : ['', '', true];
  ok(/Para ti esta semana/i.test(ap[0]) && !ap[2] && /Sofía/.test(ap[1]), 'Aprendizaje abre con su avance, sin pedir nombre', ap);
  ok(!m.fugas.length && !m.errores.length, 'recorrido: nada llegó al servidor y sin errores', [m.fugas, m.errores]);
  await m.ctx.close();
}
await Promise.all([
// ── 3. Se usa: marcar series, anotar comida, y cada gráfica por dentro ──
(async () => {
  const m = await abrir('2026-12-28T10:40:00-05:00'), { p } = m;
  await p.waitForTimeout(3500);
  await seccion(p, 'entreno');
  await p.getByRole('button', { name: /Empezar la rutina/ }).first().click(); await p.waitForTimeout(2500);
  await m.foto('5-rutina');
  const antes = await visible(p);
  ok(/Hip Thrust/i.test(antes), 'abre la rutina con lo de la última vez', antes.slice(0, 400));
  const una = p.getByRole('button', { name: 'Marcar serie 1' });
  const n0 = await una.count();
  await una.first().click({ timeout: 5000 }); await p.waitForTimeout(900);
  // Uno a la vez: al marcar el primero del calentamiento, se pliega con su
  // check y se abre el siguiente.
  ok(n0 === 1 && await p.locator('[data-estacion-hecha]').count() === 1 && await p.locator('[data-uno="1"] [data-activa="1"]').count() === 1,
    'se marca una serie, queda hecha y se abre la siguiente', [n0, await p.locator('[data-estacion-hecha]').count()]);
  await p.getByText('Barbell Hip Thrust').first().scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
  await m.foto('5-rutina-pesos');
  ok(!m.fugas.length && !m.errores.length, 'rutina: nada llegó al servidor y sin errores', [m.fugas, m.errores]);
  await m.ctx.close();
})(),
(async () => {
  const m = await abrir('2026-12-28T10:40:00-05:00'), { p } = m;
  await p.waitForTimeout(3500);
  await seccion(p, 'comida'); await sub(p, 'Chat');
  await p.locator('[data-placeholder^="Dicta o escribe"]').first().click({ timeout: 5000 }); await p.keyboard.type('Cené tilapia'); await p.keyboard.press('Enter'); await p.waitForTimeout(2500);
  ok(m.chat.length === 1 && m.chat[0].name === 'Muestra' && !m.chat[0].mensaje_cliente, 'el chat responde de verdad, a nombre de «Muestra»', m.chat.map(c => [c.name, c.mensaje_cliente]));
  const t = await visible(p);
  ok(/Tilapia/.test(t) && !/La app mejoró|varios días registrando/.test(t), 'lo anota, y sin anuncios en medio', t.slice(-400));
  await m.foto('6-chat');
  ok(!m.fugas.length && !m.errores.length, 'chat: nada más llegó al servidor', [m.fugas, m.errores]);
  await m.ctx.close();
})(),
(async () => {
  const m = await abrir('2026-12-28T10:40:00-05:00'), { p } = m;
  await p.waitForTimeout(3500);
  const dash = p.locator('[data-view="dash"]').first();
  for (let i = 0; i < 2; i++) {
    await dash.locator('[data-ver-mas]').nth(i).click(); await p.waitForTimeout(1500);
    for (const f of await dash.locator('[data-fila-grafica]').all()) await f.click();
    await p.waitForTimeout(500);
    const t = await visible(p);
    ok(!VACIO.test(t), `por dentro ${i ? 'Alimentación' : 'Entrenamiento'}: con todas sus gráficas`, (t.match(new RegExp(`.{0,60}(${VACIO.source}).{0,60}`, 'i')) || [])[0]);
    const alto = await dash.evaluate(e => e.scrollHeight);
    for (let k = 0; k * 760 < alto && k < 5; k++) { await dash.evaluate((e, y) => e.scrollTo(0, y), k * 760); await p.waitForTimeout(400); await m.foto(`7-detalle${i}-${k}`); }
    await dash.evaluate(e => e.scrollTo(0, 0));
    await p.getByRole('button', { name: /Volver/ }).first().click(); await p.waitForTimeout(900);
  }
  await m.ctx.close();
})(),
// ── 4. Entrar y salir desde la cuenta del coach ──
(async () => {
  const m = await abrir('2026-12-28T10:40:00-05:00', '/', () => {
    try {
      if (sessionStorage.getItem('mt:verComo') || /muestra=1/.test(location.search) || localStorage.getItem('mt:name')) return;
      const kv = { 'mt:name': '"Mauro Morón"', 'mt:goals': '{"kcal":2400,"p":165,"c":250,"g":70}', 'mt:sesion': 'v1.x', 'mt:primeraVezVista': '1', 'mt:repasoOfrecido': '1', 'mt:comprobacionVista': '1', 'mt:recorridoHecho': '1', cloudConsent: 'declined', 'mt:probarDireccionNueva': '1', 'mt:v2': '1', trainingOn: '1' };
      for (const k in kv) localStorage.setItem(k, kv[k]);
    } catch (e) {}
  }), { p } = m;
  await p.waitForTimeout(6500);
  const bot = p.locator('[data-abrir-muestra]');
  ok(await bot.count() === 1, 'el coach tiene «Muestra» al lado del CRM');
  await m.foto('0-boton');
  const caja = await bot.evaluate(e => { const r = e.getBoundingClientRect(); return [r.left, r.right, innerWidth]; });
  ok(caja[0] >= 0 && caja[1] <= caja[2], 'el botón se ve entero en la pantalla', caja);
  const huella = () => p.evaluate(() => JSON.stringify(['mt:name', 'mt:goals', 'mt:sesion', 'mt:history', 'mt:messages'].map(k => localStorage.getItem(k))));
  const h0 = await huella(); m.fugas.length = 0;
  await bot.evaluate(e => e.click()); await p.locator('[data-muestra="viejo"]').click(); await p.waitForTimeout(4000);
  ok(/Hola, Sofía/.test(await texto(p)), 'al tocarlo se abre la muestra');
  ok(!m.fugas.length, 'y ya nada va al servidor', m.fugas);
  await p.locator('[data-salir-muestra]').first().click(); await p.waitForTimeout(4000);
  const d = await texto(p);
  ok(/Hola, Mauro/.test(d) && !/Sofía/.test(d), '«Salir» vuelve a la cuenta del coach', d.slice(0, 200));
  const h1 = await huella();
  ok(JSON.parse(h0).slice(0, 3).join() === JSON.parse(h1).slice(0, 3).join() && !/Sof/.test(h1), 'y su cuenta quedó igual', [h0, h1]);
  await m.ctx.close();
})(),
]);
await b.close(); await srv.httpServer.close();
console.log(mal ? `\n${mal} MAL` : '\ntodo bien');
process.exit(mal ? 1 : 0);
