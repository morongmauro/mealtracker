// La línea de Entreno y de Comida abre sus gráficas y «volver» deja donde
// estaba; dos abiertas y las demás en lista; la nota de la semana con la foto
// del coach; preguntar antes de apagar avisos; calorías azules y grasa verde.
//   node pruebas/graficas-linea.mjs     (FOTOS_DIR=carpeta guarda capturas)
import { createRequire } from 'module'; import path from 'node:path'; import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.linea', PUERTO = 5419, F = process.env.FOTOS_DIR;
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + JSON.stringify(x)}`); if (!c) mal++; };
await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: PUERTO, strictPort: true } }), b = await chromium.launch();
const abrir = async (q, W = 390, contexto = null) => {
  const ctx = await b.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: F ? 2 : 1, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  await ctx.route('**/*', r => (/localhost/.test(r.request().url()) ? r.continue() : r.abort()));
  if (contexto) await ctx.route('**/assets/*.js', async r => { const x = await r.fetch(), t = await x.text(); await r.fulfill({ response: x, body: t.replace(/contexto:(["'`])Nota de la semana\1/, `contexto:"${contexto}"`) }); });
  const p = await ctx.newPage(), er = []; p.on('pageerror', e => er.push(e.message));
  await p.goto(`http://localhost:${PUERTO}/?muestra=${q}`); await p.locator('[data-seccion-boton="comida"]').first().waitFor({ timeout: 30000 }); await p.waitForTimeout(3300);
  return { ctx, p, er, ir: async (k) => { await p.evaluate(k => document.querySelector(`[data-seccion-boton="${k}"]`).click(), k); await p.waitForTimeout(1500); },
    ver: () => p.evaluate(() => { const v = [...document.querySelectorAll('[data-view]')].filter(x => x.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !x.hasAttribute('inert')); return v.map(x => x.dataset.view).join(','); }) };
};
await Promise.all([
  (async () => {
    const { ctx, p, er, ir } = await abrir('1');
    const nota = p.locator('[data-nota-semana]');
    ok('nota de la semana: «Mauro, tu coach», su texto y su foto', /Mauro, tu coach/.test(await nota.innerText()) && !/Te respondió/.test(await nota.innerText()) && await nota.locator('[data-foto-coach]').evaluate(i => i.complete && i.naturalWidth > 0));
    await nota.locator('[data-nota-entendido]').click(); await p.waitForTimeout(600); ok('…y «Entendido» la quita', !(await nota.count()));
    ok('Dash: los tres macros sobre una sola línea de meta, cada punto en su lado', await p.locator('[data-macros-dash] [data-macro]').evaluateAll(fs => { const m = [...document.querySelectorAll('[data-macros-dash] [data-linea-meta] i')].find(i => getComputedStyle(i).backgroundImage.includes('gradient')).getBoundingClientRect(), eje = m.left + m.width / 2; return fs.length === 3 && fs.every(f => { const [, v, de] = f.innerText.replace(/\./g, '').match(/([\d]+) g\s+de (\d+) g/) || [], r = f.querySelector('[data-punto]').getBoundingClientRect(), x = r.left + r.width / 2 - eje; return v && Math.sign(Math.round(x)) === Math.sign(v - de) || Math.abs(x) < 1.5 && Math.abs(v - de) <= de * 0.02; }); }));
    for (const [sec, pista] of [['entreno', /^Subiste [\d,]+ kg en .+/], ['comida', /^(\d de \d días? en tu meta|Así van)/]]) {
      await ir(sec); const l = p.locator(`[data-linea-graficas="${sec}"]`);
      ok(`${sec}: la línea con su dato`, (await l.count()) === 1 && pista.test(await l.innerText()), (await l.count()) ? await l.innerText() : 'no está');
      await l.click(); await p.waitForTimeout(1500);
      ok(`${sec}: abre sus gráficas, arriba del todo`, await p.getByText(sec === 'entreno' ? 'Tus gráficas de entrenamiento' : 'Tus gráficas de alimentación').isVisible() && await p.locator('[data-view="dash"]').evaluate(e => e.scrollTop < 5));
      ok(`${sec}: las demás gráficas, en lista`, (await p.locator('[data-fila-grafica]').count()) >= 3 && !(await p.locator('[data-lista-graficas] [data-tarjeta]').count()));
      const fila = p.locator('[data-fila-grafica]').first(); await fila.click(); await p.waitForTimeout(300);
      ok(`${sec}: tocar una fila abre su gráfica ahí mismo`, (await p.locator('[data-lista-graficas] [data-tarjeta] svg').count()) >= 1 && (await fila.getAttribute('aria-expanded')) === 'true');
      await p.locator('[data-volver-dash]').click(); await p.waitForTimeout(1300);
      ok(`${sec}: volver lo deja donde estaba`, await l.isVisible() && await l.evaluate(e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, Math.min(innerHeight - 1, r.top + 8)); return r.top > innerHeight - 90 || !!(t && (e.contains(t) || t.contains(e))); }));
    }
    const aros = await p.evaluate(() => { const c = document.querySelector('[data-aros-hoy]'); return [...c.children].map(x => (x.outerHTML.match(/#(3C7BD6|46965A|6E9438|EE8434|F2C94C)/i) || [])[0]); });
    ok('calorías en azul y grasa en verde aguacate', aros[0] === '#3C7BD6' && aros[3] === '#6E9438', aros);
    await ir('dash'); await p.locator('[data-abrir-config]').click(); await p.waitForTimeout(800); await p.getByText('Notificaciones', { exact: true }).first().click(); await p.waitForTimeout(700);
    const sw = (k) => p.locator(`[data-hoja-avisos] [data-aviso="${k}"]`), on = async (k) => (await sw(k).getAttribute('aria-checked')) === 'true';
    await sw('coach').click(); ok('apagar los comentarios del coach: pregunta antes', await p.locator('[data-aviso-pregunta="coach"]').isVisible() && await on('coach'));
    if (F) await p.screenshot({ path: path.join(F, 'avisos.png') });
    await p.locator('[data-aviso-dejar]').click(); ok('…«Dejarlo» lo deja encendido', await on('coach') && !(await p.locator('[data-aviso-pregunta]').count()));
    await sw('ciclo').click(); await p.locator('[data-aviso-apagar]').click(); ok('…«Apagarlo» lo apaga', !(await on('ciclo')));
    await sw('descanso').click(); ok('el fin del descanso se apaga sin preguntar', !(await on('descanso')));
    ok('sin errores', !er.length, er); await ctx.close();
  })(),
  // Un mensaje suelto del coach (Bandeja del CRM › «Escribir mensaje»): sale con su foto, no como «Te respondió».
  (async () => { const { ctx, p, er } = await abrir('1', 360, 'Mensaje'); const n = p.locator('[data-nota-semana]');
    ok('mensaje del coach: con su foto y tal cual, sin decir «Te respondió»', /Mauro, tu coach/.test(await n.innerText()) && !(await p.locator('[data-respuesta-coach]').count()));
    ok('mensaje del coach: sin errores', !er.length, er); await ctx.close(); })(),
  (async () => { const { ctx, p, er, ir } = await abrir('nuevo', 320); ok('cliente nuevo: sin nota inventada', !(await p.locator('[data-nota-semana]').count()));
    for (const s of ['entreno', 'comida']) { await ir(s); const l = p.locator(`[data-linea-graficas="${s}"]`); ok(`cliente nuevo, ${s}: la línea solo si tiene un dato`, !(await l.count()) || /\d|Así van/.test(await l.innerText())); }
    ok('cliente nuevo: sin errores', !er.length, er); await ctx.close(); })(),
]);
await b.close(); srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
