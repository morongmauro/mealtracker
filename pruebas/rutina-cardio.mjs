// El cardio que el coach asignó para después de entrenar: es un paso más del
// enfriamiento. Se cuenta ahí, le llega su turno al terminar la fuerza y se
// marca dentro de la rutina, tenga o no estiramiento. Con la muestra.
//   node pruebas/rutina-cardio.mjs        (FOTOS_DIR=… guarda capturas)
import { createRequire } from 'module';
import path from 'node:path';
import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.rutina-cardio', F = process.env.FOTOS_DIR;
await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 5236, strictPort: true } });
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
const b = await chromium.launch(), errores = [];
const caso = async (nombre, estira, hechoAntes) => {
  const di = (n, c, x) => ok(`${nombre}: ${n}`, c, x);
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  try {
    await ctx.addInitScript(() => { window.__mtSinAnotando = true; });
    await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errores.push(e.message));
    const W = ms => p.waitForTimeout(ms);
    await p.goto('http://localhost:5236/?muestra=1'); await W(3000);
    // Una rutina corta (una serie por ejercicio) con el cardio del coach.
    await p.evaluate(({ estira, hechoAntes }) => {
      const f = window.fetch;
      window.fetch = async (u, o) => {
        const r = await f(u, o);
        try {
          const j = await r.clone().json();
          if (j && j.rutina && j.rutina.ejercicios) {
            const l = j.rutina.ejercicios.filter(x => !x.bloque_id).slice(0, 2).map(x => ({ ...x, series: 1 }));
            if (estira) l.push({ ...l[0], id: 'est1', orden: 99, series: 1, reps: '30 s', ejercicio: { ...l[0].ejercicio, id: 'est1', nombre: 'Estiramiento de cadera', alias: 'Estiramiento de cadera', tipo: 'estiramiento_pasivo' } });
            j.rutina.ejercicios = l; j.rutina.bloques = [];
            j.cardio = [{ id: 'evc', tipo: 'actividad', titulo: 'Caminadora después de entrenar', slug: 'cinta', duracion_min: 15, despues: true, hecho: hechoAntes }];
            return new Response(JSON.stringify(j), { headers: { 'Content-Type': 'application/json' } });
          }
        } catch (e) { /* no era la rutina */ }
        return r;
      };
    }, { estira, hechoAntes });
    await p.locator('[data-seccion-boton="entreno"]').first().click(); await W(1000);
    await p.getByRole('button', { name: /Empezar la rutina/ }).first().click(); await W(2000);
    await p.evaluate(() => document.querySelector('[data-tip-entendido]')?.click());
    const v = p.locator('[data-view="entrena"]'), enf = v.locator('[data-momento="enfriamiento"]'), n = estira ? 2 : 1;
    const texto = async () => (await enf.innerText()).replace(/\s+/g, ' ');
    const abierto = () => v.locator('[data-uno="1"]').first().getAttribute('data-ejercicio').catch(() => null);
    const marcar = async () => {
      const f = v.locator('[data-activa="1"]').first(), c = f.locator('input');
      for (let i = 0; i < await c.count(); i++) if (!(await c.nth(i).inputValue())) await c.nth(i).fill('12');
      await f.locator('button[aria-label^="Marcar"]').click(); await W(400);
      const s = p.getByRole('button', { name: 'Saltar' }); if (await s.count()) await s.first().click().catch(() => {}); await W(700);
    };
    di('sale el título «Enfriamiento» y cuenta el cardio', (await enf.count()) === 1 && (await texto()).includes(hechoAntes && !estira ? 'Hecho' : `${hechoAntes ? 1 : 0} de ${n}`), await texto().catch(() => 'sin título'));
    if (hechoAntes) {
      const a = await abierto();
      di('marcarlo antes, desde Hoy, no salta la fuerza', !!a && a !== 'Estiramiento de cadera', String(a));
      return;
    }
    di('mientras no le toca, en una fila como los demás', (await v.locator('[data-cardio-cerrado]').count()) === 1 && (await v.locator('[data-ya-lo-hice]').count()) === 0);
    if (F) { await enf.scrollIntoViewIfNeeded(); await W(400); await p.screenshot({ path: `${F}/${estira ? 'E' : 'S'}-0.png` }); await p.evaluate(() => window.scrollTo(0, 0)); }
    await marcar(); await marcar(); await W(1500);
    const c = await v.locator('[data-ya-lo-hice]').boundingBox().catch(() => null);
    di('al terminar la fuerza le toca al cardio, a la vista y con su botón', !!c && c.y > 0 && c.y + c.height < 844 - 60, JSON.stringify(c));
    if (estira) di('el estiramiento espera cerrado', (await v.locator('[data-ejercicio-cerrado="Estiramiento de cadera"]').count()) === 1);
    if (F) await p.screenshot({ path: `${F}/${estira ? 'E' : 'S'}-1.png` });
    await v.locator('[data-ya-lo-hice]').click(); await W(700);
    await p.getByRole('dialog').getByRole('button', { name: 'Guardar', exact: true }).click(); await W(2600);
    di('se marca dentro de la rutina y suma en Enfriamiento', (await v.locator('[data-cardio-hecho]').count()) === 1 && (await texto()).includes(estira ? '1 de 2' : 'Hecho'), await texto());
    if (estira) di('y sigue el estiramiento', (await abierto()) === 'Estiramiento de cadera', String(await abierto()));
    if (F) await p.screenshot({ path: `${F}/${estira ? 'E' : 'S'}-2.png` });
  } catch (e) { di('se cortó: ' + e.message.split('\n').slice(0, 3).join(' | '), false); } finally { await ctx.close(); }
};
await Promise.all([caso('sin estiramiento', false, false), caso('con estiramiento', true, false), caso('ya marcado, con estiramiento', true, true), caso('ya marcado, sin estiramiento', false, true)]);
ok('sin errores de JavaScript', !errores.length, errores.join(' | '));
await b.close(); srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
