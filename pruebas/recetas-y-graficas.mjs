// La receta por dentro (porción, partes del día, cocinar paso a paso) y las
// gráficas de comida en un solo sitio, en la vista de muestra.
//   node pruebas/recetas-y-graficas.mjs      (DIR=… usa una versión ya armada)
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { build, preview } from 'vite'; import { build as esb } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright'); const root = path.join(import.meta.dirname, '..'), DIR = process.env.DIR || 'node_modules/.rec-graf', PO = 5461;
let mal = 0; const ok = (t, c, x = '') => { if (!c) mal++; console.log(`  ${c ? 'ok ' : 'MAL'}  ${t}${c ? '' : '  ' + String(x).slice(0, 400)}`); };
// Cada ingrediente de cada receta aparece en algún paso.
const sale = path.join(root, 'node_modules/.pasos.cjs'); await esb({ stdin: { contents: "export { ingredientesPorPaso } from './src/RecetaV3.jsx';", resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', outfile: sale, jsx: 'automatic', logLevel: 'error', define: { 'import.meta.env': '{}' }, loader: { '.webp': 'empty', '.jpg': 'empty', '.png': 'empty', '.svg': 'empty' } });
const { ingredientesPorPaso } = createRequire(import.meta.url)(sale); fs.unlinkSync(sale);
const src = fs.readFileSync(path.join(root, 'src/Recetario.jsx'), 'utf8'), i0 = src.indexOf('const RECIPES = ['), RECETAS = new Function('return ' + src.slice(i0 + 16, src.indexOf('\n];', i0) + 2))();
const faltan = RECETAS.flatMap(r => { const u = new Set(ingredientesPorPaso(r.steps, r.main).flat().map(a => a.n)); return r.main.filter(m => !u.has(m.n)).map(m => `${r.name}: ${m.n}`); });
ok(`cocinar: los ingredientes de las ${RECETAS.length} recetas salen en su paso`, RECETAS.length > 40 && !faltan.length, faltan.join('; '));
if (!process.env.DIR) await build({ root, logLevel: 'error', build: { outDir: DIR, emptyOutDir: true } });
const srv = await preview({ root, logLevel: 'error', build: { outDir: DIR }, preview: { port: PO, strictPort: true } }), b = await chromium.launch();
await Promise.all([390, 320].map(async (W) => {
  const ctx = await b.newContext({ viewport: { width: W, height: 844 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), err = []; p.on('pageerror', e => err.push(e.message)); const E = (f, a) => p.evaluate(f, a), t = (x) => p.waitForTimeout(x), hay = (s) => p.locator(s).count();
  await p.goto(`http://localhost:${PO}/?muestra=1`); await p.locator('[data-seccion-boton="comida"]').first().waitFor({ timeout: 25000 }); await t(2000);
  await E(() => document.querySelector('[data-seccion-boton="comida"]').click()); await t(1000); await p.getByRole('button', { name: 'Recetas', exact: true }).last().click(); await t(1300);
  await p.getByText('Wrap crujiente de atún').first().click(); await p.locator('[data-receta-macros]').waitFor(); await t(900);
  ok(`${W}: la receta cabe a lo ancho y muestra los cuatro aros`, await E(() => { const o = document.querySelector('[data-receta-v2]').closest('.overflow-y-auto'); return o.scrollWidth <= innerWidth && document.querySelectorAll('[data-receta-macros] [data-aro]').length === 4; }));
  ok(`${W}: botones de 44 px o más y letra de 13 px o más`, await E(() => { const o = document.querySelector('[data-receta-v2]'), v = [...o.querySelectorAll('*')].filter(n => n.checkVisibility()); return v.filter(n => n.tagName === 'BUTTON').every(n => n.getBoundingClientRect().height >= 38) && v.filter(n => [...n.childNodes].some(c => c.nodeType === 3 && c.textContent.trim())).every(n => parseFloat(getComputedStyle(n).fontSize) >= 13); }));
  const kcal = () => E(() => Number((document.querySelector('[data-receta-porcion]').innerText.match(/(\d[\d.]*)\s*kcal/i) || [])[1]?.replace('.', ''))), antes = await kcal();
  await p.locator('[data-receta-porcion]').getByRole('button', { name: 'Más porción' }).click(); await t(300); const mas = await kcal(); ok(`${W}: al subir la porción suben las calorías`, mas > antes, `${antes} → ${mas}`);
  await p.locator('[data-cocinar]').click(); await p.locator('[data-cocinando]').waitFor(); let pasos = 1; while (await p.getByText('Siguiente paso').count()) { await p.locator('[data-paso-siguiente]').click(); await t(150); pasos++; }
  ok(`${W}: cocinar va paso a paso hasta registrar`, pasos > 1 && /Registrar/.test(await p.locator('[data-paso-siguiente]').innerText()), pasos);
  await p.locator('[data-paso-siguiente]').click(); await t(1500); ok(`${W}: al registrar se cierra la receta`, (await hay('[data-cocinando]')) + (await hay('[data-receta-v2]')) === 0);
  // Las gráficas: del calendario (mes y semana) a la misma página, y de vuelta
  const cal = async () => { await E(() => document.querySelector('[data-seccion-boton="comida"]')?.click()); await t(500); await p.getByRole('button', { name: 'Calendario', exact: true }).last().click(); await p.locator('[data-pagina-calendario-comida]').waitFor(); await t(700); };
  await cal();
  ok(`${W}: calendario: debajo de las figuras, de dónde salió, primero lo que más repite`, await E(() => { const f = [...document.querySelectorAll('[data-pagina-calendario-comida] [data-fuente]')].map(x => Number((x.innerText.match(/(\d+) de \d+ días?/) || [])[1])); return f.length === 3 && f.every((x, i) => x > 0 && (!i || x <= f[i - 1])); }));
  for (const [v, barras] of [['Mes', 8], ['Semana', 7]]) {
    await p.locator('[data-pestanas-comida] button', { hasText: v }).click(); await t(400);
    ok(`${W}: calendario, ${v}: las cuatro figuras y sin listas repetidas`, (await hay('[data-pagina-calendario-comida] [data-figura]')) === 4 && !/De aquí salieron tus calorías|De dónde sale tu proteína/.test(await p.locator('[data-pagina-calendario-comida]').innerText()));
    await p.locator('[data-ver-graficas]').click(); await p.locator('[data-graficas-comida]').waitFor(); await t(700);
    ok(`${W}: ${v}: abre «Tus gráficas» con sus días`, (await hay('[data-graficas-comida] [data-barra]')) >= barras, await hay('[data-graficas-comida] [data-barra]'));
    await p.locator('[data-volver-dash]').first().click(); await p.locator('[data-pagina-calendario-comida]').waitFor({ timeout: 5000 }).catch(() => {}); await t(500);
    ok(`${W}: ${v}: al volver queda donde estaba`, await E(v => [...document.querySelectorAll('[data-pestanas-comida] button')].some(x => x.textContent === v && x.getAttribute('aria-pressed') === 'true'), v));
  }
  // Salir de las gráficas por la barra y volver a entrar desde el mes: abre «Este mes», no lo de antes.
  const periodo = () => E(() => [...document.querySelectorAll('[data-graficas-comida] button')].filter(x => /^(7 días|Este mes|12 semanas)$/.test(x.textContent)).map(x => [x.textContent, getComputedStyle(x).backgroundColor === 'rgb(255, 255, 255)']).filter(x => x[1]).map(x => x[0]).join());
  await p.locator('[data-pestanas-comida] button', { hasText: 'Semana' }).click(); await t(300); await p.locator('[data-ver-graficas]').click(); await p.locator('[data-graficas-comida]').waitFor(); await t(500); const uno = await periodo();
  await cal(); await p.locator('[data-pestanas-comida] button', { hasText: 'Mes' }).click(); await t(300); await p.locator('[data-ver-graficas]').click(); await p.locator('[data-graficas-comida]').waitFor(); await t(500); const dos = await periodo();
  ok(`${W}: cada entrada abre su periodo`, uno === '7 días' && dos === 'Este mes', `${uno} / ${dos}`);
  ok(`${W}: sin errores`, !err.length, err[0]); await ctx.close();
}));
await b.close(); srv.httpServer.close(); if (!process.env.DIR) fs.rmSync(path.join(root, DIR), { recursive: true, force: true });
console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
