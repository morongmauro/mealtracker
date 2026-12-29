// SIEMPRE CLARA: recorre la app y Aprende en tres teléfonos y compara fotos.
//  normal   Chrome (sin la capa)
//  samsung  navegador de Samsung que NO repinta → debe verse idéntica
//  repinta  navegador de Samsung que repinta de negro → debe seguir clara
//   DIR=carpeta-del-build CENTRO=carpeta-del-centro FOTOS_DIR=… node pruebas/claro-fijo.mjs
import { createRequire } from 'module'; import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
const { chromium } = createRequire(import.meta.url)('playwright');
const RAIZ = path.join(import.meta.dirname, '..'), DIR = path.resolve(RAIZ, process.env.DIR || 'dist'), CENTRO = process.env.CENTRO || path.join(RAIZ, '..', 'centrorecursosentrenametodo'), O = process.env.FOTOS_DIR;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let f = path.join(DIR, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIR, 'index.html'); r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => srv.listen(0, r)); const URLA = `http://127.0.0.1:${srv.address().port}/?muestra=1`;
const CH = 'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36', SA = CH.replace('Chrome/', 'SamsungBrowser/28.0 Chrome/');
let mal = 0; const ok = (n, v, d = '') => { if (!v) mal++; console.log(v ? 'ok  ' : 'MAL ', n, v ? '' : d); };
const fotos = {};
// Un navegador que no hace caso: se le quita a la página toda declaración de colores.
const sorda = (t) => t.replace(/<meta name="color-scheme"[^>]*>/g, '').replace(/color-scheme: ?(only light|light dark|dark !important);?/g, '');
async function corre(modo, tramo) {
  const b = await chromium.launch({ args: modo === 'repinta' ? ['--blink-settings=forceDarkModeEnabled=true'] : [] });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, userAgent: modo === 'normal' ? CH : SA, colorScheme: modo === 'repinta' ? 'dark' : 'light', serviceWorkers: 'block', reducedMotion: 'reduce', timezoneId: 'America/Bogota' });
  await c.route('**/*', async (r) => {
    const u = new URL(r.request().url()); let cuerpo, tipo;
    if (/centro/.test(u.hostname)) { const f = path.join(CENTRO, decodeURIComponent(u.pathname === '/' ? '/index.html.html' : u.pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' }); cuerpo = fs.readFileSync(f); tipo = T[path.extname(f)] || 'application/octet-stream'; }
    else if (/ytimg/.test(u.hostname)) { cuerpo = fs.readFileSync(path.join(CENTRO, 'podcast/portadas/cafe-beneficios.jpg')); tipo = 'image/jpeg'; }
    else if (u.hostname !== '127.0.0.1') return r.abort();
    else if (modo !== 'repinta' || !/^(document|script|stylesheet)$/.test(r.request().resourceType())) return r.continue();
    else { const x = await r.fetch(); cuerpo = await x.body(); tipo = x.headers()['content-type']; }
    if (modo === 'repinta' && /html|css|javascript/.test(tipo)) cuerpo = sorda(cuerpo.toString());
    r.fulfill({ body: cuerpo, contentType: tipo, headers: { 'access-control-allow-origin': '*' } });
  });
  const p = await c.newPage(); p.setDefaultTimeout(9000); const W = (ms) => p.waitForTimeout(ms); p.on('pageerror', e => { mal++; console.log('MAL  error', modo, e.message.slice(0, 160)); });
  await p.addInitScript(() => { Math.random = () => 0.42; });
  await p.goto(URLA); await p.locator('[data-seccion-boton="comida"]').first().waitFor({ timeout: 25000 }); await W(3200);
  const foto = async (n) => { await W(700); (fotos[n] = fotos[n] || {})[modo] = await p.screenshot({ path: O ? `${O}/${n}-${modo}.png` : undefined }); };
  const baja = (y) => p.evaluate(y => { const e = [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 60 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 400 && e.checkVisibility()).pop(); (e || document.scrollingElement).scrollTop += y; }, y);
  const sec = (k) => p.evaluate(k => document.querySelector(`[data-seccion-boton="${k}"]`).click(), k), sub = (t) => p.getByText(t, { exact: true }).last().click();
  const paso = async (n, f) => { try { await f(); } catch (e) { mal++; console.log('MAL  no se pudo', modo, n, e.message.split('\n')[0].slice(0, 140)); } };
  if (tramo === 1) {
    await paso('dash', async () => { await foto('dash'); await baja(640); await foto('dash-2'); await baja(640); await foto('dash-3'); });
    await paso('avisos', async () => { await baja(-3000); await p.locator('[data-view="dash"] [data-boton-cristal]', { hasText: 'Avisos' }).first().click(); await W(1300); await foto('avisos'); await p.locator('button[aria-label="Cerrar"]').last().click(); await W(700); });
    await paso('graficas', async () => { await p.evaluate(() => document.querySelector('[data-ver-mas="comida"]').click()); await W(1500); await foto('graficas'); await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /^Volver/.test(b.getAttribute('aria-label') || b.textContent)).click()); await W(900); });
    await paso('entreno', async () => { await sec('entreno'); await W(1600); await foto('entreno'); await sub('Calendario'); await W(1200); await foto('entreno-cal'); await sub('Galería'); await W(1500); await foto('galeria'); await sub('Hoy'); await W(900); });
    await paso('rutina', async () => { await p.locator('[data-hoy-empezar]').first().click(); await W(2600); await foto('rutina'); await p.getByText('Ver ficha').first().click(); await W(1500); await foto('ficha'); await p.locator('button[aria-label="Cerrar"]').last().click(); await W(700); await baja(700); await foto('rutina-2'); });
  } else if (tramo === 2) {
    await paso('comida', async () => { await sec('comida'); await W(1600); await foto('comida'); await sub('Chat'); await W(1300); await foto('chat'); await sub('Recetas'); await W(1600); await foto('recetas'); });
    await paso('receta', async () => { await p.getByText('Wrap crujiente de atún').first().click(); await p.locator('[data-receta-macros]').waitFor(); await W(900); await foto('receta'); await baja(500); await foto('receta-2'); });
  } else {
    await paso('aprende', async () => { await sec('aprende'); await W(3800); await foto('aprende'); const f = p.frames().find(x => /centro/.test(x.url())); await f.evaluate(() => window.scrollBy(0, 640)); await foto('aprende-2'); await f.evaluate(() => window.scrollTo(0, 0)); for (const k of ['Videos', 'Guía', 'Programa']) { await sub(k); await W(1500); await foto('aprende-' + k.toLowerCase().replace('í', 'i')); } });
  }
  await b.close();
}
for (const g of [[1], [2, 3]]) await Promise.all(g.flatMap(t => ['normal', 'samsung', 'repinta'].map(m => corre(m, t))));
// Comparar en un navegador limpio.
const b = await chromium.launch(), p = await b.newPage();
const mide = (a, c) => p.evaluate(async ([a, c]) => { const L = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const x = k.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }; const A = await L(a), C = await L(c); let d = 0, la = 0, lc = 0, osc = 0; const n = A.length / 4; for (let i = 0; i < A.length; i += 4) { if (Math.max(Math.abs(A[i] - C[i]), Math.abs(A[i + 1] - C[i + 1]), Math.abs(A[i + 2] - C[i + 2])) > 16) d++; const x = .3 * A[i] + .59 * A[i + 1] + .11 * A[i + 2], y = .3 * C[i] + .59 * C[i + 1] + .11 * C[i + 2]; la += x; lc += y; if (x > 200 && y < 110) osc++; } return { dif: +(100 * d / n).toFixed(2), luzA: Math.round(la / n), luzC: Math.round(lc / n), osc: +(100 * osc / n).toFixed(2) }; }, [a.toString('base64'), c.toString('base64')]);
for (const [n, f] of Object.entries(fotos)) {
  if (!f.normal || !f.samsung || !f.repinta) { ok(n + ': hay las tres fotos', false); continue; }
  const s = await mide(f.normal, f.samsung), r = await mide(f.normal, f.repinta);
  ok(`${n}: sin repintar se ve igual (${s.dif} % distinto)`, s.dif < 1.5, JSON.stringify(s));
  ok(`${n}: repintada sigue clara (luz ${r.luzA} → ${r.luzC}, ${r.osc} % quedó oscuro)`, r.osc < 3 && r.luzC > r.luzA - 12, JSON.stringify(r));
}
await b.close(); srv.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
