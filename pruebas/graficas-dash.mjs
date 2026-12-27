// Las gráficas del Dash (src/GraficasDash.jsx) con datos raros: sin progreso,
// un solo registro, peso que sube, sin metas, semanas sin plan. Ninguna se
// rompe, ninguna dice algo falso y ninguna se sale en 320 px.
//   node pruebas/graficas-dash.mjs
import { createRequire } from 'module';
import path from 'node:path';
import * as esbuild from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..'), D = process.env.FOTOS_DIR;
let mal = 0;
const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
const js = (await esbuild.build({ entryPoints: [path.join(root, 'pruebas/casos/graficas-dash.jsx')], bundle: true, write: false, format: 'iife', logLevel: 'error',
  define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' } })).outputFiles[0].text;
const b = await chromium.launch();
await Promise.all([320, 390].map(async (w) => {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' }), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => (r.request().url() === 'http://x/' ? r.fulfill({ contentType: 'text/html', body: '<meta charset=utf-8><body style="margin:0;background:#F3F1EB;font-family:sans-serif"><div id=r></div>' }) : r.abort()));
  await p.goto('http://x/');
  await p.addScriptTag({ content: js });
  await p.waitForTimeout(700);
  const r = await p.evaluate(() => {
    const cs = [...document.querySelectorAll('[data-caso]')];
    const fuera = (t) => { const a = t.getBoundingClientRect(), s = t.closest('section').getBoundingClientRect(); return a.width > 0 && (a.left < s.left - 1 || a.right > s.right + 1); };
    return {
      n: cs.length, nan: cs.filter(c => /NaN|undefined|Infinity/.test(c.innerHTML)).map(c => c.dataset.caso),
      ancho: document.documentElement.scrollWidth - innerWidth,
      corta: cs.flatMap(c => [...c.querySelectorAll('svg text')].filter(fuera).map(t => `${c.dataset.caso}: ${t.textContent}`)),
      dice: Object.fromEntries(cs.map(c => [c.dataset.caso, c.querySelector('h3')?.textContent])),
    };
  });
  ok(`${w} px: ${r.n} casos sin romperse`, r.n >= 38 && !errs.length, `${r.n} ${errs.join(' | ')}`);
  ok(`${w} px: sin números rotos`, !r.nan.length, r.nan.join(', '));
  ok(`${w} px: nada se sale`, r.ancho <= 0 && !r.corta.length, `${r.ancho} ${r.corta.join(' | ')}`);
  if (w === 390) {
    const di = (k, re) => ok(`«${k}» dice la verdad`, re.test(r.dice[k] || ''), r.dice[k]);
    di('cambio: subió todo', /^Subiste 2,2 kg de masa magra y 3,8 kg de grasa/);
    di('cambio: ganó masa magra', /anaste 3,7 kg de masa magra/);
    di('cambio: igual', /se mantiene igual/);
    di('cambio: perdió masa magra', /Bajaste 4,4 kg de grasa y 5,6 kg de masa magra/);
    di('kilos mitad y mitad', /Bajaste 6 kg, 2,2 de grasa/);
    di('discos: igual y baja', /se mantienen igual/);
    di('velocímetro al límite', /al límite/);
    di('aros sin proteína', /Te estás pasando/);
    di('recipientes pasado', /Todavía no llegas/);
    if (process.env.VER) console.log(r.dice);
  }
  if (D) await p.screenshot({ path: `${D}/casos-${w}.png`, fullPage: true });
  // Tocar todo: nada se rompe.
  await p.evaluate(() => { for (const el of document.querySelectorAll('button, [role="button"], [data-musculo], svg[role="img"]')) { const q = el.getBoundingClientRect(), o = { bubbles: true, clientX: q.left + q.width * 0.6, clientY: q.top + 10 }; el.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); el.dispatchEvent(new MouseEvent('click', o)); } });
  await p.waitForTimeout(500);
  ok(`${w} px: al tocar todo, sin errores`, !errs.length && !(await p.evaluate(() => /NaN|undefined/.test(document.body.innerHTML))), errs.join(' | '));
}));
await b.close();
console.log(mal ? `${mal} MAL` : 'todo bien');
process.exit(mal ? 1 : 0);
