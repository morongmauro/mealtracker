// ─────────────────────────────────────────────────────────────────────────
// CONFIGURACIÓN · visual nueva (el engranaje del Dash)
//
// Todo lo que se ajusta una vez y se olvida, en un solo lugar:
//   Unidades · Notificaciones · Relojes y anillos · Recorrido de la app ·
//   Sobre el programa · Hablar con tu coach
// Relojes y anillos abre su propia lista (RelojesLista): conectar Fitbit,
// Oura, Whoop, Polar…, ver cuáles están conectados y desconectarlos.
// ─────────────────────────────────────────────────────────────────────────
import React, { useEffect, useState } from 'react';
import { Ruler, Bell, Watch, Compass, BookOpenText, WhatsappLogo, CaretRight, CaretLeft, CheckCircle, Wind, DeviceMobile, SquaresFour, Drop } from '@phosphor-icons/react';
import Respira from './Respira.jsx';
import AvisoInstalar, { hayQueInstalar } from './InstalarApp.jsx';
import { Hoja } from './entrenoUI.jsx';
import CabeceraHoy from './CabeceraHoy.jsx';
import { HojaMiCiclo, useMiCiclo } from './MiCiclo.jsx';
import { cicloPrueba } from './vistaApp.js';
import { HojaUnidades, useUnidades } from './Unidades.jsx';
import { TEXT, TEXT_MUTED, TEXT_LIGHT } from './theme.js';
import { PRUEBA_TODOS, lote25 } from './vistaApp.js';
import { TIPOS_AVISO, useAvisos, guardarAviso } from './avisos.js';

