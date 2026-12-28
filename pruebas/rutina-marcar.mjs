// Marcar una serie (dic 2026). Una sola regla para todos los ejercicios: si hizo lo
// que dice, ✓; si no, toca el número. Y el contador negro no desaparece al marcar dos
// series seguidas: queda en su sitio, esperando.
//   node pruebas/rutina-marcar.mjs        (FOTOS_DIR=… guarda capturas)
import { createRequire } from 'module';
import path from 'node:path';
import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.rutina-marcar', F = process.env.FOTOS_DIR;
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };

await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 5243, strictPort: true } });
const b = await chromium.launch(), errores = [];
const caso = async (nombre, { ancho = 390, series = 4, cuerpo = null }, correr) => {
  const di = (n, c, x) => ok(`${nombre}: ${n}`, c, x);
  const ctx = await b.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  try {
    await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errores.push(`${nombre}: ${e.message}`));
    const W = ms => p.waitForTimeout(ms);
    await p.goto('http://localhost:5243/?muestra=1'); await W(3200);
    await p.evaluate(({ series, cuerpo }) => {
      const f = window.fetch; window.__series = [];
      window.fetch = async (u, o) => {
        if (o && o.body) { try { const x = JSON.parse(o.body); if (x && x.serie_num) window.__series.push(x); else if (x && Array.isArray(x.series)) window.__series.push(...x.series); } catch (e) { /* no era json */ } }
        const r = await f(u, o);
        try {
          const j = await r.clone().json();
          if (j && j.rutina && j.rutina.ejercicios) {
            j.rutina.ejercicios = j.rutina.ejercicios.filter(x => !x.bloque_id && x.ejercicio.tipo === 'fuerza').slice(0, 2).map((x, i) => ({ ...x, series,
              ...(cuerpo && !i ? { reps: cuerpo.reps, ultima_vez: cuerpo.ultima || null, ejercicio: { ...x.ejercicio, nombre: cuerpo.nombre || 'Glute Bridge', alias: null, equipo: ['peso_corporal'] } } : {}) }));
            j.rutina.bloques = []; j.cardio = [];
            return new Response(JSON.stringify(j), { headers: { 'Content-Type': 'application/json' } });
          }
        } catch (e) { /* no era de entreno */ }
        return r;
      };
    }, { series, cuerpo });
    const v = p.locator('[data-view="entrena"]');
    const foto = async (n) => { if (F) await p.screenshot({ path: `${F}/${nombre.replace(/\W+/g, '-')}-${n}.png` }); };
    const fila = () => v.locator('[data-activa="1"]').first();
    const marcar = async (espera = 700, llenar = true) => {
      const c = fila().locator('input');
      if (llenar) for (let i = 0; i < await c.count(); i++) if (!(await c.nth(i).inputValue())) await c.nth(i).fill(i ? '80' : '10');
      await fila().locator('button[aria-label^="Marcar"]').click(); await W(espera);
    };
    await p.locator('[data-seccion-boton="entreno"]').first().click(); await W(1800);
    await p.locator('[data-hoy-rutina]').click(); await W(2000); await p.evaluate(() => document.querySelector('[data-tip-entendido]')?.click()); await W(300);
    await correr({ p, v, W, di, foto, marcar, fila, reloj: (e) => p.locator(`[data-descanso${e ? `="${e}"` : ''}]`) });
  } catch (e) { di('se cortó: ' + e.message.split('\n').slice(0, 3).join(' | '), false); if (F) await ctx.pages()[0]?.screenshot({ path: `${F}/corte-${nombre.replace(/\W+/g, '-')}.png` }).catch(() => {}); } finally { await ctx.close(); }
};
await Promise.all([
  caso('contador', {}, async ({ p, W, di, foto, marcar, reloj }) => {
    await marcar();
    di('al marcar una serie arranca solo, como siempre', (await reloj('contando').count()) === 1);
    const antes = await reloj().boundingBox(); await marcar();
    const t = await reloj('espera').innerText().catch(() => ''), luego = await reloj().boundingBox();
    di('dos seguidas: el contador se queda, esperando', /\d:\d\d/.test(t) && /Empezar/.test(t), t);
    di('en el mismo sitio y del mismo tamaño', Math.abs(antes.y - luego.y) < 2 && Math.abs(antes.height - luego.height) < 2, `${antes.y} ${luego.y}`);
    await W(2200); di('no corre solo', (await reloj('espera').innerText()) === t); await foto('espera');
    await reloj().getByRole('button', { name: 'Empezar' }).click(); await W(400);
    di('«Empezar» lo pone a contar', (await reloj('contando').count()) === 1);
    await reloj().getByRole('button', { name: 'Saltar' }).click(); await W(400);
    di('al saltarlo no insiste', (await reloj().count()) === 0);
    await marcar(300);
    await reloj('espera').getByRole('button', { name: 'Quitar el contador' }).click(); await W(300);
    di('la ✕ lo quita', (await reloj().count()) === 0);
    for (let k = 0; k < 5; k++) await marcar(2400);
    di('en la última de la rutina no hay nada que descansar', (await reloj().count()) === 0);
  }),
  caso('con el cuerpo', { cuerpo: { reps: '12' } }, async ({ p, v, W, di, foto, marcar, fila }) => {
    di('la caja ya trae el 12, con «reps» al lado', (await fila().locator('input').getAttribute('placeholder')) === '12' && /reps/.test(await fila().innerText()) && (await fila().locator('input').count()) === 1);
    di('no pregunta si está ocupada', (await v.locator('[data-uno="1"] [data-ocupada]').count()) === 0); await foto('meta');
    await marcar(500, false); await fila().locator('input').fill('9'); await marcar(900, false);
    const s = await p.evaluate(() => window.__series.map(x => `${x.serie_num}:${x.reps}`));
    di('✓ guarda 12; si escribe otro número, guarda ese', s.includes('1:12') && s.includes('2:9'), s.join());
  }),
  caso('con un rango', { cuerpo: { reps: '8-12', ultima: { fecha: '2026-12-17', series: [{ serie: 1, reps: 11 }, { serie: 2, reps: 10 }] } } }, async ({ p, di, foto, marcar, fila }) => {
    di('trae lo de la última vez y lo dice', (await fila().locator('input').getAttribute('placeholder')) === '11' && /Última: 11/.test(await fila().innerText()), await fila().innerText()); await foto('rango');
    await marcar(700, false);
    di('✓ guarda 11', (await p.evaluate(() => window.__series.map(x => x.reps))).includes(11));
  }),
  caso('rango por primera vez', { cuerpo: { reps: '8-12', nombre: 'Pull Up' } }, async ({ p, v, di, marcar, fila }) => {
    di('no inventa un número: lo escribe la persona', !(await fila().locator('input').getAttribute('placeholder')));
    di('una barra sí puede estar ocupada', (await v.locator('[data-uno="1"] [data-ocupada]').count()) === 1);
    await marcar(400, false); di('sin número no se marca', (await p.evaluate(() => window.__series.length)) === 0);
  }),
  caso('angosto', { ancho: 320, cuerpo: { reps: '12 por lado', ultima: { fecha: '2026-12-17', series: [{ serie: 1, reps: 12 }] } } }, async ({ p, di, foto, fila }) => {
    await foto('lado'); di('«12 por lado» también viene puesto', (await fila().locator('input').getAttribute('placeholder')) === '12' && /por\s+lado/.test(await fila().innerText())); di('nada se sale', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await fila().evaluate(e => [...e.children].every(x => x.getBoundingClientRect().right <= e.getBoundingClientRect().right + 1)));
  }),
]);
ok('sin errores de la app', errores.length === 0, errores.join(' | '));
await b.close(); srv.httpServer.close();
console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
