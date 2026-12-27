// Entreno › Hoy › «Tu semana»: siete círculos en una fila; tocar un día abre
// solo ese día y «Ver los siete días» los muestra todos. Con la muestra.
//   node pruebas/semana-fila.mjs
import { createRequire } from 'module';
import path from 'node:path';
import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.semana-fila';
await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 5231, strictPort: true } });
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
const p = await ctx.newPage(); p.setDefaultTimeout(8000);
await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
await p.goto('http://localhost:5231/?muestra=1'); await p.waitForTimeout(3300);
const hoyRut = p.locator('[data-prota-dash] [data-recordatorio="hoy-rutina"] button');
ok('el Dash dice qué toca en un renglón, sin botón negro', (await p.locator('[data-prota-ir]').count()) === 0 && /^Entrenar: /.test((await hoyRut.innerText()).trim()));
await hoyRut.click(); await p.waitForTimeout(1200);
ok('y al tocarlo lleva a Entreno, donde está «Empezar la rutina»', await p.getByRole('button', { name: /Empezar la rutina/ }).first().isVisible());
await p.locator('[data-seccion-boton="dash"]').first().click(); await p.waitForTimeout(900);
ok('el aro de arriba, sin el punto blanco', (await p.locator('[data-cabecera-hoy="dash"] [data-anillo]').count()) >= 1 && (await p.locator('[data-cabecera-hoy="dash"] [data-punta-blanca]').count()) === 0);
ok('Dash › Tu semana: una fila de rutinas y otra de comida, siete días cada una', await p.evaluate(() => ['rutinas', 'comida'].every(k => document.querySelectorAll(`[data-semana-fila="${k}"] [data-dia]`).length === 7)));
await p.locator('[data-seccion-boton="entreno"]').first().click(); await p.waitForTimeout(1200);
const fila = p.locator('[data-dia-fila]'), dias = p.locator('[data-vista="semana"] [data-fecha]');
ok('siete días en una línea, sin salirse, de 44 px o más', await fila.evaluateAll(l => l.length === 7 && l.every(e => { const r = e.getBoundingClientRect(); return r.right <= innerWidth && r.width >= 40 && r.height >= 44; }) && new Set(l.map(e => Math.round(e.getBoundingClientRect().top))).size === 1));
ok('los renglones están plegados', (await dias.count()) === 0);
await fila.nth(0).click(); ok('tocar un día abre solo ese día', (await dias.count()) === 1);
await fila.nth(0).click(); ok('y tocarlo otra vez lo cierra', (await dias.count()) === 0);
await p.locator('[data-ver-siete]').click(); ok('«Ver los siete días» los muestra todos', (await dias.count()) === 7);
ok('la tarjeta de hoy lleva la foto de su tipo de rutina', /\/rutinas\/lower\.webp/.test(await p.locator('[data-hoy-rutina]').getAttribute('data-foto') || await p.evaluate(() => document.querySelector('[data-foto]')?.dataset.foto || '')));
await b.close(); srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