const SOMBRA = '0 1px 2px rgba(40,40,30,0.04), 0 6px 16px rgba(60,60,40,0.06)';
// Vista coach: al abrir tu app desde el CRM («Mi app (vista cliente)»), la
// dirección trae ?crm=<el CRM>; se recuerda en este teléfono y aquí sale
// «Vista coach (CRM)» para volver. Solo lo ve quien entró desde el CRM.
const CLAVE_CRM = 'ecm:crm';
try {
  const q = new URLSearchParams(location.search).get('crm');
  if (q && /^https:\/\/[a-z0-9.-]+$/i.test(q)) localStorage.setItem(CLAVE_CRM, q);
} catch (e) { /* sin almacenamiento */ }
function urlCRM() { try { const u = localStorage.getItem(CLAVE_CRM); return u && /^https:\/\//.test(u) ? u : null; } catch (e) { return null; } }
// Sello del build (vite.config.js); en el servidor de desarrollo no hay.
function textoVersion() {
  const v = typeof __BUILD_VERSION__ !== 'undefined' ? Number(__BUILD_VERSION__) : 0;
  if (!v) return 'Versión de desarrollo';
  const d = new Date(v);
  const f = d.toLocaleDateString('es', { day: 'numeric', month: 'short' }).replace('.', '');
  const h = d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  return `Versión del ${f} · ${h}`;
}

// Los relojes, en el orden en que más se usan aquí. `con`: por qué conexión
// llegan sus datos. Google Health trae lo de Fitbit y Pixel, y también lo que
// esa app (gratis) recibe de Apple Salud y de Samsung: una sola conexión para
// todos. `pasos`: lo que la persona hace antes, una sola vez.
// Garmin espera la aprobación de su programa para negocios.
export const RELOJES = [
  { id: 'garmin', con: 'garmin', nombre: 'Garmin' },
  { id: 'fitbit', con: 'fitbit', nombre: 'Fitbit o Pixel Watch', detalle: 'Pasos, sueño y pulso' },
  { id: 'apple', con: 'fitbit', nombre: 'Apple Watch', detalle: 'Con la app gratis Google Health',
    pasos: ['Instala Google Health desde la App Store.', 'Ábrela y acepta que lea Apple Salud.', 'Vuelve aquí y toca «Conectar».'] },
  { id: 'samsung', con: 'fitbit', nombre: 'Samsung Galaxy Watch', detalle: 'Con la app gratis Google Health',
    pasos: ['Instala Google Health desde Play Store.', 'Ábrela y acepta que lea los datos de Samsung Health.', 'Vuelve aquí y toca «Conectar».'] },
  { id: 'whoop', con: 'whoop', nombre: 'Whoop', detalle: 'Recuperación, sueño y esfuerzo' },
  { id: 'oura', con: 'oura', nombre: 'Oura Ring', detalle: 'Sueño, recuperación y actividad' },
  { id: 'polar', con: 'polar', nombre: 'Polar', detalle: 'Entrenos y actividad diaria' },
];
// Fitbit, Apple y Samsung comparten conexión: se recuerda cuál eligió.
const MARCA = 'mt_reloj_marca';
const marcaElegida = () => { try { return localStorage.getItem(MARCA) || 'fitbit'; } catch (e) { return 'fitbit'; } };

export default function Configuracion({ name, arriba = 0, alRecorrido, alPrograma, whatsapp, alActivarPush, alCerrarSesion, vistaApp = null }) {
  const [vista, setVista] = useState('inicio');
  // La fila de relojes sale sola cuando hay al menos una marca lista en el
  // servidor (sus llaves y la tabla). Mientras tanto no se promete nada.
  const [hayRelojes, setHayRelojes] = useState(false);
  useEffect(() => {
    let vivo = true;
    fetch(`/api/relojes?accion=estado&name=${encodeURIComponent(name || '')}`).then(r => r.json())
      .then(r => { if (vivo) setHayRelojes(!!(r && r.ok && Object.values(r.disponibles || {}).some(Boolean))); }).catch(() => {});
    return () => { vivo = false; };
  }, [name]);
  const [unidadesAbierta, setUnidadesAbierta] = useState(false);
  const [respira, setRespira] = useState(false);
  const [instalar, setInstalar] = useState(false);
  const [avisosAbiertos, setAvisosAbiertos] = useState(false);
  const [cicloAbierto, setCicloAbierto] = useState(false);
  const ciclo = useMiCiclo(name);
  const unidad = useUnidades();
  const [permiso, setPermiso] = useState(() => { try { return Notification.permission; } catch (e) { return 'unsupported'; } });

  if (vista === 'relojes') return <RelojesLista name={name} arriba={arriba} alVolver={() => setVista('inicio')} />;

  const filas = [
    ...(hayQueInstalar() ? [{ id: 'instalar', Icono: DeviceMobile, titulo: 'Instalar la app', detalle: 'Desde su ícono, a pantalla completa', alTocar: () => setInstalar(true) }] : []),
    { id: 'unidades', Icono: Ruler, titulo: 'Unidades', detalle: `${unidad.peso === 'lb' ? 'Libras (lb)' : 'Kilos (kg)'} · ${unidad.distancia === 'm' ? 'metros' : 'kilómetros'}`, alTocar: () => setUnidadesAbierta(true) },
    { id: 'notificaciones', Icono: Bell, titulo: 'Notificaciones',
      detalle: permiso === 'granted' ? (lote25() ? 'Activadas · elige cuáles recibir' : 'Activadas') : permiso === 'denied' ? 'Bloqueadas: actívalas en los ajustes del teléfono' : permiso === 'unsupported' ? 'Este teléfono no las permite aquí' : 'Toca para activarlas',
      // Lote 26 (solo Mauro): la fila abre la hoja con un interruptor por
      // tipo de aviso; si aún no dio permiso, desde ahí mismo lo activa.
      alTocar: lote25() && permiso !== 'unsupported' ? () => setAvisosAbiertos(true)
        : permiso === 'default' && alActivarPush ? async () => { await alActivarPush(); try { setPermiso(Notification.permission); } catch (e) { /* nada */ } } : null },
    // Mi ciclo (a prueba): se activa aquí y se registra en el Dash.
    ...(cicloPrueba() ? [{ id: 'ciclo', Icono: Drop, titulo: 'Mi ciclo', detalle: ciclo.activo ? 'Activado · registra cómo te sientes cada día' : 'Registra tu período, tu energía y tus molestias', alTocar: () => setCicloAbierto(true) }] : []),
    ...(hayRelojes ? [{ id: 'relojes', Icono: Watch, titulo: 'Relojes y anillos', detalle: 'Pasos, sueño y pulso en tu Dash', alTocar: () => setVista('relojes') }] : []),
    { id: 'respira', Icono: Wind, titulo: 'Respira', detalle: 'Uno, tres o cinco minutos para bajar pulsaciones', alTocar: () => setRespira(true) },
    { id: 'recorrido', Icono: Compass, titulo: 'Recorrido de la app', detalle: 'Qué hay en cada sección', alTocar: alRecorrido },
    { id: 'programa', Icono: BookOpenText, titulo: 'Acerca del programa', detalle: 'El método, tu trayecto y las dudas', alTocar: alPrograma },
    ...(whatsapp ? [{ id: 'coach', Icono: WhatsappLogo, titulo: 'Hablar con tu coach', detalle: 'Por WhatsApp', href: whatsapp }] : []),
    ...(urlCRM() ? [{ id: 'crm', Icono: SquaresFour, titulo: 'Vista coach (CRM)', detalle: 'Volver al CRM', href: `${urlCRM()}/?ver=hoy` }] : []),
  ];

  return (
    <div data-configuracion style={{ paddingTop: arriba }}>
      {respira && <Respira alCerrar={() => setRespira(false)} origen="dash" />}
      {instalar && <Hoja abierta alCerrar={() => setInstalar(false)} titulo="Configuración · Instalar la app" alto="70vh" tono="dash"><AvisoInstalar enHoja /></Hoja>}
      <CabeceraHoy tema="dash" fondo={false} voz={{ etiqueta: 'Configuración', a: 'Tu app,', b: 'a tu manera.' }} />
      {vistaApp && <ElegirVista modo={vistaApp.modo || (vistaApp.compacta ? 'compacta' : 'completa')} alCambiar={vistaApp.cambiar} />}
      <div style={{ background: '#FFFFFF', borderRadius: 20, boxShadow: SOMBRA, padding: '4px 0' }}>
        {filas.map((f, i) => {
          const Tag = f.href ? 'a' : 'button';
          return (
            <Tag key={f.id} data-config={f.id} {...(f.href ? { href: f.href, target: '_blank', rel: 'noopener noreferrer' } : { onClick: f.alTocar || undefined, disabled: !f.alTocar })}
              style={{
                display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '13px 16px', border: 0, background: 'transparent',
                borderTop: i ? '1px solid #EFEBE3' : 0, textAlign: 'left', fontFamily: 'inherit', cursor: f.alTocar || f.href ? 'pointer' : 'default', textDecoration: 'none', color: 'inherit',
              }}>
              <span style={{ width: 38, height: 38, borderRadius: 99, background: '#F1EFE9', color: TEXT, display: 'grid', placeItems: 'center', flex: 'none' }}><f.Icono size={20} /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 15.5, fontWeight: 700, color: TEXT }}>{f.titulo}</span>
                <span style={{ display: 'block', fontSize: 13, color: TEXT_MUTED, marginTop: 1 }}>{f.detalle}</span>
              </span>
              {(f.alTocar || f.href) && <CaretRight size={18} color={TEXT_LIGHT} />}
            </Tag>
          );
        })}
      </div>
      {/* Cerrar sesión (con cuenta): la información no se borra; para volver
          a entrar se pide la contraseña. */}
      {alCerrarSesion && (
        <button data-cerrar-sesion onClick={() => { if (window.confirm('¿Cerrar sesión? Tu información queda guardada; para volver a entrar te pido tu contraseña.')) alCerrarSesion(); }} style={{
          width: '100%', marginTop: 14, padding: '14px 16px', borderRadius: 20, border: 0, background: '#FFFFFF', boxShadow: SOMBRA,
          fontFamily: 'inherit', fontSize: 15.5, fontWeight: 700, color: '#B23B30', cursor: 'pointer',
        }}>Cerrar sesión</button>
      )}
      {/* Qué versión de la app corre en este teléfono (sello del build), para
          comprobar si ya entró una actualización. */}
      <p data-version-app style={{ margin: '18px 4px 0', fontSize: 12.5, color: TEXT_LIGHT, textAlign: 'center' }}>{textoVersion()}</p>
      <HojaUnidades abierta={unidadesAbierta} alCerrar={() => setUnidadesAbierta(false)} />
      {cicloPrueba() && <HojaMiCiclo abierta={cicloAbierto} alCerrar={() => setCicloAbierto(false)} name={name} Interruptor={Interruptor} />}
      <HojaAvisos abierta={avisosAbiertos} alCerrar={() => setAvisosAbiertos(false)} permiso={permiso}
        alActivar={alActivarPush ? async () => { await alActivarPush(); try { setPermiso(Notification.permission); } catch (e) { /* nada */ } } : null} />
    </div>
  );
}

