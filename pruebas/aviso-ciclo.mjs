// La ventana «Última semana» del ciclo: los rótulos no se parten y «Ver mi
// calendario» lleva de verdad al calendario de Entreno (también desde «Hoy»).
//   node pruebas/aviso-ciclo.mjs
import fs from 'node:fs'; import path from 'node:path';
const src = fs.readFileSync(path.join(import.meta.dirname, 'visual-v2.mjs'), 'utf8'), corte = src.indexOf('\ntry {\n  // MAQUETA');
if (corte < 0) throw new Error('visual-v2.mjs cambió: no encuentro dónde empieza');
const tmp = path.join(import.meta.dirname, '_aviso-ciclo-tmp.mjs'), D = process.env.FOTOS_DIR || '';
fs.writeFileSync(tmp, src.slice(0, corte) + `
fs.rmSync(import.meta.filename, { force: true });
for (const ancho of [390, 320]) {
  const u = await abrir('Mauro Morón', { ancho, caliente: true, ajustar: (db) => { db.db.fases[0].fecha_inicio = hace(11); db.db.rutinas.forEach(r => { r.nombre = 'Upper Body'; }); } });
  const av = u.p.locator('[data-aviso-ciclo]');
  await u.ctx.clock.runFor(2500); await av.waitFor({ timeout: 10000 }); await espera(700);
  ${D ? `await u.p.screenshot({ path: ${JSON.stringify(D)} + '/ciclo-' + ancho + '.png' });` : ''}
  const m = await u.p.evaluate(() => { const L = document.querySelector('[data-linea-ciclo]'), r = L.getBoundingClientRect(), c = L.lastElementChild, g = document.createRange(); g.selectNodeContents(c);
    const cortado = [...document.querySelectorAll('[data-ciclo-chips] b')].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.innerText);
    return { lineas: new Set([...g.getClientRects()].map(x => Math.round(x.top))).size, dentro: g.getBoundingClientRect().right <= c.getBoundingClientRect().right && c.getBoundingClientRect().right <= r.right + 1, cortado, sale: L.scrollWidth > L.clientWidth + 6 }; });
  ok(ancho + ': «Ciclo nuevo» en una línea y dentro de su cuadro', m.lineas === 1 && m.dentro && !m.sale, JSON.stringify(m));
  ok(ancho + ': el nombre de la rutina se lee completo', !m.cortado.length, JSON.stringify(m.cortado));
  await av.locator('[data-ciclo-calendario]').click(); await espera(1800);
  ${D ? `await u.p.screenshot({ path: ${JSON.stringify(D)} + '/ciclo-cal-' + ancho + '.png' });` : ''}
  const v = await u.p.evaluate(() => document.querySelector('[data-view="entrena"]')?.innerText || '');
  ok(ancho + ': «Ver mi calendario» cierra la ventana y abre el calendario de Entreno', !(await av.count()) && /Septiembre/i.test(v), v.slice(0, 200));
  ok(ancho + ': y queda vista para no volver a salir', await u.p.evaluate(() => localStorage.getItem('mt:avisoCicloFin') === 'f1'));
  ok(ancho + ': sin errores', !u.errores.length, u.errores.join(' | '));
  await u.ctx.close();
}
await b.close(); await vite.close(); console.log(fallos ? fallos + ' MAL' : 'todo bien'); process.exit(fallos ? 1 : 0);
`);
try { await import(tmp); } finally { fs.rmSync(tmp, { force: true }); }
