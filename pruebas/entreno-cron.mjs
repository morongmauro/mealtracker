// El cron de avisos (api/push-cron.js) en lo que toca al entrenamiento:
//   · cierra solas las sesiones olvidadas (y solo esas);
//   · en la mañana solo sale la medición (con el texto que corresponde);
//   · al final del día, UN mensaje con lo que falte: el entreno (solo a la
//     beta, si tenía rutina y no entrenó) y la comida (bajo la meta).
// Sin red: base en memoria y los envíos push interceptados.
//
//   node pruebas/entreno-cron.mjs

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

const { cerrarOlvidadas, agendaDeHoy, hoyBogota } = await import('../api/_entreno.js');
const { default: cron } = await import('../api/push-cron.js');

const hoy = hoyBogota();
const mas = (ymd, n) => { const t = new Date(Date.parse(ymd + 'T00:00:00Z')); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const letra = 'LMXJVSD'[(new Date(Date.parse(hoy + 'T00:00:00Z')).getUTCDay() + 6) % 7];
const lunes = mas(hoy, -((new Date(Date.parse(hoy + 'T00:00:00Z')).getUTCDay() + 6) % 7));

// Una zona horaria donde AHORA sea cierta hora: las 9 (mañana) o las 20
// (cierre del día).
const tzA = (hora) => {
  for (let n = -14; n <= 12; n++) {
    const tz = n === 0 ? 'Etc/GMT' : `Etc/GMT${n > 0 ? '+' : ''}${n}`;
    const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hour12: false }).format(new Date()));
    if (h === hora) return tz;
  }
};
const tzNueve = tzA(9), tzVeinte = tzA(20);
const fechaEn = (tz) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

function base() {
  return crearSupabaseFalso({
    porDefecto: { sesiones: { estado: 'en_curso' } },
    tablas: {
      clientes: [
        { id: 'c1', user_id: 'coach', nombre: 'Mauro Morón', estado: 'activo' },
        { id: 'c2', user_id: 'coach', nombre: 'Otra Persona', estado: 'activo' },
        { id: 'c3', user_id: 'coach', nombre: 'Ya Entrenó', estado: 'activo' },
      ],
      fases: ['c1', 'c2', 'c3'].map(c => ({ id: 'f-' + c, cliente_id: c, estado: 'activa', visible_cliente: true, orden: 1,
        fecha_inicio: mas(lunes, -7), semanas: 6, dias_semana: [letra] })),
      rutinas: ['c1', 'c2', 'c3'].map(c => ({ id: 'r-' + c, fase_id: 'f-' + c, cliente_id: c, nombre: 'Push', dias_semana: [letra], archivada: false })),
      sesiones: [
        { id: 'olvidada', cliente_id: 'c1', rutina_id: 'r-c1', fecha: mas(lunes, -3), estado: 'en_curso', origen: 'cliente' },
        { id: 'vacia', cliente_id: 'c1', rutina_id: 'r-c1', fecha: mas(lunes, -4), estado: 'en_curso', origen: 'cliente' },
        // De OTRA rutina: si fuera la de hoy, contaría como hecha esta semana y no se le recordaría (solo pasaba en lunes).
        { id: 'de-ayer', cliente_id: 'c1', rutina_id: 'r-otra', fecha: mas(hoy, -1), estado: 'en_curso', origen: 'cliente' },
        { id: 'importada', cliente_id: 'c1', rutina_id: 'r-c1', fecha: mas(lunes, -5), estado: 'en_curso', origen: 'importada' },
        { id: 'hecha', cliente_id: 'c3', rutina_id: 'r-c3', fecha: hoy, estado: 'completada', origen: 'cliente' },
      ],
      series_log: [
        { id: 'a', sesion_id: 'olvidada', serie_num: 1, completada: true, created_at: '2026-01-01T10:00:00Z' },
        { id: 'b', sesion_id: 'olvidada', serie_num: 2, completada: true, created_at: '2026-01-01T10:40:00Z' },
        { id: 'c', sesion_id: 'de-ayer', serie_num: 1, completada: true, created_at: '2026-01-01T10:00:00Z' },
      ],
      eventos: [{ id: 'ev', cliente_id: 'c2', tipo: 'medicion', titulo: 'Medición', fecha: hoy, visible_cliente: true }],
      push_subs: [
        { endpoint: 'e1', name: 'Mauro Morón', tz: tzNueve, sub: { quien: 'Mauro' } },
        { endpoint: 'e2', name: 'Otra Persona', tz: tzNueve, sub: { quien: 'Otra' } },
        { endpoint: 'e3', name: 'Ya Entrenó', tz: tzNueve, sub: { quien: 'Ya' } },
      ],
      user_data: [],
    },
  });
}

