// La «Muestra» en sus dos momentos: el cliente que empieza hoy (los siete
// primeros pasos, el primero solo y los demás desde la línea) y el de más de 30 días. Y las partes de la
// rutina que elige el coach en el CRM (`momento`), tal como las ve el cliente.
//   node pruebas/muestra-nuevo.mjs
import { createRequire } from 'module';
import path from 'node:path';
import { build, preview } from 'vite';
import { partesDelCoach, fasesDeTramos, tituloPrincipal } from '../src/momentos.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.muestra-nuevo', F = process.env.FOTOS_DIR;
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };

const re = (id, tipo, momento) => ({ id, momento, ejercicio: { tipo } }), tr = (l) => l.map(x => ({ vueltas: [[x]] }));
let l = [re(1, 'fuerza', 'calentamiento'), re(2, 'pliometrico', 'principal'), re(3, 'fuerza', 'principal'), re(4, 'fuerza', 'enfriamiento'), re(5, 'movilidad')];
ok('manda lo que eligió el coach, aunque el tipo diga otra cosa', fasesDeTramos(tr(l), partesDelCoach(l)).join() === 'calentamiento,fuerza,fuerza,enfriamiento,enfriamiento');
ok('el título dice lo que lleva: «Fuerza y potencia»', tituloPrincipal(l.slice(1, 3)) === 'Fuerza y potencia' && tituloPrincipal([re(1, 'agilidad')]) === 'Agilidad' && tituloPrincipal([re(1, 'fuerza')]) === 'Fuerza');
l = [re(1, 'movilidad'), re(2, 'fuerza'), re(3, 'estiramiento_pasivo')];
ok('sin elegir, igual que siempre (por el tipo)', partesDelCoach(l) === null && fasesDeTramos(tr(l), null).join() === 'calentamiento,fuerza,enfriamiento');
l = [re(1, 'movilidad', 'calentamiento'), re(2, 'movilidad', 'calentamiento')];
ok('una rutina de solo movilidad no se separa', fasesDeTramos(tr(l), partesDelCoach(l)).every(x => x === null));

