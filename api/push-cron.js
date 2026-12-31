// /api/push-cron.js
// El emisor de recordatorios push. Lo dispara un cron EXTERNO cada hora en
// punto (GitHub Action del repo: .github/workflows/push-cron.yml) con
// ?key=<CRON_SECRET>. En cada corrida revisa la hora LOCAL de cada
// suscripción (tz capturada del teléfono al suscribirse) y envía el
// recordatorio del turno si corresponde. Para no saturar, el recordatorio
// de comida y entreno es UNO SOLO, al final del día:
//
//   09:00 local → solo si el coach puso para hoy medición, peso o fotos
//                 (el peso se toma en ayunas: tiene que llegar temprano).
//   (El recordatorio AUTOMÁTICO de pago de las 7:30pm se quitó por pedido
//   del coach: el aviso de la mensualidad vive en el Dash de la app y, a
//   los 8 días de mora, el bloqueo. El envío MANUAL desde el CRM sigue.)
//   20:00 local → CIERRE DEL DÍA, un solo mensaje que junta lo que falte:
//                 · entreno: tenía rutina hoy en su calendario, no la ha
//                   hecho esta semana y hoy no entrenó nada;
//                 · comida: con meta de kcal, va por DEBAJO del 60% (con su
//                   % real en el mensaje; a las 8pm mucha gente aún no ha
//                   cenado, por eso no el 80%); sin meta, menos de 3 registros;
//                 · y si MAÑANA el coach le puso peso, medición o fotos, se
//                   lo anticipa (sin hablar de ayunas: mejor que se pese).
//                 Si no falta nada, no se le molesta.
//                 Quien lleva 3 días o más sin abrir la app lo recibe cada
//                 3 días y no a diario: insistir cada noche termina en que
//                 apague todo.
//   (Los avisos de las 9am y las 2pm de «registra tu comida» y el de «hoy
//   te toca» de la mañana se quitaron: saturaban.)
//
// RESILIENCIA: los crons de GitHub son "mejor esfuerzo" y a veces SALTAN
// horas completas (documentado: bajo carga, los schedules se retrasan o se
// omiten). Por eso cada turno tiene una VENTANA de 2 horas (la hora objetivo
// y la siguiente) y una marca `last_slot` en push_subs evita duplicados: si
// la corrida de las 9 se saltó, la de las 10 entrega el turno igual.
// Requiere columna:  alter table push_subs add column if not exists last_slot text;
//
// Mensajes rotativos (por día del año) para no sonar a robot repetido.
// Suscripciones muertas (410/404) se eliminan solas.
//
// Env (Vercel): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, CRON_SECRET,
//               SUPABASE_URL, SUPABASE_SERVICE_KEY (ya existentes),
//               CRM_SUPABASE_URL, CRM_SUPABASE_SERVICE_KEY (ya existentes).
//
// TAMBIÉN atiende el push MANUAL del coach ("📲 Push" del CRM) vía POST
// (autenticado con el token de coach). Vive aquí y no en /api/push-send.js
// porque el plan Hobby de Vercel permite máximo 12 funciones serverless y
// este repo ya está en el límite; vercel.json reescribe /api/push-send
// hacia esta función para que el CRM no cambie.
//   POST { user_id?, name?, title?, body } → { ok, sent } | { ok:false, causa }

import { revisarVideos } from './_videos.js';
import webpush from 'web-push';
import { verifyCoachToken } from './coach-auth.js';
import { checkOrigin } from './_guard.js';
import manejarDescanso from './_descanso.js';
// La regla de cobro, compartida con el banner de la app. Ver _pagos.js.
import { leerContexto, evaluarCliente, normalizeName as normPagos, crmHeaders } from './_pagos.js';
import { agendaDeHoy, cerrarOlvidadas, hoyBogota, rutinasAbiertas, tocaAvisarAbierta } from './_entreno.js';
import { cerrarSemana } from './_semana.js';
import { HORA_NUEVOS, horaDeSiempre, marcasDeEntreno } from './_horaEntreno.js';
import { avisosDe, permiteAviso, avisosPorUsuario } from './_avisos.js';
import { TRAINING_PARA_TODOS, TRAINING_BETA } from './_clients.js';
import { entregar as entregarProgramados, avisar as avisarProgramados } from './_programados.js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const CRM_URL = (process.env.CRM_SUPABASE_URL || '').replace(/\/+$/, ''); // sin barra final: '...supabase.co/' rompia la URL (doble // -> 404)
const CRM_KEY = process.env.CRM_SUPABASE_SERVICE_KEY;

