// La rutina en sus partes (Movilidad, Fuerza, Cardio, Estirar): el cardio que
// el coach dejó para después de entrenar es una parte más. Se ve en la tarjeta
// de Hoy, le llega su turno al terminar la fuerza, tiene reloj, «Ya lo hice» y
// «Más tarde», y si lo deja para después es lo único que falta en Hoy.
//   node pruebas/rutina-cardio.mjs        (FOTOS_DIR=… guarda capturas)
import { createRequire } from 'module';
import path from 'node:path';
import { build, preview } from 'vite';
import { tipoCardio } from '../src/fotoCardio.js';
import { partesDeRutina, conCardio } from '../src/momentos.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.rutina-cardio', F = process.env.FOTOS_DIR;
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };

// ── Sin pantalla: la foto y el nombre de cada parte
ok('la foto es la de su cardio, y neutra si no se sabe', tipoCardio({ slug: 'cinta' }) === 'caminadora' && tipoCardio({ nombre: 'Bicicleta estática' }) === 'bici' && tipoCardio({ nombre: 'Elíptica' }) === 'eliptica' && tipoCardio({ nombre: 'Escaladora' }) === 'escaladora' && tipoCardio({ nombre: 'Trote en el parque' }) === 'afuera' && tipoCardio({ nombre: 'Remo' }) === 'libre' && tipoCardio({}) === 'libre');
const ej = (id, tipo, bloque_id = null) => ({ id, bloque_id, ejercicio: { tipo } });
const nombres = (l, c) => (conCardio(partesDeRutina(l), c) || []).map(x => x.texto).join(' > ');
ok('las partes llevan el nombre de lo que tienen', nombres([ej(1, 'movilidad'), ej(2, 'fuerza'), ej(3, 'potencia'), ej(4, 'estiramiento_pasivo')], true) === 'Movilidad > Fuerza y potencia > Cardio > Estirar', nombres([ej(1, 'movilidad'), ej(2, 'fuerza'), ej(3, 'potencia'), ej(4, 'estiramiento_pasivo')], true));
ok('sin estirar, el cardio va al final', nombres([ej(1, 'fuerza')], true) === 'Fuerza > Cardio' && partesDeRutina([ej(1, 'movilidad')]) === null);

