// La fase del Programa sale del Journey del CRM con la misma regla, y con los
// mismos nombres.   node pruebas/trayecto.mjs
import fs from 'node:fs'; import path from 'node:path';
process.env.CRM_SUPABASE_URL ||= 'http://x'; process.env.CRM_SUPABASE_SERVICE_KEY ||= 'x';
const raiz = path.join(import.meta.dirname, '..'); let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + JSON.stringify(x)}`); if (!c) mal++; };
const { faseDe } = await import('../api/training.js');
ok('la que puso el coach manda', faseDe({ journey: { _etapa: 2 }, fecha_inicio: '2024-01-01' }) === 2);
ok('sin etapa: el de antes, en la última; el nuevo, en la primera', faseDe({ fecha_inicio: '2025-03-01', created_at: '2025-03-01T10:00:00Z' }) === 5 && faseDe({ fecha_inicio: '2026-12-20' }) === 0);
ok('datos raros no la dañan', faseDe({ journey: null }) === 5 && faseDe({ journey: { _etapa: 9 } }) === 5 && faseDe({ journey: { _etapa: '3' } }) === 5);
const app = [...fs.readFileSync(path.join(raiz, 'src/AcercaPrograma.jsx'), 'utf8').matchAll(/\{ n: '0\d', nombre: '([^']+)'/g)].map(m => m[1]);
const crm = path.join(raiz, '../CRM_entrenaconmetodo/journey.js');
if (fs.existsSync(crm)) { const t = fs.readFileSync(crm, 'utf8'), n = [...t.matchAll(/\{ n: '([^']+)', d:/g)].map(m => m[1]); ok('los seis nombres son los del Journey del CRM', app.join() === n.join() && n.length === 6, [app, n]); ok('y la fecha de corte es la misma', fs.readFileSync(path.join(raiz, 'api/training.js'), 'utf8').includes(t.match(/JN_DESDE = '([^']+)'/)[1])); }
console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
