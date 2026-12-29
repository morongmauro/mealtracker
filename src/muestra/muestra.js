// ─────────────────────────────────────────────────────────────────────────
// LA MUESTRA (solo la abre el coach, con el botón «Muestra» del Dash)
//
// Es la app de verdad, usada por un cliente inventado (datos.js), para
// enseñársela a un interesado. Se abre con ?muestra=1:
//   · index.html ya cambió localStorage por un almacén en memoria, así que la
//     cuenta del coach en este teléfono no se toca;
//   · aquí se siembra ese almacén y se atienden TODAS las llamadas a /api en el
//     propio teléfono. Se puede marcar series, mover rutinas, anotar comida:
//     vive en memoria y al volver a entrar está como al principio.
//   · Lo único que sale a internet es el chat y el dictado, para que respondan
//     de verdad. Van a nombre de «Muestra», sin nada de la cuenta.
// Se sale con el botón «Salir» del Dash (o cerrando la app).
// ─────────────────────────────────────────────────────────────────────────
import { crearBase } from './base.js';
import { muestraNueva } from '../verComo.js';
import { NOMBRE, LECTURAS, tablasMuestra, almacenMuestra } from './datos.js';

const CENTRO = 'https://entrenaconmetodo-centro.muestra/';   // si no hay red
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
const leer = (init) => { try { return JSON.parse((init && init.body) || '{}') || {}; } catch (e) { return {}; } };

export async function prepararMuestra({ novedades = [] } = {}) {
  const ahora = new Date(), nuevo = muestraNueva();
  const base = crearBase(tablasMuestra(ahora, nuevo), { sesiones: { estado: 'en_curso' }, series_log: { completada: true } });
  const lecturas = nuevo ? [] : LECTURAS.slice();
  const red = window.fetch.bind(window);
  const { pedirEntreno } = await import('./servidor.js');

  const atender = async (u, init) => {
    const ruta = u.pathname, metodo = String((init && init.method) || 'GET').toUpperCase();
    if (u.hostname === 'muestra.local') return base(u.href, init);
    // El avance del Centro de Recursos: lo inventado, y lo que se lea ahora solo en memoria.
    if (/\/rest\/v1\/reading_(state|events)$/.test(ruta)) {
      if (metodo === 'POST') { const c = leer(init); (Array.isArray(c) ? c : [c]).forEach(x => lecturas.push({ ...x, client_name: NOMBRE })); return json([], 201); }
      return json(lecturas);
    }
    if (!ruta.startsWith('/api/')) return null;   // no es nuestra: sigue su camino
    if (ruta === '/api/training') {
      const cuerpo = metodo === 'GET' ? Object.fromEntries(u.searchParams) : leer(init);
      const r = await pedirEntreno({ ...cuerpo, name: NOMBRE });
      return json(r.salida, r.estado);
    }
    if (ruta === '/api/chat') return red(u.href, { ...init, body: JSON.stringify({ ...leer(init), name: 'Muestra', mensaje_cliente: undefined }) });
    if (ruta === '/api/transcribe') return red(u.href, init);
    if (ruta === '/api/resources') {
      let url = CENTRO;
      try { const d = await (await red(u.href, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Muestra' }) })).json(); if (d && d.url) url = d.url; } catch (e) { /* sin red */ }
      const c = new URL(url); c.searchParams.set('mt_muestra', '1');
      return json({ url: c.toString(), training: true });
    }
    if (ruta === '/api/uso') return json({ ok: true, visto: true });   // sin ventanas que se abran solas
    if (ruta === '/api/payment-status') return json({ due: false });
    if (ruta === '/api/authorize') return json({ ok: true, authorized: true, status: 'activo' });
    if (ruta === '/api/relojes') return json({ ok: true, disponibles: {}, conectados: {}, dias: [] });
    return json({ ok: true });
  };
  window.fetch = async (url, init) => {
    let u;
    try { u = new URL(typeof url === 'string' ? url : (url && url.url) || String(url), window.location.href); } catch (e) { return red(url, init); }
    const r = await atender(u, init);
    return r || red(url, init);
  };
  if (navigator.sendBeacon) navigator.sendBeacon = () => true;

  const hoy = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;
  const mesPasado = (() => { const d = new Date(ahora.getFullYear(), ahora.getMonth() - 1, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; })();
  const guardar = {
    ...almacenMuestra(ahora, nuevo),
    cloudConsent: 'declined', trainingOn: '1', 'mt:sesion': 'muestra', 'mt:lastActiveAt': String(Date.now()),
    // Todo lo de «primera vez» ya visto: se entra directo a la app en uso.
    'mt:primeraVezVista': '1', 'mt:repasoOfrecido': '1', 'mt:comprobacionVista': '1', 'mt:recorridoHecho': new Date().toISOString(),
    'mt:pushIntroShown': '1', 'mt:recoComida': hoy, 'mt:novedadesVistas': JSON.stringify(novedades), 'mt:mudanzaHecha': '1',
    'mt:bienvenidaComunidad': '1', 'mt:favSuggestionShown': '1', 'mt:tipIconosRutina': '1', 'mt:avisoPesoIgual': '1', pushPromptDismissedAt: String(Date.now()), [`mt:resumenMes:${NOMBRE}`]: mesPasado,
  };
  for (const [k, v] of Object.entries(guardar)) localStorage.setItem(k, v);
  sessionStorage.setItem('mt:avisoRegistro', hoy);
  sessionStorage.setItem('mt:booted', '1');
  return { listo: true };
}
