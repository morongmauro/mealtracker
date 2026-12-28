// Lo que confundía (dic 2026): la tarjeta de la rutina trae su esquema; «Hoy» del Dash dice una sola cosa; la tarjeta de macros del chat es blanca.
//   node pruebas/entreno-claro.mjs        (FOTOS_DIR=… guarda capturas)
import { createRequire } from 'module';
import path from 'node:path';
import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.entreno-claro', F = process.env.FOTOS_DIR;
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };

await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 5241, strictPort: true } });
const b = await chromium.launch(), errores = [];
const caso = async (nombre, { ancho = 390, largo = false }, correr) => {
  const di = (n, c, x) => ok(`${nombre}: ${n}`, c, x);
  const ctx = await b.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  try {
    await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errores.push(`${nombre}: ${e.message}`));
    const W = ms => p.waitForTimeout(ms);
    await p.goto('http://localhost:5241/?muestra=1'); await W(3200);
    await p.evaluate(({ largo }) => {
      const f = window.fetch;
      window.fetch = async (u, o) => {
        const r = await f(u, o);
        try {
          const j = await r.clone().json();
          if (largo && j && j.partes) {
            Object.values(j.partes).forEach(l => l && l.forEach(x => { if (x.k === 'fuerza') x.texto = 'Fuerza, potencia y agilidad'; }));
            return new Response(JSON.stringify(j), { headers: { 'Content-Type': 'application/json' } });
          }
        } catch (e) { /* no era de entreno */ }
        return r;
      };
    }, { largo });
    const v = p.locator('[data-view="entrena"]');
    const foto = async (n) => { if (F) await p.screenshot({ path: `${F}/${nombre.replace(/\W+/g, '-')}-${n}.png` }); };
    const entreno = async () => { await p.locator('[data-seccion-boton="entreno"]').first().click(); await W(1800); };
    await correr({ p, v, W, di, foto, entreno });
  } catch (e) { di('se cortó: ' + e.message.split('\n').slice(0, 3).join(' | '), false); if (F) await ctx.pages()[0]?.screenshot({ path: `${F}/corte-${nombre.replace(/\W+/g, '-')}.png` }).catch(() => {}); } finally { await ctx.close(); }
};
await Promise.all([
  caso('tarjeta de hoy', {}, async ({ v, di, foto, entreno }) => {
    await entreno(); await foto('hoy');
    di('la tarjeta trae el esquema, sin nada que tocar', (await v.locator('[data-esquema-rutina] [data-esquema]').count()) === 4 && (await v.locator('[data-esquema-rutina] button').count()) === 0);
  }),
  caso('angosto', { ancho: 320, largo: true }, async ({ v, p, di, foto, entreno }) => {
    await foto('dash'); await entreno(); await foto('hoy');
    di('el esquema cabe con el nombre más largo', await v.locator('[data-esquema-rutina]').evaluate(e => { const c = e.closest('[data-hoy-rutina]').getBoundingClientRect(); return [...e.children].every(x => { const r = x.getBoundingClientRect(), t = x.lastElementChild; return r.left >= c.left && r.right <= c.right && t.scrollWidth <= t.clientWidth + 1; }); }));
    di('nada se sale de la pantalla', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }),
  caso('hoy y chat', {}, async ({ p, W, di, foto }) => {
    const t = p.locator('[data-prota-dash]');
    await t.locator('[data-hoy-nombres]', { hasText: 'Lower Body' }).waitFor({ timeout: 12000 }).catch(() => {});
    di('el Dash dice «Hoy» y todo lo del día por su nombre', /^Hoy\s+Lower Body, meta nutricional/.test((await t.innerText()).trim()) && (await t.locator('[data-recordatorio]').count()) === 0, await t.innerText());
    di('se toca en 44 px', (await t.locator('[data-hoy-mas]').boundingBox()).height >= 44);
    await foto('dash'); const alto = (await t.boundingBox()).height;
    await t.locator('[data-hoy-mas]').click(); await W(400);
    di('la flecha abre todo lo del día, con la meta de comida y su avance', (await t.locator('[data-recordatorio]').count()) > 2 && /Llevas \d de \d/.test(await t.innerText()) && /Meta nutricional\s+[\d.]+ de [\d.]+ kcal/.test(await t.innerText()), await t.innerText());
    await foto('dash-abierta'); await t.locator('[data-hoy-mas]').click(); await W(300);
    di('cerrada vuelve a su tamaño', Math.abs((await t.boundingBox()).height - alto) < 1 && alto < 96, String(alto));
    await p.locator('[data-seccion-boton="comida"]').click(); await W(1000); await p.getByRole('button', { name: 'Chat', exact: true }).last().click(); await W(1500);
    di('la tarjeta de macros del chat es blanca y sólida', await p.locator('[data-tarjeta-macros]').evaluate(e => { const c = getComputedStyle(e); return c.backgroundColor === 'rgb(255, 255, 255)' && c.backgroundImage === 'none' && parseFloat(c.borderTopLeftRadius) <= 28; }));
    await foto('chat');
    await p.locator('[data-seccion-boton="dash"]').first().click(); await W(900); await t.locator('[data-hoy-mas]').click(); await W(300); await t.locator('button[data-recordatorio="hoy-rutina"]').click(); await W(1200);
    di('tocar «Lower Body» lleva a Entreno', await p.locator('[data-hoy-te-toca]').isVisible());
  }),
]);
ok('sin errores de la app', errores.length === 0, errores.join(' | '));
await b.close(); srv.httpServer.close();
console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