const sbHeaders = (key) => ({ 'apikey': key, 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' });

const normalizeName = (str) => String(str || '')
  .toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\s+/g, ' ').trim();

// ── Copys: profesionales, cálidos, accionables — 3 variantes por turno ──
// NEUTROS a propósito: no nombran comidas (desayuno/almuerzo/cena) ni
// sugieren a qué hora comer — cada cliente tiene su propia estructura y
// horarios. Solo invitan a REGISTRAR lo que haya comido, cuando sea.
const MSGS = {
  // Cierre del día SIN meta configurada (regla vieja por conteo)
  evening: [
    'Cierra el día como se debe: registra lo que comiste y mira tu jornada completa 🌙',
    'Último empujón: pon tu registro al día antes de descansar 🌙',
    'Antes de desconectar, registra lo que falte — un día cerrado es un día que cuenta.',
  ],
  // Cierre del día CON meta: {pct} se reemplaza por el avance real de kcal.
  // Solo se envía a quien va por DEBAJO del 80% de su meta — quien ya llegó
  // al 80%+ lleva el día bien y no se le molesta.
  eveningLow: [
    'Vas en un {pct}% de tu meta de hoy. Antes de cerrar el día, registra todo lo que comiste 🌙',
    'Tu día va en {pct}% de la meta — registra lo que falte y cierra la jornada completa 📋',
    'Aún estás en {pct}% de tu meta. Dos minutos: registra todo lo de hoy y duerme tranquilo 🌙',
  ],
  payment: [
    'Hola 👋 Tu mensualidad del programa quedó pendiente. Cuando puedas, realiza el pago para seguir con tu proceso sin interrupciones. ¡Gracias por entrenar con método! 💪',
    'Recordatorio amable: tu pago mensual está pendiente. Ponerte al día toma un momento y así no frenamos tu avance 🙌',
    'Tu mensualidad sigue pendiente. Realiza el pago cuando puedas y seguimos con tu proceso sin pausas. ¡Gracias! 🤝',
  ],
};

// ── Cierre del día: comida + entreno en UN mensaje ──
// {rutina} = la rutina de hoy; {pct} = avance de kcal contra la meta.
MSGS.cierreEntreno = [
  'Hoy tenías {rutina} y aún no aparece registrada. Si ya entrenaste, márcala en la app; si no, todavía estás a tiempo 💪',
  '{rutina} sigue pendiente hoy. ¿Ya entrenaste? Regístralo en la app para que cuente 💪',
  'Antes de cerrar el día: tu {rutina} de hoy aún no está registrada. Márcala si ya la hiciste 🏋️',
];
// A la hora en que suele entrenar (o a las 4 p. m. si aún no se sabe).
MSGS.suHora = [
  'A esta hora sueles entrenar. Hoy te toca {rutina} 💪',
  'Hoy te toca {rutina} y esta es tu hora de siempre 💪',
];
MSGS.horaNuevos = [
  'Hoy te toca {rutina} 💪 Ábrela cuando vayas a empezar.',
  'Tu rutina de hoy es {rutina}. Te espera en la app 💪',
];
MSGS.cierreAmbos = [
  'Cierre del día 🌙 Tu {rutina} aún no está registrada y tu comida va en {pct}% de la meta. Registra lo que entrenaste y lo que comiste.',
  'Antes de descansar: marca tu {rutina} si ya entrenaste y pon tu comida al día (vas en {pct}% de la meta) 🌙',
  'Tu día aún no está completo: {rutina} sin registrar y comida en {pct}% de tu meta. Dos minutos y queda al día 📋',
];
MSGS.cierreAmbosSinMeta = [
  'Cierre del día 🌙 Tu {rutina} aún no está registrada y falta poner tu comida al día. Registra lo que entrenaste y lo que comiste.',
  'Antes de descansar: marca tu {rutina} si ya entrenaste y registra lo que comiste hoy 🌙',
];

// La rutina que quedó sin «Terminar».
export const textoRutinaAbierta = (rutina) => `Tu ${rutina} quedó abierta. Toca para terminarla y que cuente 💪`;

// Lo de mañana (peso, medición, fotos), en palabras.
export function queRegistra(tipos = []) {
  const partes = [...new Set((tipos || []).map(t => QUE_REGISTRA[t] || (t === 'medicion' ? 'tu medición' : null)).filter(Boolean))];
  if (!partes.length) return null;
  return partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}` : partes[0];
}

// El texto del cierre según lo que falte. `comida`: null (va bien),
// { pct } con meta, o { sinMeta: true }. `rutina`: nombre o null.
// `manana`: lo que toca registrar mañana (se suma al final, o va solo).
export function textoCierre({ rutina = null, comida = null, manana = null, conApp = true }) {
  const base = textoCierreHoy({ rutina, comida });
  const que = manana && manana.length ? queRegistra(manana) : null;
  if (!que) return base;
  if (base) return `${base} Y mañana te toca ${que} 📏`;
  return conApp
    ? `Mañana te toca ${que} 📏 Márcalo en tu calendario de la app cuando lo hagas.`
    : `Mañana te toca ${que} 📏 Mándaselo a tu coach por WhatsApp cuando lo tengas.`;
}
function textoCierreHoy({ rutina = null, comida = null }) {
  if (rutina && comida) {
    return comida.sinMeta
      ? pick(MSGS.cierreAmbosSinMeta).replace('{rutina}', rutina)
      : pick(MSGS.cierreAmbos).replace('{rutina}', rutina).replace('{pct}', String(comida.pct));
  }
  if (rutina) return pick(MSGS.cierreEntreno).replace('{rutina}', rutina);
  if (comida) return comida.sinMeta ? pick(MSGS.evening) : pick(MSGS.eveningLow).replace('{pct}', String(comida.pct));
  return null;
}

// ── Entrenamiento ──
// Día de medición (evento «medicion» que pone el coach en el calendario).
MSGS.medicion = [
  'Hoy toca registrar tu peso y % de grasa 📏 Hazlo en la app (Entrena → Resumen) o mándale el pantallazo de la medida a tu coach.',
  'Día de medición 📏 Anota tu peso y % de grasa en la app, o envíame la foto de la báscula.',
];
MSGS.medicionSinApp = [
  'Hoy toca registrar tu peso y % de grasa 📏 Mándale el pantallazo de la medida a tu coach por WhatsApp.',
];
// Medición corporal, peso y fotos por separado (lo que el coach puso en el
// calendario). Con app de entreno se marca ahí; sin ella, por WhatsApp.
const QUE_REGISTRA = { medidas: 'tu medición corporal', peso: 'pesarte', fotos: 'tu registro fotográfico' };
function textoRegistro(tipos = [], beta) {
  const partes = (tipos || []).map(t => QUE_REGISTRA[t]).filter(Boolean);
  if (!partes.length) return pick(beta ? MSGS.medicion : MSGS.medicionSinApp);
  const lista = partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}` : partes[0];
  return beta
    ? `Hoy toca ${lista} 📏 Márcalo en tu calendario de la app cuando lo hagas y me llega el aviso.`
    : `Hoy toca ${lista} 📏 Mándaselo a tu coach por WhatsApp cuando lo tengas.`;
}
const enBetaEntreno = (nombre) => TRAINING_PARA_TODOS === true
  || TRAINING_BETA.some(n => normalizeName(n) === normalizeName(nombre));
