// «Tus macros»: el título, lo que falta o sobra y de qué alimentos salió, con
// datos armados (se pinta la tarjeta sola, sin navegador).
//   node pruebas/macros-figuras.mjs
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
const root = path.join(import.meta.dirname, '..'), sale = path.join(root, 'node_modules/.macros-figuras.cjs');
await build({ stdin: { contents: "export { MacrosPeriodo, fuentesDe } from './src/GraficasDash.jsx'; export { renderToStaticMarkup } from 'react-dom/server'; export { createElement } from 'react';", resolveDir: root, loader: 'jsx' }, bundle: true, platform: 'node', format: 'cjs', outfile: sale, jsx: 'automatic', logLevel: 'error', define: { 'import.meta.env': '{}' } });
const { MacrosPeriodo, fuentesDe, renderToStaticMarkup, createElement } = createRequire(import.meta.url)(sale); fs.unlinkSync(sale);
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
const metas = { kcal: 2000, p: 125, c: 180, g: 55 }, hoy = '2026-03-12', dia = (date, p, c, g) => ({ date, data: { kcal: 4 * p + 4 * c + 9 * g, p, c, g } });
const pinta = (dias, detalle = null, extra = {}) => renderToStaticMarkup(createElement(MacrosPeriodo, { dias, metas, hoy, detalle, ...extra })).replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
let t = pinta([dia('2026-03-10', 90, 180, 55), dia('2026-03-11', 100, 180, 55), dia(hoy, 10, 10, 2)]);
ok('falta proteína: lo dice, y hoy a medias no baja el promedio', /Lo que más te falta es proteína/.test(t) && /Proteína\|Faltan 30\|95 g\|de 125 g/.test(t) && /de 2 días registrados/.test(t), t);
t = pinta([dia('2026-03-11', 125, 180, 90)]); ok('grasa de más: lo dice en palabras', /Lo que más se te pasa: grasas/.test(t) && /Sobran 35/.test(t), t);
t = pinta([dia('2026-03-11', 130, 200, 62)]); ok('todo en meta', /Los cuatro están en tu meta/.test(t) && (t.match(/En meta/g) || []).length === 4, t);
t = pinta([dia(hoy, 60, 80, 20)]); ok('solo hoy: dice «Lo que llevas hoy»', /Lo que llevas hoy/.test(t), t);
t = pinta([{ date: hoy, data: null }]); ok('sin registros: ni alimentos ni días', /Aún sin registros/.test(t) && !/De dónde|En meta|Faltan/.test(t), t);
const det = { '2026-03-11': [{ items: [{ name: 'Huevo', p: 12, c: 1, g: 10 }, { name: 'Fríjoles', p: 13, c: 32, g: 1 }, { name: 'huevo', p: 6, c: 0, g: 5 }, { name: '', p: 99 }] }] };
ok('fuentes: junta el mismo alimento y ordena', JSON.stringify(fuentesDe(det, ['2026-03-11'], 'p').map(x => [x.nombre, x.p])) === '[["Huevo",18],["Fríjoles",13]]', JSON.stringify(fuentesDe(det, ['2026-03-11'], 'p')));
const rep = { a: [{ items: [{ name: 'Café con leche', p: 1 }, { name: 'Pollo', p: 40 }] }], b: [{ items: [{ name: 'café con leche', p: 1 }, { name: 'Huevo', p: 12 }, { name: 'Huevo', p: 6 }] }], c: [{ items: [{ name: 'Café con leche', p: 1 }, { name: 'huevo', p: 18 }] }] };
ok('fuentes: primero lo que más repite, y lo que casi no aporta al final', JSON.stringify(fuentesDe(rep, ['a', 'b', 'c'], 'p').map(x => [x.nombre, x.dias, x.cada])) === '[["Huevo",2,18],["Pollo",1,40],["Café con leche",3,1]]', JSON.stringify(fuentesDe(rep, ['a', 'b', 'c'], 'p')));
t = pinta([dia('2026-03-11', 60, 180, 55)], det); ok('dice que un alimento también dio otro macro', /De dónde salió tu proteína/.test(t) && /Fríjoles\| también te dio 32 g de carbos/.test(t), t);
t = pinta([dia('2026-03-11', 125, 180, 55)], det, { cuales: ['kcal', 'p', 'c', 'g'] }); ok('en la semana sigue la gráfica de calorías a la vista', /Calorías y macros/.test(t) && /Calorías en meta/.test(t), t);
console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
