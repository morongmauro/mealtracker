// /api/coach-data.js
// Endpoints del dashboard de coach. Todos requieren Authorization: Bearer <token>
// donde el token viene de /api/coach-auth.
//
// GET  /api/coach-data?action=list                → lista resumida de TODOS los clientes
// GET  /api/coach-data?action=detail&user_id=...  → detalle completo de un cliente
// PATCH /api/coach-data?action=goals&user_id=...  → actualiza solo .goals dentro de .data
// PATCH /api/coach-data?action=reminders&user_id=... → reemplaza .coach_reminders (recordatorios
//        que el coach deja visibles en la app del cliente; sella reminders_updated
//        para el anti-pisado de /api/sync, igual que las metas)
// GET  /api/coach-data?action=puntos&user_id=...  → lo de los aros de su Dash (semana, comida 14 días, metas)
// PATCH /api/coach-data?action=mark_duplicate&user_id=...&duplicate_of=... → marca duplicado

import { TIPOS_AVISO, avisosDe, permiteAviso } from './_avisos.js';
import { verifyCoachToken } from './coach-auth.js';
import { firmarPase, DOMINIO_NUEVO } from './_verComo.js';
import { checkOrigin } from './_guard.js';
import { dashParaCoach } from './training.js';
import { CRM_COACH } from './_alerta.js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

// CORS: permite que el CRM (dominio en ALLOWED_ORIGINS) consuma esta API
// con su token de coach. La autenticación real sigue siendo el Bearer token.
function applyCors(req, res) {
  const origin = req.headers.origin;
  if (!origin || !checkOrigin(req)) return;
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
}

function supaHeaders() {
  return {
    'apikey': SUPABASE_SERVICE_KEY,
    'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
    'Content-Type': 'application/json',
  };
}

function isUuid(s) {
  return typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
}

// Qué tan cerca quedó un día de la meta (0–100). Promedia la cercanía de
// kcal/P/C/G: cada desviación del 100% de la meta descuenta proporcionalmente
// (p.ej. quedar al 90% o al 110% de la meta = 90 puntos en ese macro).
// Devuelve null si el cliente no tiene metas configuradas.
function dayGoalScore(totals, goals) {
  if (!goals || !totals) return null;
  let sum = 0, n = 0;
  for (const key of ['kcal', 'p', 'c', 'g']) {
    const goal = Number(goals[key]);
    if (!goal || goal <= 0) continue;
    const val = Number(totals[key]) || 0;
    sum += Math.max(0, 1 - Math.abs(val - goal) / goal);
    n++;
  }
  return n === 0 ? null : Math.round((sum / n) * 100);
}

// Meta VIGENTE en una fecha dada. goals_history = [{since:'YYYY-MM-DD',
// kcal,p,c,g}, ...] ordenado ascendente (lo escribe PATCH action=goals).
// Sin historial se usa la meta actual (comportamiento previo); fechas
// anteriores a la primera entrada usan la primera (era la que regía).
function goalsForDate(data, date) {
  const hist = Array.isArray(data.goals_history) ? data.goals_history : null;
  if (!hist || hist.length === 0) return data.goals || null;
  let g = null;
  for (const h of hist) {
    if (h.since <= date) g = h; else break;
  }
  return g || hist[0] || data.goals || null;
}