const sbCrm = async (path, opts = {}) => {
  const r = await fetch(`${CRM_URL}/rest/v1/${path}`, { ...opts, headers: { ...sbHeaders(CRM_KEY), ...(opts.headers || {}) } });
  if (!r.ok) throw new Error(`crm ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
};

// ── Lectura que le dejó el coach y no abrió en 3 días ──────────────────
// Una sola vez por lectura (marca recordatorio_auto_en en capsulas_pedidas),
// entre las 9 a. m. y las 8 p. m. de su hora, y solo si no apagó los avisos
// de su coach. «La abrió» lo dice el centro de recursos (la misma lectura
// pública que usa el CRM): si la abrió, aunque no la terminara, no se insiste.
const CENTRO_URL = 'https://kkoayfexdhpazufmyeoj.supabase.co';
const CENTRO_KEY = 'sb_publishable_9UimuwTGp2aIhe-4oSwJpw_ORwmzzhn';
const LECTURA_DIAS = 3;
async function lecturasSinAbrir() {
  const ahora = Date.now();
  const hace = (d) => new Date(ahora - d * 864e5).toISOString();
  let peds;
  try {
    peds = await sbCrm(`capsulas_pedidas?select=id,cliente_id,capsula_id,capsula_titulo,enviada_en,recordada_en,retirado_en,por_su_cuenta,fuera_app,recordatorio_auto_en`
      + `&recordatorio_auto_en=is.null&respondio_en=is.null&enviada_en=gte.${encodeURIComponent(hace(30))}&enviada_en=lte.${encodeURIComponent(hace(LECTURA_DIAS))}&limit=200`);
  } catch (e) { return []; }   // sin las columnas nuevas todavía: nada
  peds = (Array.isArray(peds) ? peds : []).filter(x => x.capsula_id && !x.retirado_en && !x.por_su_cuenta && !x.fuera_app
    && (!x.recordada_en || Date.parse(x.recordada_en) <= ahora - LECTURA_DIAS * 864e5));
  if (!peds.length) return [];
  const ids = [...new Set(peds.map(x => x.cliente_id))];
  const cli = await sbCrm(`clientes?select=id,nombre,nombres_alternos&id=in.(${ids.join(',')})`).catch(() => []);
  const nombres = new Map((Array.isArray(cli) ? cli : []).map(c => [c.id, [c.nombre, ...(c.nombres_alternos || [])].map(normalizeName).filter(Boolean)]));
  let lect = [];
  try {
    const r = await fetch(`${CENTRO_URL}/rest/v1/reading_state?select=client_name,source,section_key`, { headers: { apikey: CENTRO_KEY, Authorization: `Bearer ${CENTRO_KEY}` } });
    lect = r.ok ? await r.json() : null;
  } catch (e) { lect = null; }
  if (!Array.isArray(lect)) return [];   // sin saber si la abrió, no se insiste
  const abrio = (nombresCli, capId) => {
    const guia = capId.startsWith('guia:') ? capId.slice(5) : null;
    return lect.some(f => nombresCli.includes(normalizeName(f.client_name)) && (guia
      ? (f.source === 'guia' && f.section_key === guia)
      : ((f.source === 'capsula' && String(f.section_key || '').replace(/^cap:/, '') === capId) || (f.source === 'avance' && String(f.section_key || '').startsWith(`cap:${capId}#`)))));
  };
  return peds.filter(x => nombres.has(x.cliente_id) && !abrio(nombres.get(x.cliente_id), x.capsula_id))
    .map(x => ({ ...x, nombres: nombres.get(x.cliente_id) }));
}

const dayOfYear = () => Math.floor((Date.now() - Date.UTC(new Date().getUTCFullYear(), 0, 0)) / 86400000);
const pick = (arr) => arr[dayOfYear() % arr.length];

// Hora, minuto y fecha locales de una zona horaria
function localNow(tz) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }).formatToParts(new Date());
    const get = (t) => parts.find(p => p.type === t)?.value;
    return { hour: Number(get('hour')), minute: Number(get('minute')), date: `${get('year')}-${get('month')}-${get('day')}` };
  } catch (e) {
    return { hour: -1, minute: -1, date: '' };
  }
}

// Devuelve la LISTA de clientes EN DEUDA hoy con su nombre real y días de
// vencimiento.
//
// La regla NO vive aquí: vive en _pagos.js, la misma que usa el banner dentro
// de la app. Estaba duplicada, y las copias se separaron — el banner se
// arregló y esto siguió con la versión vieja, que trataba un mes SIN cobro
// registrado como deuda. Resultado: una notificación push DIARIA a las 5:30pm
// a clientes que no debían nada, por meses en los que ni tuvieron coaching.
// Un criterio que le reclama plata a una persona no puede estar escrito en dos
// archivos.
//   → [{ id, nombre, nombreNorm, dia_pago, dias_vencido }]
async function fetchDeudores() {
  if (!CRM_URL || !CRM_KEY) return [];
  const ctx = await leerContexto(crmHeaders());
  if (ctx.error) return [];
  const lista = [];
  for (const c of ctx.clientes) {
    if (String(c.estado || 'activo').toLowerCase() !== 'activo') continue;
    const v = await evaluarCliente(c.nombre, ctx, crmHeaders());
    if (!v.due) continue;
    lista.push({
      id: c.id, nombre: c.nombre, nombreNorm: normPagos(c.nombre),
      dia_pago: v.dia_corte, dias_vencido: v.dias_vencido,
    });
  }
  return lista;
}

// CORS para el POST manual desde el CRM (otro dominio)
function applyCors(req, res) {
  const origin = req.headers.origin;
  if (!origin || !checkOrigin(req)) return;
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
}

