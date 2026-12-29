// Lo de dic 2026: Entreno con la semana a la vista, lo que llevas hoy plegado,
// Organiza tu día, la cápsula del día y el Dash de quien apenas empieza.
//   node pruebas/cinco.mjs        (usa la muestra; FOTOS_DIR guarda las capturas)
import { createRequire } from 'module';
import path from 'node:path';
import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.cinco-prueba', F = process.env.FOTOS_DIR;
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + JSON.stringify(x)}`); if (!c) mal++; };
await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 5251, strictPort: true } });
const b = await chromium.launch();
const abrir = async (sec, muestra = '1', ancho = 390, alto = 844) => {
  const ctx = await b.newContext({ viewport: { width: ancho, height: alto }, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block', reducedMotion: 'reduce' });
  await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.errores = []; p.on('dialog', d => d.accept()); p.on('pageerror', e => p.errores.push(e.message));
  await p.goto(`http://localhost:5251/?muestra=${muestra}`);
  await p.locator('[data-seccion-boton="comida"]').first().waitFor({ timeout: 25000 }); await p.waitForTimeout(2600);
  await p.getByText('Ahora no').first().click({ timeout: 1200 }).catch(() => {});
  if (sec !== 'dash') { await p.locator(`[data-seccion-boton="${sec}"]`).first().click(); await p.waitForTimeout(1500); }
  p.foto = (n) => (F ? p.screenshot({ path: path.join(F, n + '.png') }) : null);
  return p;
};
const visto = (p, texto) => p.evaluate((t) => { const e = [...document.querySelectorAll('button')].find(x => x.offsetParent && x.textContent.includes(t)); const r = e && e.getBoundingClientRect(); return r ? [Math.round(r.top), Math.round(r.bottom)] : null; }, texto);
const partes = {
  entreno: async () => {
    const p = await abrir('entreno');
    const v = await visto(p, 'Ver los siete días');
    const cifra = (sel) => p.evaluate((q) => ([...document.querySelectorAll(q)].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.left >= 0 && r.right <= innerWidth; }).map(e => e.textContent).join(' ').match(/(\d+)\s*\/\s*(\d+)/) || []).slice(1).join('/'), sel);
    const aro = await cifra('[data-cabecera-hoy^="entren"] [data-aro-centro]');
    ok('Entreno: la semana entera y «Ver los siete días» se ven sin bajar', v && v[1] < 844 - 84, v);
    const c = p.locator('[data-capsula-momento]');
    ok('Entreno: la cápsula del día sale después de la semana, con su porqué', (await c.count()) === 1 && /\?/.test(await c.innerText()) && (await visto(p, 'Ver los siete días'))[1] < (await c.boundingBox()).y);
    await p.locator('[data-seccion-boton="comida"]').first().click(); await p.waitForTimeout(1200);
    ok('una al día: en Comida ya no sale otra', (await p.locator('[data-capsula-momento]').filter({ visible: true }).count()) === 0);
    await p.locator('[data-seccion-boton="entreno"]').first().click(); await p.waitForTimeout(900);
    const id = await c.getAttribute('data-capsula-momento'); await c.click(); await p.waitForTimeout(1200);
    ok('al tocarla abre esa cápsula en Aprende', await p.evaluate((x) => [...document.querySelectorAll('iframe')].some(f => f.src.includes(x)), id), await p.evaluate(() => [...document.querySelectorAll('iframe')].map(f => f.src)));
    await p.locator('[data-seccion-boton="dash"]').first().click(); await p.waitForTimeout(1200);
    const dash = await p.evaluate(() => (document.querySelector('[data-view="dash"]').innerText.match(/(\d+)\s*\/\s*(\d+)/) || []).slice(1).join('/'));
    ok('el aro de Entreno y el Dash cuentan las mismas rutinas', aro && aro === dash, { aro, dash });
    ok('Entreno: sin errores', !p.errores.length, p.errores);
  },
  comida: async () => {
    const p = await abrir('comida'), L = p.locator('[data-lista-plegable] [data-registrado]').filter({ visible: true });
    const n = await L.count(), abiertas = () => p.evaluate(() => [...document.querySelectorAll('[data-lista-plegable] [aria-expanded="true"]')].length);
    ok('Lo que llevas hoy: una fila por comida y solo la última abierta', n >= 2 && (await abiertas()) === 1, [n, await abiertas()]);
    await L.first().locator('[aria-expanded]').first().click(); await p.waitForTimeout(400);
    ok('al tocar otra, se abre', (await L.first().locator('[aria-expanded]').first().getAttribute('aria-expanded')) === 'true');
    await p.foto('lo-que-llevas');
    await p.locator('[data-agregar-momento]').filter({ visible: true }).first().click(); await p.waitForTimeout(900);
    ok('«Añadir» lleva al chat con la comida ya puesta', await p.evaluate(() => /desayuno:/i.test([...document.querySelectorAll('[contenteditable]')].map(e => e.textContent).join('|')))); await p.foto('anadir');
    ok('Comida: sin errores', !p.errores.length, p.errores);
  },
  organiza: async () => {
    const p = await abrir('comida');
    await p.getByRole('button', { name: 'Recetas', exact: true }).first().click(); await p.waitForTimeout(900);
    await p.locator('[data-organizar-semana]').first().click(); await p.waitForTimeout(1200);
    const plato = p.locator('[data-menu-dia] [data-menu-comida]').first(), nombre = () => plato.locator('[data-plato-abrir]').getAttribute('aria-label');
    ok('Organiza tu día: el primer plato se ve al entrar', (await plato.boundingBox()).y < 420, await plato.boundingBox());
    const a = await nombre(); await plato.locator('[data-plato-cambiar]').click(); await p.waitForTimeout(400);
    ok('«Cambiar» propone otro plato para esa comida', (await nombre()) !== a, a);
    await plato.locator('[data-plato-comi]').click(); await p.waitForTimeout(500);
    ok('«Ya lo comí» queda anotado', (await plato.locator('[data-plato-comi]').getAttribute('aria-pressed')) === 'true');
    await p.getByRole('button', { name: 'Otro día', exact: true }).click(); await p.waitForTimeout(400);
    await p.getByRole('button', { name: 'Ver lista de mercado' }).click(); await p.waitForTimeout(500);
    ok('la lista de mercado abre con ingredientes y se cierra', (await p.locator('[data-pagina-menu] [data-copiar-mercado]').count()) === 1);
    await p.locator('[data-pagina-menu]').getByRole('button', { name: 'Cerrar' }).click(); await p.waitForTimeout(400);
    await p.getByRole('button', { name: 'Guardar', exact: true }).click(); await p.waitForTimeout(500);
    await p.getByRole('tab', { name: /Mis menús/ }).click(); await p.waitForTimeout(400);
    ok('«Guardar» lo deja en Mis menús', (await p.locator('[data-menu-mios] [data-menu-comida]').count()) >= 3);
    await p.foto('organiza-mios');
    await p.getByRole('button', { name: 'Editar', exact: true }).first().click(); await p.waitForTimeout(500);
    await p.locator('[data-pagina-menu]').getByRole('button', { name: 'Quitar' }).first().click(); await p.waitForTimeout(300);
    ok('armar: al quitar un plato queda «Elegir receta»', (await p.locator('[data-pagina-menu] [data-elegir-plato]').count()) >= 1);
    await p.locator('[data-elegir-plato]').first().click(); await p.waitForTimeout(700); await p.foto('organiza-elegir');
    await p.getByRole('button', { name: 'Cerrar' }).last().click(); await p.waitForTimeout(300);
    await p.locator('[data-pagina-menu]').getByRole('button', { name: 'Cerrar' }).click(); await p.waitForTimeout(300);
    await p.getByRole('tab', { name: 'La semana' }).click(); await p.waitForTimeout(400);
    const ab = () => p.evaluate(() => [...document.querySelectorAll('[data-dia-semana]')].filter(e => e.querySelector('[data-menu-comida]')).map(e => e.dataset.diaSemana).join());
    const antes = await ab(); await p.locator('[data-dia-semana="2"] button').first().click(); await p.waitForTimeout(300);
    ok('La semana: siete días, y se abre el que toca', (await p.locator('[data-dia-semana]').count()) === 7 && (await ab()) === '2' && antes !== '2', [antes, await ab()]);
    await p.locator('[data-dia-semana="2"] [data-plato-abrir]').first().click(); await p.waitForTimeout(900);
    ok('tocar un plato abre su receta', (await p.locator('[data-receta-v3],[data-receta-detalle],[data-receta]').count()) > 0); await p.foto('organiza-receta');
    ok('Organiza: sin errores', !p.errores.length, p.errores);
  },
  nuevo: async () => {
    const p = await abrir('dash', 'nuevo'); const T = await p.locator('[data-view="dash"]').innerText();
    ok('cliente nuevo: ve su semana con los siete días', (await p.locator('[data-tarjeta-semana="filas"]').count()) === 1);
    ok('cliente nuevo: sin «pendientes» ni ceros que desanimen', !/pendientes?\b.*rutina|rutinas? pendiente/i.test(T) && !/De tu coach/.test(T));
    ok('cliente nuevo: Entrenamiento le dice qué va a ver', (await p.locator('[data-entreno-empieza]').count()) === 1);
    ok('cliente nuevo: sin errores', !p.errores.length, p.errores);
  },
  angosto: async () => {
    const p = await abrir('comida', '1', 320, 640);
    await p.getByRole('button', { name: 'Recetas', exact: true }).first().click(); await p.waitForTimeout(900);
    await p.locator('[data-organizar-semana]').first().click(); await p.waitForTimeout(1200); await p.foto('organiza-320');
    const s = await p.evaluate(() => [...document.querySelectorAll('[data-menus-v2] *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && !e.closest('[data-receta-foto]') && e.tagName !== 'IMG' && (r.right > innerWidth + 1 || r.left < -1); }).length);
    ok('en 320 px nada se sale', s === 0, s);
  },
};
const cuales = process.argv.slice(2);
await Promise.all(Object.entries(partes).filter(([k]) => !cuales.length || cuales.includes(k)).map(async ([k, f]) => { try { await f(); } catch (e) { ok(k, false, e.message.split('\n')[0]); } }));
await b.close(); srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
