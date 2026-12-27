// La rutina, un ejercicio a la vez: solo está abierto lo que toca, la serie que
// sigue va resaltada, «¿Está ocupada?» adelanta otro de la misma rutina y el
// pendiente espera arriba, y al terminar el circuito sigue la fuerza. Con la muestra.
//   node pruebas/rutina-uno.mjs
import { createRequire } from 'module';
import path from 'node:path';
import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.rutina-uno';
await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 5232, strictPort: true } });
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
const b = await chromium.launch(), errores = [];
try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { window.__mtSinAnotando = true; });
  await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errores.push(e.message));
  const W = ms => p.waitForTimeout(ms), abiertos = p.locator('[data-uno="1"]');
  await p.goto('http://localhost:5232/?muestra=1'); await W(3300);
  await p.locator('[data-seccion-boton="entreno"]').first().click(); await W(1200);
  await p.getByRole('button', { name: /Empezar la rutina/ }).first().click(); await W(2500);
  await p.evaluate(() => document.querySelector('[data-tip-entendido]')?.click());
  const marcar = async () => {
    const f = p.locator('[data-activa="1"]').first(), c = f.locator('input');
    for (let i = 0; i < await c.count(); i++) if (!(await c.nth(i).inputValue())) await c.nth(i).fill('12');
    await f.locator('button[aria-label^="Marcar"]').click(); await W(500);
    const s = p.getByRole('button', { name: 'Saltar' }); if (await s.count()) await s.first().click().catch(() => {}); await W(700);
  };
  ok('una sola serie resaltada', (await p.locator('[data-activa="1"]').count()) === 1, String(await p.locator('[data-activa="1"]').count()));
  ok('los demás, plegados', (await p.locator('[data-cerrado],[data-estacion-cerrada]').count()) >= 5);
  for (let i = 0; i < 12 && await p.locator('[data-estacion]').count(); i++) await marcar();
  ok('al terminar el calentamiento se abre solo el primero de fuerza', (await abiertos.count()) === 1 && (await p.locator('[data-estacion]').count()) === 0);
  const primero = await abiertos.first().getAttribute('data-ejercicio');
  await p.locator('[data-ocupada]').first().click(); await W(500); await p.locator('[data-hacer-primero]').click(); await W(900);
  const otro = await abiertos.first().getAttribute('data-ejercicio');
  ok('«¿Está ocupada?» abre otro de la misma rutina', otro !== primero && (await abiertos.count()) === 1, `${primero} → ${otro}`);
  const espera = p.locator('[data-espera]');
  ok('y el pendiente te espera a la vista', (await p.getByText(/Te espera/).count()) === 1);
  await marcar();
  ok('al marcar, la resaltada pasa a la serie 2 del mismo ejercicio', (await abiertos.first().getAttribute('data-ejercicio')) === otro && /serie 2/.test(await p.locator('[data-activa="1"] button[aria-label^="Marcar"]').first().getAttribute('aria-label')));
  await (await espera.count() ? espera.first() : p.getByRole('button', { name: /Te espera|Volver a/ }).last()).click(); await W(900);
  ok('«Volver» abre el que esperaba', (await abiertos.first().getAttribute('data-ejercicio')) === primero, String(await abiertos.first().getAttribute('data-ejercicio')));
  ok('sin errores de JavaScript', !errores.length, errores.join(' | '));
} catch (e) { ok('se cortó: ' + e.message.split('\n').slice(0, 4).join(' | '), false); }
await b.close(); srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