// ── Push MANUAL del coach (antes /api/push-send.js) ──
async function handleCoachSend(req, res) {
  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token || !verifyCoachToken(token)) return res.status(401).json({ error: 'unauthorized' });

  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
    return res.status(200).json({ ok: false, causa: 'Faltan las llaves VAPID en Vercel (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY).' });
  }
  webpush.setVapidDetails('mailto:morongmauro@gmail.com', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);

  // ── MODO PRUEBA del push de pago (a demanda, sin esperar a las 7:30pm) ──
  // Ejecuta la MISMA lógica del recordatorio automático de pago para un
  // cliente y reporta cada etapa: ¿es deudor? ¿tiene push activo? ¿se envió?
  if (req.body && req.body.mode === 'test_payment') {
    const nombre = String(req.body.name || '').trim();
    if (!nombre) return res.status(400).json({ ok: false, causa: 'Falta el nombre del cliente a probar.' });
    try {
      const listaDeudores = await fetchDeudores();
      const esDeudor = listaDeudores.some(d => d.nombreNorm === normalizeName(nombre));
      const rs = await fetch(`${SUPABASE_URL}/rest/v1/push_subs?select=endpoint,user_id,name,sub`, { headers: sbHeaders(SUPABASE_SERVICE_KEY) });
      const subs = rs.ok ? await rs.json() : [];
      const objetivo = (Array.isArray(subs) ? subs : []).filter(s => s.name && normalizeName(s.name) === normalizeName(nombre));
      const tieneSub = objetivo.length > 0;
      let sent = 0;
      if (esDeudor && tieneSub) {
        for (const s of objetivo) {
          try {
            await webpush.sendNotification(s.sub, JSON.stringify({ title: 'Tu coach', body: pick(MSGS.payment), tag: 'ecm-p', url: '/' }));
            sent++;
          } catch (e) {
            const code = e && e.statusCode;
            if (code === 404 || code === 410) {
              await fetch(`${SUPABASE_URL}/rest/v1/push_subs?endpoint=eq.${encodeURIComponent(s.endpoint)}`, { method: 'DELETE', headers: sbHeaders(SUPABASE_SERVICE_KEY) });
            }
          }
        }
      }
      return res.status(200).json({
        ok: sent > 0,
        es_deudor: esDeudor,
        tiene_push_activo: tieneSub,
        enviados: sent,
        causa: !esDeudor ? `"${nombre}" NO figura como deudor hoy (revisa: activo, día de corte configurado y ya vencido este mes, y mes sin pago marcado).`
          : !tieneSub ? `"${nombre}" es deudor pero NO tiene el push activado en su app (que toque "Activar" en el banner).`
          : sent === 0 ? 'Es deudor y tiene push, pero el envío falló (suscripción vencida — que reactive el push).'
          : '✓ Enviado. Debería llegarte la notificación de pago en unos segundos.',
      });
    } catch (e) {
      return res.status(500).json({ ok: false, causa: 'Error en la prueba: ' + String(e).slice(0, 150) });
    }
  }

  // ── LISTAR deudores + si tienen push (para la confirmación antes de enviar) ──
  if (req.body && req.body.mode === 'list_debtors') {
    try {
      const lista = await fetchDeudores();
      const rs = await fetch(`${SUPABASE_URL}/rest/v1/push_subs?select=name`, { headers: sbHeaders(SUPABASE_SERVICE_KEY) });
      const subs = rs.ok ? await rs.json() : [];
      const conPush = new Set((Array.isArray(subs) ? subs : []).map(s => normalizeName(s.name)).filter(Boolean));
      const deudores = lista
        .map(d => ({ nombre: d.nombre, dias_vencido: d.dias_vencido, tiene_push: conPush.has(d.nombreNorm) }))
        .sort((a, b) => b.dias_vencido - a.dias_vencido);
      return res.status(200).json({ ok: true, deudores });
    } catch (e) {
      return res.status(500).json({ ok: false, causa: 'Error al listar: ' + String(e).slice(0, 150) });
    }
  }

  // ── ENVIAR el recordatorio de pago a TODOS los deudores con push activo ──
  if (req.body && req.body.mode === 'send_payment_all') {
    try {
      let lista = await fetchDeudores();
      // Si el coach mandó una lista de nombres (los que dejó marcados en la
      // confirmación), enviamos SOLO a esos. Si no, a todos los deudores.
      if (Array.isArray(req.body.names) && req.body.names.length) {
        const permitidos = new Set(req.body.names.map(n => normalizeName(n)));
        lista = lista.filter(d => permitidos.has(d.nombreNorm));
      }
      const rs = await fetch(`${SUPABASE_URL}/rest/v1/push_subs?select=endpoint,name,sub`, { headers: sbHeaders(SUPABASE_SERVICE_KEY) });
      const subs = rs.ok ? await rs.json() : [];
      const porNombre = new Map();
      for (const s of (Array.isArray(subs) ? subs : [])) {
        const n = normalizeName(s.name);
        if (!n) continue;
        if (!porNombre.has(n)) porNombre.set(n, []);
        porNombre.get(n).push(s);
      }
      const enviadosNombres = [];
      let dispositivos = 0;
      for (const d of lista) {
        const objetivo = porNombre.get(d.nombreNorm) || [];
        let alguno = false;
        for (const s of objetivo) {
          try {
            await webpush.sendNotification(s.sub, JSON.stringify({ title: 'Tu coach', body: pick(MSGS.payment), tag: 'ecm-p', url: '/' }));
            dispositivos++; alguno = true;
          } catch (e) {
            const code = e && e.statusCode;
            if (code === 404 || code === 410) {
              await fetch(`${SUPABASE_URL}/rest/v1/push_subs?endpoint=eq.${encodeURIComponent(s.endpoint)}`, { method: 'DELETE', headers: sbHeaders(SUPABASE_SERVICE_KEY) });
            }
          }
        }
        if (alguno) enviadosNombres.push(d.nombre);
      }
      // Historial en el CRM (tabla push_pago_log). No rompe la respuesta si falla.
      if (CRM_URL && CRM_KEY && enviadosNombres.length) {
        try {
          await fetch(`${CRM_URL}/rest/v1/push_pago_log`, {
            method: 'POST',
            headers: { 'apikey': CRM_KEY, 'Authorization': `Bearer ${CRM_KEY}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
            body: JSON.stringify({ enviados: enviadosNombres.length, destinatarios: enviadosNombres }),
          });
        } catch (e) { /* el historial no bloquea el envío */ }
      }
      return res.status(200).json({ ok: enviadosNombres.length > 0, enviados: enviadosNombres.length, dispositivos, destinatarios: enviadosNombres });
    } catch (e) {
      return res.status(500).json({ ok: false, causa: 'Error al enviar: ' + String(e).slice(0, 150) });
    }
  }

  // ── Publicación nueva en la Comunidad: a todos los clientes que el CRM
  // manda (los activos), con su push activo y sin los avisos del coach
  // apagados. Lo marca el coach al publicar («Avisar por notificación»).
  if (req.body && req.body.mode === 'comunidad') {
    const texto = String(req.body.body || '').trim().slice(0, 160);
    if (!texto) return res.status(400).json({ ok: false, causa: 'Falta el texto.' });
    const nombres = new Set((Array.isArray(req.body.names) ? req.body.names : []).map(normalizeName).filter(Boolean));
    try {
      const rs = await fetch(`${SUPABASE_URL}/rest/v1/push_subs?select=endpoint,user_id,name,sub`, { headers: sbHeaders(SUPABASE_SERVICE_KEY) });
      const subs = (rs.ok ? await rs.json() : []).filter(s => s.name && nombres.has(normalizeName(s.name)));
      const prefs = await avisosPorUsuario(SUPABASE_URL, SUPABASE_SERVICE_KEY, subs.map(s => s.user_id));
      const permitidos = subs.filter(s => permiteAviso(prefs.get(s.user_id), 'coach'));
      const llegaron = new Set();
      for (const s of permitidos) {
        try {
          await webpush.sendNotification(s.sub, JSON.stringify({ title: String(req.body.title || 'Nuevo en la comunidad').slice(0, 80), body: texto, tag: 'ecm-comunidad', url: '/?ir=comunidad' }));
          llegaron.add(normalizeName(s.name));
        } catch (e) {
          const code = e && e.statusCode;
          if (code === 404 || code === 410) await fetch(`${SUPABASE_URL}/rest/v1/push_subs?endpoint=eq.${encodeURIComponent(s.endpoint)}`, { method: 'DELETE', headers: sbHeaders(SUPABASE_SERVICE_KEY) });
        }
      }
      return res.status(200).json({ ok: true, enviados: llegaron.size, con_push: new Set(subs.map(s => normalizeName(s.name))).size, total: nombres.size });
    } catch (e) {
      return res.status(500).json({ ok: false, causa: 'Error al enviar: ' + String(e).slice(0, 150) });
    }
  }

  const { user_id, name, title, body } = req.body || {};
  const texto = String(body || '').trim().slice(0, 400);
  if (!texto) return res.status(400).json({ error: 'body requerido' });
  // Tipo del aviso (para el interruptor del cliente) y a dónde abre la app.
  // 'coach': comentario, respuesta a una nota o mensaje manual. 'ciclo': un
  // ciclo o rutina nueva. Lo demás se trata como 'coach'.
  const tipo = String((req.body || {}).tipo || 'coach') === 'ciclo' ? 'ciclo' : 'coach';
  const urlAviso = /^\/[\w?=&%.-]*$/.test(String((req.body || {}).url || '')) ? String(req.body.url) : '/';
  const tagAviso = tipo === 'ciclo' ? 'ecm-ciclo' : 'ecm-coach';

  try {
    const rs = await fetch(`${SUPABASE_URL}/rest/v1/push_subs?select=endpoint,user_id,name,sub`, { headers: sbHeaders(SUPABASE_SERVICE_KEY) });
    const subs = rs.ok ? await rs.json() : [];
    const objetivo = (Array.isArray(subs) ? subs : []).filter(s =>
      (user_id && s.user_id === user_id) ||
      (name && s.name && normalizeName(s.name) === normalizeName(name))
    );
    if (objetivo.length === 0) {
      return res.status(200).json({ ok: false, causa: 'Este cliente no tiene el push activado en su app (aún no ha tocado "Activar" en el banner de recordatorios).' });
    }
    // Lo que el cliente apagó en Configuración → Notificaciones no se envía.
    const prefs = await avisosPorUsuario(SUPABASE_URL, SUPABASE_SERVICE_KEY, objetivo.map(s => s.user_id));
    const permitidos = objetivo.filter(s => permiteAviso(prefs.get(s.user_id), tipo));
    if (permitidos.length === 0) {
      return res.status(200).json({ ok: false, apagado: true, causa: tipo === 'ciclo' ? 'El cliente apagó los avisos de ciclo nuevo en su app. Verá el ciclo al entrar.' : 'El cliente apagó los avisos de su coach en su app. Verá el comentario al abrir el ejercicio.' });
    }

    let sent = 0;
    for (const s of permitidos) {
      try {
        await webpush.sendNotification(s.sub, JSON.stringify({
          title: String(title || 'Tu coach').slice(0, 80),
          body: texto,
          tag: tagAviso,
          url: urlAviso,
        }));
        sent++;
      } catch (e) {
        const code = e && e.statusCode;
        if (code === 404 || code === 410) {
          await fetch(`${SUPABASE_URL}/rest/v1/push_subs?endpoint=eq.${encodeURIComponent(s.endpoint)}`, {
            method: 'DELETE', headers: sbHeaders(SUPABASE_SERVICE_KEY),
          });
        }
      }
    }
    return res.status(200).json({ ok: sent > 0, sent, ...(sent === 0 ? { causa: 'Las suscripciones del cliente ya no son válidas (revocó el permiso o reinstaló). Pídele re-activar en la app.' } : {}) });
  } catch (e) {
    return res.status(500).json({ error: 'push failed', detail: String(e) });
  }
}

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  // La alarma del descanso con la app minimizada (ver _descanso.js).
  if (req.query && req.query.descanso) return manejarDescanso(req, res);
  // POST = push manual del coach (llega vía la rewrite /api/push-send)
  if (req.method === 'POST') return handleCoachSend(req, res);

  const key = req.query.key || req.headers['x-cron-key'];
  if (!process.env.CRON_SECRET || key !== process.env.CRON_SECRET) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
    return res.status(500).json({ error: 'vapid not configured' });
  }
  webpush.setVapidDetails('mailto:morongmauro@gmail.com', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);

  // 0) Sesiones olvidadas: se cierran solas guardando lo que se marcó. Va
  //    antes de los push y por su cuenta: si falla, los recordatorios salen
  //    igual.
  let olvidadas = null;
  if (CRM_URL && CRM_KEY) {
    try { olvidadas = await cerrarOlvidadas(sbCrm, hoyBogota()); } catch (e) { olvidadas = { error: String(e).slice(0, 80) }; }
  }

  // 0b) La performance de cada cliente, al día: cada hora se actualiza en el
  //     CRM su semana en curso con lo que lleva registrado (y lunes y martes
  //     se cierra la anterior). Nunca pisa lo del coach. Ver _semana.js.
  let semana = null, videos = null, programados = null;
  if (CRM_URL && CRM_KEY) {
    // Lo que el coach dejó programado (Bandeja y Comunidad) y ya le llegó la hora.
    try { programados = { entregados: await entregarProgramados(sbCrm), avisados: 0 }; } catch (e) { programados = { error: String(e).slice(0, 80) }; }
    const crm = async (path, opts = {}) => {
      const r = await fetch(`${CRM_URL}/rest/v1/${path}`, { ...opts, headers: { ...sbHeaders(CRM_KEY), ...(opts.headers || {}) } });
      const t = await r.text();
      if (!r.ok) throw new Error(`crm ${r.status} ${t.slice(0, 200)}`);
      return t ? JSON.parse(t) : null;
    };
    const mt = SUPABASE_URL && SUPABASE_SERVICE_KEY ? async (path) => {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: sbHeaders(SUPABASE_SERVICE_KEY) });
      if (!r.ok) throw new Error(`mt ${r.status}`);
      return r.json();
    } : null;
    try { semana = await cerrarSemana({ crm, mt, hoy: hoyBogota() }); } catch (e) { semana = { error: String(e).slice(0, 80) }; }
    // 0c) Videos de YouTube rotos: una tanda chica por pasada, así cada video
    //     se revisa una vez por semana (ver _videos.js).
    try { videos = await revisarVideos({ crm }); } catch (e) { videos = { error: String(e).slice(0, 80) }; }
  }

  try {
    // 1) Todas las suscripciones (last_slot = marca anti-duplicado por turno)
    const rs = await fetch(`${SUPABASE_URL}/rest/v1/push_subs?select=endpoint,user_id,name,tz,sub,last_slot`, { headers: sbHeaders(SUPABASE_SERVICE_KEY) });
    const subs = rs.ok ? await rs.json() : [];
    if (!Array.isArray(subs) || subs.length === 0) return res.status(200).json({ ok: true, sent: 0, subs: 0, olvidadas, semana, videos });

    // 2) Actividad de HOY por cliente (para no molestar a quien ya registró)
    //    + meta de kcal y total consumido (para el cierre del día por %).
    //    Una sola consulta liviana con columnas extraídas del JSON.
    const ra = await fetch(`${SUPABASE_URL}/rest/v1/user_data?select=user_id,today:data->today,today_entries:data->today_entries,goals:data->goals,totals:data->today_totals,prefs:data->prefs_dispositivo`, { headers: sbHeaders(SUPABASE_SERVICE_KEY) });
    const rows = ra.ok ? await ra.json() : [];
    const activity = new Map(); // user_id → { date, count, goalKcal, kcalHoy }
    for (const r of rows) {
      activity.set(r.user_id, {
        date: r.today || '',
        count: Array.isArray(r.today_entries) ? r.today_entries.length : 0,
        goalKcal: Number(r.goals?.kcal) || 0,
        kcalHoy: Number(r.totals?.kcal) || 0,
        avisos: avisosDe(r.prefs),
      });
    }

    // 3) Deudores (solo se consulta si alguna suscripción está en su turno de
    //    pago). Usa la función compartida fetchDeudores (misma que el modo
    //    de prueba del coach), con caché por invocación.
    // Agenda de entrenamiento de hoy (rutina + medición), solo si alguna
    // suscripción está en su turno de mañana. Una sola pasada por el CRM.
    let agenda = null, marcas = null;
    const cargarAgenda = async () => {
      if (agenda || !CRM_URL || !CRM_KEY) return;
      try { agenda = await agendaDeHoy(sbCrm, hoyBogota()); } catch (e) { agenda = new Map(); }
    };
    // A qué hora suele entrenar cada uno de los que hoy tienen rutina pendiente.
    const cargarMarcas = async () => {
      if (marcas) return;
      const ids = [...(agenda || new Map()).values()].filter(x => x.rutina && !x.entrenoHoy).map(x => x.id);
      try { marcas = await marcasDeEntreno(sbCrm, ids, hoyBogota()); } catch (e) { marcas = new Map(); }
    };

    // Turnos con VENTANA de 2 horas (resiliencia a saltos del cron de GitHub).
    // `last_slot` guarda la fecha y los turnos ya atendidos ("YYYY-MM-DD#me"):
    //   m · la mañana · e · la rutina a su hora · n · el cierre del día.
    let sent = 0, removed = 0;
    for (const s of subs) {
      // El CRM del coach (avisos de sus clientes) no recibe recordatorios de cliente.
      if (s.name === 'crm:coach') continue;
      const { hour, date } = localNow(s.tz || 'America/Bogota');
      const act = activity.get(s.user_id) || { date: '', count: 0 };
      const registrosHoy = act.date === date ? act.count : 0;

      // ¿Qué turno cae en esta hora? (ventana: hora objetivo o la siguiente)
      // La mañana apunta a las 9 para que el recordatorio llegue ANTES de
      // las 10 (su ventana de gracia es la hora 10 por si el cron saltó).
      // (Ya no hay turno de cobranza: el pago no se avisa por push automático.)
      let slot = null;
      if (hour === 9 || hour === 10) slot = 'm';
      else if (hour === 20 || hour === 21) slot = 'n';
      // Anti-duplicado: el turno que ya se atendió hoy no se repite.
      const hechos = String(s.last_slot || '').startsWith(`${date}#`) ? String(s.last_slot).slice(date.length + 1) : '';
      if (slot && hechos.includes(slot)) slot = null;
      // Su rutina, a su hora: de 5 a. m. a 7 p. m. (después habla el cierre del día).
      const puedeSerSuHora = hour >= 5 && hour < 20 && !!s.name && !hechos.includes('e');
      if (!slot && !puedeSerSuHora) continue;
      // «Recordatorio del día» apagado en su Configuración: el turno se
      // marca como atendido (abajo) pero no se le envía nada.
      const quiereDia = permiteAviso(act.avisos, 'dia');
      // 3 días o más sin abrir la app: se le recuerda solo cada 3 días.
      const sinAbrir = act.date && /^\d{4}-\d{2}-\d{2}$/.test(act.date) ? Math.round((Date.parse(date) - Date.parse(act.date)) / 86400000) : 0;
      const descansa = sinAbrir >= 3 && sinAbrir % 3 !== 0;

      const payloads = [];
      let atendidos = slot || '';
      if (puedeSerSuHora && quiereDia && !descansa && date === hoyBogota()) {
        await cargarAgenda();
        const hoyEs = agenda && agenda.get(normalizeName(s.name));
        if (hoyEs && hoyEs.rutina && !hoyEs.entrenoHoy && (enBetaEntreno(s.name) || hoyEs.conPlan)) {
          await cargarMarcas();
          const suya = horaDeSiempre(marcas.get(hoyEs.id), s.tz || 'America/Bogota');
          const objetivo = suya == null ? HORA_NUEVOS : Math.max(5, suya);
          if (objetivo < 20 && (hour === objetivo || hour === objetivo + 1)) {
            payloads.push({ title: 'Tu coach', body: pick(suya == null ? MSGS.horaNuevos : MSGS.suHora).replace('{rutina}', hoyEs.rutina), tag: 'ecm-hora', url: '/?ir=entreno' });
            atendidos += 'e';
          }
        }
      }
      if (!atendidos) continue;
      const marca = `${date}#${hechos}${atendidos}`;
      if (slot === 'm') {
        // Mañana: SOLO la medición, peso o fotos que puso el coach para hoy.
        // Comida y entreno esperan al cierre del día (un solo mensaje).
        if (s.name) {
          await cargarAgenda();
          const hoyEs = agenda && agenda.get(normalizeName(s.name));
          const beta = enBetaEntreno(s.name) || !!(hoyEs && hoyEs.conPlan);
          if (hoyEs && hoyEs.medicion) {
            payloads.push({ title: 'Tu coach', body: textoRegistro(hoyEs.registros, beta), tag: 'ecm-med' });
          }
          // Su ciclo nuevo arranca hoy: un aviso, una sola vez (el turno de la
          // mañana). Lo decide su interruptor «Ciclo o rutina nueva», no el
          // del recordatorio del día.
          if (hoyEs && hoyEs.cicloNuevo && permiteAviso(act.avisos, 'ciclo')) {
            const c = hoyEs.cicloNuevo;
            payloads.push({ title: 'Tu ciclo nuevo empieza hoy', propio: true, tag: 'ecm-ciclo', url: '/?ir=entreno',
              body: `${c.nombre ? c.nombre + ' · ' : ''}${c.rutinas} ${c.rutinas === 1 ? 'rutina' : 'rutinas'}. Toca para verlo.` });
          }
        }
      } else if (slot === 'n') {
        // Cierre del día (8pm): UN mensaje con lo que falte de comida y de
        // entreno. Los totales de comida solo valen si el "today"
        // sincronizado es el día local del cliente (si no, son de un día
        // viejo y cuentan como 0).
        const metaKcal = act.goalKcal;
        const kcalHoy = act.date === date ? act.kcalHoy : 0;
        let comida = null;
        if (metaKcal > 0) {
          // 60% o más de la meta a las 8pm = va bien (la cena suele ser
          // después): no se le recuerda.
          const pct = Math.min(999, Math.max(0, Math.round((kcalHoy / metaKcal) * 100)));
          if (pct < 60) comida = { pct };
        } else if (registrosHoy < 3) {
          // Sin meta configurada: regla por conteo de registros
          comida = { sinMeta: true };
        }
        // Entreno: solo con el módulo, si hoy tenía rutina en su calendario,
        // no la ha hecho y hoy no entrenó nada.
        let rutina = null;
        if (s.name) {
          await cargarAgenda();
          const hoyEs = agenda && agenda.get(normalizeName(s.name));
          // Con el módulo: en la prueba o con ciclo enviado (lo mismo que
          // decide /api/resources).
          if ((enBetaEntreno(s.name) || (hoyEs && hoyEs.conPlan)) && hoyEs && hoyEs.rutina && !hoyEs.entrenoHoy
            && !hechos.includes('e')) rutina = hoyEs.rutina;   // ya se le recordó a su hora: aquí no se repite
        }
        let manana = null, conApp = false;
        if (s.name) {
          const hoyEs = agenda && agenda.get(normalizeName(s.name));
          manana = hoyEs && hoyEs.manana && hoyEs.manana.length ? hoyEs.manana : null;
          conApp = enBetaEntreno(s.name) || !!(hoyEs && hoyEs.conPlan);
        }
        const body = descansa ? null : textoCierre({ rutina, comida, manana, conApp });
        if (body) payloads.push({ title: 'Tu coach', body, tag: 'ecm-n' });
      }

      // Marcar el turno como atendido AUNQUE no haya nada que enviar (p.ej.
      // ya registró, o no debe): así la hora siguiente de la ventana no
      // reevalúa, y el turno queda cerrado para hoy.
      await fetch(`${SUPABASE_URL}/rest/v1/push_subs?endpoint=eq.${encodeURIComponent(s.endpoint)}`, {
        method: 'PATCH', headers: sbHeaders(SUPABASE_SERVICE_KEY),
        body: JSON.stringify({ last_slot: marca }),
      }).catch(() => {});

      // `propio`: el aviso trae su propio interruptor (ya revisado arriba).
      for (const { propio, ...p } of payloads.filter(x => quiereDia || x.propio)) {
        try {
          await webpush.sendNotification(s.sub, JSON.stringify({ ...p, url: p.url || '/' }));
          sent++;
        } catch (e) {
          const code = e && e.statusCode;
          if (code === 404 || code === 410) {
            // Suscripción muerta (app desinstalada / permiso revocado): fuera
            await fetch(`${SUPABASE_URL}/rest/v1/push_subs?endpoint=eq.${encodeURIComponent(s.endpoint)}`, {
              method: 'DELETE', headers: sbHeaders(SUPABASE_SERVICE_KEY),
            });
            removed++;
          }
        }
      }
    }

    // 3b) El aviso de los mensajes programados que ya salieron (ver _programados.js).
    if (CRM_URL && CRM_KEY) {
      try {
        const avisados = await avisarProgramados(sbCrm, {
          subs, normal: normalizeName,
          permite: (s) => permiteAviso((activity.get(s.user_id) || {}).avisos, 'coach'),
          horaDe: (s) => localNow(s.tz || 'America/Bogota').hour,
          enviar: async (s, x) => { try { await webpush.sendNotification(s.sub, JSON.stringify(x)); sent++; return true; } catch (e) { return false; } },
        });
        programados = { ...(programados || {}), avisados };
      } catch (e) { /* si falla, lo demás ya salió */ }
    }

    // 4) Rutina que quedó abierta: a las 2 h de su última serie sin
    //    «Terminar», un aviso para cerrarla (ver rutinasAbiertas). Al tocarlo
    //    abre esa rutina. Respeta el «Recordatorio del día» apagado.
    let abiertasAvisadas = 0;
    if (CRM_URL && CRM_KEY) {
      try {
        const abiertas = await rutinasAbiertas(sbCrm, hoyBogota());
        const ahora = Date.now();
        for (const a of abiertas) {
          for (const s of subs.filter(x => x.name && normalizeName(x.name) === normalizeName(a.nombre))) {
            if (!tocaAvisarAbierta(a.ultima, ahora, s.tz || 'America/Bogota')) continue;
            if (!permiteAviso((activity.get(s.user_id) || {}).avisos, 'dia')) continue;
            try {
              await webpush.sendNotification(s.sub, JSON.stringify({
                title: 'Tu coach', body: textoRutinaAbierta(a.rutina), tag: `ecm-abierta-${a.sesion_id}`,
                url: `/?ir=${encodeURIComponent('rutina:' + a.rutina_id)}`,
              }));
              sent++; abiertasAvisadas++;
            } catch (e) { /* suscripción vencida: la limpia el turno normal */ }
          }
        }
      } catch (e) { /* si falla, lo demás ya salió */ }
    }

    // 5) La lectura que le dejó el coach y no abrió en 3 días: un recordatorio,
    //    una sola vez, de 9 a. m. a 8 p. m. de su hora. Respeta «Comentarios de
    //    tu coach» apagado.
    let lecturasRecordadas = 0;
    if (CRM_URL && CRM_KEY) {
      try {
        const pend = await lecturasSinAbrir();
        for (const x of pend) {
          const suyas = subs.filter(s => s.name && s.name !== 'crm:coach' && x.nombres.includes(normalizeName(s.name)))
            .filter(s => { const h = localNow(s.tz || 'America/Bogota').hour; return h >= 9 && h <= 20; })
            .filter(s => permiteAviso((activity.get(s.user_id) || {}).avisos, 'coach'));
          if (!suyas.length) continue;
          const titulo = x.capsula_titulo || 'la lectura que te dejé';
          let alguno = false;
          for (const s of suyas) {
            try {
              await webpush.sendNotification(s.sub, JSON.stringify({
                title: 'Tu coach', body: `¿Alcanzaste a leer «${titulo}»? Son un par de minutos y está en tu Hoy.`,
                tag: `ecm-lec-${x.id}`, url: `/?ir=${encodeURIComponent(x.capsula_id.startsWith('guia:') ? x.capsula_id : `cap:${x.capsula_id}`)}`,
              }));
              alguno = true; sent++;
            } catch (e) { /* suscripción vencida: la limpia el turno normal */ }
          }
          if (alguno) {
            lecturasRecordadas++;
            await sbCrm(`capsulas_pedidas?id=eq.${encodeURIComponent(x.id)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ recordatorio_auto_en: new Date().toISOString() }) }).catch(() => {});
          }
        }
      } catch (e) { /* si falla, lo demás ya salió */ }
    }

    return res.status(200).json({ ok: true, subs: subs.length, sent, removed, olvidadas, semana, videos, programados, abiertas: abiertasAvisadas, lecturas: lecturasRecordadas });
  } catch (e) {
    return res.status(500).json({ error: 'cron failed', detail: String(e) });
  }
}
