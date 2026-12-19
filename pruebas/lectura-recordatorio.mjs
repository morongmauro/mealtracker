// El cron de avisos (api/push-cron.js): la lectura que le dejó el coach y no
// abrió en 3 días → UN recordatorio (y se marca para no repetirlo). Si la
// abrió, si fue por WhatsApp (fuera de su app), si es reciente o si apagó los
// avisos de su coach, no.
//
//   node pruebas/lectura-recordatorio.mjs
import { crearSupabaseFalso } from './_supabase-falso.mjs';
import { createRequire } from 'node:module';

process.env.CRM_SUPABASE_URL = 'https://crm.test';
process.env.CRM_SUPABASE_SERVICE_KEY = 'k';
process.env.SUPABASE_URL = 'https://mt.test';
process.env.SUPABASE_SERVICE_KEY = 'k2';
process.env.CRON_SECRET = 'secreto';
const require_ = createRequire(import.meta.url);
const webpush = require_('web-push');
const claves = webpush.generateVAPIDKeys();
process.env.VAPID_PUBLIC_KEY = claves.publicKey;
process.env.VAPID_PRIVATE_KEY = claves.privateKey;
const enviados = [];
webpush.sendNotification = async (sub, payload) => { enviados.push({ a: sub.quien, ...JSON.parse(payload) }); return {}; };
const { default: cron } = await import('../api/push-cron.js');

// Una zona donde ahora sea mediodía (dentro de 9 a 20) y otra de madrugada.
const tzA = (hora) => { for (let n = -14; n <= 12; n++) { const tz = n === 0 ? 'Etc/GMT' : `Etc/GMT${n > 0 ? '+' : ''}${n}`; if (Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hour12: false }).format(new Date())) === hora) return tz; } };
const tzDia = tzA(12) || tzA(13), tzNoche = tzA(3) || tzA(4);
const hace = (d) => new Date(Date.now() - d * 864e5).toISOString();

function base() {
  return crearSupabaseFalso({
    tablas: {
      clientes: [
        { id: 'c1', nombre: 'Ana Pérez', estado: 'activo' },
        { id: 'c2', nombre: 'Beto Ruiz', estado: 'activo' },
        { id: 'c3', nombre: 'Caro Díaz', estado: 'activo' },
        { id: 'c4', nombre: 'Dani Mora', estado: 'activo' },
        { id: 'c5', nombre: 'Eva Luna', estado: 'activo' },
      ],
      fases: [], rutinas: [], sesiones: [], series_log: [], eventos: [],
      capsulas_pedidas: [
        { id: 'k1', cliente_id: 'c1', capsula_id: 'nut-07-cada-macro', capsula_titulo: 'Cuánto de cada macro', enviada_en: hace(4) },       // sin abrir → sí
        { id: 'k2', cliente_id: 'c2', capsula_id: 'ent-04-subir-peso', capsula_titulo: 'Cuándo subir el peso', enviada_en: hace(4) },     // la abrió → no
        { id: 'k3', cliente_id: 'c3', capsula_id: 'bie-10-dormir-mejor', capsula_titulo: 'Dormir mejor', enviada_en: hace(1) },          // reciente → no
        { id: 'k4', cliente_id: 'c4', capsula_id: 'nut-09-comer-sin-pesar', capsula_titulo: 'Comer sin pesar', enviada_en: hace(5), fuera_app: true }, // por WhatsApp → no
        { id: 'k5', cliente_id: 'c5', capsula_id: 'ent-13-dolor-bueno-malo', capsula_titulo: 'Dolor bueno', enviada_en: hace(5) },       // avisos del coach apagados → no
      ],
      push_subs: [
        { endpoint: 'e1', user_id: 'u1', name: 'Ana Pérez', tz: tzDia, sub: { quien: 'Ana' } },
        { endpoint: 'e2', user_id: 'u2', name: 'Beto Ruiz', tz: tzDia, sub: { quien: 'Beto' } },
        { endpoint: 'e3', user_id: 'u3', name: 'Caro Díaz', tz: tzDia, sub: { quien: 'Caro' } },
        { endpoint: 'e4', user_id: 'u4', name: 'Dani Mora', tz: tzDia, sub: { quien: 'Dani' } },
        { endpoint: 'e5', user_id: 'u5', name: 'Eva Luna', tz: tzDia, sub: { quien: 'Eva' } },
      ],
      user_data: [{ user_id: 'u5', prefs: { 'mt:avisos': JSON.stringify({ coach: false }) }, data: { prefs_dispositivo: { 'mt:avisos': JSON.stringify({ coach: false }) } } }],
    },
  });
}
const LECTURAS = [{ client_name: 'Beto Ruiz', source: 'avance', section_key: 'cap:ent-04-subir-peso#0' }];
const correr = async (db) => {
  globalThis.fetch = async (url, opts) => (String(url).includes('/rest/v1/reading_state')
    ? new Response(JSON.stringify(LECTURAS), { status: 200, headers: { 'content-type': 'application/json' } })
    : db.fetch(url, opts));
  enviados.length = 0;
  let salida = null;
  await cron({ method: 'GET', query: { key: 'secreto' }, headers: {} }, { status() { return this; }, json(x) { salida = x; return this; }, setHeader() {}, end() { return this; } });
  return salida;
};

let fallos = 0;
const ok = (n, c, x = '') => { if (!c) fallos++; console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); };
console.log(`recordatorio de lecturas · ${tzDia} (día) · ${tzNoche} (noche)`);
{
  const db = base();
  const r = await correr(db);
  const lec = enviados.filter(e => /^ecm-lec-/.test(e.tag || ''));
  ok('Ana (sin abrir hace 4 días): le llega el recordatorio con el título y el enlace a la cápsula', lec.length === 1 && lec[0].a === 'Ana' && /Cuánto de cada macro/.test(lec[0].body) && lec[0].url === '/?ir=cap%3Anut-07-cada-macro', JSON.stringify(lec));
  ok('queda marcado para no repetirlo', !!db.db.capsulas_pedidas.find(x => x.id === 'k1').recordatorio_auto_en && r && r.lecturas === 1, JSON.stringify(r));
  ok('a Beto (la abrió), Caro (reciente), Dani (por WhatsApp) y Eva (avisos apagados) no', !lec.some(e => ['Beto', 'Caro', 'Dani', 'Eva'].includes(e.a)));
  await correr(db);
  ok('la segunda corrida no lo repite', !enviados.some(e => /^ecm-lec-/.test(e.tag || '')));
}
{
  const db = base();
  db.db.push_subs.forEach(s => { s.tz = tzNoche; });
  await correr(db);
  ok('de madrugada no sale (espera a las 9 a. m. de su hora)', !enviados.some(e => /^ecm-lec-/.test(e.tag || '')) && !db.db.capsulas_pedidas.find(x => x.id === 'k1').recordatorio_auto_en);
}
console.log(fallos ? `\n${fallos} con problemas` : '\ntodo bien');
process.exit(fallos ? 1 : 0);
