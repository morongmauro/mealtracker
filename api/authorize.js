// /api/authorize.js
// Valida el acceso de un cliente por nombre. La FUENTE DE VERDAD es el CRM
// (tabla `clientes` en el Supabase del CRM): registrar un cliente ahí con
// estado 'activo' le da acceso automático al Meal Tracker y al centro de
// recursos; pasarlo a 'pausa' o 'finalizado' se lo suspende (sin borrar
// nada); volverlo a 'activo' lo reactiva.
//
// Config (Vercel → proyecto mealtracker → Environment Variables):
//   CRM_SUPABASE_URL          → Project URL del Supabase del CRM
//   CRM_SUPABASE_SERVICE_KEY  → key service_role del Supabase del CRM
//
// Respaldo: si el CRM no está configurado o no responde, se usa la lista
// de api/_clients.js (comportamiento anterior). Un nombre que no exista en
// el CRM pero sí en la lista también pasa (transición suave mientras
// migras a todos al CRM).
//
// Nombres: se compara normalizado (sin tildes ni mayúsculas) contra
// `clientes.nombre` Y contra `clientes.nombres_alternos` — los nombres que
// el cliente tuvo antes de que el coach se lo corrigiera en el CRM. Sin
// esto, arreglar una errata en el nombre dejaba al cliente fuera de su app.
//
// POST { name } → { authorized: true|false, status: 'activo'|'pausa'|'finalizado'|'not_found'|'list' }
//
// CUENTA CON CONTRASEÑA (visual nueva, por ahora solo Mauro). La llave sigue
// siendo el NOMBRE; la contraseña va encima, atada al correo que el cliente
// ya tiene en el CRM. No se crea un usuario nuevo ni se toca su información.
// Se guarda solo el hash (scrypt + sal) en clientes.app_clave_hash
// (migración: CRM_entrenaconmetodo/migraciones/app-contrasena.sql).
//   POST { accion: 'cuenta', name }               → { ok, nombre, pista, tieneCorreo, tieneClave }
//   POST { accion: 'correo', name, email }        → { ok, coincide }
//   POST { accion: 'crear',  name, clave, email }  → { ok, sesion, nombre }
// El correo del CRM NUNCA viaja completo: solo una pista tapada a medias
// (m••••o@g•••l.com). Para crear la contraseña hay que escribirlo igual al
// del CRM: así nadie que solo sepa el nombre de otro puede crearle la clave.
// Si en el CRM no hay correo, se guarda el que escriba.
//   POST { accion: 'entrar', name|email, clave }   → { ok, sesion, nombre }
//   POST { name, sesion }                          → … + { sesion: 'ok'|'invalida' }
// La sesión es un sello HMAC (nombre + fecha + hash de la clave) firmado con
// la llave del servidor: no caduca sola, y cambiar la contraseña la anula.

import { guard, checkOrigin } from './_guard.js';
import { scryptSync, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';
import { AUTHORIZED_CLIENTS as CLIENTS_FILE } from './_clients.js';

const CRM_URL = process.env.CRM_SUPABASE_URL;
const CRM_KEY = process.env.CRM_SUPABASE_SERVICE_KEY;

const ENV_CLIENTS = (process.env.AUTHORIZED_CLIENTS || '')
  .split(',').map(s => s.trim()).filter(Boolean);
const AUTHORIZED_CLIENTS = ENV_CLIENTS.length > 0 ? ENV_CLIENTS : CLIENTS_FILE;

const normalizeName = (str) => String(str || '')
  .toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\s+/g, ' ').trim();

// Caché en memoria de la lista del CRM (por instancia serverless). Evita
// pegarle al CRM en cada apertura de app; 3 minutos es suficiente para que
// un cambio de estado en el CRM se sienta "inmediato".
let crmCache = { at: 0, rows: null };
const CRM_CACHE_MS = 3 * 60 * 1000;

