// La tarjeta del chat (un alimento por línea y lo que queda del día) y el aro
// de arriba, limpio: un solo arco, sin riel ni punta. Sin navegador.
//   node pruebas/chat-tarjeta.mjs
import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { build } from 'esbuild';
const root = path.join(import.meta.dirname, '..'), sale = path.join(root, 'node_modules/.chat-tarjeta.cjs');
await build({ stdin: { contents: "export { AlimentosChat, QuedaDelDia } from './src/ComidaUI.jsx'; export { AnilloMarca } from './src/GraficasV2.jsx'; export { renderToStaticMarkup } from 'react-dom/server'; export { createElement } from 'react';", resolveDir: root, loader: 'js' }, bundle: true, format: 'cjs', platform: 'node', jsx: 'automatic', outfile: sale, logLevel: 'error', loader: { '.png': 'empty', '.svg': 'empty', '.webp': 'empty', '.jpg': 'empty' }, define: { 'import.meta.env': '{}' } });
const { AlimentosChat, QuedaDelDia, AnilloMarca, renderToStaticMarkup: pinta, createElement: h } = createRequire(import.meta.url)(sale); fs.unlinkSync(sale);
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
const txt = m => m.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|').replace(/\u2002/g, ' ');
let m = pinta(h(AlimentosChat, { items: [{ name: 'Arroz', amount: '1 taza', kcal: 205, p: 4, c: 45, g: 0 }, { name: 'Pollo', kcal: 165 }] }));
ok('un alimento por línea, con su cantidad y sus calorías', (m.match(/data-alimento=/g) || []).length === 2 && /Arroz\| 1 taza\|205\| kcal/.test(txt(m)), txt(m));
ok('se abre solo el que tiene macros', (m.match(/<button/g) || []).length === 1 && /aria-expanded="false"/.test(m) && !/data-macros-alimento/.test(m), m.slice(0, 400));
ok('sin alimentos no pinta nada', pinta(h(AlimentosChat, { items: [] })) === '');
m = txt(pinta(h(QuedaDelDia, { llevas: 1200, meta: 2000, proteina: 80, metaProteina: 125 })));
ok('dice cuánto queda de calorías y de proteína', /800 kcal/.test(m) && /45 g de proteína/.test(m), m);
m = txt(pinta(h(QuedaDelDia, { llevas: 2300, meta: 2000, proteina: 130, metaProteina: 125 })));
ok('si se pasó no dice que le quedan', !/te quedan -|-\d/.test(m), m);
ok('sin meta no pinta nada', pinta(h(QuedaDelDia, { llevas: 500, meta: 0 })) === '');
m = pinta(h(AnilloMarca, { pct: 0.4, color: '#3C7BD6', limpio: true, plano: true })); const c = (m.match(/<circle/g) || []).length;
ok('aro limpio: un solo arco del color de la sección', c === 1 && /stroke="#3C7BD6"/.test(m), `${c} ${m.slice(0, 500)}`);
console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
