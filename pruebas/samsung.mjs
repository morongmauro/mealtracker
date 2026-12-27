// Teléfono Samsung: letra grande y modo oscuro.
//   · con la letra del teléfono más grande, la barra de abajo no corta nada;
//   · con el teléfono en oscuro (y el navegador forzándolo), la app sigue clara;
//   · en el navegador de Samsung, la app se instala desde Chrome.
//   node pruebas/samsung.mjs
import { createRequire } from 'module'; import path from 'node:path'; import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.samsung', D = process.env.FOTOS_DIR;
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 5252, strictPort: true } });
const con = async (args, opc, ruta, f, antes) => {
  const b = await chromium.launch({ args });
  const ctx = await b.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, colorScheme: 'dark', serviceWorkers: 'block', ...opc });
  await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  const p = await ctx.newPage(); if (antes) await p.addInitScript(...antes); await p.goto(`http://localhost:5252/${ruta}`);
  try { await f(p); } catch (e) { ok('se cortó: ' + e.message.split('\n')[0], false); } await b.close();
};
const luz = async p => { const [r, g, b] = await p.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; }, 'data:image/png;base64,' + (await p.screenshot()).toString('base64')); return Math.round((r + g + b) / 3); };
await Promise.all([
  con(['--blink-settings=forceDarkModeEnabled=true'], {}, '?muestra=1', async p => {
    await p.locator('[data-barra-v2]').waitFor({ timeout: 30000 }); await p.waitForTimeout(2500);
    ok('teléfono en oscuro: la app sigue clara', (await luz(p)) > 200, String(await luz(p)));
  }),
  // Con «letra grande» el teléfono pinta más ancho que lo que mide el lienzo:
  // aquí el lienzo mide de menos, que es la misma diferencia.
  ...[360, 393].flatMap(w => [1, 1.15, 1.3].map(k => con([], { viewport: { width: w, height: 760 } }, '?muestra=1', async p => {
    const botones = p.locator('[data-seccion-boton="aprende"]'); await botones.waitFor({ timeout: 40000 }); await botones.click();
    await p.locator('[data-barra-v2] button', { hasText: 'Programa' }).click(); await p.waitForTimeout(900);
    const m = await p.evaluate(() => { const n = document.querySelector('[data-barra-v2] nav').getBoundingClientRect(), g = document.querySelector('.bv2-grupo'); const t = [...g.querySelectorAll('button')].map(b => b.getBoundingClientRect()); const c = g.getBoundingClientRect(); return { izq: Math.round(t[0].left - c.left), der: Math.round(c.right - t[t.length - 1].right), sale: Math.round(c.right - n.right), letra: getComputedStyle(g.querySelector('button')).fontSize }; });
    ok(`${w} px, letra del teléfono ×${k}: las cuatro opciones enteras`, m.izq >= 0 && m.der >= 0 && m.sale <= 0, JSON.stringify(m)); if (D) await p.screenshot({ path: `${D}/barra-${w}-${k}.png` });
  }, [(z) => { const f = CanvasRenderingContext2D.prototype.measureText; CanvasRenderingContext2D.prototype.measureText = function (t) { const m = f.call(this, t); return { width: m.width / z }; }; }, k]))),
  // «Zoom de pantalla» grande: el teléfono da 320 px y la app se dibuja a 360.
  con([], { viewport: { width: 320, height: 640 }, screen: { width: 320, height: 640 }, userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36' }, '?muestra=1', async p => {
    await p.locator('[data-barra-v2]').waitFor({ timeout: 40000 });
    const m = await p.evaluate(() => [innerWidth, document.documentElement.scrollWidth, +visualViewport.scale.toFixed(2)]);
    ok('teléfono con la pantalla agrandada: la app conserva sus proporciones y no se sale', m[0] === 360 && m[1] === 360 && m[2] < 0.9, JSON.stringify(m));
    await p.locator('[data-seccion-boton="comida"]').tap(); await p.waitForTimeout(900);
    ok('y los toques caen donde deben', await p.evaluate(() => !!document.querySelector('[data-barra-v2] [aria-label="Alimentación"][role="group"]')));
  }),
  con([], { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36' }, '?v2=1', async p => {
    const b = p.locator('[data-abrir-chrome]'); await b.waitFor({ timeout: 30000 }); if (D) await p.screenshot({ path: `${D}/samsung-instalar.png` });
    ok('navegador de Samsung: «Primero, instala la app», y la instala desde Chrome', /Primero,\s*instala la app/.test(await p.locator('body').innerText()));
    await p.locator('[data-instalar-aqui]').click(); ok('sin Chrome, da los pasos para instalar ahí', (await p.locator('[data-abrir-chrome]').count()) === 0 && /Agregar página a/.test(await p.locator('body').innerText()));
    await p.goto('http://localhost:5252/?v2=1&desdeSamsung=1'); await p.waitForTimeout(3500); ok('si vuelve porque no tiene Chrome, no lo manda otra vez', (await p.locator('[data-abrir-chrome]').count()) === 0);
  }),
]);
srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