async function fetchCrmClients() {
  if (!CRM_URL || !CRM_KEY) return null;
  const now = Date.now();
  if (crmCache.rows && now - crmCache.at < CRM_CACHE_MS) return crmCache.rows;
  try {
    const r = await fetch(`${CRM_URL}/rest/v1/clientes?select=nombre,estado,nombres_alternos`, {
      headers: { 'apikey': CRM_KEY, 'Authorization': `Bearer ${CRM_KEY}` },
    });
    if (!r.ok) return crmCache.rows; // usa caché vieja si la hay
    const rows = await r.json();
    if (!Array.isArray(rows)) return crmCache.rows;
    crmCache = { at: now, rows };
    return rows;
  } catch (e) {
    return crmCache.rows;
  }
}

// ── Cuenta con contraseña ──────────────────────────────────────────────
const enCrm = (ruta, opts = {}) => fetch(`${CRM_URL}/rest/v1/${ruta}`, {
  ...opts,
  headers: { apikey: CRM_KEY, Authorization: `Bearer ${CRM_KEY}`, 'Content-Type': 'application/json', ...(opts.headers || {}) },
});

// La fila del cliente (sin caché: la clave puede haber cambiado hace un
// segundo), por nombre (actual o anterior) o por correo.
async function filaCliente({ name, email }) {
  const r = await enCrm('clientes?select=id,nombre,email,estado,nombres_alternos,app_clave_hash');
  if (!r.ok) return { error: r.status === 400 ? 'sin_migracion' : 'crm' };
  const filas = await r.json();
  const e = String(email || '').trim().toLowerCase();
  const p = porNombre(filas, name);
  if (p.ambiguo) return { fila: null, ambiguo: true };
  const fila = p.fila || (e && filas.find(c => String(c.email || '').trim().toLowerCase() === e));
  return { fila: fila || null };
}

// El cliente escribe su PRIMER NOMBRE y su PRIMER APELLIDO; el coach puede
// tenerlo con el nombre completo («Juan Sebastián Mariño»). Primero se busca
// el nombre exacto (actual o anterior); si no, el que empieza por ese nombre
// y trae ese apellido. Si eso calza con dos personas, no se adivina.
export function porNombre(filas, name) {
  const n = normalizeName(name);
  if (!n) return { fila: null };
  const nombres = (c) => [c.nombre, ...(Array.isArray(c.nombres_alternos) ? c.nombres_alternos : [])].map(normalizeName).filter(Boolean);
  const exacta = filas.find(c => nombres(c).includes(n));
  if (exacta) return { fila: exacta };
  const t = n.split(' ');
  if (t.length < 2) return { fila: null };
  const calza = (completo) => {
    const k = completo.split(' ');
    return k[0] === t[0] && t.slice(1).every(x => k.slice(1).includes(x));
  };
  let candidatas = filas.filter(c => nombres(c).some(calza));
  // Si calza con varios, cuentan los activos: un excliente con el mismo
  // nombre y apellido no debe dejar fuera al que sí está en el plan.
  if (candidatas.length > 1) candidatas = candidatas.filter(c => String(c.estado || 'activo').toLowerCase() === 'activo');
  if (candidatas.length === 1) return { fila: candidatas[0] };
  return candidatas.length > 1 ? { fila: null, ambiguo: true } : { fila: null };
}

const limpiarCorreo = (e) => String(e || '').trim().toLowerCase();
const tapar = (t) => t.length <= 2 ? t[0] + '•' : t[0] + '•'.repeat(Math.min(6, Math.max(2, t.length - 2))) + t[t.length - 1];
export function pistaCorreo(correo) {
  const e = limpiarCorreo(correo);
  const at = e.indexOf('@');
  if (at < 1) return null;
  const local = e.slice(0, at), dom = e.slice(at + 1);
  const punto = dom.lastIndexOf('.');
  const nombreDom = punto > 0 ? dom.slice(0, punto) : dom, tld = punto > 0 ? dom.slice(punto) : '';
  return `${tapar(local)}@${tapar(nombreDom)}${tld}`;
}

export function hashClave(clave, sal = randomBytes(16).toString('hex')) {
  return `scrypt$${sal}$${scryptSync(String(clave), sal, 32).toString('hex')}`;
}
export function claveCorrecta(clave, guardado) {
  const [tipo, sal, hash] = String(guardado || '').split('$');
  if (tipo !== 'scrypt' || !sal || !hash) return false;
  const a = Buffer.from(hashClave(clave, sal).split('$')[2], 'hex'), b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}
