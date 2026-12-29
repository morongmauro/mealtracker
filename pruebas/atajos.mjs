// Los atajos de arriba se ven igual en Dash, Entreno y Comida: ícono y nombre
// en gris, sin caja, y con 44 px o más para el dedo.
//   node pruebas/atajos.mjs
import { createRequire } from 'module';
import path from 'node:path';
import { build, preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), outDir = 'node_modules/.atajos-prueba';
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 5249, strictPort: true } });
const b = await chromium.launch();
await Promise.all([320, 390].map(async (ancho) => {
  const ctx = await b.newContext({ viewport: { width: ancho, height: 800 }, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota', serviceWorkers: 'block' });
  await ctx.route('**/*', r => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  const p = await ctx.newPage(); await p.goto('http://localhost:5249/?muestra=1');
  await p.locator('[data-seccion-boton="comida"]').first().waitFor({ timeout: 25000 }); await p.waitForTimeout(2600);
  // Lo que ve un cliente: sin los dos botones que solo salen en la muestra.
  await p.evaluate(() => document.querySelectorAll('[data-cambiar-muestra],[data-salir-muestra]').forEach(e => e.remove()));
  for (const [k, nombres] of [['dash', 'Coach,Comunidad,Avisos,Ajustes'], ['entreno', 'Avisos,Coach,Ajustes'], ['comida', 'Avisos,Coach,Opciones']]) {
    if (k !== 'dash') { await p.locator(`[data-seccion-boton="${k}"]`).first().click(); await p.waitForTimeout(1500); }
    const f = await p.evaluate(() => { const m = document.elementFromPoint(innerWidth / 2, 60).closest('[data-view]') || document;
      return [...m.querySelectorAll('[data-fila-cristal] [data-boton-cristal]')].filter(e => { const r = e.getBoundingClientRect(); const q = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width && r.top > 0 && r.top < 400 && !!q && e.contains(q); }).map(e => { const r = e.getBoundingClientRect(), t = e.lastElementChild, c = getComputedStyle(e); return { n: t.textContent, w: r.width, h: r.height, y: Math.round(r.top + r.height / 2), d: r.right, caja: c.boxShadow !== 'none' || !/rgba\(0, 0, 0, 0\)/.test(c.backgroundColor), col: getComputedStyle(t).color, svg: getComputedStyle(e.querySelector('svg')).fill, t: getComputedStyle(t).fontSize, cabe: t.scrollWidth <= Math.ceil(r.width) + 1 }; }); });
    ok(`${ancho} ${k}: están los de siempre, en su orden`, f.map(x => x.n).join(',').startsWith(nombres), JSON.stringify(f.map(x => x.n)));
    ok(`${ancho} ${k}: gris, sin caja, letra pareja, en UNA línea y caben`, f.length > 2 && f.every(x => !x.caja && x.col === 'rgb(95, 95, 100)' && x.svg === x.col && /^1[345]px$/.test(x.t) && x.t === f[0].t && new Set(f.map(y => y.y)).size === 1 && x.cabe && x.d <= ancho), JSON.stringify(f));
    if (k !== 'dash') ok(`${ancho} ${k}: el dedo tiene 44 px o más`, f.every(x => x.w >= 44 && x.h >= 44), JSON.stringify(f));
  }
  await ctx.close();
}));
await b.close(); srv.httpServer.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
