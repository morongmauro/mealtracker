// Las ventanas de los primeros pasos, una por una: caben en un teléfono
// pequeño, ninguna manda a WhatsApp y todas dicen a qué sección llevan.
//   node pruebas/primeros-ventanas.mjs   (FOTOS_DIR para guardarlas)
import { createRequire } from 'module';
import path from 'node:path';
import fs from 'node:fs';
import * as esbuild from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), D = process.env.FOTOS_DIR;
let mal = 0;
const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
const js = (await esbuild.build({ entryPoints: [path.join(root, 'pruebas/casos/primeros-pasos.jsx')], bundle: true, write: false, format: 'iife', logLevel: 'error', plugins: [{ name: 'sin-muestra', setup: (x) => x.onResolve({ filter: /muestra/ }, () => ({ path: 'muestra', external: true })) }],
  define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' } })).outputFiles[0].text;
const letra = process.env.FUENTE_CSS ? fs.readFileSync(process.env.FUENTE_CSS, 'utf8') : '';
const b = await chromium.launch();
for (const [w, h] of [[390, 844], [320, 568]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: 'reduce' }), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => { const u = new URL(r.request().url());
    if (u.pathname === '/') return r.fulfill({ contentType: 'text/html', body: `<meta charset=utf-8><style>${letra}</style><body style="margin:0;background:#F3F1EB;font-family:Figtree,sans-serif"><div id=r></div>` });
    const f = path.join(root, 'public', u.pathname); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.abort(); });
  await p.goto('http://x/'); await p.addScriptTag({ content: js });
  const mala = [], corta = [], destinos = {};
  for (const c of await p.evaluate(() => window.CASOS)) {
    await p.evaluate(x => window.ver(x), c); await p.waitForTimeout(120);
    await p.waitForFunction(() => [...document.images].every(i => i.complete));
    const x = await p.evaluate(() => { const v = document.querySelector('[data-primeros-ventana]'), q = v.querySelector('[data-primeros-hacer]').getBoundingClientRect(); return { t: v.innerText, ancho: document.documentElement.scrollWidth - innerWidth, dentro: q.bottom <= innerHeight, b: v.querySelector('[data-primeros-hacer]').innerText }; });
    if (/whats|undefined|NaN/i.test(x.t)) mala.push(c); if (x.ancho > 0 || (w === 390 && !x.dentro)) corta.push(c); destinos[c] = x.b;
    if (D && w === 390) await p.screenshot({ path: `${D}/v-${c}.png` });
  }
  ok(`${w} px: ninguna manda a WhatsApp ni muestra algo roto`, !mala.length && !errs.length, mala.join() + errs.join());
  ok(`${w} px: todas caben`, !corta.length, corta.join());
  if (w === 390) ok('cada tarea dice a qué sección lleva', ['peso', 'comida', 'entreno', 'capsula', 'dia', 'video'].every(k => /^Ir a /.test(destinos[k])), JSON.stringify(destinos));
}
await b.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