await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 5236, strictPort: true } });
const b = await chromium.launch(), errores = [];
const CAMINADORA = { id: 'evc', tipo: 'actividad', titulo: 'Caminadora después de entrenar', slug: 'cinta', duracion_min: 15, despues: true };
const ELEGIR = { ...CAMINADORA, titulo: 'Cardio después de entrenar', slug: null, duracion_min: null, opciones: { lista: [{ nombre: 'Caminadora con inclinación', slug: 'cinta' }, { nombre: 'Bicicleta', slug: null }], minutos: [15, 20], intensidad: 'moderada' } };
const caso = async (nombre, { estira = false, hecho = false, ev = CAMINADORA }, correr) => {
  const di = (n, c, x) => ok(`${nombre}: ${n}`, c, x);
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  try {
    await ctx.addInitScript(() => { window.__mtSinAnotando = true; });
    await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errores.push(e.message));
    const W = ms => p.waitForTimeout(ms);
    await p.goto('http://localhost:5236/?muestra=1'); await W(3000);
    // Una rutina corta (una serie por ejercicio) con el cardio del coach, en la
    // rutina y en el día de hoy.
    await p.evaluate(({ estira, hecho, ev }) => {
      const f = window.fetch;
      window.fetch = async (u, o) => {
        const r = await f(u, o);
        try {
          const j = await r.clone().json(); let toco = false;
          if (j && j.rutina && j.rutina.ejercicios) {
            const l = j.rutina.ejercicios.filter(x => !x.bloque_id).slice(0, 2).map(x => ({ ...x, series: 1 }));
            if (estira) l.push({ ...l[0], id: 'est1', orden: 99, series: 1, reps: '30 s', ejercicio: { ...l[0].ejercicio, id: 'est1', nombre: 'Estiramiento de cadera', alias: 'Estiramiento de cadera', tipo: 'estiramiento_pasivo' } });
            j.rutina.ejercicios = l; j.rutina.bloques = []; j.cardio = [{ ...ev, hecho }]; toco = true;
          }
          if (j && Array.isArray(j.dias)) j.dias.forEach(d => { if (d.es_hoy && Array.isArray(d.eventos)) { d.eventos = [{ ...ev, hecho }]; toco = true; } });
          if (j && j.partes && Array.isArray(j.dias)) j.dias.forEach(d => { if (d.es_hoy) { d.cardio_falta = !hecho; toco = true; } });
          if (toco) return new Response(JSON.stringify(j), { headers: { 'Content-Type': 'application/json' } });
        } catch (e) { /* no era de entreno */ }
        return r;
      };
    }, { estira, hecho, ev });
    await p.locator('[data-seccion-boton="entreno"]').first().click(); await W(1800);
    const h = p.locator('[data-hoy-te-toca]'), v = p.locator('[data-view="entrena"]');
    const partes = (l) => l.locator('[data-parte]').evaluateAll(e => e.map(x => `${x.dataset.parte}:${x.dataset.estado}`).join(' '));
    const foto = async (n) => { if (F) await p.screenshot({ path: `${F}/${nombre.replace(/\W+/g, '-')}-${n}.png` }); };
    const marcar = async () => {
      const x = v.locator('[data-activa="1"]').first(), c = x.locator('input');
      for (let i = 0; i < await c.count(); i++) if (!(await c.nth(i).inputValue())) await c.nth(i).fill('12');
      await x.locator('button[aria-label^="Marcar"]').click(); await W(1500);
      const s = p.getByRole('button', { name: 'Saltar' }); if (await s.count()) await s.first().click().catch(() => {}); await W(700);
    };
    const entrar = async () => { await p.locator('[data-hoy-rutina]').click(); await W(2000); await p.evaluate(() => document.querySelector('[data-tip-entendido]')?.click()); };
    const guardar = async (k = 'moderada') => { await p.locator(`[data-fuerza-cardio="${k}"]`).click(); await p.locator('[data-cardio-guardar]').click(); await W(2200); };
    const como = async () => (await p.locator('[data-paso-cardio]').first().innerText());
    await correr({ p, h, v, W, di, partes, foto, marcar, entrar, guardar, como, abierto: () => v.locator('[data-uno="1"]').first().getAttribute('data-ejercicio').catch(() => null) });
  } catch (e) { di('se cortó: ' + e.message.split('\n').slice(0, 3).join(' | '), false); if (F) await ctx.pages()[0]?.screenshot({ path: `${F}/corte-${nombre.replace(/\W+/g, '-')}.png` }).catch(() => {}); } finally { await ctx.close(); }
};
const aLaVista = (c) => !!c && c.y > 0 && c.y + c.height < 844 - 60;
await Promise.all([
  caso('con estiramiento', { estira: true }, async ({ p, h, v, W, di, partes, foto, marcar, entrar, guardar, como, abierto }) => {
    const c = await h.locator('[data-hoy-rutina]').innerText();
    di('en Hoy, el cardio es parte de la rutina y no una fila suelta', /Fuerza\s+Cardio\s+Estirar/.test(c) && (await h.locator('[data-esquema-rutina] button, [data-parte]').count()) === 0 && (await h.locator('[data-tambien-hoy]').count() ? !(await h.locator('[data-tambien-caja]').innerText()).includes('Caminadora') : true) && /~\d+ min con cardio/.test(await h.locator('[data-hoy-rutina]').innerText()), c);
    await foto('hoy'); await entrar();
    di('adentro, el mismo camino con dónde va', (await partes(v)) === 'fuerza:ahora cardio:falta enfriamiento:falta', await partes(v));
    di('mientras no le toca, el cardio va en una fila', (await v.locator('[data-cardio-cerrado]').count()) === 1 && (await v.locator('[data-paso-cardio]').count()) === 0);
    await foto('dentro'); await marcar(); await marcar(); await W(1500);
    di('termina la fuerza y le toca el cardio, a la vista', (await partes(v)) === 'fuerza:hecha cardio:ahora enfriamiento:falta' && aLaVista(await v.locator('[data-cardio-empezar]').boundingBox().catch(() => null)), await partes(v));
    di('con la foto de su máquina', /caminadora/.test(await v.locator('[data-paso-cardio]').getAttribute('data-foto')));
    await foto('cardio');
    await v.locator('[data-cardio-empezar]').click(); await W(1200);
    di('«Empezar» pone el reloj', (await v.locator('[data-paso-cardio]').getAttribute('data-corre')) === 'si' && /14:5\d/.test(await v.locator('[data-paso-cardio]').innerText()), await v.locator('[data-paso-cardio]').innerText());
    await foto('reloj');
    await v.locator('[data-cardio-pausa]').click(); await W(300);
    di('se puede pausar', (await v.locator('[data-paso-cardio]').getAttribute('data-corre')) === 'pausa');
    await v.locator('[data-cardio-pausa]').click();
    await p.evaluate(() => { const d = Date.now; Date.now = () => d() + 16 * 60000; }); await W(1500);
    di('al llegar a cero pregunta sola qué tan fuerte estuvo, con sus minutos', /Caminadora, 15 min\s+¿Qué tan fuerte estuvo\?/.test(await como()) && await v.locator('[data-cardio-guardar]').isDisabled(), await como());
    await foto('guardar'); await guardar();
    di('queda hecho y sigue estirar', (await v.locator('[data-cardio-hecho]').count()) === 1 && (await partes(v)) === 'fuerza:hecha cardio:hecha enfriamiento:ahora' && (await abierto()) === 'Estiramiento de cadera', `${await partes(v)} ${await abierto()}`);
    await foto('hecho');
  }),
  caso('mas tarde', {}, async ({ p, h, v, W, di, partes, foto, marcar, entrar, guardar }) => {
    await entrar(); await marcar(); await marcar(); await W(1500);
    await v.locator('[data-cardio-luego]').click(); await W(900);
    di('«Más tarde» lo deja en una fila', (await v.locator('[data-cardio-cerrado][data-luego="1"]').count()) === 1 && /cardio:luego/.test(await partes(v)), await partes(v));
    await p.locator('[data-terminar]').click(); await W(700);
    await p.getByRole('button', { name: /Percepción 7/ }).click(); await W(300);
    await foto('cierre');
    await p.getByRole('button', { name: 'Enviar a mi coach' }).click(); await W(2200);
    di('el cierre dice que falta el cardio', (await p.getByText('Solo te falta tu cardio. Lo tienes en Hoy.').count()) === 1);
    await foto('fin');
    await p.getByRole('button', { name: /^(Seguir|Listo)/ }).last().click(); await W(2500);
    di('no se le vuelve a preguntar al terminar', (await p.getByText('¿Hiciste tu cardio?').count()) === 0);
    di('la cabeza también lo dice', (await p.getByText('Solo te falta tu cardio.', { exact: true }).count()) === 1);
    di('en Hoy es lo único que falta', (await h.locator('[data-falta-cardio]').count()) === 1);
    await foto('hoy');
    await h.locator('[data-falta-empezar]').click(); await W(700);
    di('desde Hoy también elige', (await h.locator('[data-elige-cardio]').count()) === 6);
    await foto('hoy-elige'); await h.locator('[data-cardio-empezar]').click(); await W(900);
    di('«Empezar» desde Hoy arranca el reloj ahí mismo', (await h.locator('[data-paso-cardio]').getAttribute('data-corre')) === 'si');
    await foto('hoy-reloj');
    await h.locator('[data-cardio-termine]').click(); await W(700); await guardar();
    di('y al guardarlo ya no falta nada', (await h.locator('[data-falta-cardio],[data-paso-cardio]').count()) === 0 && (await h.locator('[data-cardio-tambien]').count()) === 1);
    await foto('hoy-listo');
  }),
  caso('a elegir', { ev: ELEGIR }, async ({ p, v, W, di, foto, marcar, entrar, guardar }) => {
    await entrar(); await marcar(); await marcar(); await W(1500);
    const t = v.locator('[data-paso-cardio]'), min = () => v.locator('[data-cardio-min]').getAttribute('data-cardio-min');
    di('las opciones del coach van primero, la primera marcada, y las demás al lado', /caminadora/.test(await t.getAttribute('data-foto')) && (await v.locator('[data-elige-cardio]').evaluateAll(l => l.map(x => x.dataset.eligeCardio + (x.getAttribute('aria-pressed') === 'true' ? '*' : '')).join())) === 'caminadora*,bici,eliptica,escaladora,afuera,libre' && (await min()) === '15' && /Caminadora con inclinación/.test(await t.innerText()), await t.innerText());
    di('todo cabe sin que se corte un nombre', await v.locator('[data-elige-cardio]').evaluateAll(l => l.every(x => x.scrollWidth <= x.clientWidth + 1 && x.getBoundingClientRect().height >= 44)));
    await foto('sugerida');
    await v.locator('[data-elige-cardio="bici"]').click(); await v.locator('[data-min-mas]').click(); await W(500);
    di('al elegir cambian la foto y el tiempo', /bici/.test(await t.getAttribute('data-foto')) && (await min()) === '20');
    await foto('elegida');
    await v.locator('[data-ya-lo-hice]').click(); await W(400);
    di('«Ya lo hice» pregunta por lo que eligió', /Bicicleta, 20 min/.test(await t.innerText()));
    await foto('fuerte'); await v.locator('[data-cardio-mas]').click(); await W(700);
    di('y la hoja con distancia trae sus minutos', await p.getByRole('dialog').locator('input').evaluateAll(l => l.some(x => x.value === '20')));
    await p.getByRole('dialog').getByRole('button', { name: /Cerrar/ }).first().click(); await W(700); await guardar('fuerte');
    di('queda con el nombre de lo que hizo', /Bicicleta/.test(await v.locator('[data-cardio-coach]').innerText()), await v.locator('[data-cardio-coach]').innerText());
    di('y queda hecho', (await v.locator('[data-cardio-hecho]').count()) === 1);
  }),
  caso('sin que el coach elija', { ev: { ...CAMINADORA, titulo: 'Cardio después de entrenar', slug: null, duracion_min: null } }, async ({ p, v, di, W, foto, marcar, entrar, guardar }) => {
    await entrar(); await marcar(); await marcar(); await W(1500);
    di('seis opciones, una marcada', (await v.locator('[data-elige-cardio]').count()) === 6 && (await v.locator('[data-elige-cardio][aria-pressed="true"]').count()) === 1 && /Elige tu cardio/.test(await v.locator('[data-paso-cardio]').innerText()));
    await foto('elige'); await v.locator('[data-elige-cardio="libre"]').click(); await v.locator('[data-ya-lo-hice]').click(); await W(300);
    await v.locator('[data-cardio-otro]').fill('Squash'); await foto('otro'); await guardar('suave');
    di('«Otro» queda con el nombre que escribió', /Squash/.test(await v.locator('[data-cardio-coach]').innerText()));
  }),
  caso('ya marcado', { estira: true, hecho: true }, async ({ h, v, di, partes, entrar, abierto }) => {
    di('en Hoy dice que ya está hecho', /Cardio \(ya hecho\)/.test(await h.locator('[data-esquema-rutina]').getAttribute('aria-label')), await h.locator('[data-hoy-rutina]').innerText());
    await entrar(); const a = await abierto();
    di('marcarlo antes no salta la fuerza', !!a && a !== 'Estiramiento de cadera' && /fuerza:ahora cardio:hecha/.test(await partes(v)), `${a} ${await partes(v)}`);
  }),
]);
ok('sin errores de JavaScript', !errores.length, errores.join(' | '));
await b.close(); srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
