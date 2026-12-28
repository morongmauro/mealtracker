// Lo que confundía al entrenar (dic 2026): el descanso que no arrancó queda a un toque; el contador se puede
// apagar; «Hoy» del Dash dice una sola cosa; la tarjeta de macros del chat es blanca.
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
const caso = async (nombre, { ancho = 390, series = 4, corta = false, largo = false, apagado = false }, correr) => {
  const di = (n, c, x) => ok(`${nombre}: ${n}`, c, x);
  const ctx = await b.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  try {
    await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errores.push(`${nombre}: ${e.message}`));
    const W = ms => p.waitForTimeout(ms);
    await p.goto('http://localhost:5241/?muestra=1'); await W(3200);
    if (apagado) await p.evaluate(() => localStorage.setItem('mt:contadorDescanso', '0'));   // la muestra guarda en memoria: después de abrir
    await p.evaluate(({ series, corta, largo }) => {
      const f = window.fetch;
      window.fetch = async (u, o) => {
        const r = await f(u, o);
        try {
          const j = await r.clone().json();
          if (corta && j && j.rutina && j.rutina.ejercicios) {
            j.rutina.ejercicios = j.rutina.ejercicios.filter(x => !x.bloque_id && x.ejercicio.tipo === 'fuerza').slice(0, 2).map(x => ({ ...x, series }));
            j.rutina.bloques = []; j.cardio = [];
            return new Response(JSON.stringify(j), { headers: { 'Content-Type': 'application/json' } });
          }
          if (largo && j && j.partes) {
            Object.values(j.partes).forEach(l => l && l.forEach(x => { if (x.k === 'fuerza') x.texto = 'Fuerza, potencia y agilidad'; }));
            return new Response(JSON.stringify(j), { headers: { 'Content-Type': 'application/json' } });
          }
        } catch (e) { /* no era de entreno */ }
        return r;
      };
    }, { series, corta, largo });
    const v = p.locator('[data-view="entrena"]');
    const foto = async (n) => { if (F) await p.screenshot({ path: `${F}/${nombre.replace(/\W+/g, '-')}-${n}.png` }); };
    const marcar = async (espera = 700) => {
      const x = v.locator('[data-activa="1"]').first(), c = x.locator('input');
      for (let i = 0; i < await c.count(); i++) if (!(await c.nth(i).inputValue())) await c.nth(i).fill(i ? '80' : '10');
      await x.locator('button[aria-label^="Marcar"]').click(); await W(espera);
    };
    const entreno = async () => { await p.locator('[data-seccion-boton="entreno"]').first().click(); await W(1800); };
    const entrar = async () => { if (!(await p.locator('[data-hoy-rutina]').count())) await entreno(); await p.locator('[data-hoy-rutina]').click(); await W(2000); await p.evaluate(() => document.querySelector('[data-tip-entendido]')?.click()); };
    await correr({ p, v, W, di, foto, marcar, entreno, entrar });
  } catch (e) { di('se cortó: ' + e.message.split('\n').slice(0, 3).join(' | '), false); if (F) await ctx.pages()[0]?.screenshot({ path: `${F}/corte-${nombre.replace(/\W+/g, '-')}.png` }).catch(() => {}); } finally { await ctx.close(); }
};
await Promise.all([
  caso('contador', { corta: true }, async ({ v, p, W, di, foto, marcar, entrar }) => {
    await entrar(); await marcar();
    di('al marcar una serie arranca solo', (await p.locator('[data-descanso="contando"]').count()) === 1 && (await v.locator('[data-descansar]').count()) === 0);
    await marcar();
    di('dos seguidas: no se impone, pero queda el botón', (await p.locator('[data-descanso]').count()) === 0 && /Descansar \d:\d\d/.test(await v.locator('[data-descansar]').innerText()));
    await foto('boton');
    await v.locator('[data-descansar]').click(); await W(400);
    di('el botón lo pone a contar y se va', (await p.locator('[data-descanso="contando"]').count()) === 1 && (await v.locator('[data-descansar]').count()) === 0);
    await p.getByRole('button', { name: 'Saltar' }).first().click(); await W(400);
    di('al saltarlo no vuelve a insistir', (await p.locator('[data-descanso],[data-descansar]').count()) === 0);
    await marcar(300); await marcar(2600);
    di('si con la segunda terminó el ejercicio, el botón va en el que sigue', (await v.locator('[data-uno="1"] [data-descansar]').count()) === 1, await v.locator('[data-uno="1"]').first().getAttribute('data-ejercicio').catch(() => ''));
    await foto('siguiente');
    for (let k = 0; k < 4; k++) await marcar(300);
    di('en la última de la rutina no hay nada que descansar', (await p.locator('[data-descanso],[data-descansar]').count()) === 0);
  }),
  caso('mi propio tiempo', { corta: true, apagado: true }, async ({ v, p, W, di, foto, marcar, entrar, entreno }) => {
    await entreno(); await p.locator('[data-ajustes-entreno]').click(); await W(900);
    const s = p.locator('[data-ajuste-entreno="contador"] [role="switch"], [data-ajuste-entreno="contador"] button').first();
    di('en Ajustes aparece apagado', (await s.getAttribute('aria-checked')) === 'false', await s.getAttribute('aria-checked'));
    await foto('ajustes'); await s.click(); await W(200);
    di('se prende con un toque y se guarda', await p.evaluate(() => localStorage.getItem('mt:contadorDescanso') === '1'));
    await s.click(); await W(200); await p.keyboard.press('Escape'); await W(700);
    if (await p.getByRole('dialog').count()) { await p.getByRole('dialog').getByRole('button', { name: /Cerrar/ }).first().click(); await W(700); }
    await entrar(); await marcar();
    di('apagado: no arranca solo, queda a un toque', (await p.locator('[data-descanso]').count()) === 0 && (await v.locator('[data-descansar]').count()) === 1);
  }),
  caso('tarjeta de hoy', {}, async ({ v, p, W, di, foto, marcar, entreno, entrar }) => {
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
    await p.locator('[data-prota-dash] [data-recordatorio="hoy-rutina"]').waitFor({ timeout: 8000 });
    di('el Dash dice una sola cosa', /^Hoy: Lower Body/.test((await t.innerText()).trim()) && /Después, /.test(await t.innerText()) && (await t.locator('[data-recordatorio]').count()) === 1, await t.innerText());
    di('se toca en 44 px', (await t.locator('[data-hoy-mas]').boundingBox()).height >= 44);
    await foto('dash'); const alto = (await t.boundingBox()).height;
    await t.locator('[data-hoy-mas]').click(); await W(400);
    di('«Después…» abre todo lo del día y se puede cerrar', (await t.locator('[data-recordatorio]').count()) > 2 && /Ver menos/.test(await t.innerText()));
    await foto('dash-abierta'); await t.locator('[data-hoy-mas]').click(); await W(300);
    di('cerrada vuelve a su tamaño', Math.abs((await t.boundingBox()).height - alto) < 1 && alto < 96, String(alto));
    await p.locator('[data-seccion-boton="comida"]').click(); await W(1000); await p.getByRole('button', { name: 'Chat', exact: true }).last().click(); await W(1500);
    di('la tarjeta de macros del chat es blanca y sólida', await p.locator('[data-tarjeta-macros]').evaluate(e => { const c = getComputedStyle(e); return c.backgroundColor === 'rgb(255, 255, 255)' && c.backgroundImage === 'none' && parseFloat(c.borderTopLeftRadius) <= 28; }));
    await foto('chat');
    await p.locator('[data-seccion-boton="dash"]').first().click(); await W(900); await p.locator('[data-prota-dash] button[data-recordatorio="hoy-rutina"]').click(); await W(1200);
    di('tocar «Hoy: Lower Body» lleva a Entreno', await p.locator('[data-hoy-te-toca]').isVisible());
  }),
]);
ok('sin errores de la app', errores.length === 0, errores.join(' | '));
await b.close(); srv.httpServer.close();
console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