const firma = (nombre, ts, hash) => createHmac('sha256', String(CRM_KEY || 'sin-llave'))
  .update(`${normalizeName(nombre)}|${ts}|${hash || ''}`).digest('base64url');
export const crearSesion = (nombre, hash) => {
  const ts = Date.now().toString(36);
  return `v1.${Buffer.from(normalizeName(nombre)).toString('base64url')}.${ts}.${firma(nombre, ts, hash)}`;
};
export function sesionValida(sesion, nombre, hash) {
  const [v, n, ts, sello] = String(sesion || '').split('.');
  if (v !== 'v1' || !n || !ts || !sello || !hash) return false;
  if (Buffer.from(n, 'base64url').toString() !== normalizeName(nombre)) return false;
  const a = Buffer.from(firma(nombre, ts, hash)), b = Buffer.from(sello);
  return a.length === b.length && timingSafeEqual(a, b);
}

// ── Cápsulas: la respuesta del cliente a la pregunta de su coach ──────────
// El centro de recursos manda { accion: 'capsula_respuesta', name, capsula_id,
// capsula_titulo, pregunta, texto }. Se guarda en capsulas_pedidas del CRM:
// en la última cápsula pedida sin respuesta, o, si el coach no se la había
// enviado, en una fila nueva marcada «por su cuenta» (no cuenta como toque).
const recorta = (t, n) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n);
async function capsulaRespuesta(req, res, body) {
  if (!CRM_URL || !CRM_KEY) return res.status(200).json({ ok: false, error: 'crm' });
  const id = recorta(body.capsula_id, 80), texto = recorta(body.texto, 600);
  if (!/^[a-z0-9-]+$/.test(id) || !texto) return res.status(400).json({ ok: false, error: 'datos' });
  const rc = await enCrm('clientes?select=id,user_id,nombre,estado,nombres_alternos');
  if (!rc.ok) return res.status(200).json({ ok: false, error: 'crm' });
  const { fila } = porNombre(await rc.json(), body.name);
  if (!fila || String(fila.estado || 'activo').toLowerCase() !== 'activo') return res.status(200).json({ ok: false, error: 'cliente' });
  const ahora = new Date().toISOString();
  // Primero con las marcas nuevas; si la columna aún no existe, sin ellas.
  const intenta = async (ruta, opts, con, sin) => {
    let r = await enCrm(ruta, { ...opts, body: JSON.stringify(con) });
    if (!r.ok && r.status === 400) r = await enCrm(ruta, { ...opts, body: JSON.stringify(sin) });
    return r;
  };
  const rp = await enCrm(`capsulas_pedidas?select=id,retirado_en&cliente_id=eq.${fila.id}&capsula_id=eq.${encodeURIComponent(id)}&respondio_en=is.null&order=enviada_en.desc&limit=5`);
  const pend = rp.ok ? (await rp.json()).filter(x => !x.retirado_en)[0] : null;
  let r;
  if (pend) {
    const base = { respondio_en: ahora, respuesta: texto };
    r = await intenta(`capsulas_pedidas?id=eq.${pend.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' } }, { ...base, respondio_app: true }, base);
  } else {
    const base = { user_id: fila.user_id, cliente_id: fila.id, capsula_id: id, capsula_titulo: recorta(body.capsula_titulo, 160) || null,
      pregunta: recorta(body.pregunta, 300) || null, enviada_en: ahora, respondio_en: ahora, respuesta: texto };
    r = await intenta('capsulas_pedidas', { method: 'POST', headers: { Prefer: 'return=minimal' } }, { ...base, respondio_app: true, por_su_cuenta: true }, base);
  }
  return res.status(200).json({ ok: r.ok });
}

// ── Cápsulas: «Lo voy a hacer» (su compromiso) y «Tengo una duda» ───────
// Mismo camino que la respuesta: en la última cápsula pedida de ese id (o una
// fila nueva «por su cuenta»). El compromiso no cuenta como mensaje; la duda
// sí (le llega al coach como algo por responder).
async function capsulaMarca(req, res, body, tipo) {
  if (!CRM_URL || !CRM_KEY) return res.status(200).json({ ok: false, error: 'crm' });
  const id = recorta(body.capsula_id, 80), texto = recorta(body.texto, 600);
  if (!/^[a-z0-9-]+$/.test(id) || !texto) return res.status(400).json({ ok: false, error: 'datos' });
  const rc = await enCrm('clientes?select=id,user_id,nombre,estado,nombres_alternos');
  if (!rc.ok) return res.status(200).json({ ok: false, error: 'crm' });
  const { fila } = porNombre(await rc.json(), body.name);
  if (!fila || String(fila.estado || 'activo').toLowerCase() !== 'activo') return res.status(200).json({ ok: false, error: 'cliente' });
  const ahora = new Date().toISOString();
  const marca = tipo === 'duda' ? { duda: texto, duda_en: ahora } : { compromiso: texto, compromiso_en: ahora };
  // Sin las columnas nuevas: la duda va como respuesta (le llega igual); el
  // compromiso, como respuesta «Lo voy a hacer: …».
  const sinCols = tipo === 'duda' ? { respuesta: `Duda: ${texto}`, respondio_en: ahora, respondio_app: true } : { respuesta: `Lo voy a hacer: ${texto}`, respondio_en: ahora, respondio_app: true };
  const rp = await enCrm(`capsulas_pedidas?select=id,retirado_en&cliente_id=eq.${fila.id}&capsula_id=eq.${encodeURIComponent(id)}&order=enviada_en.desc&limit=5`);
  const pend = rp.ok ? (await rp.json()).filter(x => !x.retirado_en)[0] : null;
  const manda = async (ruta, method, datos) => enCrm(ruta, { method, headers: { Prefer: 'return=minimal' }, body: JSON.stringify(datos) });
  const base = pend ? null : { user_id: fila.user_id, cliente_id: fila.id, capsula_id: id, capsula_titulo: recorta(body.capsula_titulo, 160) || null, enviada_en: ahora, por_su_cuenta: true };
  let r = pend ? await manda(`capsulas_pedidas?id=eq.${pend.id}`, 'PATCH', marca) : await manda('capsulas_pedidas', 'POST', { ...base, ...marca });
  if (!r.ok && r.status === 400) r = pend ? await manda(`capsulas_pedidas?id=eq.${pend.id}`, 'PATCH', sinCols) : await manda('capsulas_pedidas', 'POST', { ...base, ...sinCols });
  return res.status(200).json({ ok: r.ok });
}

async function cuenta(req, res, body) {
  if (!CRM_URL || !CRM_KEY) return res.status(200).json({ ok: false, error: 'crm' });
  const { accion, name, email, clave } = body;
  const { fila, error, ambiguo } = await filaCliente({ name, email: accion === 'entrar' ? email : null });
  if (error) return res.status(200).json({ ok: false, error });
  if (ambiguo) return res.status(200).json({ ok: false, error: 'ambiguo' });
  if (!fila) return res.status(200).json({ ok: false, error: 'no_existe' });
  if (String(fila.estado || 'activo').toLowerCase() !== 'activo') return res.status(200).json({ ok: false, error: 'inactivo', estado: fila.estado });

  if (accion === 'cuenta') {
    return res.status(200).json({ ok: true, nombre: fila.nombre, pista: pistaCorreo(fila.email), tieneCorreo: !!pistaCorreo(fila.email), tieneClave: !!fila.app_clave_hash });
  }
  if (accion === 'correo') {
    return res.status(200).json({ ok: true, coincide: !!fila.email && limpiarCorreo(email) === limpiarCorreo(fila.email) });
  }
  const c = String(clave || '');
  if (accion === 'crear') {
    if (fila.app_clave_hash) return res.status(200).json({ ok: false, error: 'ya_tiene' });
    if (fila.email && limpiarCorreo(email) !== limpiarCorreo(fila.email)) return res.status(200).json({ ok: false, error: 'correo' });
    if (!fila.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpiarCorreo(email))) return res.status(200).json({ ok: false, error: 'correo_invalido' });
    if (c.length < 6) return res.status(200).json({ ok: false, error: 'corta' });
    const hash = hashClave(c);
    const cambios = { app_clave_hash: hash, app_clave_at: new Date().toISOString() };
    // Si en el CRM no había correo, se guarda el que puso el cliente.
    const correo = limpiarCorreo(email);
    if (!fila.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) cambios.email = correo;
    const r = await enCrm(`clientes?id=eq.${encodeURIComponent(fila.id)}`, { method: 'PATCH', body: JSON.stringify(cambios) });
    if (!r.ok) return res.status(200).json({ ok: false, error: 'crm' });
    return res.status(200).json({ ok: true, nombre: fila.nombre, sesion: crearSesion(fila.nombre, hash) });
  }
  if (accion === 'entrar') {
    if (!fila.app_clave_hash) return res.status(200).json({ ok: false, error: 'sin_clave', nombre: fila.nombre });
    if (!claveCorrecta(c, fila.app_clave_hash)) return res.status(200).json({ ok: false, error: 'clave' });
    return res.status(200).json({ ok: true, nombre: fila.nombre, sesion: crearSesion(fila.nombre, fila.app_clave_hash) });
  }
  return res.status(400).json({ ok: false, error: 'accion' });
}

// CORS: el CENTRO DE RECURSOS (otro dominio) valida el acceso contra este
// mismo endpoint — una sola lista (el CRM) para todo el ecosistema. Para
// habilitarlo: agrega el dominio del centro a la variable ALLOWED_ORIGINS
// en Vercel (proyecto mealtracker), separado por coma si hay varios.
// checkOrigin ya valida contra el host propio + ALLOWED_ORIGINS, así que
// solo reflejamos el Origin cuando está permitido.
function applyCors(req, res) {
  const origin = req.headers.origin;
  if (!origin || !checkOrigin(req)) return;
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
}

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'method not allowed' });
  }
  if (!guard(req, res, { key: 'authorize', limit: 20 })) return;

  const body = req.body || {};
  if (body.accion === 'capsula_respuesta') return capsulaRespuesta(req, res, body);
  if (body.accion === 'capsula_compromiso') return capsulaMarca(req, res, body, 'compromiso');
  if (body.accion === 'capsula_duda') return capsulaMarca(req, res, body, 'duda');
  if (body.accion) return cuenta(req, res, body);
  const { name, sesion } = body;
  const normalized = normalizeName(name);
  if (!normalized) return res.status(200).json({ authorized: false, status: 'not_found' });

  const inFileList = AUTHORIZED_CLIENTS.some(c => normalizeName(c) === normalized);

  const crmRows = await fetchCrmClients();
  if (crmRows) {
    // Se acepta el nombre ACTUAL o cualquiera de los anteriores. Si el coach
    // corrige un apellido mal escrito en el CRM, el cliente sigue entrando
    // con el nombre que siempre ha tecleado: renombrar es cambiar una
    // etiqueta, no echar a alguien de su propia app.
    const match = crmRows.find(c => normalizeName(c.nombre) === normalized
      || (Array.isArray(c.nombres_alternos)
          && c.nombres_alternos.some(a => normalizeName(a) === normalized)));
    if (match) {
      // El CRM manda: activo pasa; pausa/finalizado bloquea (aunque el
      // nombre siga en la lista vieja del archivo).
      const estado = String(match.estado || 'activo').toLowerCase();
      // Con cuenta: ¿la sesión del teléfono sigue valiendo? (si cambió la
      // contraseña, ya no). Solo se mira si el teléfono manda una.
      let estadoSesion;
      if (sesion) {
        const { fila } = await filaCliente({ name }).catch(() => ({}));
        if (fila) estadoSesion = sesionValida(sesion, fila.nombre, fila.app_clave_hash) || sesionValida(sesion, name, fila.app_clave_hash) ? 'ok' : 'invalida';
      }
      return res.status(200).json({ authorized: estado === 'activo', status: estado, ...(estadoSesion ? { sesion: estadoSesion } : {}) });
    }
    // No está en el CRM: la lista del archivo sirve de puente mientras migras.
    if (inFileList) return res.status(200).json({ authorized: true, status: 'list' });
    return res.status(200).json({ authorized: false, status: 'not_found' });
  }

  // CRM no configurado o inalcanzable → comportamiento anterior (lista).
  return res.status(200).json({ authorized: inFileList, status: inFileList ? 'list' : 'not_found' });
}