await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 5233, strictPort: true } });
const b = await chromium.launch(), errores = [];
try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: F ? 2 : 1, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  const p = await ctx.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errores.push(e.message));
  const W = ms => p.waitForTimeout(ms), foto = async n => { if (F) await p.screenshot({ path: `${F}/${n}.png` }); };
  await p.goto('http://localhost:5233/?muestra=nuevo');
  // Cada tarea lleva a la sección donde se hace siempre: nada se resuelve en la ventana.
  {
    const donde = {}, q = await ctx.newPage(); q.setDefaultTimeout(9000); q.on('pageerror', e => errores.push(e.message));
    await q.goto('http://localhost:5233/?muestra=nuevo'); const w = q.locator('[data-primeros-ventana]');
    const sigue = async () => { await q.waitForTimeout(400); await q.locator('[data-primeros-linea]').click(); };
    const ir = { comida: 'comida', entreno: 'entreno', capsula: 'aprende', dia: 'comida', video: 'entreno' };
    for (const k of ['peso', 'comida', 'entreno', 'capsula', 'dia', 'video']) {
      for (let i = 0; i < 7; i++) { await w.waitFor(); if (await w.getAttribute('data-primeros-ventana') === k) break; await w.locator('[data-primeros-no]').click(); await w.waitFor({ state: 'detached' }); await sigue(); }
      ok(`«${k}» no manda a WhatsApp`, !/whats/i.test(await w.innerText()));
      await w.locator('[data-primeros-hacer]').click(); await q.waitForTimeout(k === 'peso' ? 2600 : 1300);
      if (k === 'peso') {
        const g = q.locator('[data-guia-cuerpo]'), c = await g.boundingBox();
        ok('el peso y las fotos: baja a Composición corporal y señala los dos botones', c && c.y > 0 && c.y < 844 && /Aquí van tu peso y tus fotos/.test(await g.innerText()) && await q.locator('[data-registrar-medida]').isVisible() && await q.locator('[data-ver-fotos]').isVisible(), JSON.stringify(c));
        if (F) await q.screenshot({ path: `${F}/N-guia-peso.png` });
        await q.locator('[data-ver-fotos]').click(); await q.waitForTimeout(1200);
        ok('«Mis fotos» abre Fotos de progreso, dentro de la app', await q.locator('[data-tomar-foto]').isVisible()); if (F) await q.screenshot({ path: `${F}/N-guia-fotos.png` });
      } else donde[k] = await q.evaluate(() => ['dash', 'entreno', 'comida', 'aprende'].find(x => !document.querySelector(`[data-seccion-boton="${x}"]`)) || '');
      await q.evaluate(() => { Object.keys(localStorage).filter(x => x.startsWith('mt:primerosPasos')).forEach(x => localStorage.removeItem(x)); });
      await q.goto('http://localhost:5233/?muestra=nuevo');
    }
    ok('cada tarea abre su sección', Object.entries(ir).every(([k, v]) => donde[k] === v), JSON.stringify(donde));
    await q.close(); await p.bringToFront(); await p.evaluate(() => Object.keys(localStorage).filter(x => x.startsWith('mt:primerosPasos')).forEach(x => localStorage.removeItem(x))); await p.goto('http://localhost:5233/?muestra=nuevo');
  }
  const v = p.locator('[data-primeros-ventana]');
  const vistos = [];
  for (let i = 0; i < 7; i++) {
    await v.waitFor(); await W(500); const k = await v.getAttribute('data-primeros-ventana'); vistos.push(k); await foto(`N-${k}`);
    if (k === 'logro') { await p.locator('[data-primeros-hacer]').click(); break; }
    await p.locator('[data-primeros-no]').click(); await v.waitFor({ state: 'detached' });
    if (!i) { await W(3500); ok('cerrada la primera, no salta otra sola', (await v.count()) === 0); }
    await p.locator('[data-primeros-linea]').click();
  }
  ok('cliente nuevo: están los siete pasos, en orden', vistos.join() === 'peso,comida,entreno,capsula,dia,video,logro', vistos.join());
  await W(700); await foto('N-dash');
  {
    // «Ir a…» lleva a su sección y se queda ahí: al volver al Dash tampoco sale otra.
    const q = await ctx.newPage(); q.setDefaultTimeout(9000); await q.goto('http://localhost:5233/?muestra=nuevo'); const w = q.locator('[data-primeros-ventana]');
    await w.waitFor(); await q.locator('[data-primeros-hacer]').click(); await q.waitForTimeout(4000);
    ok('al hacer la primera, tampoco salta otra', (await w.count()) === 0);
    await q.locator('[data-primeros-linea="comida"]').click(); await w.waitFor(); await q.locator('[data-primeros-hacer]').click(); await q.waitForTimeout(1500);
    await q.locator('[data-seccion-boton="dash"]').first().click(); await q.waitForTimeout(3500);
    ok('ni al volver de la sección: la línea espera con la que sigue', (await w.count()) === 0 && (await q.locator('[data-primeros-linea="entreno"]').count()) === 1);
    await q.close(); await p.bringToFront();
  }
  ok('su Dash está vacío como el de alguien que empieza', !/13 días seguidos/.test(await p.locator('[data-view="dash"]').innerText()));
  await p.locator('[data-seccion-boton="entreno"]').first().click(); await W(1500); await foto('N-entreno');
  ok('y ya tiene su rutina de hoy', (await p.getByRole('button', { name: /Empezar la rutina/ }).count()) >= 1);
  await p.locator('[data-seccion-boton="dash"]').first().click(); await W(800);
  await p.locator('[data-cambiar-muestra]').click(); await p.waitForLoadState(); await W(3500); await foto('N-viejo');
  ok('un toque cambia al cliente de más de 30 días, sin primeros pasos', /seguidos/.test(await p.locator('[data-view="dash"]').innerText()) && (await p.locator('[data-primeros-ventana],[data-primeros-linea]').count()) === 0);
  await p.reload(); await W(3000);
  ok('al recargar sigue en el que elegiste', (await p.locator('[data-cambiar-muestra]').innerText()).includes('Nuevo'));
  ok('sin errores de JavaScript', !errores.length, errores.join(' | '));
} catch (e) { ok('se cortó: ' + e.message.split('\n').slice(0, 4).join(' | '), false); }
await b.close(); srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