// Compute a quick summary for the list view from a client's `data` blob.
// Importante: el cliente puede aún no haber "cerrado" el día — el día actual
// vive en data.today + data.today_entries + data.today_totals. Lo reconstruimos
// dinámicamente para que el coach lo vea en TIEMPO REAL.
function summarize(row) {
  const data = row.data || {};
  const goals = data.goals || null;
  const baseHistory = data.history || {}; // { 'YYYY-MM-DD': { kcal, p, c, g, water } }
  const history = { ...baseHistory };

  // Fusionar el día actual del cliente (si lo mandó)
  if (data.today && data.today_totals) {
    history[data.today] = {
      kcal: data.today_totals.kcal || 0,
      p: data.today_totals.p || 0,
      c: data.today_totals.c || 0,
      g: data.today_totals.g || 0,
      water: data.today_water || 0,
    };
  }

  const dates = Object.keys(history).sort().reverse();
  const todayStr = data.today || new Date().toISOString().slice(0, 10);
  const todayInHistory = history[todayStr] || null;

  // Adherence últimos 7 días (incluyendo hoy si tiene comidas registradas)
  const last7Days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(todayStr + 'T00:00:00');
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    last7Days.push(key);
  }
  const adherence7 = last7Days.filter(d => history[d]).length;

  // Última fecha activa: si tiene entries de hoy, hoy es la última activa
  const lastActive = dates[0] || null;

  // Status (verde / amarillo / rojo)
  let status = 'inactive';
  if (lastActive) {
    const lastActiveDate = new Date(lastActive + 'T00:00:00');
    const daysSince = Math.floor((Date.now() - lastActiveDate.getTime()) / (1000 * 60 * 60 * 24));
    if (daysSince <= 1) status = 'active';
    else if (daysSince <= 3) status = 'recent';
    else if (daysSince <= 7) status = 'at_risk';
    else status = 'inactive';
  }

  // day_scores: últimos 45 días con registro → { 'YYYY-MM-DD': score|null }.
  // La presencia de la fecha significa "día registrado"; el score es la
  // cercanía a la meta ese día (null si no había metas). Lo usa el dashboard
  // para armar los rankings mensuales con balance semana a semana.
  const dayScores = {};
  {
    const cutoff = new Date(todayStr + 'T00:00:00');
    cutoff.setDate(cutoff.getDate() - 45);
    const cutoffKey = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
    for (const date of Object.keys(history)) {
      if (date >= cutoffKey && date <= todayStr) {
        // Cada día se evalúa contra la meta que regía ESE día — cambiar la
        // meta hoy no reescribe el cumplimiento pasado.
        dayScores[date] = dayGoalScore(history[date], goalsForDate(data, date));
      }
    }
  }

  // recent_days: los últimos 14 días con registro, con lo comido y la meta de
  // ESE día. Lo usa la Bandeja del CRM para decir "cumplió su meta" o "le
  // faltó proteína" sin bajar el historial completo de cada cliente.
  const recentDays = {};
  {
    const cutoff = new Date(todayStr + 'T00:00:00');
    cutoff.setDate(cutoff.getDate() - 14);
    const cutoffKey = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
    for (const date of Object.keys(history)) {
      if (date < cutoffKey || date > todayStr) continue;
      const h = history[date] || {};
      const g = goalsForDate(data, date) || {};
      recentDays[date] = {
        kcal: Math.round(Number(h.kcal) || 0), p: Math.round(Number(h.p) || 0),
        // Carbohidratos y grasa (Seguimiento del CRM: % de cada macro contra su meta).
        c: Math.round(Number(h.c) || 0), g: Math.round(Number(h.g) || 0),
        goal_kcal: Number(g.kcal) || null, goal_p: Number(g.p) || null,
        goal_c: Number(g.c) || null, goal_g: Number(g.g) || null,
      };
    }
  }

  // month_days: los últimos 120 días con registro (calorías, su meta de ese
  // día y el puntaje del día). Lo usa Seguimiento del CRM para el % del mes
  // (el ciclo actual y el anterior, para comparar). recent_days se queda en 14: lo usan la
  // Bandeja y las lecturas de la semana.
  const monthDays = {};
  {
    const cutoff = new Date(todayStr + 'T00:00:00');
    cutoff.setDate(cutoff.getDate() - 120);
    const cutoffKey = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
    for (const date of Object.keys(history)) {
      if (date < cutoffKey || date > todayStr) continue;
      const h = history[date] || {};
      const g = goalsForDate(data, date) || {};
      // Macros y azúcar añadida y fibra (de cada alimento del detalle): el
      // tablero de Alimentación del CRM. null si ese día no hay detalle.
      const ents = date === data.today && Array.isArray(data.today_entries) ? data.today_entries : (data.historyDetail || {})[date];
      let az = null, fib = null;
      (Array.isArray(ents) ? ents : []).forEach(en => (Array.isArray(en && en.items) ? en.items : []).forEach(it => {
        if (it && it.sugar != null) az = (az || 0) + (Number(it.sugar) || 0);
        if (it && it.fiber != null) fib = (fib || 0) + (Number(it.fiber) || 0);
      }));
      monthDays[date] = {
        kcal: Math.round(Number(h.kcal) || 0), goal_kcal: Number(g.kcal) || null, s: dayGoalScore(h, g),
        p: Math.round(Number(h.p) || 0), c: Math.round(Number(h.c) || 0), g: Math.round(Number(h.g) || 0),
        gp: Number(g.p) || null, gc: Number(g.c) || null, gg: Number(g.g) || null,
        az: az == null ? null : Math.round(az * 10) / 10, fib: fib == null ? null : Math.round(fib * 10) / 10,
      };
    }
  }

  return {
    user_id: row.user_id,
    name: row.name || '(sin nombre)',
    recent_days: recentDays,
    month_days: monthDays,
    updated_at: row.updated_at,
    last_active: lastActive,
    status,
    adherence_7d: adherence7,
    day_scores: dayScores,
    today: todayInHistory ? {
      kcal: todayInHistory.kcal || 0,
      p: todayInHistory.p || 0,
      c: todayInHistory.c || 0,
      g: todayInHistory.g || 0,
      water: todayInHistory.water || 0,
    } : null,
    goals,
    coach_notes: row.coach_notes || {},
    // Señales de dispositivo (las marca la app del cliente al sincronizar):
    // el CRM las usa para el listado global "App en pantalla de inicio".
    pwa_installed_at: data.pwa_installed_at || null,
    push_enabled_at: data.push_enabled_at || null,
    // Lo que apagó en Configuración → Notificaciones: ['dia','coach','ciclo','descanso'].
    avisos_apagados: TIPOS_AVISO.filter(t => !permiteAviso(avisosDe(data.prefs_dispositivo), t)),
    // Vio el recorrido de la app (fecha, o '1' si fue antes de guardar fecha).
    recorrido_at: data.recorrido_at || null,
    // Ya abrió la app en la dirección nueva (mudanza).
    app_nueva_at: data.app_nueva_at || null,
    // …y la tiene instalada en la pantalla de inicio desde la dirección nueva.
    pwa_nueva_at: data.pwa_nueva_at || null,
    // Cómo la abrió la última vez: 'instalada' (desde su ícono) o 'navegador'.
    abre_en: data.abre_en || null,
    abre_en_at: data.abre_en_at || null,
    // Con qué la abre: { marca, navegador, oscuro }.
    equipo: data.equipo && typeof data.equipo === 'object' ? { marca: String(data.equipo.marca || '').slice(0, 20), navegador: String(data.equipo.navegador || '').slice(0, 20), oscuro: !!data.equipo.oscuro, repinta: !!data.equipo.repinta, version: Number(data.equipo.version) || 0 } : null,
    // La vista que usa: { modo: 'completa'|'compacta', desde, por: 'cliente'|'coach' }.
    vista_app: data.vista_app && typeof data.vista_app === 'object' ? data.vista_app : null,
    // Para Enganche: lo que guardó en el recetario y las recetas que
    // registró (las que anota desde una receta llevan «receta: …»), 28 días.
    ...recetasDe(data, todayStr),
  };
}

