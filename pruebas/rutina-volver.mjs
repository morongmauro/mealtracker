// Salir de la app en pleno descanso y volver (el teléfono la cierra por
// dentro y la vuelve a cargar): se abre el ejercicio en el que iba, a la
// vista, aunque lo haya hecho en otro orden. Lo reportó un cliente.
//   node pruebas/rutina-volver.mjs
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import path from 'node:path';
import { crearSupabaseFalso, llamar } from './_supabase-falso.mjs';

const require_ = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require_('playwright')); }
catch { try { ({ chromium } = require_(path.join(process.execPath, '../../lib/node_modules/playwright'))); }
catch { console.error('Falta playwright:  npm i -g playwright'); process.exit(2); } }

process.env.CRM_SUPABASE_URL = 'https://crm.test';
process.env.CRM_SUPABASE_SERVICE_KEY = 'k';
const { default: handler } = await import('../api/training.js');

const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
const mas = (ymd, n) => { const t = new Date(Date.parse(ymd + 'T00:00:00Z')); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const lunes = (() => { const t = new Date(Date.parse(hoy + 'T00:00:00Z')); return mas(hoy, -((t.getUTCDay() + 6) % 7)); })();

const EJ = ['Press banca', 'Press inclinado', 'Aperturas', 'Press militar', 'Alternating Cable Lateral Raise', 'Extensión de tríceps', 'Fondos'];
const sb = crearSupabaseFalso({
  porDefecto: { sesiones: { estado: 'en_curso' }, series_log: { completada: true } },
  tablas: {
    clientes: [{ id: 'c1', user_id: 'coach-1', nombre: 'Mauro Morón', estado: 'activo' }],
    fases: [{ id: 'f1', cliente_id: 'c1', nombre: 'Fase 1', estado: 'activa', visible_cliente: true, orden: 1, fecha_inicio: mas(lunes, -14), semanas: 8, dias_semana: ['L', 'M', 'X', 'J', 'V', 'S', 'D'] }],
    rutinas: [{ id: 'r1', cliente_id: 'c1', fase_id: 'f1', nombre: 'Push Training', dia_orden: 1, dias_semana: ['L', 'M', 'X', 'J', 'V', 'S', 'D'], archivada: false }],
    rutina_bloques: [],
    rutina_ejercicios: EJ.map((_, i) => ({ id: 're' + (i + 1), rutina_id: 'r1', ejercicio_id: 'e' + (i + 1), orden: i + 1, series: 3, reps: '10', descanso_seg: 90 })),
    ejercicios: EJ.map((nombre, i) => ({ id: 'e' + (i + 1), nombre })),
    sesiones: [], series_log: [], actividades: [], actividades_catalogo: [], eventos: [], mediciones_corporales: [], notas_entreno: [],
  },
});
globalThis.fetch = sb.fetch;

const raiz = path.resolve(import.meta.dirname, '..');
const PUERTO = Number(process.env.PUERTO || 5207);
const vite = await createServer({ root: raiz, logLevel: 'error', server: { port: PUERTO, strictPort: true } });
await vite.listen();
const b = await chromium.launch(), errores = [];
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, timezoneId: 'America/Bogota' });
  await ctx.addInitScript(() => { window.__mtSinAnotando = true; const v = () => document.documentElement && document.documentElement.setAttribute('data-v2', ''); v(); document.addEventListener('readystatechange', v); try { localStorage.setItem('mt:name', JSON.stringify('Mauro Morón')); } catch (e) { /* about:blank */ } });
  const p = await ctx.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errores.push(e.message));
  await p.route('**/api/**', async (r) => {
    if (!r.request().url().includes('/api/training')) return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    const x = await llamar(handler, JSON.parse(r.request().postData() || '{}'));
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(x) });
  });
  const W = ms => p.waitForTimeout(ms);
  const estado = () => p.evaluate(() => { const l = [...document.querySelectorAll('[data-uno="1"]')]; const e = l[0]; const r = e && e.getBoundingClientRect(); return { n: l.length, cual: e && e.dataset.ejercicio, id: e && e.dataset.reId, top: r && Math.round(r.top), alto: innerHeight }; });
  const alaVista = (s) => s.n === 1 && s.top >= 0 && s.top < s.alto * 0.6;
  const marcar = async (n) => { const f = p.locator('[data-uno="1"] [data-activa="1"]').first(), c = f.locator('input'); for (let i = 0; i < await c.count(); i++) if (!(await c.nth(i).inputValue())) await c.nth(i).fill('10'); await f.locator('button[aria-label^="Marcar"]').click(); await W(450); };
  const volver = async () => { await p.goto('about:blank'); await p.goto(URL_); await p.locator('[data-uno="1"], [data-cerrado]').first().waitFor(); await W(1500); };
  const URL_ = `http://localhost:${PUERTO}/pruebas/arnes/entreno.html`;
  await p.goto(URL_); await p.getByRole('button', { name: /Push|Empezar/ }).first().click(); await p.locator('[data-uno="1"]').first().waitFor(); await W(800);
  await p.evaluate(() => document.querySelector('[data-tip-entendido]')?.click());
  for (let i = 0; i < 3; i++) await marcar(); await W(900);
  await p.locator('[data-re-id="re5"]').first().click(); await W(700);
  ok('abre el quinto a mano', (await estado()).id === 're5', JSON.stringify(await estado()));
  await marcar(); console.log('   antes de salir', JSON.stringify(await estado()));
  await volver(); let s = await estado(); console.log('   al volver', JSON.stringify(s));
  if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO });
  ok('en pleno descanso, sale y vuelve: abierto el que estaba haciendo', s.id === 're5', JSON.stringify(s));
  ok('y a la vista, sin buscarlo', s.id === 're5' && alaVista(s), JSON.stringify(s));
  ok('en la serie que sigue', /serie 2/.test(await p.locator('[data-uno="1"] [data-activa="1"] button[aria-label^="Marcar"]').first().getAttribute('aria-label').catch(() => '')));
  await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('mt:ejAbierto')).forEach(k => localStorage.removeItem(k)));
  await p.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (!String(k).startsWith('mt:ejAbierto')) set.call(this, k, v); }; });
  await volver(); s = await estado();
  ok('sin nada guardado en el teléfono, el que quedó a medias y a la vista', s.id === 're5' && alaVista(s), JSON.stringify(s));
  // Termina ese, abre otro por su cuenta sin marcar nada, y vuelve.
  for (let i = 0; i < 2; i++) await marcar(); await W(1500);
  await p.locator('[data-re-id="re3"]').first().click(); await W(700); await volver(); s = await estado();
  ok('también si solo lo abrió, sin marcar nada', s.id === 're3' && alaVista(s), JSON.stringify(s));
  // «¿Está ocupada?»: el que espera sigue esperando al volver.
  await p.locator('[data-ocupada]').first().click(); await W(500); await p.locator('[data-hacer-primero]').click(); await W(900);
  const otro = (await estado()).id; await volver(); s = await estado();
  ok('«¿Está ocupada?»: al volver sigue el que hacía y el otro espera', s.id === otro && otro !== 're3' && (await p.getByText(/Te espera/).count()) === 1, JSON.stringify([otro, s]));
  // Y al terminarlo, sigue el que esperaba.
  for (let i = 0; i < 3; i++) await marcar(); await W(1600); s = await estado();
  ok('al terminarlo se abre el que esperaba', s.id === 're3', JSON.stringify(s));
  ok('sin errores de JavaScript', !errores.length, errores.join(' | '));
} catch (e) { if (process.env.FOTO) await b.contexts()[0]?.pages()[0]?.screenshot({ path: process.env.FOTO }).catch(() => {}); ok('se cortó: ' + e.message.split('\n').slice(0, 4).join(' | '), false); }
await b.close(); await vite.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