const sbDe = (db) => async (path, opts = {}) => {
  const r = await db.fetch(`https://crm.test/rest/v1/${path}`, opts);
  if (!r.ok) throw new Error('sb ' + r.status);
  const t = await r.text(); return t ? JSON.parse(t) : null;
};

let fallos = 0, casos = 0;
async function caso(nombre, fn) {
  casos++;
  try { await fn(); console.log('  ok   ' + nombre); }
  catch (e) { fallos++; console.log('  MAL  ' + nombre + '\n         ' + e.message); }
}
const igual = (a, b, qué) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${qué}: esperaba ${JSON.stringify(b)}, salió ${JSON.stringify(a)}`); };

console.log(`cron de entrenamiento · hoy ${hoy} (${letra}) · turno de mañana en ${tzNueve}`);

await caso('cierra la olvidada con series, borra la vacía y no toca ni la de ayer (2 h) ni la importada', async () => {
  const db = base();
  const r = await cerrarOlvidadas(sbDe(db), hoy, Date.parse('2026-01-01T12:00:00Z'));
  const est = Object.fromEntries(db.db.sesiones.map(s => [s.id, s.estado]));
  igual(r, { cerradas: 1, borradas: 1 }, 'resumen');
  igual([est.olvidada, est.vacia, est['de-ayer'], est.importada], ['completada', undefined, 'en_curso', 'en_curso'], 'estados');
  const o = db.db.sesiones.find(s => s.id === 'olvidada');
  igual([o.cerrada_auto, o.duracion_seg], [true, 2400], 'marca y duración (de la 1ª a la última serie)');
});

await caso('caso Carlos: la de ayer (o de hoy) con series se cierra a las 5 h de su última serie; vacía no se toca', async () => {
  const db = base();
  db.db.sesiones.push(
    { id: 'de-hoy', cliente_id: 'c1', rutina_id: 'r-c1', fecha: hoy, estado: 'en_curso', origen: 'cliente' },
    { id: 'hoy-reciente', cliente_id: 'c1', rutina_id: 'r-c3', fecha: hoy, estado: 'en_curso', origen: 'cliente' },
    { id: 'hoy-vacia', cliente_id: 'c1', rutina_id: 'r-c2', fecha: hoy, estado: 'en_curso', origen: 'cliente' },
  );
  db.db.series_log.push(
    { id: 'd', sesion_id: 'de-hoy', serie_num: 1, completada: true, created_at: '2026-01-01T09:00:00Z' },
    { id: 'e', sesion_id: 'de-hoy', serie_num: 2, completada: true, created_at: '2026-01-01T10:30:00Z' },
    // marcada sin señal a las 9, subió a las 15: cuenta la hora del teléfono
    { id: 'f', sesion_id: 'hoy-reciente', serie_num: 1, completada: true, created_at: '2026-01-01T15:00:00Z', marcada_en: '2026-01-01T09:00:00Z' },
    { id: 'g', sesion_id: 'hoy-reciente', serie_num: 2, completada: true, created_at: '2026-01-01T15:00:00Z', marcada_en: '2026-01-01T12:00:00Z' },
  );
  const r = await cerrarOlvidadas(sbDe(db), hoy, Date.parse('2026-01-01T16:00:00Z'));
  const est = Object.fromEntries(db.db.sesiones.map(s => [s.id, s.estado]));
  igual([est['de-ayer'], est['de-hoy'], est['hoy-reciente'], est['hoy-vacia']], ['completada', 'completada', 'en_curso', 'en_curso'], 'estados');
  igual(r, { cerradas: 3, borradas: 1 }, 'resumen (olvidada, de-ayer y de-hoy)');
  igual(db.db.sesiones.find(s => s.id === 'de-hoy').cerrada_auto, true, 'marcada como cerrada sola');
});

await caso('qué toca hoy: la rutina si no la hizo, y la medición', async () => {
  const db = base();
  const a = await agendaDeHoy(sbDe(db), hoy);
  igual(a.get('mauro moron'), { id: 'c1', rutina: 'Push', medicion: false, registros: [], manana: [], entrenoHoy: false, conPlan: true }, 'Mauro');
  igual(a.get('otra persona'), { id: 'c2', rutina: 'Push', medicion: true, registros: ['medicion'], manana: [], entrenoHoy: false, conPlan: true }, 'Otra');
  igual(a.get('ya entreno'), { id: 'c3', rutina: null, medicion: false, registros: [], manana: [], entrenoHoy: true, conPlan: true }, 'la hizo hoy: no se insiste');
});

await caso('qué toca hoy: sin ciclo enviado no tiene plan (no usa el módulo de entreno)', async () => {
  const db = base();
  db.db.fases.find(f => f.id === 'f-c2').visible_cliente = false;
  const a = await agendaDeHoy(sbDe(db), hoy);
  igual([a.get('otra persona').conPlan, a.get('otra persona').rutina], [false, null], 'Otra: sin ciclo enviado');
  igual(a.get('mauro moron').conPlan, true, 'Mauro sí');
});

await caso('qué toca hoy: si el coach quitó la fuerza de HOY (solo hoy), no se le anuncia', async () => {
  const db = base();
  db.db.rutina_dias_quitados = [{ id: 'q1', cliente_id: 'c1', fase_id: 'f-c1', fecha: hoy, created_at: '2026-01-01T00:00:00Z' }];
  const a = await agendaDeHoy(sbDe(db), hoy);
  igual(a.get('mauro moron').rutina, null, 'Mauro: hoy sin fuerza');
  igual(a.get('otra persona').rutina, 'Push', 'a los demás sí');
});

await caso('peso y fotos el mismo día: el aviso dice las dos cosas', async () => {
  const db = base();
  db.db.eventos.push(
    { id: 'ev2', cliente_id: 'c1', tipo: 'peso', titulo: 'Pesarse', fecha: hoy, visible_cliente: true },
    { id: 'ev3', cliente_id: 'c1', tipo: 'fotos', titulo: 'Fotos', fecha: hoy, visible_cliente: true },
    { id: 'ev4', cliente_id: 'c1', tipo: 'actividad', titulo: 'Natación', fecha: hoy, visible_cliente: true },
  );
  const a = await agendaDeHoy(sbDe(db), hoy);
  igual(a.get('mauro moron').registros, ['peso', 'fotos'], 'lo que toca registrar (la natación no)');
  globalThis.fetch = db.fetch;
  enviados.length = 0;
  await cron({ method: 'GET', query: { key: 'secreto' }, headers: {} },
    { status() { return this; }, json() { return this; }, setHeader() {}, end() { return this; } });
  const m = enviados.find(e => e.a === 'Mauro' && e.tag === 'ecm-med');
  if (!m || !/pesarte y tu registro fotográfico/.test(m.body)) throw new Error('aviso: ' + (m && m.body));
});

await caso('el ciclo arranca hoy: «Tu ciclo nuevo empieza hoy» en la mañana, una vez; si arrancó antes, no', async () => {
  const db = base();
  Object.assign(db.db.fases.find(f => f.id === 'f-c1'), { fecha_inicio: hoy, nombre: 'Ciclo 2' });
  const a = await agendaDeHoy(sbDe(db), hoy);
  igual(a.get('mauro moron').cicloNuevo, { nombre: 'Ciclo 2', rutinas: 1 }, 'Mauro: arranca hoy');
  igual(a.get('otra persona').cicloNuevo, undefined, 'Otra: su ciclo arrancó la semana pasada');
  globalThis.fetch = db.fetch;
  enviados.length = 0;
  const pasada = () => cron({ method: 'GET', query: { key: 'secreto' }, headers: {} }, { status() { return this; }, json() { return this; }, setHeader() {}, end() { return this; } });
  await pasada();
  const m = enviados.filter(e => e.tag === 'ecm-ciclo');
  igual(m.map(e => e.a), ['Mauro'], 'solo a Mauro');
  if (m[0].title !== 'Tu ciclo nuevo empieza hoy' || !/Ciclo 2 · 1 rutina\. Toca para verlo\./.test(m[0].body) || m[0].url !== '/?ir=entreno') throw new Error('aviso: ' + JSON.stringify(m[0]));
  await pasada();
  igual(enviados.filter(e => e.tag === 'ecm-ciclo').length, 1, 'la hora siguiente no lo repite');
});

const correr = async () => {
  let json = null;
  await cron({ method: 'GET', query: { key: 'secreto' }, headers: {} },
    { status() { return this; }, json(j) { json = j; return this; }, setHeader() {}, end() { return this; } });
  return json;
};

await caso('en la mañana: solo la medición; nada de «registra tu comida» ni «hoy te toca»', async () => {
  const db = base();
  globalThis.fetch = db.fetch;
  enviados.length = 0;
  const json = await correr();
  const de = (q, tag) => enviados.filter(e => e.a === q && (!tag || e.tag === tag));
  igual(de('Mauro').length, 0, 'Mauro no recibe nada en la mañana');
  igual(de('Otra', 'ecm-med').length, 1, 'Otra recibe la medición');
  igual(de('Otra').length, 1, '…y solo eso');
  // Otra tiene ciclo enviado: usa el módulo de entreno, así que se marca en la app.
  if (!/app/.test(de('Otra', 'ecm-med')[0].body)) throw new Error('con ciclo enviado, la medición se marca en la app: ' + de('Otra', 'ecm-med')[0].body);
  igual(de('Ya').length, 0, 'Ya no recibe nada');
  igual(json.olvidadas, { cerradas: 2, borradas: 1 }, 'el cron también cerró las olvidadas (la de ayer, con su última serie hace más de 5 h, también)');
});

// Al cierre del día (20h locales). El falso de Supabase no proyecta
// `data->today`: las filas de user_data van ya con esas columnas.
function baseNoche() {
  const db = base();
  db.db.push_subs.forEach((s, i) => { s.tz = tzVeinte; s.user_id = 'u' + (i + 1); });
  return db;
}

// Pago: ya NO hay push automático (pedido del coach: el aviso vive en el Dash
// y a los 5 días está el bloqueo). Mauro queda en mora de verdad y aun así,
// a las 7:30pm ni a ninguna otra hora, le llega nada de pago.
await caso('pago: aunque esté en mora, el cron ya no manda push de pago (a ninguna hora)', async () => {
  const db = base();
  const mesPasado = (() => { const d = new Date(Date.parse(hoy + 'T12:00:00Z')); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - 1); return d.toISOString().slice(0, 7); })();
  db.db.clientes[0].dia_pago = 1; db.db.clientes[0].monto = 250000; db.db.clientes[0].moneda = 'COP';
  db.db.pagos = [{ id: 'p1', cliente_id: 'c1', mes: mesPasado, pagado: false, monto: 250000 }];
  globalThis.fetch = db.fetch;
  // Control: con la regla de cobro del CRM, Mauro SÍ está en mora.
  const { leerContexto, evaluarCliente, crmHeaders } = await import('../api/_pagos.js');
  const ctx = await leerContexto(crmHeaders());
  const v = await evaluarCliente('Mauro Morón', ctx, crmHeaders());
  if (!v.due) throw new Error('control: Mauro debía estar en mora: ' + JSON.stringify(v).slice(0, 300));
  // El reloj fijo a las 7:40pm de Bogotá (el viejo turno de cobro era de
  // 7:30 a 7:59pm) y, por si acaso, también la mañana y el cierre del día.
  const DateReal = Date;
  try {
    for (const hora of ['19:40', '09:10', '20:10']) {
      const fijo = DateReal.parse(`${hoy}T${hora}:00-05:00`);
      globalThis.Date = class extends DateReal { constructor(...a) { if (a.length) super(...a); else super(fijo); } static now() { return fijo; } };
      db.db.push_subs.forEach(s => { s.tz = 'America/Bogota'; s.last_slot = null; });
      enviados.length = 0;
      await correr();
      igual(enviados.filter(e => e.tag === 'ecm-p').length, 0, `push de pago a las ${hora}`);
    }
  } finally { globalThis.Date = DateReal; }
});

await caso('cierre del día: entreno pendiente y comida sin registrar van en UN solo mensaje', async () => {
  const db = baseNoche();
  globalThis.fetch = db.fetch;
  enviados.length = 0;
  await correr();
  const m = enviados.filter(e => e.a === 'Mauro');
  igual(m.length, 1, 'un solo mensaje a Mauro');
  if (m[0].tag !== 'ecm-n' || !/Push/.test(m[0].body) || !/comi/.test(m[0].body)) throw new Error('mensaje: ' + m[0].body);
  const o = enviados.filter(e => e.a === 'Otra');
  igual(o.length, 1, 'Otra recibe un solo mensaje');
  // Tiene ciclo enviado (no está en la lista de prueba): también se le recuerda el entreno.
  if (!/Push/.test(o[0].body)) throw new Error('con ciclo enviado, a Otra también se le recuerda el entreno: ' + o[0].body);
});

await caso('cierre del día: sin ciclo enviado, no se habla de entreno', async () => {
  const db = baseNoche();
  db.db.fases.find(f => f.id === 'f-c2').visible_cliente = false;
  globalThis.fetch = db.fetch;
  enviados.length = 0;
  await correr();
  const o = enviados.filter(e => e.a === 'Otra');
  igual(o.length, 1, 'Otra recibe solo lo de comida');
  if (/Push/.test(o[0].body)) throw new Error('sin ciclo enviado no se le habla de entreno: ' + o[0].body);
});

await caso('cierre del día: con la meta cumplida solo se recuerda el entreno', async () => {
  const db = baseNoche();
  db.db.user_data = [{ user_id: 'u1', today: fechaEn(tzVeinte), today_entries: [1, 2, 3], goals: { kcal: 2000 }, totals: { kcal: 1900 } }];
  globalThis.fetch = db.fetch;
  enviados.length = 0;
  await correr();
  const m = enviados.filter(e => e.a === 'Mauro');
  igual(m.length, 1, 'un mensaje');
  if (!/Push/.test(m[0].body) || /%/.test(m[0].body)) throw new Error('debía ser solo el entreno: ' + m[0].body);
});

await caso('cierre del día: si ya entrenó hoy y va bajo la meta, solo la comida con su %', async () => {
  const db = baseNoche();
  db.db.sesiones.push({ id: 'hoy-otra', cliente_id: 'c1', rutina_id: 'r-x', fecha: hoy, estado: 'completada', origen: 'cliente' });
  db.db.user_data = [{ user_id: 'u1', today: fechaEn(tzVeinte), today_entries: [1], goals: { kcal: 2000 }, totals: { kcal: 900 } }];
  globalThis.fetch = db.fetch;
  enviados.length = 0;
  await correr();
  const m = enviados.filter(e => e.a === 'Mauro');
  igual(m.length, 1, 'un mensaje');
  if (/Push/.test(m[0].body) || !/45%/.test(m[0].body)) throw new Error('debía ser solo la comida al 45%: ' + m[0].body);
});

await caso('cierre del día: entrenó y cumplió la meta → no se le molesta', async () => {
  const db = baseNoche();
  db.db.sesiones.push({ id: 'hoy-push', cliente_id: 'c1', rutina_id: 'r-c1', fecha: hoy, estado: 'completada', origen: 'cliente' });
  db.db.user_data = [{ user_id: 'u1', today: fechaEn(tzVeinte), today_entries: [1, 2, 3], goals: { kcal: 2000 }, totals: { kcal: 1800 } }];
  globalThis.fetch = db.fetch;
  enviados.length = 0;
  await correr();
  igual(enviados.filter(e => e.a === 'Mauro').length, 0, 'nada para Mauro');
});

// ── Su rutina, a la hora en que suele entrenar ───────────────────────────
// Reloj fijo en la hora de Bogotá que se pida; entrenos de otras semanas con
// su primera serie a tal hora (la que marcó en el teléfono).
const { horaDeSiempre } = await import('../api/_horaEntreno.js');
const entrenos = (db, cli, horas) => horas.forEach((h, i) => {
  const f = mas(hoy, -3 * (i + 1)), id = `${cli}-h${i}`;
  db.db.sesiones.push({ id, cliente_id: cli, rutina_id: 'r-x', fecha: f, estado: 'completada', origen: 'cliente' });
  db.db.series_log.push({ id: `s-${id}`, sesion_id: id, serie_num: 1, completada: true, created_at: `${f}T23:59:00-05:00`, marcada_en: `${f}T${h}:00-05:00` });
});
async function aLas(db, horas, antes = () => {}) {
  const DateReal = Date; enviados.length = 0; globalThis.fetch = db.fetch;
  db.db.push_subs.forEach((s, i) => { s.tz = 'America/Bogota'; s.user_id = 'u' + (i + 1); s.last_slot = null; });
  const salio = {};
  try {
    for (const h of horas) {
      const fijo = DateReal.parse(`${hoy}T${h}:00-05:00`);
      globalThis.Date = class extends DateReal { constructor(...a) { if (a.length) super(...a); else super(fijo); } static now() { return fijo; } };
      antes(h); const n = enviados.length; await correr(); salio[h] = enviados.slice(n);
    }
  } finally { globalThis.Date = DateReal; }
  return salio;
}
const deM = (l, q = 'Mauro', tag = 'ecm-hora') => l.filter(e => e.a === q && e.tag === tag);

await caso('su hora: el horario que más repite, no un promedio a mitad de camino', async () => {
  const m = (hs) => hs.map((h, i) => { const f = mas(hoy, -i - 1); return { t: Date.parse(`${f}T${h}:00-05:00`), fecha: f }; });
  igual(horaDeSiempre(m(['06:10', '06:25', '05:50', '19:00'])), 6, 'casi siempre en la mañana');
  igual(horaDeSiempre(m(['06:10', '18:40', '18:20', '19:05'])), 18, 'casi siempre en la noche');
  igual(horaDeSiempre(m(['06:10', '06:20'])), null, 'con dos entrenos aún no se sabe');
  igual(horaDeSiempre(m(['06:10', '11:20', '19:00'])), null, 'sin horario fijo');
  igual(horaDeSiempre([...m(['18:10', '18:20', '18:30']).map(x => ({ ...x, fecha: '2020-01-01' }))]), null, 'lo anotado otro día no cuenta');
});

await caso('a su hora (6 p. m.) una vez, y el cierre de las 8 no le repite el entreno', async () => {
  const db = base(); entrenos(db, 'c1', ['18:10', '18:25', '18:05', '18:40']);
  const r = await aLas(db, ['15:05', '16:05', '17:05', '18:05', '19:05', '20:05', '21:05']);
  igual([deM(r['15:05']).length, deM(r['16:05']).length, deM(r['17:05']).length, deM(r['18:05']).length, deM(r['19:05']).length], [0, 0, 0, 1, 0], 'solo a las 6');
  const m = deM(r['18:05'])[0]; if (!/Push/.test(m.body) || !/hora|sueles/.test(m.body) || m.url !== '/?ir=entreno') throw new Error(JSON.stringify(m));
  const n = deM(r['20:05'], 'Mauro', 'ecm-n'); igual(n.length, 1, 'el cierre sale por la comida');
  if (/Push/.test(n[0].body)) throw new Error('repite el entreno: ' + n[0].body);
  igual(r['21:05'].length, 0, 'a las 9 no se repite nada');
});

await caso('cliente nuevo: a las 4 p. m.; si la hora saltó, a las 5', async () => {
  let r = await aLas(base(), ['15:05', '16:05', '17:05']);
  igual([deM(r['15:05'], 'Otra').length, deM(r['16:05'], 'Otra').length, deM(r['17:05'], 'Otra').length], [0, 1, 0], 'Otra a las 4');
  r = await aLas(base(), ['15:05', '17:05']); igual(deM(r['17:05'], 'Otra').length, 1, 'el turno saltado sale en la hora siguiente');
});

await caso('entrena a las 9: le llegan la medición y su rutina, y nada se repite a las 10', async () => {
  const db = base(); entrenos(db, 'c2', ['09:10', '09:20', '09:05']);
  const r = await aLas(db, ['09:05', '10:05']);
  igual(r['09:05'].filter(e => e.a === 'Otra').map(e => e.tag).sort(), ['ecm-hora', 'ecm-med'], 'a las 9');
  igual(r['10:05'].filter(e => e.a === 'Otra').length, 0, 'a las 10');
});

await caso('no se le recuerda si ya entrenó, si está de viaje, si lo apagó o si entrena después de las 8', async () => {
  let r = await aLas(base(), ['16:05']); igual(deM(r['16:05'], 'Ya').length, 0, 'ya entrenó');
  let db = base(); db.db.ausencias = [{ id: 'au', cliente_id: 'c2', desde: mas(hoy, -1), hasta: mas(hoy, 2), motivo: 'viaje', anulada_en: null }];
  r = await aLas(db, ['16:05', '20:05']); igual(deM(r['16:05'], 'Otra').length, 0, 'de viaje');
  if (/Push/.test((deM(r['20:05'], 'Otra', 'ecm-n')[0] || {}).body || '')) throw new Error('de viaje, el cierre tampoco le habla del entreno');
  db = base(); db.db.user_data = [{ user_id: 'u2', prefs: { 'mt:avisos': '{"dia":false}' } }];
  r = await aLas(db, ['16:05']); igual(deM(r['16:05'], 'Otra').length, 0, 'apagado');
  db = base(); entrenos(db, 'c2', ['20:30', '20:40', '21:00']);
  r = await aLas(db, ['16:05', '19:05', '20:05']); igual([deM(r['16:05'], 'Otra').length, deM(r['19:05'], 'Otra').length], [0, 0], 'entrena de noche');
  if (!/Push/.test(deM(r['20:05'], 'Otra', 'ecm-n')[0].body)) throw new Error('el cierre sí se lo recuerda');
});

const masDias = (f, n) => { const d = new Date(Date.parse(f + 'T12:00:00Z')); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

await caso('cierre del día: a las 8pm la comida se recuerda solo bajo el 60% (la cena suele ser después)', async () => {
  const db = baseNoche();
  db.db.sesiones.push({ id: 'hoy-push', cliente_id: 'c1', rutina_id: 'r-c1', fecha: hoy, estado: 'completada', origen: 'cliente' });
  db.db.user_data = [{ user_id: 'u1', today: fechaEn(tzVeinte), today_entries: [1, 2], goals: { kcal: 2000 }, totals: { kcal: 1300 } }];
  globalThis.fetch = db.fetch;
  enviados.length = 0;
  await correr();
  igual(enviados.filter(e => e.a === 'Mauro').length, 0, 'al 65% no se le molesta');
});

await caso('cierre del día: si mañana le toca pesarse, se lo anticipa (sin hablar de ayunas)', async () => {
  const db = baseNoche();
  db.db.sesiones.push({ id: 'hoy-push', cliente_id: 'c1', rutina_id: 'r-c1', fecha: hoy, estado: 'completada', origen: 'cliente' });
  db.db.user_data = [{ user_id: 'u1', today: fechaEn(tzVeinte), today_entries: [1, 2, 3], goals: { kcal: 2000 }, totals: { kcal: 1900 } }];
  db.db.eventos.push({ id: 'ev-m', cliente_id: 'c1', tipo: 'peso', titulo: 'Pesarse', fecha: masDias(hoy, 1), visible_cliente: true });
  globalThis.fetch = db.fetch;
  enviados.length = 0;
  await correr();
  const m = enviados.filter(e => e.a === 'Mauro');
  igual(m.length, 1, 'un mensaje, solo por lo de mañana');
  if (!/Mañana te toca pesarte/.test(m[0].body) || /ayunas/i.test(m[0].body)) throw new Error('mensaje: ' + m[0].body);
});

await caso('cierre del día: lo de mañana se suma al mensaje de hoy (sigue siendo uno solo)', async () => {
  const db = baseNoche();
  db.db.eventos.push({ id: 'ev-f', cliente_id: 'c1', tipo: 'fotos', titulo: 'Fotos', fecha: masDias(hoy, 1), visible_cliente: true });
  globalThis.fetch = db.fetch;
  enviados.length = 0;
  await correr();
  const m = enviados.filter(e => e.a === 'Mauro');
  igual(m.length, 1, 'un solo mensaje');
  if (!/Push/.test(m[0].body) || !/Y mañana te toca tu registro fotográfico/.test(m[0].body)) throw new Error('mensaje: ' + m[0].body);
});

await caso('cierre del día: 3 días o más sin abrir la app, solo cada 3 días', async () => {
  for (const [dias, esperado] of [[2, 1], [4, 0], [5, 0], [6, 1]]) {
    const db = baseNoche();
    db.db.user_data = [{ user_id: 'u1', today: masDias(fechaEn(tzVeinte), -dias), today_entries: [], goals: { kcal: 2000 }, totals: { kcal: 0 } }];
    globalThis.fetch = db.fetch;
    enviados.length = 0;
    await correr();
    igual(enviados.filter(e => e.a === 'Mauro').length, esperado, `${dias} días sin abrir`);
  }
});

console.log(`\n${casos - fallos}/${casos} bien`);
process.exit(fallos ? 1 : 0);
