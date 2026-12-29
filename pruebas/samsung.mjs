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
  // Instalada desde Samsung Internet: declara que ya maneja el oscuro (así no
  // la pintan) y se ve EXACTAMENTE igual que en un teléfono en claro.
  (async () => {
    const UA = 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36', fotos = {};
    const ver = (cual, args, colorScheme) => con(args, { userAgent: UA, colorScheme, reducedMotion: 'reduce' }, '?muestra=1', async p => {
      await p.locator('[data-barra-v2]').waitFor({ timeout: 40000 }); await p.waitForTimeout(2500);
      if (colorScheme === 'dark') ok('Samsung: la página dice que ya maneja el oscuro', await p.evaluate(() => (window.__claroFijo ? getComputedStyle(document.documentElement).filter === 'invert(1)' : getComputedStyle(document.documentElement).colorScheme === 'light dark') && matchMedia('(prefers-color-scheme: dark)').matches));
      fotos[cual] = [await p.screenshot()];
      for (const s of ['entreno', 'comida']) { const b = p.locator(`[data-seccion-boton="${s}"]`); await b.tap(); await p.waitForTimeout(1500); fotos[cual].push(await p.screenshot()); if (D && cual !== 'claro') await p.screenshot({ path: `${D}/sam-${cual}-${s}.png` }); }
    });
    await Promise.all([ver('claro', [], 'light'), ver('oscuro', [], 'dark'), ver('forzado', ['--blink-settings=forceDarkModeEnabled=true'], 'dark')]);
    const b = await chromium.launch(), p = await b.newPage();
    for (const cual of ['oscuro', 'forzado']) for (let i = 0; i < 3; i++) {
      const dif = await p.evaluate(async (us) => { const px = await Promise.all(us.map(async u => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; })); let n = 0; for (let k = 0; k < px[0].length; k += 4) if (Math.abs(px[0][k] - px[1][k]) + Math.abs(px[0][k + 1] - px[1][k + 1]) + Math.abs(px[0][k + 2] - px[1][k + 2]) > 60) n++; return n / (px[0].length / 4); }, [fotos.claro[i], fotos[cual][i]].map(f => `data:image/png;base64,${f.toString('base64')}`));
      ok(`Samsung ${cual}, ${['Dash', 'Entreno', 'Comida'][i]}: igual que en claro`, dif < 0.01, `${(dif * 100).toFixed(2)} % distinto`);
    }
    await b.close();
  })(),
  // El teléfono nunca pregunta por los avisos: el botón no se queda pegado.
  con([], { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36' }, '?muestra=1', async p => {
    await p.locator('[data-barra-v2]').waitFor({ timeout: 40000 }); await p.waitForTimeout(1500); await p.locator('[data-campanita]').first().dispatchEvent('click');
    const b = p.getByRole('button', { name: 'Activar notificaciones' }); await b.waitFor({ timeout: 8000 }); await b.click(); await p.waitForTimeout(400);
    ok('avisos: mientras pregunta dice «Activando…»', await p.getByText('Activando…').count() === 1);
    await p.locator('[data-sin-pregunta]').waitFor({ timeout: 8000 }); if (D) await p.screenshot({ path: `${D}/sam-avisos.png` });
    ok('a los 6 segundos se suelta y ofrece Chrome', await p.getByRole('button', { name: 'Intentar de nuevo' }).isEnabled() && /^intent:.*com\.android\.chrome/.test(await p.locator('[data-sin-pregunta] a').getAttribute('href')));
    await p.locator('[aria-label="Cerrar"]').last().tap(); await p.waitForTimeout(600); ok('y la ventana se cierra con la X', await p.locator('[data-avisos-coach]').count() === 0 && await p.locator('[data-barra-v2]').isVisible());
  }, [() => { const N = function () {}; N.permission = 'default'; N.requestPermission = () => new Promise(() => {}); window.Notification = N; Object.defineProperty(navigator, 'serviceWorker', { value: { ready: new Promise(() => {}), register: async () => ({}), addEventListener() {}, getRegistrations: async () => [], getRegistration: async () => null }, configurable: true }); window.PushManager = window.PushManager || function () {}; }]),
  con([], { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36' }, '?v2=1', async p => {
    const b = p.locator('[data-abrir-chrome]'); await b.waitFor({ timeout: 30000 }); if (D) await p.screenshot({ path: `${D}/samsung-instalar.png` });
    ok('navegador de Samsung: «Primero, instala la app», y la instala desde Chrome', /Primero,\s*instala la app/.test(await p.locator('body').innerText()));
    await p.locator('[data-instalar-aqui]').click(); ok('sin Chrome, da los pasos para instalar ahí', (await p.locator('[data-abrir-chrome]').count()) === 0 && /Agregar página a/.test(await p.locator('body').innerText()));
    await p.goto('http://localhost:5252/?v2=1&desdeSamsung=1'); await p.waitForTimeout(3500); ok('si vuelve porque no tiene Chrome, no lo manda otra vez', (await p.locator('[data-abrir-chrome]').count()) === 0);
  }),
]);
srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
