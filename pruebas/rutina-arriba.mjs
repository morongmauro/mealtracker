// Lo de arriba en la rutina: «Volver» grande y el reloj, sueltos. Al bajar,
// cuando el camino de las partes ya no se ve, aparece en cuál va y cuánto lleva.
//   node pruebas/rutina-arriba.mjs        (FOTOS_DIR=… guarda capturas)
import { createRequire } from 'module';
import path from 'node:path';
import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.rutina-arriba', F = process.env.FOTOS_DIR;
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 5247, strictPort: true } });
const b = await chromium.launch();
await Promise.all([320, 360, 390].map(async (ancho) => {
  const ctx = await b.newContext({ viewport: { width: ancho, height: 800 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  const p = await ctx.newPage(), errores = []; p.setDefaultTimeout(9000); p.on('pageerror', e => errores.push(e.message));
  const W = ms => p.waitForTimeout(ms), di = (n, c, x) => ok(`${ancho}: ${n}`, c, x), foto = async n => { if (F) await p.screenshot({ path: `${F}/arriba-${ancho}-${n}.png` }); };
  try {
    await p.goto('http://localhost:5247/?muestra=1'); await W(3300);
    await p.locator('[data-seccion-boton="entreno"]').first().click(); await W(1500); await p.locator('[data-hoy-rutina]').click(); await W(2200);
    await p.evaluate(() => document.querySelector('[data-tip-entendido]')?.click());
    const v = p.locator('[data-view="entrena"]'), vol = v.locator('[data-volver-semana]').first(), donde = v.locator('[data-donde-vas]');
    const c = await vol.boundingBox();
    di('«Volver» mide 44 px y está a la vista', c.height === 44 && c.x === 12 && c.y < 16, JSON.stringify(c));
    di('no tapa el nombre de la rutina', await p.evaluate(() => { const t = document.querySelector('[data-rutina-minutos]').previousElementSibling.getBoundingClientRect(), r = document.querySelector('[data-volver-semana]').getBoundingClientRect(); return t.top >= r.bottom + 4; }));
    di('arriba del todo no repite el camino', (await donde.getAttribute('data-donde-vas')) === 'no' && (await v.locator('[data-reloj-sesion]').count()) === 0);
    await foto('abrir');
    await v.locator('[data-activa="1"]').first().locator('button[aria-label^="Marcar"]').click(); await W(900);
    di('con la primera serie sale el reloj', /^0:\d\d$/.test((await v.locator('[data-reloj-sesion]').innerText()).trim()));
    await p.mouse.move(ancho / 2, 500); await p.mouse.wheel(0, 420); await W(900);
    await p.evaluate(() => { let e = document.querySelector('[data-camino]'); while (e && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1)) e = e.parentElement; (e || document.scrollingElement).scrollTop = 420; }); await W(700);
    di('al bajar dice en cuál va y cuánto lleva', (await donde.getAttribute('data-donde-vas')) === 'si' && /\d de \d/.test(await donde.innerText()) && (ancho < 360 || /^Movilidad/.test(await donde.innerText())), await donde.innerText());
    di('las tres piezas caben sin encimarse', await p.evaluate(() => { const x = ['[data-volver-semana]', '[data-donde-vas]', '[data-reloj-sesion]'].map(s => document.querySelector(`[data-avance-rutina] ${s}`)), r = x.map(e => e.getBoundingClientRect()); return r[0].right < r[1].left && r[1].right < r[2].left && r[2].right <= innerWidth - 11 && x[1].scrollWidth <= x[1].clientWidth + 1; }));
    await foto('bajar');
    await vol.click(); await W(1200); di('«Volver» lleva a Hoy', await p.locator('[data-hoy-te-toca]').isVisible());
    di('sin errores de JavaScript', !errores.length, errores.join(' | '));
  } catch (e) { di('se cortó: ' + e.message.split('\n').slice(0, 3).join(' | '), false); await foto('corte').catch(() => {}); } finally { await ctx.close(); }
}));
await b.close(); srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