// ── Notificaciones: un interruptor por tipo de aviso (lote 26) ────────────
// Lo apagado no llega: el servidor lo mira antes de enviar (api/_avisos.js).
export function Interruptor({ encendido, alCambiar, etiqueta, id }) {
  return (
    <button role="switch" aria-checked={encendido} aria-label={etiqueta} data-aviso={id} onClick={() => alCambiar(!encendido)} style={{
      width: 50, height: 30, borderRadius: 999, border: 0, padding: 2, cursor: 'pointer', flex: 'none',
      background: encendido ? '#46965A' : '#D9D6CE', transition: 'background .18s',
    }}>
      <span style={{ display: 'block', width: 26, height: 26, borderRadius: 99, background: '#fff', boxShadow: '0 2px 6px rgba(31,31,31,0.10), 0 12px 30px rgba(31,31,31,0.18)',
        transform: encendido ? 'translateX(20px)' : 'translateX(0)', transition: 'transform .18s' }} />
    </button>
  );
}

export function HojaAvisos({ abierta, alCerrar, permiso, alActivar }) {
  const avisos = useAvisos();
  const [pregunta, setPregunta] = useState(null);   // el aviso que está por apagar
  return (
    <Hoja abierta={abierta} alCerrar={alCerrar} titulo="Configuración · Notificaciones" segunda="Tú decides." alto="84vh" tono="dash">
      <div data-hoja-avisos>
        {permiso !== 'granted' && (
          <div style={{ marginBottom: 16, fontSize: 15, color: TEXT_MUTED, lineHeight: 1.45 }}>
            {permiso === 'denied' ? 'Las notificaciones están bloqueadas para esta app: actívalas en los ajustes del teléfono.' : 'Todavía no has activado los avisos en este teléfono.'}
            {permiso === 'default' && alActivar && (
              <button data-activar-avisos onClick={alActivar} style={{ display: 'block', marginTop: 10, border: 0, borderRadius: 999, padding: '10px 16px', background: TEXT, color: '#fff', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>Activar avisos</button>
            )}
          </div>
        )}
        <div style={{ background: '#FFFFFF', borderRadius: 24, boxShadow: SOMBRA, padding: '2px 2px' }}>
          {TIPOS_AVISO.map((t, i) => (
            <div key={t.id} style={{ borderTop: i ? '1px solid #EFEBE3' : 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px' }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 16.5, fontWeight: 700, color: TEXT }}>{t.titulo}</span>
                <span style={{ display: 'block', fontSize: 14.5, color: TEXT_MUTED, marginTop: 2, lineHeight: 1.3 }}>{t.detalle}</span>
              </span>
              <Interruptor id={t.id} etiqueta={t.titulo} encendido={avisos[t.id] !== false} alCambiar={(v) => { if (!v && t.cuida && pregunta !== t.id) setPregunta(t.id); else { setPregunta(null); guardarAviso(t.id, v); } }} />
            </div>
            {pregunta === t.id && (
              <div data-aviso-pregunta={t.id} style={{ padding: '0 16px 14px' }}>
                <div style={{ fontSize: 15, color: TEXT, lineHeight: 1.4 }}>{t.cuida}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <button type="button" data-aviso-dejar onClick={() => setPregunta(null)} style={{ flex: 1, minHeight: 44, border: 0, borderRadius: 999, background: TEXT, color: '#fff', fontFamily: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>Dejarlo</button>
                  <button type="button" data-aviso-apagar onClick={() => { setPregunta(null); guardarAviso(t.id, false); }} style={{ flex: 1, minHeight: 44, border: 0, borderRadius: 999, background: '#F1EFE9', color: TEXT, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>Apagarlo</button>
                </div>
              </div>
            )}
            </div>
          ))}
        </div>
        <div style={{ fontSize: 14.5, color: TEXT_MUTED, margin: '16px 4px 0', lineHeight: 1.4 }}>Lo que apagues no te suena en el teléfono; igual lo ves al abrir la app.</div>
      </div>
    </Hoja>
  );
}

// ── Relojes y anillos ─────────────────────────────────────────────────────
// Lo que ya está conectado sale con su check; conectar abre la página de la
// marca para dar permiso y vuelve a la app. Lo que trae el reloj (pasos,
// sueño, pulso, recuperación) le llega al coach y a tu Dash.
export function RelojesLista({ name, arriba = 0, alVolver }) {
  const [estado, setEstado] = useState(null);   // { conectados: { fitbit: {...} } }
  const [abierto, setAbierto] = useState(null);   // la marca con sus pasos a la vista
  const elegir = (id) => { try { localStorage.setItem(MARCA, id); } catch (e) { /* nada */ } };
  const cargar = () => fetch(`/api/relojes?accion=estado&name=${encodeURIComponent(name || '')}`)
    .then(r => r.json()).then(setEstado).catch(() => setEstado({ ok: false }));
  useEffect(() => { cargar(); }, [name]);   // eslint-disable-line react-hooks/exhaustive-deps

  const desconectar = async (id) => {
    await fetch('/api/relojes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'desconectar', name, proveedor: id }) }).catch(() => {});
    cargar();
  };
  const conectados = (estado && estado.conectados) || {};
  const disponibles = (estado && estado.disponibles) || {};

  return (
    <div data-relojes style={{ paddingTop: arriba }}>
      <CabeceraHoy tema="dash" fondo={false} voz={{ etiqueta: 'Relojes y anillos', a: 'Conecta tu reloj', b: 'y suma tus datos.', sub: 'Pasos, sueño, pulso y recuperación llegan solos a tu Dash y a tu coach.' }} />
      <button onClick={alVolver} style={{ marginBottom: 12, display: 'inline-flex', alignItems: 'center', gap: 4, border: 0, background: '#FFFFFF', boxShadow: SOMBRA, borderRadius: 99, padding: '8px 14px 8px 10px', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: TEXT, cursor: 'pointer', marginTop: 8 }}>
        <CaretLeft size={16} /> Configuración
      </button>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {RELOJES.map(r => {
          const c = r.con === 'fitbit' && marcaElegida() !== r.id ? null : conectados[r.con];
          const sePuede = disponibles[r.con] === true;
          const ir = `/api/relojes?accion=conectar&proveedor=${r.con}&name=${encodeURIComponent(name || '')}`;
          return (
            <div key={r.id} data-reloj={r.id} style={{ background: '#FFFFFF', borderRadius: 20, padding: '14px 14px', boxShadow: SOMBRA }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ width: 40, height: 40, borderRadius: 99, background: c ? 'rgba(70,150,90,0.15)' : '#F1EFE9', color: c ? '#2A6A3A' : TEXT, display: 'grid', placeItems: 'center', flex: 'none' }}>
                {c ? <CheckCircle size={22} weight="fill" /> : <Watch size={21} />}
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 15.5, fontWeight: 750, color: TEXT }}>{r.nombre}</span>
                <span style={{ display: 'block', fontSize: 13, color: TEXT_MUTED }}>{c ? (c.estado === 'vencido' ? 'Hay que volver a conectarlo' : 'Conectado') : sePuede ? r.detalle : 'Pronto'}</span>
              </span>
              {c && c.estado !== 'vencido' ? (
                <button onClick={() => desconectar(r.con)} style={botonSuave}>Quitar</button>
              ) : sePuede ? (
                r.pasos ? <button data-reloj-pasos aria-expanded={abierto === r.id} onClick={() => setAbierto(abierto === r.id ? null : r.id)} style={botonSuave}>Cómo</button>
                  : <a href={ir} onClick={() => elegir(r.id)} style={botonFuerte}>Conectar</a>
              ) : (
                <span style={{ fontSize: 12.5, fontWeight: 700, color: TEXT_LIGHT, padding: '0 6px' }}>Pronto</span>
              )}
            </div>
              {abierto === r.id && sePuede && (
                <div style={{ padding: '12px 0 2px 52px' }}>
                  <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
                    {r.pasos.map((t, n) => <li key={t} style={{ display: 'flex', gap: 9, fontSize: 15, lineHeight: 1.35, color: TEXT }}><b style={{ color: '#2F6CC4' }}>{n + 1}</b>{t}</li>)}
                  </ol>
                  <a href={ir} onClick={() => elegir(r.id)} style={{ ...botonFuerte, marginTop: 14 }}>Conectar</a>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p style={{ fontSize: 13, color: TEXT_LIGHT, lineHeight: 1.45, margin: '14px 4px 0' }}>
        Solo leemos lo que la marca permite compartir y puedes quitar el permiso cuando quieras.
      </p>
    </div>
  );
}

const botonSuave = { flex: 'none', height: 36, padding: '0 14px', borderRadius: 12, border: 0, background: '#F1EFE9', color: TEXT, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer' };
const botonFuerte = { flex: 'none', height: 36, padding: '0 14px', borderRadius: 12, background: '#1F1F1F', color: '#fff', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' };

// ── Vista de la app: completa o compacta ───────────────────────────────────
// Una fila con interruptor, como las demás de Configuración: encendido es la
// compacta. Cambia al instante y se puede volver cuando se quiera (también
// desde «Ver la completa», al final de «Más»).
// Las tres vistas, para probarlas (solo quien puede): la de siempre, la
// compacta y la vista en prueba (lo nuevo, junto).
const VISTAS_3 = [
  ['completa', 'Completa', 'La de siempre, como la ven tus clientes'],
  ['compacta', 'Compacta', 'Abajo solo Entreno, Comida y Más'],
  ['prueba', 'En prueba', 'Lo nuevo junto: más blanco, un número grande y una cosa protagonista por pantalla'],
];
// Ya para todos: dos, la completa (la nueva) y la compacta.
const VISTAS_TODOS = [
  ['prueba', 'Completa', 'Toda la app: Dash, Entreno, Comida y Aprende'],
  ['compacta', 'Compacta', 'Abajo solo Entreno, Comida y Más'],
];
function ElegirVista({ modo = 'completa', alCambiar }) {
  const VISTAS = PRUEBA_TODOS ? VISTAS_TODOS : VISTAS_3;
  const actual = VISTAS.find(v => v[0] === modo) || VISTAS[0];
  return (
    <div data-elegir-vista style={{ background: '#FFFFFF', borderRadius: 20, boxShadow: SOMBRA, padding: '14px 14px 13px', marginBottom: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 11 }}>
        <span style={{ width: 34, height: 34, borderRadius: 99, background: '#F1EFE9', color: TEXT, display: 'grid', placeItems: 'center', flex: 'none' }}><SquaresFour size={18} /></span>
        <span style={{ fontSize: 15.5, fontWeight: 700, color: TEXT }}>Vista de la app</span>
      </div>
      <div role="radiogroup" aria-label="Vista de la app" style={{ display: 'flex', background: 'rgba(118,118,128,0.12)', borderRadius: 999, padding: 3 }}>
        {VISTAS.map(([id, nombre]) => {
          const on = id === actual[0];
          return (
            <button key={id} role="radio" aria-checked={on} data-vista-opcion={id} onClick={() => !on && alCambiar(id)} style={{
              flex: 1, border: 'none', borderRadius: 999, padding: '8px 0', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer',
              background: on ? '#FFFFFF' : 'transparent', color: on ? TEXT : '#5B5B61', boxShadow: on ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
            }}>{nombre}</button>
          );
        })}
      </div>
      <div data-vista-detalle style={{ fontSize: 13, color: TEXT_MUTED, marginTop: 9, lineHeight: 1.35, padding: '0 2px' }}>{actual[2]}</div>
    </div>
  );
}