export function recetasDe(data = {}, todayStr) {
  const cutoff = new Date(todayStr + 'T00:00:00');
  cutoff.setDate(cutoff.getDate() - 27);
  const desde = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
  const det = { ...(data.historyDetail || {}) };
  if (data.today && Array.isArray(data.today_entries)) det[data.today] = data.today_entries;
  const registradas = [];
  Object.keys(det).filter(f => f >= desde && f <= todayStr).forEach(f => (Array.isArray(det[f]) ? det[f] : []).forEach(e => {
    const m = /^receta:\s*(.+)$/.exec(String((e && e.rawInput) || ''));
    if (m) registradas.push({ fecha: f, nombre: m[1].trim().slice(0, 120) });
  }));
  return {
    menus_creados: Array.isArray(data.recetario_menus) ? data.recetario_menus.length : 0,
    favoritos: Array.isArray(data.favorites) ? data.favorites.length : 0,
    recetas_registradas: registradas,
  };
}

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    return res.status(500).json({ error: 'Supabase env vars not configured' });
  }

  // Auth check
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  const payload = verifyCoachToken(token);
  if (!payload) return res.status(401).json({ error: 'unauthorized' });

  const action = req.query.action;

  // AVISOS EN EL CRM — el teléfono del coach se suscribe desde el CRM: los
  // avisos de sus clientes (te escribió, registró una medida, subió una
  // foto…) le llegan ahí y, al tocarlos, abren el CRM en ese cliente
  // (api/_alerta.js). Solo con el token de coach.
  if (req.method === 'GET' && action === 'push_key') {
    return res.status(200).json({ publicKey: process.env.VAPID_PUBLIC_KEY || null });
  }
  if (req.method === 'POST' && action === 'push_sub') {
    const sub = req.body && req.body.sub;
    if (!sub || typeof sub !== 'object' || typeof sub.endpoint !== 'string' || !sub.endpoint.startsWith('https://')) return res.status(400).json({ error: 'invalid subscription' });
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/push_subs?on_conflict=endpoint`, {
        method: 'POST',
        headers: { ...supaHeaders(), Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ endpoint: sub.endpoint, user_id: null, name: CRM_COACH, tz: 'America/Bogota', sub, updated_at: new Date().toISOString() }),
      });
      if (!r.ok) return res.status(500).json({ error: 'save failed' });
      return res.status(200).json({ ok: true });
    } catch (e) {
      return res.status(500).json({ error: 'save failed' });
    }
  }

  // VER COMO — un pase de 15 minutos para abrir la app como ese cliente, en
  // solo lectura (api/_verComo.js). Devuelve la dirección lista para abrir.
  if (req.method === 'POST' && action === 'ver_como') {
    const userId = req.query.user_id;
    if (!isUuid(userId)) return res.status(400).json({ error: 'invalid user_id' });
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}&select=name`, { headers: supaHeaders() });
      const rows = await r.json();
      const name = Array.isArray(rows) && rows[0] ? rows[0].name : null;
      if (!name) return res.status(404).json({ error: 'not found' });
      const token = firmarPase({ user_id: userId, name });
      if (!token) return res.status(500).json({ error: 'COACH_PASSWORD not configured' });
      // Siempre en la dirección NUEVA (la que usan los clientes, con la visual
      // nueva). Antes salía con el dominio desde donde llamaba el CRM (el
      // viejo) y el coach veía la app de antes. En pruebas (localhost) se
      // queda en el mismo host.
      const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
      const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
      const base = /localhost|127\.0\.0\.1|\.test$/.test(host) ? `${proto}://${host}` : `https://${DOMINIO_NUEVO}`;
      return res.status(200).json({ ok: true, name, url: `${base}/?ver_como=${encodeURIComponent(token)}`, minutos: 15 });
    } catch (e) {
      return res.status(500).json({ error: 'ver_como failed' });
    }
  }

  // ERRORES — la bitácora de la app de ese cliente (api/bitacora.js), los
  // últimos 30 de las últimas 2 semanas, del más nuevo al más viejo.
  if (req.method === 'GET' && action === 'errores') {
    const userId = req.query.user_id;
    if (!isUuid(userId)) return res.status(400).json({ error: 'invalid user_id' });
    try {
      const desde = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
      let nombre = null;
      try {
        const rn = await fetch(`${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}&select=name`, { headers: supaHeaders() });
        const rows = await rn.json();
        nombre = Array.isArray(rows) && rows[0] ? rows[0].name : null;
      } catch (e) { nombre = null; }
      // Por cuenta, y también por nombre (si reportó antes de tener cuenta en la nube).
      const filtro = nombre ? `or=(user_id.eq.${userId},name.eq.${encodeURIComponent(nombre)})` : `user_id=eq.${userId}`;
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_errores?select=id,creado_at,tipo,mensaje,detalle,pantalla,ua,version&${filtro}&creado_at=gte.${desde}&order=creado_at.desc&limit=30`, { headers: supaHeaders() });
      const rows = await r.json();
      return res.status(200).json({ ok: true, errores: Array.isArray(rows) ? rows : [] });
    } catch (e) {
      return res.status(200).json({ ok: false, errores: [] });
    }
  }

  // RECORDATORIOS — lo que le sale en su app como recordatorio (api/recordatorios),
  // de las últimas 3 semanas: desde cuándo, si le apareció en pantalla, si lo
  // tocó y si lo hizo. Sin la tabla (falta sql/recordatorios-app.sql), lo dice.
  if (req.method === 'GET' && action === 'recordatorios') {
    const userId = req.query.user_id;
    if (!isUuid(userId)) return res.status(400).json({ error: 'invalid user_id' });
    try {
      const desde = new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString();
      let nombre = null;
      try {
        const rn = await fetch(`${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}&select=name`, { headers: supaHeaders() });
        const rows = await rn.json();
        nombre = Array.isArray(rows) && rows[0] ? rows[0].name : null;
      } catch (e) { nombre = null; }
      // Por cuenta, y también por nombre (lo que vio antes de tener cuenta en la nube).
      const claves = [userId, ...(nombre ? [`n:${nombre}`] : [])].map(c => `"${String(c).replace(/"/g, '')}"`).join(',');
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_recordatorios?select=rec_id,tipo,texto,primera_vez,ultima_vez,ultimo_dia,dias_lista,dias_pantalla,ultimo_pantalla,toques,ultimo_toque,hecho_en&clave=in.(${encodeURIComponent(claves)})&ultima_vez=gte.${desde}&order=ultima_vez.desc&limit=200`, { headers: supaHeaders() });
      if (!r.ok) return res.status(200).json({ ok: false, sinTabla: r.status === 404, recordatorios: [] });
      const rows = await r.json();
      return res.status(200).json({ ok: true, recordatorios: Array.isArray(rows) ? rows : [] });
    } catch (e) {
      return res.status(200).json({ ok: false, recordatorios: [] });
    }
  }

  // USO — lo que abrió cada cliente en su app, día por día (api/uso), de las
  // últimas 8 semanas: para Enganche. Sin la tabla (falta sql/app-uso.sql), lo dice.
  if (req.method === 'GET' && action === 'uso') {
    try {
      const d = new Date(Date.now() - 56 * 24 * 60 * 60 * 1000);
      const desde = d.toISOString().slice(0, 10);
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_uso?select=clave,name,user_id,fecha,secciones,recetas&fecha=gte.${desde}&order=fecha.desc&limit=20000`, { headers: supaHeaders() });
      if (!r.ok) return res.status(200).json({ ok: false, sinTabla: r.status === 404, uso: [] });
      const rows = await r.json();
      return res.status(200).json({ ok: true, uso: Array.isArray(rows) ? rows : [] });
    } catch (e) {
      return res.status(200).json({ ok: false, uso: [] });
    }
  }

  // LIST — resumen de TODOS los clientes
  if (req.method === 'GET' && action === 'list') {
    try {
      const r = await fetch(
        `${SUPABASE_URL}/rest/v1/user_data?select=user_id,name,data,updated_at,coach_notes&order=updated_at.desc`,
        { headers: supaHeaders() }
      );
      const rows = await r.json();
      if (!Array.isArray(rows)) {
        return res.status(500).json({ error: 'supabase response invalid', detail: rows });
      }
      const summarized = rows.map(summarize);
      return res.status(200).json({ clients: summarized });
    } catch (e) {
      return res.status(500).json({ error: 'list failed', detail: String(e) });
    }
  }

  // DETAIL — todos los datos de un cliente, con el día actual fusionado en
  // history / historyDetail para que el coach vea EN TIEMPO REAL lo que el
  // cliente registró hoy (sin esperar a que el día se "cierre").
  if (req.method === 'GET' && action === 'detail') {
    const userId = req.query.user_id;
    if (!isUuid(userId)) return res.status(400).json({ error: 'invalid user_id' });
    try {
      const r = await fetch(
        `${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}&select=user_id,name,data,updated_at,coach_notes`,
        { headers: supaHeaders() }
      );
      const rows = await r.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(404).json({ error: 'client not found' });
      }
      const row = rows[0];
      const data = row.data || {};
      // Fusionar día actual en history + historyDetail
      if (data.today && data.today_totals) {
        data.history = {
          ...(data.history || {}),
          [data.today]: {
            kcal: data.today_totals.kcal || 0,
            p: data.today_totals.p || 0,
            c: data.today_totals.c || 0,
            g: data.today_totals.g || 0,
            water: data.today_water || 0,
          },
        };
      }
      if (data.today && Array.isArray(data.today_entries) && data.today_entries.length > 0) {
        data.historyDetail = {
          ...(data.historyDetail || {}),
          [data.today]: data.today_entries,
        };
      }
      return res.status(200).json({ client: { ...row, data } });
    } catch (e) {
      return res.status(500).json({ error: 'detail failed', detail: String(e) });
    }
  }

  // PUNTOS — lo que el cliente ve en los aros de su Dash, para el CRM
  // (Seguimiento): su comida de los últimos 14 días y sus metas (de su
  // cuenta, como en su teléfono) y su semana de entreno (api/training.js).
  if (req.method === 'GET' && action === 'puntos') {
    const userId = req.query.user_id;
    if (!isUuid(userId)) return res.status(400).json({ error: 'invalid user_id' });
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}&select=name,data`, { headers: supaHeaders() });
      const rows = await r.json();
      const row = Array.isArray(rows) && rows[0];
      if (!row || !row.name) return res.status(404).json({ error: 'client not found' });
      const data = row.data || {};
      const history = { ...(data.history || {}) };
      if (data.today && data.today_totals) history[data.today] = { ...(history[data.today] || {}), ...data.today_totals };
      const dash = await dashParaCoach(row.name).catch(() => null);
      // Hoy en Bogotá (UTC−5), como el resto de la app.
      const corte = dash ? dash.hoy : new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);
      const desde = new Date(Date.parse(corte + 'T00:00:00Z') - 13 * 86400000).toISOString().slice(0, 10);
      const comida = {};
      Object.keys(history).filter(f => f >= desde && f <= corte).forEach(f => {
        const t = history[f] || {};
        comida[f] = { kcal: Number(t.kcal) || 0, p: Number(t.p) || 0, c: Number(t.c) || 0, g: Number(t.g) || 0 };
      });
      return res.status(200).json({ ok: true, name: row.name, hoy: corte, goals: data.goals || null, history: comida,
        semana: dash ? dash.semana : null, semanas: dash ? dash.semanas : [] });
    } catch (e) {
      return res.status(500).json({ error: 'puntos failed' });
    }
  }

  // UPDATE GOALS — modifica solo .data.goals
  if (req.method === 'PATCH' && action === 'goals') {
    const userId = req.query.user_id;
    if (!isUuid(userId)) return res.status(400).json({ error: 'invalid user_id' });
    const { kcal, p, c, g } = req.body || {};
    const numericOk = [kcal, p, c, g].every(v => typeof v === 'number' && v >= 0 && v < 100000);
    if (!numericOk) return res.status(400).json({ error: 'invalid goals (must be numbers)' });

    try {
      // Read current data
      const r1 = await fetch(
        `${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}&select=data`,
        { headers: supaHeaders() }
      );
      const rows = await r1.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(404).json({ error: 'client not found' });
      }
      const currentData = rows[0].data || {};
      // goals_updated versiona la meta: la app del cliente la sondea para
      // aplicarla en vivo (con aviso en el chat), y /api/sync la usa para que
      // un push del cliente con metas viejas no pise esta meta nueva.
      const goalsUpdated = { at: new Date().toISOString(), by: 'coach' };

      // TRAZABILIDAD DE METAS: cada cambio queda en goals_history con su
      // fecha de vigencia. Así el histórico del cliente SIEMPRE se evalúa
      // contra la meta que regía ESE día — cambiar la meta hoy no
      // distorsiona el cumplimiento de semanas pasadas. La primera vez se
      // ancla la meta previa como vigente "desde siempre" para que el
      // histórico viejo conserve su referencia.
      const hoyBogota = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
      let hist = Array.isArray(currentData.goals_history) ? currentData.goals_history.slice() : [];
      if (hist.length === 0 && currentData.goals) {
        hist.push({ since: '2000-01-01', ...currentData.goals });
      }
      // Ajustes repetidos el mismo día no acumulan ruido: se reemplaza la entrada de hoy
      hist = hist.filter(h => h.since !== hoyBogota);
      hist.push({ since: hoyBogota, kcal, p, c, g });
      hist.sort((a, b) => (a.since < b.since ? -1 : 1));

      const newData = { ...currentData, goals: { kcal, p, c, g }, goals_updated: goalsUpdated, goals_history: hist };

      // Write back
      const r2 = await fetch(
        `${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}`,
        {
          method: 'PATCH',
          headers: { ...supaHeaders(), 'Prefer': 'return=minimal' },
          body: JSON.stringify({ data: newData, updated_at: new Date().toISOString() }),
        }
      );
      if (!r2.ok) {
        const detail = await r2.text();
        return res.status(500).json({ error: 'goals update failed', detail });
      }
      return res.status(200).json({ ok: true, goals: { kcal, p, c, g } });
    } catch (e) {
      return res.status(500).json({ error: 'goals failed', detail: String(e) });
    }
  }

  // REMINDERS (GET) — solo la lista de recordatorios de un cliente (payload
  // mínimo para el modal de seguimiento del CRM, sin bajar todo el detalle).
  if (req.method === 'GET' && action === 'reminders') {
    const userId = req.query.user_id;
    if (!isUuid(userId)) return res.status(400).json({ error: 'invalid user_id' });
    try {
      const r = await fetch(
        `${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}&select=reminders:data->coach_reminders,reminders_updated:data->reminders_updated,pwa_installed_at:data->pwa_installed_at,push_enabled_at:data->push_enabled_at,recorrido_at:data->recorrido_at,pwa_nueva_at:data->pwa_nueva_at,abre_en:data->abre_en,abre_en_at:data->abre_en_at,vista_app:data->vista_app,updated_at`,
        { headers: supaHeaders() }
      );
      const rows = await r.json();
      if (!Array.isArray(rows) || rows.length === 0) return res.status(404).json({ error: 'client not found' });
      return res.status(200).json({
        reminders: Array.isArray(rows[0].reminders) ? rows[0].reminders : [],
        reminders_updated: rows[0].reminders_updated || null,
        // Señales de dispositivo para los badges y el journey del CRM
        pwa_installed_at: rows[0].pwa_installed_at || null,
        pwa_nueva_at: rows[0].pwa_nueva_at || null,
        vista_app: rows[0].vista_app || null,
        abre_en: rows[0].abre_en || null,
        abre_en_at: rows[0].abre_en_at || null,
        push_enabled_at: rows[0].push_enabled_at || null,
        recorrido_at: rows[0].recorrido_at || null,
        // Última sincronización de la app = proxy de "está usando el tracker"
        mt_updated_at: rows[0].updated_at || null,
      });
    } catch (e) {
      return res.status(500).json({ error: 'reminders get failed', detail: String(e) });
    }
  }

  // VISTA — el coach le pone al cliente la vista completa o la compacta. Se
  // sella con la hora: la app la adopta al sincronizar si es más nueva que
  // la suya (ver vistaApp.js y sync.js).
  if (req.method === 'PATCH' && action === 'vista') {
    const userId = req.query.user_id;
    if (!isUuid(userId)) return res.status(400).json({ error: 'invalid user_id' });
    const modo = (req.body || {}).modo;
    if (modo !== 'compacta' && modo !== 'completa') return res.status(400).json({ error: 'modo must be compacta or completa' });
    try {
      const r1 = await fetch(`${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}&select=data`, { headers: supaHeaders() });
      const rows = await r1.json();
      if (!Array.isArray(rows) || rows.length === 0) return res.status(404).json({ error: 'client not found' });
      const vista = { modo, desde: new Date().toISOString(), por: 'coach' };
      const r2 = await fetch(`${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}`, {
        method: 'PATCH',
        headers: { ...supaHeaders(), 'Prefer': 'return=minimal' },
        body: JSON.stringify({ data: { ...(rows[0].data || {}), vista_app: vista }, updated_at: new Date().toISOString() }),
      });
      if (!r2.ok) return res.status(500).json({ error: 'vista update failed', detail: await r2.text() });
      return res.status(200).json({ ok: true, vista_app: vista });
    } catch (e) {
      return res.status(500).json({ error: 'vista failed', detail: String(e) });
    }
  }

  // REMINDERS — el coach reemplaza la lista completa de recordatorios que el
  // cliente ve en su app. Cada item: { id, text, created_at, done_at, done_by }.
  // Se sella reminders_updated {at, by:'coach'} para que un push del cliente
  // con una copia vieja no pise esta lista (mismo patrón que goals_updated).
  if (req.method === 'PATCH' && action === 'reminders') {
    const userId = req.query.user_id;
    if (!isUuid(userId)) return res.status(400).json({ error: 'invalid user_id' });
    const list = (req.body || {}).reminders;
    if (!Array.isArray(list) || list.length > 30) {
      return res.status(400).json({ error: 'reminders must be an array (max 30)' });
    }
    const clean = list.map(r => ({
      id: String(r && r.id || '').slice(0, 40),
      text: String(r && r.text || '').trim().slice(0, 200),
      created_at: typeof (r && r.created_at) === 'string' ? r.created_at.slice(0, 40) : new Date().toISOString(),
      seen_at: (r && typeof r.seen_at === 'string') ? r.seen_at.slice(0, 40) : null,
      done_at: (r && typeof r.done_at === 'string') ? r.done_at.slice(0, 40) : null,
      done_by: (r && (r.done_by === 'cliente' || r.done_by === 'coach')) ? r.done_by : null,
    })).filter(r => r.id && r.text);

    try {
      const r1 = await fetch(
        `${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}&select=data`,
        { headers: supaHeaders() }
      );
      const rows = await r1.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(404).json({ error: 'client not found' });
      }
      const currentData = rows[0].data || {};
      const newData = {
        ...currentData,
        coach_reminders: clean,
        reminders_updated: { at: new Date().toISOString(), by: 'coach' },
      };
      const r2 = await fetch(
        `${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}`,
        {
          method: 'PATCH',
          headers: { ...supaHeaders(), 'Prefer': 'return=minimal' },
          body: JSON.stringify({ data: newData, updated_at: new Date().toISOString() }),
        }
      );
      if (!r2.ok) {
        const detail = await r2.text();
        return res.status(500).json({ error: 'reminders update failed', detail });
      }
      return res.status(200).json({ ok: true, reminders: clean });
    } catch (e) {
      return res.status(500).json({ error: 'reminders failed', detail: String(e) });
    }
  }

  // DAY EDIT — el coach agrega o quita comidas en un día del cliente desde
  // su dashboard ("regístralo por mí"). Funciona con una COLA DE OPERACIONES
  // (data.coach_day_edits) que la app del cliente aplica de forma idempotente
  // (mismo patrón de canal coach→cliente que goals/reminders), y además se
  // aplica OPTIMISTA aquí mismo sobre historyDetail/history (y today_entries
  // si es el día vivo) para que el coach vea el cambio al instante.
  // Body: { date:'YYYY-MM-DD', add:[{id?, meal, items:[{name,amount,kcal,p,c,g}]}], remove:[entryId,...] }
  if (req.method === 'PATCH' && action === 'day_edit') {
    const userId = req.query.user_id;
    if (!isUuid(userId)) return res.status(400).json({ error: 'invalid user_id' });
    const { date, add, remove } = req.body || {};
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'invalid date (YYYY-MM-DD)' });
    }
    const r1 = (n) => Math.round(n * 10) / 10;
    const cleanNum = (v) => { const n = Number(v); return (Number.isFinite(n) && n >= 0 && n < 100000) ? r1(n) : 0; };
    const MEALS = ['desayuno', 'almuerzo', 'cena', 'snack', 'comida'];
    const cleanItems = (arr) => (Array.isArray(arr) ? arr : []).slice(0, 20).map(it => ({
      name: String((it && it.name) || '').trim().slice(0, 120),
      amount: String((it && it.amount) || '').trim().slice(0, 80),
      kcal: cleanNum(it && it.kcal), p: cleanNum(it && it.p), c: cleanNum(it && it.c), g: cleanNum(it && it.g),
      needs_quantity: false,
    })).filter(it => it.name);
    const now = new Date().toISOString();
    const newOps = [];
    for (const [i, a] of (Array.isArray(add) ? add : []).slice(0, 10).entries()) {
      const items = cleanItems(a && a.items);
      if (items.length === 0) continue;
      const entry = {
        id: Number.isFinite(Number(a && a.id)) && Number(a.id) > 0 ? Number(a.id) : Date.now() + i,
        meal: MEALS.includes(String((a && a.meal) || '').toLowerCase()) ? String(a.meal).toLowerCase() : 'comida',
        items,
        kcal: Math.round(items.reduce((s, it) => s + it.kcal, 0)),
        p: r1(items.reduce((s, it) => s + it.p, 0)),
        c: r1(items.reduce((s, it) => s + it.c, 0)),
        g: r1(items.reduce((s, it) => s + it.g, 0)),
        time: '',
        rawInput: 'ajuste del coach',
        coach_added: true,
      };
      newOps.push({ id: `ce_add_${entry.id}`, date, op: 'add', entry, at: now, by: 'coach' });
    }
    for (const rid of (Array.isArray(remove) ? remove : []).slice(0, 30)) {
      const idNum = Number(rid);
      if (Number.isFinite(idNum)) newOps.push({ id: `ce_del_${date}_${idNum}`, date, op: 'del', entry_id: idNum, at: now, by: 'coach' });
    }
    if (newOps.length === 0) return res.status(400).json({ error: 'nothing to apply (add/remove empty or invalid)' });

    try {
      const r1q = await fetch(
        `${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}&select=data`,
        { headers: supaHeaders() }
      );
      const rows = await r1q.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(404).json({ error: 'client not found' });
      }
      const currentData = rows[0].data || {};

      // 1) Cola de ops (dedup por id — reintentos del dashboard no duplican)
      const ops = Array.isArray(currentData.coach_day_edits) ? currentData.coach_day_edits.slice() : [];
      const known = new Set(ops.map(o => o && o.id));
      for (const o of newOps) if (!known.has(o.id)) ops.push(o);
      const newData = {
        ...currentData,
        coach_day_edits: ops.slice(-100),
        coach_edits_updated: { at: now, by: 'coach' },
      };

      // 2) Aplicación optimista sobre el snapshot del server
      const applyOps = (arr) => {
        let next = Array.isArray(arr) ? arr.slice() : [];
        for (const o of newOps) {
          if (o.op === 'add' && !next.some(e => e && e.id === o.entry.id)) next.push(o.entry);
          if (o.op === 'del') next = next.filter(e => !(e && e.id === o.entry_id));
        }
        return next;
      };
      const totalsOf = (arr) => arr.reduce((a, e) => ({
        kcal: a.kcal + (e.kcal || 0), p: a.p + (e.p || 0), c: a.c + (e.c || 0), g: a.g + (e.g || 0),
      }), { kcal: 0, p: 0, c: 0, g: 0 });

      const hd = { ...(newData.historyDetail || {}) };
      const nextDay = applyOps(hd[date]);
      const hist = { ...(newData.history || {}) };
      if (nextDay.length === 0) {
        delete hd[date]; delete hist[date];
      } else {
        hd[date] = nextDay;
        const t = totalsOf(nextDay);
        hist[date] = { kcal: Math.round(t.kcal), p: r1(t.p), c: r1(t.c), g: r1(t.g), water: (hist[date] && hist[date].water) || 0 };
      }
      newData.historyDetail = hd;
      newData.history = hist;
      if (newData.today === date && Array.isArray(newData.today_entries)) {
        const nextToday = applyOps(newData.today_entries);
        newData.today_entries = nextToday;
        const t = totalsOf(nextToday);
        newData.today_totals = { kcal: Math.round(t.kcal), p: r1(t.p), c: r1(t.c), g: r1(t.g) };
      }

      // 3) Lápidas para lo QUITADO: sin esto, el próximo push del cliente
      // (que aún trae la comida) la resucitaría en el server.
      const dels = new Set(Array.isArray(newData.historyDeleted) ? newData.historyDeleted : []);
      for (const o of newOps) if (o.op === 'del') dels.add(`${date}#${o.entry_id}`);
      // Y lo AGREGADO levanta lápidas viejas que lo matarían al llegar al cliente.
      for (const o of newOps) if (o.op === 'add') { dels.delete(`${date}#${o.entry.id}`); dels.delete(date); }
      newData.historyDeleted = Array.from(dels).slice(-400);
      if (newOps.some(o => o.op === 'add')) {
        newData.historyDayOps = { ...(newData.historyDayOps || {}), [date]: { op: 'add', at: now } };
      }

      const r2 = await fetch(
        `${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}`,
        {
          method: 'PATCH',
          headers: { ...supaHeaders(), 'Prefer': 'return=minimal' },
          body: JSON.stringify({ data: newData, updated_at: now }),
        }
      );
      if (!r2.ok) {
        const detail = await r2.text();
        return res.status(500).json({ error: 'day_edit failed', detail });
      }
      return res.status(200).json({ ok: true, applied: newOps.length, date });
    } catch (e) {
      return res.status(500).json({ error: 'day_edit failed', detail: String(e) });
    }
  }

  // MARK DUPLICATE — etiqueta a un cliente como duplicado de otro
  if (req.method === 'PATCH' && action === 'mark_duplicate') {
    const userId = req.query.user_id;
    const duplicateOf = req.query.duplicate_of || null;
    if (!isUuid(userId)) return res.status(400).json({ error: 'invalid user_id' });
    if (duplicateOf && !isUuid(duplicateOf)) return res.status(400).json({ error: 'invalid duplicate_of' });

    try {
      const r1 = await fetch(
        `${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}&select=coach_notes`,
        { headers: supaHeaders() }
      );
      const rows = await r1.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        return res.status(404).json({ error: 'client not found' });
      }
      const current = rows[0].coach_notes || {};
      const newNotes = { ...current };
      if (duplicateOf) newNotes.duplicate_of = duplicateOf;
      else delete newNotes.duplicate_of;

      const r2 = await fetch(
        `${SUPABASE_URL}/rest/v1/user_data?user_id=eq.${userId}`,
        {
          method: 'PATCH',
          headers: { ...supaHeaders(), 'Prefer': 'return=minimal' },
          body: JSON.stringify({ coach_notes: newNotes }),
        }
      );
      if (!r2.ok) {
        const detail = await r2.text();
        return res.status(500).json({ error: 'mark_duplicate failed', detail });
      }
      return res.status(200).json({ ok: true, coach_notes: newNotes });
    } catch (e) {
      return res.status(500).json({ error: 'mark_duplicate failed', detail: String(e) });
    }
  }

  return res.status(400).json({ error: 'unknown action' });
}
