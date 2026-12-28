// ─────────────────────────────────────────────────────────────────────────
// LA RUTINA POR DENTRO · visual nueva (v2)
//
// Lo que se ve al abrir una rutina para entrenarla. Tres ideas contra la
// sensación de «lista infinita»:
//
//   1. La rutina se parte en sus TRES MOMENTOS, con su separador:
//        Calentamiento y movilidad → Fuerza → Enfriamiento
//      Así se sabe siempre en qué parte se está y cuánto falta.
//   2. Cada ejercicio es compacto: una línea con su nombre y lo recetado, lo
//      que hizo la última vez escrito en claro, y cajitas pequeñas.
//   3. El ejercicio TERMINADO se pliega en una sola línea con su check. Lo
//      hecho deja de ocupar pantalla; se despliega con un toque si hace falta.
//
// Las repeticiones se muestran como las recetó el coach (6-12, 15, 30 s). Las
// cajitas traen EN GRIS lo de la última vez en esa serie (reps y peso): con
// el ✓ se guarda tal cual, o se escribe encima. Sin última vez van vacías.
// El historial y el récord están a un toque, en sus botones. En los
// ejercicios de peso corporal solo se piden reps.
// ─────────────────────────────────────────────────────────────────────────
import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Play, Check, CaretDown, CaretUp, CaretRight, Fire, Barbell, Wind, Heartbeat, Trophy, Info, ChatCircleText, Timer, ArrowsClockwise, ClockCounterClockwise, ListBullets, PushPin, VideoCamera } from '@phosphor-icons/react';
import EntrenoFicha from './EntrenoFicha.jsx';
import HojaVideo from './EntrenoVideo.jsx';
import { Hoja, FONDO_TARJETA_HOJA } from './entrenoUI.jsx';
import { miniatura, urlVideoLimpio, numero, descansoEnCircuito, sinPeso, convertir, leerTecleado, guardarTecleado } from './entrenoDatos.js';
import { nombresEj } from './v2.js';
import { SURFACE, TEXT, TEXT_MUTED, TEXT_LIGHT, BORDER, SECCION } from './theme.js';
import { asegurarCSS, vibrar } from './Celebraciones.jsx';
import { enPrueba, lote25 } from './vistaApp.js';
import { VideoMini } from './VideoLimpio.jsx';

const AZUL = SECCION.entreno.base;
const AZUL_TINTA = SECCION.entreno.ink;
const CREMA = '#F4F1EB';
// Estilo Apple: tarjetas blancas muy redondeadas, campos grises sin borde, el
// check en grafito con la palomita amarilla de la marca.
const GRAFITO = '#1D1D1F';
const AMARILLO = '#F2C94C';
// «Hecho» en toda la rutina: el verde de la marca con el visto blanco.
const VERDE_HECHO = '#46965A';
// El círculo de marcar se ve de 38 px y se toca en 46 (área invisible): con la mano sudada en el gimnasio no hay que apuntar.
if (typeof document !== 'undefined' && !document.getElementById('rv2-check-area')) {
  const st = document.createElement('style');
  st.id = 'rv2-check-area';
  st.textContent = 'button[aria-label^="Marcar serie"],button[aria-label^="Deshacer serie"]{position:relative}'
    + 'button[aria-label^="Marcar serie"]::after,button[aria-label^="Deshacer serie"]::after{content:"";position:absolute;inset:-4px}';
  document.head.appendChild(st);
}
const CAMPO = '#F2F2F4';
const GRIS = '#68686D';
const HECHO_FONDO = '#EEF6F0';   // verde muy suave: el «hecho» es verde en toda la rutina
const HECHO_BORDE = 'rgba(242,201,76,0.45)';
const HECHO_TINTA = '#8A6A12';
const TARJETA = {
  background: SURFACE, borderRadius: 20, marginBottom: 12,
  boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)',
};
// ── Al terminar un ejercicio: se pliega SUAVE ────────────────────────────
// Antes se cerraba de golpe: la tarjeta (unos 800 px) pasaba a una línea en
// un solo cuadro y todo lo de abajo saltaba hacia arriba. Ahora: el check
// verde de la última serie se ve un momento, y la tarjeta se encoge hasta la
// línea de «hecho» en un tercio de segundo; lo de abajo sube acompañándola.
export const PAUSA_HECHO_MS = 400;
export const PLIEGUE_MS = 340;
const sinMovimiento = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
// Lo que se desliza alrededor de un elemento (la rutina va en su propia caja).
export function queDesliza(el) {
  let sc = el && el.parentElement;
  while (sc && sc !== document.body && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight + 1)) sc = sc.parentElement;
  return sc && sc !== document.body ? sc : document.scrollingElement;
}
function usePliegue(completo) {
  const [plegado, setPlegado] = useState(completo);
  const antes = useRef(completo);
  const abiertaRef = useRef(null);   // la tarjeta abierta: su alto es el punto de partida
  const plegadaRef = useRef(null);   // el envoltorio de la línea de «hecho»
  const desde = useRef(0);
  const lugar = useRef(null);        // dónde iba la pantalla justo antes de plegar
  useEffect(() => {
    let t = null;
    if (completo && !antes.current) {
      t = setTimeout(() => {
        desde.current = abiertaRef.current ? abiertaRef.current.getBoundingClientRect().height : 0;
        const sc = queDesliza(abiertaRef.current);
        lugar.current = sc ? [sc, sc.scrollTop] : null;
        setPlegado(true);
      }, sinMovimiento() ? 0 : PAUSA_HECHO_MS);
    }
    if (!completo) setPlegado(false);
    antes.current = completo;
    return () => clearTimeout(t);
  }, [completo]);
  useLayoutEffect(() => {
    const el = plegadaRef.current, h0 = desde.current;
    desde.current = 0;
    if (!plegado || !el || !h0 || sinMovimiento()) return undefined;
    const h1 = el.getBoundingClientRect().height;
    if (h0 <= h1 + 4) return undefined;
    el.style.height = `${h0}px`; el.style.overflow = 'hidden';
    el.getBoundingClientRect();   // fija el alto de partida antes de animar
    // Al medir la fila ya plegada la página se acorta un instante y, cerca del
    // final, el teléfono corre la pantalla: se devuelve a donde iba. Sin esto
    // bajaba de golpe y luego subía (dic 2026).
    if (lugar.current) { const [sc, y] = lugar.current; lugar.current = null; if (Math.abs(sc.scrollTop - y) > 1) sc.scrollTop = y; }
    el.style.transition = `height ${PLIEGUE_MS}ms cubic-bezier(.2,.8,.2,1)`;
    el.style.height = `${h1}px`;
    const fin = setTimeout(() => { el.style.height = ''; el.style.overflow = ''; el.style.transition = ''; }, PLIEGUE_MS + 40);
    return () => clearTimeout(fin);
  }, [plegado]);
  return { plegado, setPlegado, abiertaRef, plegadaRef };
}

const CSS_RUTINA = `
.rv2-campo:focus { background: #FFFFFF !important; box-shadow: inset 0 0 0 2px ${'#1D1D1F'} !important; }
.rv2-activa .rv2-campo:not(:focus) { background: #FFFFFF !important; }
@keyframes rv2Entra { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.rv2-entra { animation: rv2Entra .24s cubic-bezier(.2,.8,.2,1) both; }
@media (prefers-reduced-motion: reduce) { .rv2-entra { animation: none; } }
.rv2-campo::placeholder { color: #66666B; opacity: 1; -webkit-text-fill-color: #66666B; font-weight: 600; }
.rv2-meta::placeholder { color: #1F1F1F; -webkit-text-fill-color: #1F1F1F; font-weight: 700; }
`;

// ── Los tres momentos ─────────────────────────────────────────────────────
// Por el TIPO de cada ejercicio (lo pone el coach en la galería) y por dónde
// cae en la rutina: lo de preparación ANTES de la primera fuerza es
// calentamiento; lo de cierre DESPUÉS de la última, enfriamiento. Un bloque
// cuenta como preparación si la mayoría de sus ejercicios lo son (un circuito
// de movilidad con una plancha sigue siendo el calentamiento).
// La regla vive en momentos.js (gemela de entreno-secciones.js en el CRM).
// Cada momento con su tono, para distinguirlos de un vistazo: el
// calentamiento cálido, la fuerza en el azul de Entreno y el cierre en verde.
const MOMENTO = {
  calentamiento: { titulo: 'Calentamiento y movilidad', bajada: 'Cardio suave, movilidad y activación', Icono: Fire, color: '#C95F17', tinte: '#FBEADB' },
  fuerza:        { titulo: 'Fuerza', bajada: 'El trabajo principal', Icono: Barbell, color: AZUL, tinte: SECCION.entreno.tint },
  cardio:        { titulo: 'Cardio', bajada: 'Para después de tu rutina', Icono: Heartbeat, color: '#2F5FA8', tinte: '#E3ECF9' },
  enfriamiento:  { titulo: 'Enfriamiento', bajada: 'Cardio de cierre y estiramientos', Icono: Wind, color: '#2A6A3A', tinte: '#E3F1E6' },
};

// `simple`: con el camino arriba, el título va sin ícono (ya lo dice el camino).
export function SeparadorMomento({ fase, hechos, total, titulo, simple = false }) {
  const m = MOMENTO[fase];
  if (!m) return null;
  const listo = total > 0 && hechos >= total;
  return (
    <div data-momento={fase} style={{ display: 'flex', alignItems: 'center', gap: 9, margin: '18px 4px 8px' }}>
      {!simple && <span style={{
        width: 26, height: 26, borderRadius: 999, flex: 'none', display: 'grid', placeItems: 'center',
        background: listo ? VERDE_HECHO : m.tinte, color: listo ? '#FFFFFF' : m.color,
      }}>{listo ? <Check size={14} weight="bold" /> : <m.Icono size={14} weight="fill" />}</span>}
      <div style={{ flex: 1, minWidth: 0, fontSize: 22, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em', lineHeight: 1.15 }}>{titulo || m.titulo}</div>
      {total > 0 && (
        <div style={{ fontSize: 15, fontWeight: 600, color: GRIS, fontVariantNumeric: 'tabular-nums', flex: 'none' }}>{listo ? 'Hecho ✓' : `${hechos} de ${total}`}</div>
      )}
    </div>
  );
}

// ── Un ejercicio ──────────────────────────────────────────────────────────
// Lo que no lleva carga (cardio, movilidad, estiramientos) no pide reps ni
// kilos: se marca hecho y ya. Menos cajitas, menos pantalla.
export const SIN_CARGA = new Set(['cardio', 'movilidad', 'estiramiento_pasivo', 'estiramiento', 'agilidad']);

const coma = (x) => String(x).replace('.', ',');
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fechaCorta = (iso) => { const [, m, d] = String(iso || '').slice(0, 10).split('-').map(Number); return m ? `${d} ${MESES[m - 1]}` : ''; };

// ¿Las reps son POR LADO? Lo dice el coach en el texto («10 por lado»,
// «c/l») o el ejercicio es unilateral. Tiene que quedar dicho en todos lados:
// en lo recetado, en la cabecera de las cajitas y en «la última vez».
const RE_LADO = /(por|cada)\s+(lado|pierna|brazo)|c\/l\b|per side|each side/i;
export const porLado = (re) => RE_LADO.test(String(re?.reps || '')) || !!re?.ejercicio?.unilateral;
export function textoReps(re) {
  const r = String(re?.reps || '').trim();
  if (!r) return '';
  const conReps = /^\d+(\s*[-–]\s*\d+)?$/.test(r) ? `${r} reps` : r;
  return porLado(re) && !RE_LADO.test(r) ? `${conReps} por lado` : conReps;
}
export const textoDescanso = (seg) => (Number(seg) > 0 ? `Descanso ${Number(seg)}\u00A0s` : 'Sin descanso');

// Los ejercicios por tiempo («30 s», «45 seg», «1 min», «1:30 min»): cuántos
// segundos dura cada uno (en un rango, el primero). Si no es por tiempo, null.
export function segundosDeTiempo(texto) {
  const t = String(texto || '').toLowerCase().trim();
  let m = t.match(/^(\d+):(\d{2})(?!\d)/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  const num = '(\\d+(?:[.,]\\d+)?)(?:\\s*[-–]\\s*\\d+(?:[.,]\\d+)?)?\\s*';
  m = t.match(new RegExp('^' + num + '(s|seg|segs|segundos?|sec|secs|"|″)(?![a-z])'));
  if (m) return Math.round(Number(m[1].replace(',', '.')));
  m = t.match(new RegExp('^' + num + "(min|mins|minutos?|'|′)(?![a-z])"));
  if (m) return Math.round(Number(m[1].replace(',', '.')) * 60);
  return null;
}
export const textoTiempo = (seg) => (seg < 60 ? `${seg} s` : seg % 60 ? `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')} min` : `${seg / 60} min`);

// La cuenta atrás de los ejercicios por tiempo vive en la rutina
// (Entrenamiento.jsx), con la ventanita negra; las filas solo la arrancan.
// { empezar(re, n, seg, descansoSeg, unidad), activa: 'reId:serie' | null }
export const CuentaEjercicio = createContext(null);

// «La última vez», serie por serie y dicho entero: «Serie 1: 12 reps por lado · 15 kg».
// Con `unidad` el peso se pasa a la unidad de hoy (la que eligió en
// «Unidades»); con `soloReps` (peso corporal) no se habla de peso.
export function lineasUltima(series, lado, { unidad = null, soloReps = false } = {}) {
  return (series || []).filter(s => s.reps != null || s.peso).map(s => {
    const reps = s.reps != null ? `${s.reps} reps${lado ? ' por lado' : ''}` : '';
    const u = unidad || s.unidad || 'kg';
    const peso = soloReps && !s.peso ? '' : s.peso ? `${coma(convertir(s.peso, s.unidad || 'kg', u))} ${u}` : 'sin peso';
    return `Serie ${s.serie}: ${[reps, peso].filter(Boolean).join(' · ')}`;
  });
}
// Compatibilidad: una línea corta (la usan otras vistas).
export function textoUltima(series) {
  return lineasUltima(series, false).map(l => l.replace(/^Serie \d+: /, '')).join(' · ');
}

// El video, chico y al lado: está a mano para quien lo quiera ver, sin
// comerse la pantalla de quien ya se sabe el ejercicio.
function Miniatura({ e, alTocar, ancho = 68, alto = 52, enVivo = false }) {
  const n = nombresEj(e);
  const thumb = miniatura(e);
  const chica = ancho < 60;
  // Vista en prueba: el ejercicio que toca ahora se mueve en su cuadrito.
  const video = enVivo ? urlVideoLimpio(e) : null;
  return (
    <button onClick={alTocar} aria-label={`Ver ${n.grande}`} style={{
      flex: 'none', width: ancho, height: alto, borderRadius: chica ? 11 : 14, overflow: 'hidden', border: 'none', padding: 0,
      cursor: 'pointer', background: CREMA, position: 'relative', display: 'block',
    }}>
      {thumb
        ? <img src={thumb} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        : <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: TEXT_LIGHT }}><Barbell size={20} /></span>}
      {video && <VideoMini src={video} miniatura={thumb} ancho={ancho} alto={alto} />}
      {thumb && !video && (
        <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
          <span style={{
            width: chica ? 22 : 26, height: chica ? 22 : 26, borderRadius: 99, display: 'grid', placeItems: 'center', paddingLeft: 1,
            background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
          }}><Play size={chica ? 10 : 12} weight="fill" color={GRAFITO} /></span>
        </span>
      )}
    </button>
  );
}

// Tocar el nombre abre el video en grande, igual que la miniatura (antes solo
// la miniatura lo abría y la gente tocaba el título).
function Nombres({ e, tam = 17, alTocar }) {
  const n = nombresEj(e);
  const tocable = alTocar ? {
    role: 'button', tabIndex: 0, 'data-nombre-video': '1', 'aria-label': `Ver ficha de ${n.grande}`, onClick: alTocar,
    onKeyDown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); alTocar(); } },
    style: { cursor: 'pointer', WebkitTapHighlightColor: 'transparent', minHeight: 44 },
  } : {};
  return (
    <div {...tocable}>
      <div style={{ fontSize: tam, fontWeight: 800, color: TEXT, lineHeight: 1.18, letterSpacing: '-0.02em' }}>{n.grande}</div>
      {/* «Ver ficha» en azul (así se ve que se toca), en el renglón que ocupaba el
          nombre en español: ese está en la ficha, debajo del nombre. */}
      {alTocar ? <div data-ver-ficha style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 14, fontWeight: 650, color: '#2F6CC4', marginTop: 3 }}>Ver ficha<CaretRight data-flecha-ficha aria-hidden="true" size={12} weight="bold" /></div>
        : n.chico && <div style={{ fontSize: 13, color: GRIS, marginTop: 2 }}>{n.chico}</div>}
    </div>
  );
}

// El descanso dicho como se piensa: «90 s», «2 min», «1:30 min».
const textoDescansoCorto = (seg) => {
  const x = Number(seg);
  if (!(x > 0)) return 'Sin descanso';
  if (x < 60) return `Descanso ${x}\u00A0s`;
  return x % 60 ? `Descanso ${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}\u00A0min` : `Descanso ${x / 60}\u00A0min`;
};

// ── Los botones de cada ejercicio ─────────────────────────────────────────
// Ficha, Historial y Nota al coach, en una fila de píldoras BLANCAS con sombra
// (como los botones redondos de arriba), con el texto al lado del ícono. Antes
// eran cajas del mismo gris que los campos donde se escribe y se confundían:
// lo gris se llena, lo blanco con sombra se toca.
// `corto`: el texto que va cuando el espacio es angosto (los circuitos).
function Botones({ items, chico = false, soloIconos = false, chicos = false }) {
  // Vista compacta: solo el ícono, en círculos chicos al lado del nombre. Sin
  // «Ficha»: la foto y el nombre ya la abren, y era un botón de más en cada
  // ejercicio (dic 2026, saturación: 23 cosas para tocar en una pantalla).
  if (soloIconos) return (
    <div data-botones data-botones-iconos style={{ display: 'flex', gap: 10, flex: 'none' }}>
      {items.filter(x => x.texto !== 'Ficha').map(({ Icono, texto, onClick, punto, fijo, video }) => (
        <button key={texto} onClick={onClick} aria-label={video ? `${texto} (tu coach te pidió un video)` : punto ? `${texto} (${punto} sin leer de tu coach)` : fijo ? `${texto} (recordatorio fijo de tu coach)` : texto} title={texto} className="toque-44" data-pildora-ejercicio data-pildora-video={video ? '1' : undefined} style={{
          position: 'relative',
          width: 36, height: 36, borderRadius: 999, border: 'none', background: '#FFFFFF', color: TEXT, cursor: 'pointer', padding: 0,
          boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)', display: 'grid', placeItems: 'center', flex: 'none',
        }}><Icono size={18} color={GRAFITO} />{video ? <AlertaVideo /> : punto ? <PuntoCoach n={punto} /> : fijo ? <PinCoach /> : null}</button>
      ))}
    </div>
  );
  return (
    <div data-botones style={{ display: 'flex', gap: chico ? 6 : 7, marginTop: chico ? 8 : 9, minWidth: 0 }}>
      {items.map(({ Icono, texto, corto, onClick, punto, fijo, video }) => {
        const visible = chico && corto ? corto : texto;
        return (
          <button key={texto} onClick={onClick} aria-label={visible !== texto ? texto : undefined} data-pildora-ejercicio data-pildora-video={video ? '1' : undefined} style={{
            position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 5, height: 30, padding: chico ? '0 10px' : '0 11px',
            borderRadius: 999, border: 'none', background: '#FFFFFF', color: TEXT, cursor: 'pointer', fontFamily: 'inherit',
            boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)',
            fontSize: 13, fontWeight: 650, whiteSpace: 'nowrap', minWidth: 0, flex: '0 1 auto',
          }}>
            <Icono size={15} color={GRAFITO} style={{ flex: 'none' }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{visible}</span>
            {video ? <AlertaVideo /> : punto ? <PuntoCoach n={punto} /> : fijo ? <PinCoach /> : null}
          </button>
        );
      })}
    </div>
  );
}

// VIDEO PEDIDO: el botón es blanco como los demás y lleva un circulito
// naranja con «!» que late suave, para que se vea mientras entrena (antes era
// solo el ícono en naranja claro y pasaba de largo). Naranja y no azul (el
// azul es el de las notas del coach) ni rojo (en la app el rojo es error).
// Se va solo cuando el coach marca el video recibido.
const ALERTA_VIDEO = '#EE8434';
function AlertaVideo() {
  return (
    <span data-alerta-video aria-hidden="true" style={{
      position: 'absolute', top: -4, right: -4, width: 16, height: 16, borderRadius: 99, background: ALERTA_VIDEO,
      color: '#fff', fontSize: 11, fontWeight: 900, lineHeight: '16px', textAlign: 'center', boxShadow: '0 0 0 2px #fff',
      animation: 'mtLatidoVideo 1.8s ease-out infinite',
    }}>!<style>{`@keyframes mtLatidoVideo{0%{box-shadow:0 0 0 2px #fff,0 0 0 2px rgba(238,132,52,.55)}70%{box-shadow:0 0 0 2px #fff,0 0 0 9px rgba(238,132,52,0)}100%{box-shadow:0 0 0 2px #fff,0 0 0 2px rgba(238,132,52,0)}}@media (prefers-reduced-motion:reduce){[data-alerta-video]{animation:none!important}}`}</style></span>
  );
}

// El video que pidió el coach va primero, en naranja, solo mientras está pendiente.
function botonesDe({ sinCarga, abrirFicha, abrirRecord, abrirUltima, onNota, abrirVideo = null, re = null }) {
  return [
    ...(abrirVideo && re && re.video_pedido ? [{ Icono: VideoCamera, texto: 'Grabar video', corto: 'Video', onClick: abrirVideo, video: true }] : []),
    { Icono: Info, texto: 'Ficha', onClick: abrirFicha },
    // El récord va dentro del historial: un botón menos por ejercicio.
    ...(sinCarga ? [] : [{ Icono: ClockCounterClockwise, texto: 'Historial', onClick: abrirUltima }]),
    ...(onNota ? [{ Icono: ChatCircleText, texto: 'Nota al coach', corto: 'Nota', onClick: onNota, punto: sinLeerCoach(re), fijo: !!siempreCoach(re) }] : []),
  ];
}

// ── COMENTARIO DEL COACH (lote 25) ────────────────────────────────────────
// Dos jerarquías distintas, a propósito:
//   · «Para la próxima vez» (puntual) es un aviso: el circulito azul con el
//     número en la nubecita del ejercicio, hasta que lo lee.
//   · «Siempre presente» NO avisa: es una línea tranquila, fija en la tarjeta,
//     que se lee al hacer la serie. Sin circulito ni número.
// La nota de siempre de la rutina («De tu coach») pasa a ser ese «Siempre
// presente» cuando el coach no escribió uno.
export const sinLeerCoach = (re) => (lote25() && re && re.coach ? (re.coach.puntuales || []).filter(p => !p.leido_en).length : 0);
export const siempreCoach = (re) => (lote25() && re ? ((re.coach && re.coach.siempre && re.coach.siempre.texto) || re.notas || null) : null);
const AZUL_COACH = '#3C7BD6';
function PuntoCoach({ n }) {
  return (
    <span data-punto-coach={n} style={{
      position: 'absolute', top: -3, right: -3, minWidth: 16, height: 16, padding: '0 4px', boxSizing: 'border-box', borderRadius: 99,
      background: AZUL_COACH, color: '#fff', fontSize: 12, fontWeight: 800, lineHeight: '16px', textAlign: 'center', boxShadow: '0 0 0 2px #fff',
    }}>{n}</span>
  );
}
// «Siempre presente»: un pin azul fijo en el botón de la nota, para que se
// sepa que ahí hay un recordatorio de técnica aunque no haya nada nuevo. No
// es un aviso (sin número): el circulito de «Para la próxima vez» va encima.
function PinCoach() {
  return (
    <span data-pin-coach style={{
      position: 'absolute', top: -4, right: -4, width: 16, height: 16, borderRadius: 99, background: AZUL_COACH,
      display: 'grid', placeItems: 'center', boxShadow: '0 0 0 2px #fff',
    }}><PushPin size={9} weight="fill" color="#fff" /></span>
  );
}
// Si hay «Para la próxima vez» sin leer, arriba de la rutina sale UNA vez la
// línea «Tu coach te dejó N comentarios» que lleva al primero. Lo «Siempre
// presente» no cuenta: no es un aviso.
const CLAVE_AVISO_COACH = 'mt:avisoCoachVisto';
export function AvisoComentarios({ ejercicios, alVer }) {
  const conNuevos = [], vistos = new Set();
  ejercicios.forEach(re => {
    const id = re.ejercicio && re.ejercicio.id;
    if (!id || vistos.has(id)) return; vistos.add(id);
    if (sinLeerCoach(re) > 0) conNuevos.push(re);
  });
  const ids = conNuevos.flatMap(re => re.coach.puntuales.filter(p => !p.leido_en).map(p => p.id));
  const clave = ids.join(',');
  const [visible, setVisible] = useState(false);
  const [cerrado, setCerrado] = useState(false);
  useEffect(() => {
    if (!ids.length) return;
    let ya = [];
    try { ya = JSON.parse(localStorage.getItem(CLAVE_AVISO_COACH) || '[]'); } catch (e) {}
    if (!ids.some(i => !ya.includes(i))) return;
    setVisible(true);
    try { localStorage.setItem(CLAVE_AVISO_COACH, JSON.stringify([...new Set([...ya, ...ids])].slice(-200))); } catch (e) {}
  }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!visible || cerrado || !conNuevos.length) return null;
  const n = ids.length;
  return (
    <button data-aviso-coach={n} onClick={() => {
      setCerrado(true);
      const re = conNuevos[0];
      const el = document.querySelector(`[data-re-id="${re.id}"]`);
      if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      alVer(re);
    }} style={{
      width: '100%', display: 'flex', alignItems: 'center', gap: 11, padding: '11px 14px', margin: '4px 0 12px', borderRadius: 20,
      border: 'none', background: '#1D1D1F', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
    }}>
      <span style={{ width: 30, height: 30, borderRadius: 99, background: AZUL_COACH, display: 'grid', placeItems: 'center', flex: 'none' }}>
        <ChatCircleText size={16} weight="fill" color="#fff" />
      </span>
      <span style={{ flex: 1, fontSize: 14, fontWeight: 650, lineHeight: 1.3 }}>Tu coach te dejó {n === 1 ? 'un comentario' : `${n} comentarios`} en esta rutina</span>
      <span style={{ fontSize: 14, fontWeight: 800, color: AMARILLO, flex: 'none' }}>Ver</span>
    </button>
  );
}

export function SiempreCoach({ texto, estilo }) {
  return (
    <div data-siempre-coach style={{ marginTop: 9, padding: '8px 11px', borderRadius: 12, background: 'rgba(60,123,214,0.08)', display: 'flex', gap: 7, alignItems: 'flex-start', ...estilo }}>
      <PushPin size={14} weight="fill" color={AZUL_COACH} style={{ flex: 'none', marginTop: 2 }} />
      <span style={{ fontSize: 13, color: '#2F5FA8', lineHeight: 1.4 }}><b style={{ fontWeight: 700 }}>Tu coach:</b> {texto}</span>
    </div>
  );
}

const NADA_AUN = 'Todavía no has registrado este ejercicio. Lo que marques hoy será tu primera marca.';

// Vista compacta: lo que sigue va cerrado en una línea (foto chica, nombre y
// lo recetado). Tocarla lo abre.
function FilaCerrada({ e, texto, alAbrir, attr = {} }) {
  const thumb = miniatura(e);
  return (
    <button onClick={alAbrir} {...attr} style={{
      ...TARJETA, width: '100%', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
      display: 'flex', alignItems: 'center', gap: 11, padding: '9px 13px', marginBottom: 8,
    }}>
      <span style={{ width: 38, height: 30, borderRadius: 12, overflow: 'hidden', background: CREMA, flex: 'none', display: 'grid', placeItems: 'center', color: GRIS }}>
        {thumb ? <img src={thumb} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : <Barbell size={15} />}
      </span>
      <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 700, color: TEXT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nombresEj(e).grande}</span>
      <span style={{ fontSize: 12.5, color: GRIS, flex: 'none' }}>{texto}</span>
      <CaretDown size={15} color="#8E8E93" />
    </button>
  );
}

// ── UNO A LA VEZ ──────────────────────────────────────────────────────────
// La misma mecánica en calentamiento, fuerza y enfriamiento: abierto solo lo
// que toca; lo que falta, en una fila con su foto; lo hecho, en una línea.
// Tocar una fila la abre. Nada cambia de sitio ni de orden.
export const FONDO_ACTIVA = '#FBF1D2';
function FilaSiguiente({ e, texto, alAbrir, espera = null, attr = {} }) {
  const thumb = miniatura(e);
  return (
    <button onClick={alAbrir} {...attr} data-espera={espera ? '1' : undefined} style={{
      ...TARJETA, width: '100%', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
      display: 'flex', alignItems: 'center', gap: 12, padding: '9px 14px 9px 10px', marginBottom: 9, minHeight: 64,
      ...(espera ? { boxShadow: `inset 0 0 0 2px ${AMARILLO}` } : {}),
    }}>
      <span style={{ width: 62, height: 46, borderRadius: 14, overflow: 'hidden', background: CREMA, flex: 'none', display: 'grid', placeItems: 'center', color: GRIS }}>
        {thumb ? <img src={thumb} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : <Barbell size={18} />}
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontSize: 16, fontWeight: 750, color: TEXT, lineHeight: 1.2, letterSpacing: '-0.01em' }}>{nombresEj(e).grande}</span>
        <span style={{ display: 'block', fontSize: 14, color: GRIS, marginTop: 2 }}>{espera || texto}</span>
      </span>
      {espera ? <span style={{ fontSize: 15, fontWeight: 750, color: '#2F6CC4', flex: 'none' }}>Volver</span> : <CaretDown size={16} color="#6E6E73" />}
    </button>
  );
}
function FilaHecha({ texto, detalle = null, alAbrir, attr = {} }) {
  return (
    <button onClick={alAbrir} {...attr} className="rv2-entra" style={{
      ...TARJETA, background: 'rgba(255,255,255,0.55)', boxShadow: 'none', width: '100%', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
      display: 'flex', alignItems: 'center', gap: 12, padding: '9px 14px', marginBottom: 9, minHeight: 46,
    }}>
      <span style={{ width: 26, height: 26, borderRadius: 99, background: VERDE_HECHO, color: '#FFFFFF', display: 'grid', placeItems: 'center', flex: 'none' }}><Check size={14} weight="bold" /></span>
      <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 700, color: TEXT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{texto}</span>
      {detalle && <span style={{ fontSize: 14, color: GRIS, flex: 'none' }}>{detalle}</span>}
    </button>
  );
}

// «Hoy busca…»: qué intentar frente a la última vez. Si la última vez ya
// llegó arriba del rango en todas las series, lo que toca es subir el peso
// (la misma regla de la cápsula «Cuándo subir el peso»). Si no, nada: «una rep
// más que la última vez» salía en todos y no aportaba (dic 2026).
export function metaDeHoy(re) {
  if (!re || SIN_CARGA.has(re.ejercicio?.tipo) || segundosDeTiempo(re.reps)) return null;
  const series = (re.ultima_vez?.series || []).filter(x => x.reps != null);
  if (!series.length) return null;
  const nums = String(re.reps || '').match(/\d+/g);
  const tope = nums ? Number(nums[Math.min(1, nums.length - 1)]) : null;
  const llego = !!tope && series.length >= Math.max(1, Number(re.series) || 1) && series.every(x => Number(x.reps) >= tope);
  if (llego && !sinPeso(re.ejercicio) && series.some(x => Number(x.peso) > 0)) return { tipo: 'peso', texto: `subir un poco el peso: ya llegas a ${tope} reps` };
  return null;
}
const cajaHoja = { marginTop: 14, padding: '14px 15px', borderRadius: 20, background: '#F7F5F0' };

// TU RÉCORD: el peso más alto que ha levantado en este ejercicio (y con ese
// peso, sus mejores reps). En peso corporal, su mejor serie en reps.
export function HojaRecordV2({ re, abierto, alCerrar, unidad = 'kg' }) {
  if (!re) return null;
  const n = nombresEj(re.ejercicio);
  const u = re.ultima_vez;
  const r = u && u.record;
  const soloReps = sinPeso(re.ejercicio);
  const lado = porLado(re);
  return (
    <Hoja abierta={abierto} alCerrar={alCerrar} titulo={`Tu récord · ${n.grande}`} alto="60vh">
      {!r ? <div style={{ ...cajaHoja, fontSize: 14, color: TEXT_MUTED }}>{NADA_AUN}</div> : (
        <div style={{ ...cajaHoja, display: 'flex', gap: 12, alignItems: 'center' }}>
          <span style={{ width: 44, height: 44, borderRadius: 99, background: SECCION.entreno.tint, color: AZUL_TINTA, display: 'grid', placeItems: 'center', flex: 'none' }}>
            <Trophy size={22} weight="fill" />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12.5, color: TEXT_MUTED, fontWeight: 650 }}>
              {r.peso && !soloReps ? 'El peso más alto que has levantado' : 'Tu mejor serie'}
            </div>
            <div data-record style={{ fontSize: 26, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              {r.peso ? `${coma(convertir(r.peso, r.unidad || 'kg', unidad))} ${unidad}` : `${r.reps} reps${lado ? ' por lado' : ''}`}
            </div>
            <div style={{ fontSize: 13, color: TEXT_MUTED, marginTop: 2 }}>
              {r.peso ? `${r.reps} reps${lado ? ' por lado' : ''} · ` : ''}{fechaCorta(r.fecha)}
            </div>
          </div>
        </div>
      )}
      {u && u.veces > 1 && <div style={{ fontSize: 13, color: TEXT_LIGHT, marginTop: 10, textAlign: 'center' }}>Lo has hecho {u.veces} veces.</div>}
    </Hoja>
  );
}

// Lo más pesado de cada sesión, en la unidad de hoy (con sus reps), de la
// más vieja a la más nueva: los puntos de la gráfica de progreso.
export function pesosPorSesion(historial, unidad = 'kg') {
  return (historial || []).slice().reverse().map(h => {
    let mejor = null;
    (h.series || []).forEach(x => {
      const v = Number(x.peso);
      if (!(v > 0)) return;
      const enU = convertir(v, x.unidad || 'kg', unidad);
      if (!mejor || enU > mejor.peso) mejor = { peso: enU, reps: x.reps };
    });
    return mejor ? { fecha: h.fecha, ...mejor } : null;
  }).filter(Boolean);
}

// La gráfica de progreso de pesos: una línea con sus puntos, el último
// resaltado y el número de cada extremo. Sin librerías.
export function GraficaPesos({ puntos, unidad = 'kg', alto = 110 }) {
  if (!puntos || puntos.length < 2) return null;
  const W = 300, H = alto, pad = { l: 6, r: 6, t: 18, b: 18 };
  const vals = puntos.map(p => p.peso);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (max === min) { min = Math.max(0, min - 5); max = max + 5; }
  const x = (i) => pad.l + (i * (W - pad.l - pad.r)) / (puntos.length - 1);
  const y = (v) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b);
  const d = puntos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.peso).toFixed(1)}`).join(' ');
  const area = `${d} L${x(puntos.length - 1).toFixed(1)},${H - pad.b} L${x(0).toFixed(1)},${H - pad.b} Z`;
  const ult = puntos[puntos.length - 1], pri = puntos[0];
  return (
    <svg data-grafica-pesos viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img"
      aria-label={`Progreso de pesos: de ${coma(pri.peso)} a ${coma(ult.peso)} ${unidad}`}>
      <defs><linearGradient id="gpArea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={AZUL} stopOpacity="0.18" /><stop offset="1" stopColor={AZUL} stopOpacity="0" />
      </linearGradient></defs>
      <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke="#E5E5EA" strokeWidth="1" />
      <path d={area} fill="url(#gpArea)" />
      <path d={d} fill="none" stroke={AZUL} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      {puntos.map((p, i) => <circle key={p.fecha} cx={x(i)} cy={y(p.peso)} r={i === puntos.length - 1 ? 4.5 : 2.6} fill={i === puntos.length - 1 ? AZUL : '#FFFFFF'} stroke={AZUL} strokeWidth="1.8" />)}
      <text x={x(0)} y={y(pri.peso) - 7} fontSize="12" fill={GRIS} fontWeight="700" textAnchor="start">{coma(pri.peso)}</text>
      <text x={x(puntos.length - 1)} y={y(ult.peso) - 8} fontSize="12" fill={TEXT} fontWeight="800" textAnchor="end">{coma(ult.peso)} {unidad}</text>
      <text x={x(0)} y={H - 4} fontSize="12" fill={GRIS} textAnchor="start">{fechaCorta(pri.fecha)}</text>
      <text x={x(puntos.length - 1)} y={H - 4} fontSize="12" fill={GRIS} textAnchor="end">{fechaCorta(ult.fecha)}</text>
    </svg>
  );
}

// HISTORIAL: arriba la franja de marca con la foto y el nombre; abajo, en
// tarjetas grandes, el récord y cuánto ha subido, la última vez serie por
// serie, la gráfica de cómo han subido los pesos y (plegadas) las sesiones
// anteriores.
const tarjetaHoja = { padding: '12px 14px', borderRadius: 20, background: FONDO_TARJETA_HOJA, marginBottom: 10 };
const rotuloHoja = { fontSize: 12.5, color: '#636366', fontWeight: 600 };
export function HojaUltimaV2({ re, abierto, alCerrar, unidad = 'kg' }) {
  const [todas, setTodas] = useState(false);
  if (!re) return null;
  const n = nombresEj(re.ejercicio);
  const u = re.ultima_vez;
  const lado = porLado(re);
  const soloReps = sinPeso(re.ejercicio);
  const opciones = { unidad, soloReps };
  const antes = (u?.historial || []).slice(1);
  const puntos = soloReps ? [] : pesosPorSesion(u?.historial, unidad);
  const pri = puntos[0], ult = puntos[puntos.length - 1];
  const subio = puntos.length >= 2 ? Math.round((ult.peso - pri.peso) * 10) / 10 : null;
  const rec = u?.record;
  const series = (u?.series || []).filter(x => x.reps != null || x.peso);
  return (
    <Hoja abierta={abierto} alCerrar={alCerrar} titulo={`Historial · ${n.grande}`} alto="80vh"
      marca={{ etiqueta: 'Historial', nombre: n.grande, foto: miniatura(re.ejercicio) }}>
      {!u ? <div style={{ ...tarjetaHoja, fontSize: 14, color: TEXT_MUTED }}>{NADA_AUN}</div> : (<>
        {(rec || subio != null) && (
          <div style={{ display: 'flex', gap: 10 }}>
            {rec && (
              <div data-tu-record style={{ ...tarjetaHoja, flex: 1, minWidth: 0 }}>
                <div style={rotuloHoja}>Tu récord</div>
                <div data-record style={{ fontSize: 24, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                  {rec.peso ? `${coma(convertir(rec.peso, rec.unidad || 'kg', unidad))} ${unidad}` : `${rec.reps} reps${lado ? ' por lado' : ''}`}
                </div>
                <div style={{ fontSize: 12, color: TEXT_LIGHT }}>{rec.peso ? `${rec.reps} reps${lado ? ' por lado' : ''} · ` : ''}{fechaCorta(rec.fecha)}</div>
              </div>
            )}
            {subio != null && (
              <div data-subiste style={{ ...tarjetaHoja, flex: 1, minWidth: 0 }}>
                <div style={rotuloHoja}>Desde el {fechaCorta(pri.fecha)}</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: subio > 0 ? '#2A6A3A' : TEXT, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                  {subio > 0 ? '+' : ''}{coma(subio)} {unidad}
                </div>
                <div style={{ fontSize: 12, color: TEXT_LIGHT }}>{puntos.length} sesiones</div>
              </div>
            )}
          </div>
        )}
        <div data-ultima style={tarjetaHoja}>
          <div style={{ ...rotuloHoja, marginBottom: 4 }}>La última vez · {fechaCorta(u.fecha)}</div>
          {series.map((x, i) => {
            const reps = x.reps != null ? `${x.reps} reps${lado ? ' por lado' : ''}` : '';
            const peso = soloReps && !x.peso ? '' : x.peso ? `${coma(convertir(x.peso, x.unidad || 'kg', unidad))} ${unidad}` : 'sin peso';
            return (
              <div key={i} aria-label={lineasUltima([x], lado, opciones)[0]} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '5px 0', fontSize: 15, color: TEXT }}>
                <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: 99, background: '#FFFFFF', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700, color: '#636366', flex: 'none' }}>{x.serie}</span>
                <span aria-hidden="true" style={{ flex: 1 }}>{reps}</span>
                {peso && <b aria-hidden="true" style={{ fontWeight: 800 }}>{peso}</b>}
              </div>
            );
          })}
        </div>
        {puntos.length >= 2 && (
          <div data-progreso-pesos style={{ ...tarjetaHoja, paddingBottom: 10 }}>
            <div style={{ ...rotuloHoja, marginBottom: 6 }}>Progreso de pesos</div>
            <GraficaPesos puntos={puntos} unidad={unidad} />
          </div>
        )}
        {antes.length > 0 && (
          <button onClick={() => setTodas(v => !v)} style={{
            marginTop: 4, border: 'none', background: 'transparent', padding: '10px 0', cursor: 'pointer',
            fontFamily: 'inherit', fontSize: 13.5, fontWeight: 700, color: AZUL_TINTA,
          }}>{todas ? 'Ocultar las anteriores' : `Ver las ${antes.length} sesiones anteriores`}</button>
        )}
        {todas && antes.map(h => (
          <div key={h.fecha} style={{ ...tarjetaHoja, fontSize: 13.5, color: TEXT_MUTED, lineHeight: 1.55 }}>
            <div style={{ fontWeight: 700, color: TEXT }}>{fechaCorta(h.fecha)}</div>
            {lineasUltima(h.series, lado, opciones).map(l => <div key={l}>{l}</div>)}
          </div>
        ))}
      </>)}
    </Hoja>
  );
}

// Las cajitas de reps y peso se estiran; lo de la última vez va en una
// columna fija pegada al check (sin hueco en el medio).
const CAJA = { flex: '1 1 0', minWidth: 0 };
const ANCHO_ULTIMA = 84;
const hayUltima = (re) => !!(re?.ultima_vez?.series || []).length;
// Lo que hizo en ESTA serie la última vez, en gris: «10 × 20 kg». En la
// columna va sin la unidad («10 × 20»): la cabecera ya dice KG o LB, y con la
// unidad no cabía entero.
// Los números de ESA serie la última vez, en la unidad de hoy (para rellenar
// las cajitas con un toque). Rellenar no es marcar: el check sigue siendo suyo.
export function valoresSerieAnterior(re, n, unidad = 'kg') {
  const x = (re?.ultima_vez?.series || []).find(s => Number(s.serie) === Number(n));
  if (!x || (x.reps == null && !(Number(x.peso) > 0))) return null;
  return { reps: x.reps != null ? Number(x.reps) : null, peso: Number(x.peso) > 0 ? convertir(x.peso, x.unidad || 'kg', unidad) : null };
}
export function textoSerieAnterior(re, n, unidad = 'kg', soloReps = false, conUnidad = true) {
  const x = (re?.ultima_vez?.series || []).find(s => Number(s.serie) === Number(n));
  if (!x || (x.reps == null && !x.peso)) return null;
  const reps = x.reps != null ? String(x.reps) : '–';
  if (soloReps || !(Number(x.peso) > 0)) return `${reps} reps`;
  return `${reps} × ${coma(convertir(x.peso, x.unidad || 'kg', unidad))}${conUnidad ? ` ${unidad}` : ''}`;
}

// El peso que se guarda si marca sin escribirlo: el de ESA serie la última
// vez (o, si la última vez hizo menos series, el de la última que tuvo peso),
// en la unidad de hoy. Va en gris dentro de la cajita para que se vea antes
// de marcar. La primera vez que hace el ejercicio no hay: se guarda sin peso.
export function pesoAsumido(re, n, unidad = 'kg') {
  const v = valoresSerieAnterior(re, n, unidad);
  if (v && v.peso != null) return v.peso;
  const conPeso = (re?.ultima_vez?.series || []).filter(s => Number(s.peso) > 0);
  const x = conPeso[conPeso.length - 1];
  return x ? convertir(x.peso, x.unidad || 'kg', unidad) : null;
}

// Una sola vez: qué pasa si no escribe el peso. Sale en el primer ejercicio
// que tiene peso de la última vez y, con «Entendido», no vuelve.
const CLAVE_AVISO_PESO = 'mt:avisoPesoIgual';
let duenoAvisoPeso = null;
function AvisoPesoIgual({ id }) {
  const [ver, setVer] = useState(() => {
    try { if (localStorage.getItem(CLAVE_AVISO_PESO)) return false; } catch (e) { return false; }
    if (!duenoAvisoPeso) duenoAvisoPeso = id;
    return duenoAvisoPeso === id;
  });
  useEffect(() => () => { if (duenoAvisoPeso === id) duenoAvisoPeso = null; }, [id]);
  if (!ver) return null;
  const cerrar = () => { try { localStorage.setItem(CLAVE_AVISO_PESO, '1'); } catch (e) { /* nada */ } setVer(false); };
  return (
    <div data-aviso-peso style={{ display: 'flex', gap: 10, alignItems: 'flex-start', margin: '2px 0 8px', padding: '10px 12px', borderRadius: 12, background: '#F4F3EF', fontSize: 13, lineHeight: 1.35, color: '#3A3A3C' }}>
      <span aria-hidden="true" style={{ flex: 'none', width: 20, height: 20, borderRadius: 99, background: GRAFITO, color: AMARILLO, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 800 }}>i</span>
      <span style={{ flex: 1, minWidth: 0 }}>Si no escribes el peso, se guarda <b>el de la última vez</b> (en gris). Escribe otro solo si cambiaste.</span>
      <button type="button" data-aviso-peso-entendido onClick={cerrar} style={{ flex: 'none', border: 'none', background: 'none', padding: '4px 0 4px 6px', margin: '-4px 0', fontFamily: 'inherit', fontSize: 13, fontWeight: 800, color: '#2F6CC4', cursor: 'pointer' }}>Entendido</button>
    </div>
  );
}

// Movilidad, estiramiento y cardio: la misma cabecera que fuerza, con «Meta»
// (lo que le toca), porque ahí no se escribe nada.
function CabeceraMeta() {
  return (
    <div data-cab-meta style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 9, marginBottom: 1, fontSize: 12, fontWeight: 700, color: GRIS, letterSpacing: '.04em' }}>
      <div style={{ width: 22, flex: 'none' }} />
      <div style={{ flex: 1 }}>Meta</div>
    </div>
  );
}

function CabeceraCajitas({ lado, unidad, onUnidad, soloReps = false, ultima = null, grande = false }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8, marginTop: 9, marginBottom: 1,
      fontSize: 12, fontWeight: 700, color: GRIS, letterSpacing: '.04em',
    }}>
      <div style={{ width: 22, flex: 'none' }} />
      <div style={{ ...CAJA, textAlign: 'center', whiteSpace: 'nowrap' }}>{lado ? 'Reps/lado' : 'Reps'}</div>
      {!soloReps && <>
      <div style={{ ...CAJA, textAlign: 'center' }}>
        <button onClick={onUnidad} aria-label={`Cambiar a ${unidad === 'kg' ? 'libras' : 'kilos'}`} style={{
          // Con borde gris y sin relleno (como los círculos de marcar): se ve
          // que se toca y no se confunde con las cajitas grises de reps y peso.
          border: '1.5px solid #D1D1D6', background: 'transparent', borderRadius: 999, padding: '2px 9px',
          fontSize: 12, fontWeight: 700, color: GRIS, letterSpacing: '.04em', cursor: 'pointer', fontFamily: 'inherit',
        }}>{unidad} ⇄</button>
      </div>
      </>}
      {ultima && (ultima.series || []).length > 0 && (
        <div data-cab-ultima style={{ width: ANCHO_ULTIMA, flex: 'none', textAlign: 'right', whiteSpace: 'nowrap', overflow: 'hidden', color: '#68686D', lineHeight: 1.2 }}>
          Última<br />{fechaCorta(ultima.fecha)}
        </div>
      )}
      <div style={{ width: grande ? 48 : 30, flex: 'none' }} />
    </div>
  );
}

export function EjercicioV2({ re, marcadas, onMarcar, onDesmarcar, unidad = 'kg', onUnidad, onNota, ahora = false, compacta = false, cerrado = false, alAbrir, ligera = false, uno = false, espera = false, alOcupada = null }) {
  const prueba = enPrueba();
  const e = re.ejercicio;
  const n = nombresEj(e);
  const [ficha, setFicha] = useState(false);
  const [record, setRecord] = useState(false);
  const [verUltima, setVerUltima] = useState(false);
  const [video, setVideo] = useState(false);
  const series = Array.from({ length: Math.max(1, re.series || 1) }, (_, i) => i + 1);
  const sinCarga = SIN_CARGA.has(e?.tipo);
  const soloReps = !sinCarga && sinPeso(e);
  const lado = porLado(re);
  const completo = series.every(s => marcadas[`${re.id}:${s}`]);

  // Terminado → se pliega solo (suave, usePliegue). Se vuelve a abrir con un toque.
  const { plegado, setPlegado, abiertaRef, plegadaRef } = usePliegue(completo);

  if (plegado) {
    return (
      // Hecho = otro color: la tarjeta plegada se tiñe del amarillo suave de
      // la marca, para ver de un vistazo qué ya está.
      // Tocarlo lo vuelve a abrir (en la compacta, además, queda como el abierto).
      <div ref={plegadaRef} data-pliegue style={{ marginBottom: 10 }}>
      <button data-plegado data-re-plegado={re.id} onClick={() => { setPlegado(false); if (compacta && alAbrir) alAbrir(); }} style={{
        ...TARJETA, background: HECHO_FONDO, boxShadow: 'none',
        width: '100%', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
        display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', marginBottom: 0,
      }}>
        <span style={{ width: 26, height: 26, borderRadius: 99, background: VERDE_HECHO, color: '#FFFFFF', display: 'grid', placeItems: 'center', flex: 'none' }}>
          <Check size={14} weight="bold" />
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 15, fontWeight: 700, color: TEXT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.grande}</span>
          <span style={{ display: 'block', fontSize: 13, color: HECHO_TINTA, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {`${series.length} serie${series.length === 1 ? ' hecha' : 's hechas'} · toca para abrir`}
          </span>
        </span>
        <span style={{ fontSize: 12.5, color: GRIS, flex: 'none' }}>{`${series.length}/${series.length}`}</span>
        <CaretDown size={15} color="#8E8E93" />
      </button>
      </div>
    );
  }

  const botones = botonesDe({
    sinCarga, onNota, re, abrirFicha: () => setFicha(true), abrirRecord: () => setRecord(true), abrirUltima: () => setVerUltima(true), abrirVideo: () => setVideo(true),
  });
  const siempre = siempreCoach(re);
  const recetado = `${re.series > 1 ? `${re.series} × ` : ''}${textoReps(re)}`;

  // Vista compacta: si no es el que toca, cerrado en una línea.
  if (compacta && cerrado) {
    return <FilaCerrada e={e} texto={recetado} alAbrir={alAbrir} attr={{ 'data-cerrado': '1', 'data-ejercicio-cerrado': e?.alias || e?.nombre, 'data-re-id': re.id }} />;
  }

  const hechasN = series.filter(s => marcadas[`${re.id}:${s}`]).length;
  if (uno && cerrado && !completo) {
    const van = hechasN ? `van ${hechasN} de ${series.length}` : null;
    return <FilaSiguiente e={e} texto={van ? `${recetado}, ${van}` : recetado} espera={espera ? `Te espera, van ${hechasN} de ${series.length}` : null} alAbrir={alAbrir}
      attr={{ 'data-cerrado': '1', 'data-ejercicio-cerrado': e?.alias || e?.nombre, 'data-re-id': re.id }} />;
  }
  const activaN = uno ? series.find(s => !marcadas[`${re.id}:${s}`]) || null : null;
  const hoyBusca = uno && !completo ? metaDeHoy(re) : null;

  return (
    <div ref={abiertaRef} data-uno={uno ? '1' : undefined} data-ejercicio={e?.alias || e?.nombre} data-re-id={re.id} data-ahora={ahora ? '1' : undefined} data-compacta={compacta ? '1' : undefined} data-ligera={ligera && !compacta ? '1' : undefined} style={{ ...TARJETA, padding: compacta ? '10px 12px 8px' : '11px 13px 9px', scrollMarginTop: 96 }}>
      <style>{CSS_RUTINA}</style>
      {compacta ? (
        // Compacta: foto chica, el nombre en inglés, lo recetado en una línea
        // y Ficha · Historial · Nota como íconos al lado.
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {/* Abierto = el que se está haciendo: el video corre en bucle, como en la completa. */}
          <Miniatura e={e} alTocar={() => setFicha(true)} ancho={50} alto={40} enVivo={prueba && !ficha} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div role="button" data-nombre-video="1" onClick={() => setFicha(true)} style={{ fontSize: 16, fontWeight: 800, color: TEXT, lineHeight: 1.18, letterSpacing: '-0.02em', cursor: 'pointer' }}>{n.grande}</div>
            <div style={{ fontSize: 12.5, color: GRIS, marginTop: 2 }}>
              {recetado}{re.peso_objetivo ? ` · ${re.peso_objetivo}` : ''}{re.rir != null ? ` · RIR ${re.rir}` : ''} · {textoDescansoCorto(re.descanso_seg).toLowerCase()}
            </div>
          </div>
          {completo && (
            <button data-plegar onClick={() => setPlegado(true)} aria-label="Plegar ejercicio" style={{
              flex: 'none', width: 34, height: 34, borderRadius: 99, border: 'none', cursor: 'pointer',
              background: CAMPO, color: GRAFITO, display: 'grid', placeItems: 'center',
            }}><CaretUp size={16} weight="bold" /></button>
          )}
          <Botones soloIconos items={botones} />
        </div>
      ) : (<>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        {/* El video al centro del bloque de texto (de «Ahora» a lo recetado). */}
        <div style={{ alignSelf: 'center', flex: 'none', display: 'flex' }}>
          <Miniatura e={e} alTocar={() => setFicha(true)} {...(uno ? { ancho: 92, alto: 70 } : {})} enVivo={prueba && (uno || ahora) && !completo && !ficha} />
        </div>
        {/* Terminado y abierto: la flechita para volver a plegarlo. */}
        {completo && (
          <button data-plegar onClick={() => setPlegado(true)} aria-label="Plegar ejercicio" style={{
            order: 3, flex: 'none', width: 32, height: 32, borderRadius: 99, border: 'none', cursor: 'pointer',
            background: CAMPO, color: GRAFITO, display: 'grid', placeItems: 'center',
          }}><CaretUp size={16} weight="bold" /></button>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          {ahora && !uno && <span data-ahora-etiqueta style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 800, letterSpacing: '0.01em', color: '#8A6A12', marginBottom: 4 }}><span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 99, background: AMARILLO, flex: 'none' }} />Ahora</span>}
          {/* Vista en prueba: Ficha · Historial · Nota arriba a la derecha, a la
              altura del nombre; el texto les da la vuelta (si el nombre no
              cabe, sigue en la línea de abajo) y nada queda detrás. */}
          {ligera && prueba && <div data-botones-arriba style={{ float: 'right', margin: '-2px -4px 4px 8px' }}><Botones soloIconos chicos items={botones} /></div>}
          <Nombres e={e} alTocar={() => setFicha(true)} />
          {/* Más liviana (a prueba): lo recetado y Ficha · Historial · Nota
              en UNA fila bajo el nombre, los botones solo con su ícono. */}
          {ligera && (
            <div data-recetado-ligero style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
              <span style={{ flex: 1, minWidth: 0, fontSize: 13, color: '#3A3A3C', fontWeight: 600, lineHeight: 1.3 }}>
                {recetado}{re.peso_objetivo ? ` · ${re.peso_objetivo}` : ''}{re.rir != null ? ` · RIR ${re.rir}` : ''} · {textoDescansoCorto(re.descanso_seg).toLowerCase()}
              </span>
              {!prueba && <Botones soloIconos items={botones} />}
            </div>
          )}
        </div>
      </div>
      {/* Vista en prueba: una línea suave separa lo que es el ejercicio de
          donde se llenan las series. */}
      {ligera && prueba && <div data-separador-series style={{ height: 1, background: 'rgba(60,60,67,0.09)', margin: '10px 0 2px' }} />}
      {!ligera && (<>
      {/* Lo recetado, en una línea con sus íconos. */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', marginTop: 7, fontSize: 13.5, color: '#3A3A3C', fontWeight: 600 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <ListBullets size={15} />
          {re.series > 1 ? `${re.series} series × ` : ''}{textoReps(re)}
          {re.peso_objetivo ? ` · ${re.peso_objetivo}` : ''}
          {re.rir != null ? ` · RIR ${re.rir}` : ''}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Timer size={15} /> {textoDescansoCorto(re.descanso_seg)}
        </span>
      </div>

      <Botones items={botones} />
      </>)}
      </>)}
      {/* Compacta: la misma línea suave entre el ejercicio y las series. */}
      {compacta && prueba && <div data-separador-series style={{ height: 1, background: 'rgba(60,60,67,0.09)', margin: '10px 0 2px' }} />}

      {/* Visual nueva: el recordatorio fijo NO va en la tarjeta (distrae al
          entrenar): queda el pin en «Nota» y se lee al abrirla. */}
      {lote25() ? null : re.notas && (
        <div style={{ marginTop: 9, padding: '8px 11px', borderRadius: 12, background: '#FFF6E0', fontSize: 12.5, color: '#6B4E05', lineHeight: 1.45 }}>
          <b>De tu coach:</b> {re.notas}
        </div>
      )}

      {hoyBusca && <div data-hoy-busca={hoyBusca.tipo} style={{ fontSize: 14.5, color: TEXT, lineHeight: 1.35, marginTop: 10 }}><b style={{ fontWeight: 750 }}>Hoy busca</b> {hoyBusca.texto}</div>}
      {sinCarga || (uno && soloReps) ? (uno ? <div style={{ height: 8 }} /> : <CabeceraMeta />) : <CabeceraCajitas grande={uno} lado={lado} unidad={unidad} onUnidad={onUnidad} soloReps={soloReps} ultima={re.ultima_vez} />}
      {!sinCarga && !soloReps && pesoAsumido(re, 1, unidad) != null && <AvisoPesoIgual id={re.id} />}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {series.map(s => (
          <SerieFilaV2 key={s} n={s} re={re} unidad={unidad} sinCarga={sinCarga} soloReps={soloReps}
            marcada={marcadas[`${re.id}:${s}`]}
            // El descanso arranca tras CADA serie (también la última, antes del
            // siguiente ejercicio, y aunque se marquen en otro orden): antes
            // solo salía entre series y parecía que a veces fallaba.
            descansoSeg={re.descanso_seg} grande={uno} activa={s === activaN} sinNumero={uno && sinCarga && series.length === 1}
            onMarcar={onMarcar} onDesmarcar={onDesmarcar} />
        ))}
      </div>
      {/* La máquina ocupada no cambia el ejercicio: cambia el orden. */}
      {uno && alOcupada && hechasN === 0 && (!soloReps || OCUPABLE.test(`${(e?.equipo || []).join(' ')} ${e?.nombre || ''} ${e?.alias || ''}`)) && (
        <button data-ocupada onClick={alOcupada} style={{ display: 'block', margin: '4px auto -2px', minHeight: 44, padding: '0 16px', border: 'none', background: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 14.5, fontWeight: 700, color: '#2F6CC4' }}>¿Está ocupada?</button>
      )}

      <EntrenoFicha item={re} abierto={ficha} alCerrar={() => setFicha(false)} />
      {video && <HojaVideo re={re} alCerrar={() => setVideo(false)} />}
      <HojaRecordV2 re={re} unidad={unidad} abierto={record} alCerrar={() => setRecord(false)} />
      <HojaUltimaV2 re={re} unidad={unidad} abierto={verUltima} alCerrar={() => setVerUltima(false)} />
    </div>
  );
}

// ── Un circuito, en UNA tarjeta ───────────────────────────────────────────
// Todas las vueltas juntas, y cada vez que aparece un ejercicio va con su
// foto y su nombre: la gente se guía por la imagen, no solo por el nombre.
// Tras cada estación, el descanso que toca (o «Sin descanso»).
export function CircuitoV2({ tramo, marcadas, onMarcar, onDesmarcar, unidadDe, onUnidad, onNota, compacta = false, cerrado = false, alAbrir, ligera = false, ahora = null, uno = false }) {
  const prueba = enPrueba();
  const b = tramo.bloque || {};
  const vueltas = tramo.vueltas;
  const tipo = { superserie: 'Superserie', circuito: 'Circuito', emom: 'EMOM', amrap: 'AMRAP' }[b.tipo] || 'Circuito';
  const [ficha, setFicha] = useState(null);
  const [record, setRecord] = useState(null);
  const [verUltima, setVerUltima] = useState(null);
  const [video, setVideo] = useState(null);
  const hechas = vueltas.reduce((t, v, vi) => t + v.filter(re => marcadas[`${re.id}:${vi + 1}`]).length, 0);
  const total = vueltas.reduce((t, v) => t + v.length, 0);
  const completo = total > 0 && hechas === total;

  // Igual que un ejercicio suelto: terminado → se pliega solo (suave), con el
  // color de «hecho», y se vuelve a abrir con un toque.
  const { plegado, setPlegado, abiertaRef, plegadaRef } = usePliegue(completo);

  if (plegado) {
    const nombres = (vueltas[0] || []).map(re => nombresEj(re.ejercicio).grande).join(' · ');
    return (
      <div ref={plegadaRef} data-pliegue style={{ marginBottom: 10 }}>
      <button data-plegado data-circuito-plegado onClick={() => { setPlegado(false); if (compacta && alAbrir) alAbrir(); }} style={{
        ...TARJETA, background: HECHO_FONDO, boxShadow: 'none',
        width: '100%', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
        display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', marginBottom: 0,
      }}>
        <span style={{ width: 26, height: 26, borderRadius: 99, background: VERDE_HECHO, color: '#FFFFFF', display: 'grid', placeItems: 'center', flex: 'none' }}>
          <Check size={14} weight="bold" />
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 15, fontWeight: 700, color: TEXT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {`${tipo} · ${vueltas.length} ${vueltas.length === 1 ? 'vuelta hecha' : 'vueltas hechas'} · toca para abrir`}
          </span>
          <span style={{ display: 'block', fontSize: 13, color: HECHO_TINTA, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nombres}</span>
        </span>
        <span style={{ fontSize: 12.5, color: GRIS, flex: 'none' }}>{`${hechas}/${total}`}</span>
        <CaretDown size={15} color="#8E8E93" />
      </button>
      </div>
    );
  }

  if (uno) {
    return (
      <CircuitoUno {...{ tramo, b, tipo, vueltas, marcadas, onMarcar, onDesmarcar, unidadDe, onUnidad, onNota, cerrado: cerrado && !completo, alAbrir, ahora, completo, hechas, total, abiertaRef }}
        alPlegar={() => setPlegado(true)} />
    );
  }

  if (compacta && cerrado) {
    const nombres = (vueltas[0] || []).map(re => nombresEj(re.ejercicio).grande).join(' · ');
    return (
      <button data-cerrado="1" data-circuito-cerrado onClick={alAbrir} style={{
        ...TARJETA, width: '100%', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
        display: 'flex', alignItems: 'center', gap: 11, padding: '9px 13px', marginBottom: 8,
      }}>
        <span style={{ width: 30, height: 30, borderRadius: 99, background: SECCION.entreno.tint, color: AZUL_TINTA, display: 'grid', placeItems: 'center', flex: 'none' }}>
          <ArrowsClockwise size={15} weight="bold" />
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 15, fontWeight: 700, color: TEXT }}>{tipo} · {vueltas.length} vueltas</span>
          <span style={{ display: 'block', fontSize: 12.5, color: GRIS, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nombres}</span>
        </span>
        <CaretDown size={15} color="#8E8E93" />
      </button>
    );
  }

  return (
    <div ref={abiertaRef} data-circuito data-re-id={tramo.clave} style={{ ...TARJETA, padding: '14px 12px 10px', scrollMarginTop: 96 }}>
      <style>{CSS_RUTINA}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 30, height: 30, borderRadius: 99, background: SECCION.entreno.tint, color: AZUL_TINTA, display: 'grid', placeItems: 'center', flex: 'none' }}>
          <ArrowsClockwise size={16} weight="bold" />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 16, fontWeight: 750, color: TEXT }}>{tipo} · {vueltas.length} vueltas</div>
          <div style={{ fontSize: 12.5, color: TEXT_MUTED }}>
            {Number(b.descanso_entre_seg) > 0 ? `${b.descanso_entre_seg} s entre ejercicios` : 'Sin descanso entre ejercicios'}
            {' · '}{Number(b.descanso_seg) > 0 ? `${b.descanso_seg} s al terminar cada vuelta` : 'sin descanso entre vueltas'}
          </div>
        </div>
        <div style={{ fontSize: 13, color: TEXT_MUTED, fontVariantNumeric: 'tabular-nums' }}>{hechas}/{total}</div>
        {completo && (
          <button data-plegar onClick={() => setPlegado(true)} aria-label="Plegar circuito" style={{
            flex: 'none', width: 32, height: 32, borderRadius: 99, border: 'none', cursor: 'pointer',
            background: CAMPO, color: GRAFITO, display: 'grid', placeItems: 'center',
          }}><CaretUp size={16} weight="bold" /></button>
        )}
      </div>

      {vueltas.map((vuelta, vi) => (
        <div key={vi} style={{ marginTop: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 2px 8px', fontSize: 12, fontWeight: 750, color: AZUL_TINTA }}>
            Vuelta {vi + 1} de {vueltas.length}
            <div style={{ flex: 1, height: 1, background: BORDER }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {vuelta.map((re, k) => {
              const e = re.ejercicio;
              const sinCarga = SIN_CARGA.has(e?.tipo);
              const soloReps = !sinCarga && sinPeso(e);
              const lado = porLado(re);
              const desc = descansoEnCircuito(b, k, vuelta.length, vi, vueltas.length);
              const unidad = unidadDe(re);
              return (
                // Cada ejercicio del circuito sobre blanco, con un filo suave:
                // sobre crema, los botones y las casillas (grises) se
                // confundían con el fondo y se veían más claros que en Fuerza.
                <div key={re.id} data-ejercicio-circuito style={{ borderRadius: 20, background: '#FFFFFF', boxShadow: 'inset 0 0 0 1px #ECEAE4', padding: '10px 10px 9px' }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <Miniatura e={e} ancho={54} alto={42} alTocar={() => setFicha(re)} enVivo={prueba && ahora === `${re.id}:${vi + 1}` && !ficha} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {prueba && ahora === `${re.id}:${vi + 1}` && <span data-ahora-circuito style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 800, letterSpacing: '0.01em', color: '#8A6A12', marginBottom: 4 }}><span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 99, background: AMARILLO, flex: 'none' }} />Ahora</span>}
                      {/* Vista en prueba: los íconos arriba a la derecha, como en Fuerza. */}
                      {vi === 0 && ligera && prueba && <div data-botones-arriba style={{ float: 'right', margin: '-2px -2px 4px 8px' }}><Botones soloIconos chicos items={botonesDe({
                        sinCarga, onNota: onNota ? () => onNota(re) : null, re,
                        abrirFicha: () => setFicha(re), abrirRecord: () => setRecord(re), abrirUltima: () => setVerUltima(re), abrirVideo: () => setVideo(re),
                      })} /></div>}
                      <Nombres e={e} tam={15} alTocar={() => setFicha(re)} />
                      <div style={{ fontSize: 13, color: '#3A3A3C', fontWeight: 600, marginTop: 3 }}>{textoReps(re)}</div>
                    </div>
                  </div>
                  {vi === 0 && !(ligera && prueba) && (
                    <Botones chico soloIconos={compacta || ligera} items={botonesDe({
                      sinCarga, onNota: onNota ? () => onNota(re) : null, re,
                      abrirFicha: () => setFicha(re), abrirRecord: () => setRecord(re), abrirUltima: () => setVerUltima(re), abrirVideo: () => setVideo(re),
                    })} />
                  )}
                  {sinCarga ? <CabeceraMeta /> : <CabeceraCajitas lado={lado} unidad={unidad} onUnidad={() => onUnidad(re)} soloReps={soloReps} ultima={re.ultima_vez} />}
                  <div>
                    <SerieFilaV2 n={vi + 1} re={re} unidad={unidad} sinCarga={sinCarga} soloReps={soloReps} etiqueta={vi + 1}
                      marcada={marcadas[`${re.id}:${vi + 1}`]} descansoSeg={desc}
                      onMarcar={onMarcar} onDesmarcar={onDesmarcar} />
                  </div>
                  <div style={{ fontSize: 12, color: TEXT_MUTED, marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Timer size={13} /> {k === vuelta.length - 1 && vi === vueltas.length - 1 ? 'Fin del circuito' : textoDescanso(desc)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      <EntrenoFicha item={ficha} abierto={!!ficha} alCerrar={() => setFicha(null)} />
      {video && <HojaVideo re={video} alCerrar={() => setVideo(null)} />}
      <HojaRecordV2 re={record} unidad={record ? unidadDe(record) : 'kg'} abierto={!!record} alCerrar={() => setRecord(null)} />
      <HojaUltimaV2 re={verUltima} unidad={verUltima ? unidadDe(verUltima) : 'kg'} abierto={!!verUltima} alCerrar={() => setVerUltima(null)} />
    </div>
  );
}

// El circuito con la misma mecánica: la vuelta que va, abierta, y en ella un
// solo ejercicio abierto. Las otras vueltas, en una línea que se abre al tocar.
function CircuitoUno({ tramo, b, tipo, vueltas, marcadas, onMarcar, onDesmarcar, unidadDe, onUnidad, onNota, cerrado, alAbrir, ahora, completo, hechas, total, abiertaRef, alPlegar }) {
  const [ficha, setFicha] = useState(null);
  const [verUltima, setVerUltima] = useState(null);
  const [video, setVideo] = useState(null);
  const [elegida, setElegida] = useState(null);   // la estación que abrió a mano
  const [vueltaAbierta, setVueltaAbierta] = useState(null);
  const lista = (vi) => vueltas[vi].every(re => marcadas[`${re.id}:${vi + 1}`]);
  const claves = vueltas.flatMap((v, vi) => v.map(re => `${re.id}:${vi + 1}`));
  const toca = claves.includes(ahora) ? ahora : claves.find(k => !marcadas[k]) || null;
  // Lo abierto a mano manda hasta que se marca (o se desmarca): luego, lo que toca.
  useEffect(() => { setElegida(null); setVueltaAbierta(null); }, [hechas]);
  const actual = elegida || toca;
  const viActual = vueltaAbierta != null ? vueltaAbierta : Math.max(0, vueltas.findIndex((v, vi) => v.some(re => `${re.id}:${vi + 1}` === toca)));
  const n = (vueltas[0] || []).length;
  if (cerrado) {
    const e0 = vueltas[0][0].ejercicio;
    return <FilaSiguiente e={e0} texto={`${n} ejercicios, ${vueltas.length} vueltas${hechas ? `, van ${hechas} de ${total}` : ''}`} alAbrir={alAbrir}
      attr={{ 'data-cerrado': '1', 'data-circuito-cerrado': '1', 'data-re-id': tramo.clave, 'aria-label': `Abrir ${tipo.toLowerCase()}` }} />;
  }
  const entre = Number(b.descanso_entre_seg) > 0 ? `${b.descanso_entre_seg} s entre ejercicios` : 'Uno tras otro';
  const alFinal = Number(b.descanso_seg) > 0 ? `${b.descanso_seg} s al terminar la vuelta` : null;
  return (
    <div ref={abiertaRef} data-circuito data-uno="1" data-re-id={tramo.clave} style={{ scrollMarginTop: 96, marginBottom: 10 }}>
      <style>{CSS_RUTINA}</style>
      <div data-vuelta-actual={viActual + 1} style={{ display: 'flex', alignItems: 'baseline', gap: 10, margin: '0 4px 9px' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <span style={{ fontSize: 16, fontWeight: 750, color: TEXT }}>{tipo}, vuelta {viActual + 1} de {vueltas.length}</span>
          <span style={{ display: 'block', fontSize: 14, color: GRIS, marginTop: 1 }}>{entre}{alFinal ? `, ${alFinal}` : ''}</span>
        </div>
        {completo && <button data-plegar onClick={alPlegar} aria-label="Plegar circuito" style={{ flex: 'none', width: 44, height: 44, borderRadius: 99, border: 'none', cursor: 'pointer', background: CAMPO, color: GRAFITO, display: 'grid', placeItems: 'center' }}><CaretUp size={16} weight="bold" /></button>}
      </div>
      {vueltas.map((vuelta, vi) => {
        if (vi !== viActual) {
          const l = lista(vi), abrir = () => { setVueltaAbierta(vi); setElegida(null); };
          return l
            ? <FilaHecha key={vi} texto={`Vuelta ${vi + 1} hecha`} detalle={`${vuelta.length}/${vuelta.length}`} alAbrir={abrir} attr={{ 'data-vuelta': vi + 1, 'data-vuelta-hecha': '1' }} />
            : <button key={vi} data-vuelta={vi + 1} onClick={abrir} style={{ width: '100%', minHeight: 44, border: 'none', background: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 14.5, fontWeight: 600, color: GRIS, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>Vuelta {vi + 1} de {vueltas.length} <CaretDown size={14} /></button>;
        }
        return (
          <div key={vi} data-vuelta={vi + 1} data-vuelta-abierta="1">
            {vuelta.map((re, k) => {
              const clave = `${re.id}:${vi + 1}`, e = re.ejercicio, hecha = !!marcadas[clave];
              const sinCarga = SIN_CARGA.has(e?.tipo), soloReps = !sinCarga && sinPeso(e);
              const unidad = unidadDe(re), desc = descansoEnCircuito(b, k, vuelta.length, vi, vueltas.length);
              if (clave !== actual) {
                return hecha
                  ? <FilaHecha key={re.id} texto={nombresEj(e).grande} alAbrir={() => setElegida(clave)} attr={{ 'data-estacion-hecha': clave }} />
                  : <FilaSiguiente key={re.id} e={e} texto={textoReps(re)} alAbrir={() => setElegida(clave)} attr={{ 'data-estacion-cerrada': clave }} />;
              }
              const hoyBusca = hecha ? null : metaDeHoy(re);
              return (
                <div key={re.id} data-ejercicio-circuito data-estacion={clave} className="rv2-entra" style={{ ...TARJETA, padding: '11px 13px 12px', marginBottom: 9 }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <Miniatura e={e} ancho={92} alto={70} alTocar={() => setFicha(re)} enVivo={!hecha && !ficha} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div data-botones-arriba style={{ float: 'right', margin: '-2px -4px 4px 8px' }}><Botones soloIconos chicos items={botonesDe({
                        sinCarga, onNota: onNota ? () => onNota(re) : null, re,
                        abrirFicha: () => setFicha(re), abrirRecord: () => setVerUltima(re), abrirUltima: () => setVerUltima(re), abrirVideo: () => setVideo(re),
                      })} /></div>
                      <Nombres e={e} alTocar={() => setFicha(re)} />
                      {!sinCarga && <div style={{ fontSize: 13, color: '#3A3A3C', fontWeight: 600, marginTop: 6 }}>{textoReps(re)}{re.rir != null ? ` · RIR ${re.rir}` : ''}</div>}
                    </div>
                  </div>
                  {hoyBusca && <div data-hoy-busca={hoyBusca.tipo} style={{ fontSize: 14.5, color: TEXT, lineHeight: 1.35, marginTop: 10 }}><b style={{ fontWeight: 750 }}>Hoy busca</b> {hoyBusca.texto}</div>}
                  {sinCarga || soloReps ? <div style={{ height: 8 }} /> : <CabeceraCajitas grande lado={porLado(re)} unidad={unidad} onUnidad={() => onUnidad(re)} soloReps={soloReps} ultima={re.ultima_vez} />}
                  <SerieFilaV2 key={clave} n={vi + 1} re={re} unidad={unidad} sinCarga={sinCarga} soloReps={soloReps} grande activa={!hecha} sinNumero={sinCarga}
                    marcada={marcadas[clave]} descansoSeg={desc} onMarcar={onMarcar} onDesmarcar={onDesmarcar} />
                </div>
              );
            })}
          </div>
        );
      })}
      <EntrenoFicha item={ficha} abierto={!!ficha} alCerrar={() => setFicha(null)} />
      {video && <HojaVideo re={video} alCerrar={() => setVideo(null)} />}
      <HojaUltimaV2 re={verUltima} unidad={verUltima ? unidadDe(verUltima) : 'kg'} abierto={!!verUltima} alCerrar={() => setVerUltima(null)} />
    </div>
  );
}

// Con el cuerpo en el piso no hay nada que esté ocupado; una barra o un banco, sí.
const OCUPABLE = /barra|dominada|banco|caj[oó]n|anilla|paralela|m[aá]quina|\b(pull|chin)[- ]?ups?\b|\bdips?\b|\bbench\b|\bbox\b|\bstep\b|\btrx\b|\brings?\b|\bbar\b/i;

function SerieFilaV2({ n, re, marcada, descansoSeg, unidad, onMarcar, onDesmarcar, sinCarga, soloReps = false, grande = false, activa = false, sinNumero = false }) {
  const cuenta = useContext(CuentaEjercicio);
  // Lo tecleado sin marcar vuelve si la página se recargó a mitad del entreno.
  const idSerie = `${re.id}:${n}`;
  const tecleado = marcada ? null : leerTecleado(idSerie);
  const [reps, setReps] = useState(marcada?.reps != null ? String(marcada.reps) : (tecleado?.reps || ''));
  const [peso, setPeso] = useState(marcada?.peso != null ? String(marcada.peso).replace('.', ',') : (tecleado?.peso || ''));
  useEffect(() => { if (!marcada) guardarTecleado(idSerie, { reps, peso }); }, [reps, peso]);  // eslint-disable-line react-hooks/exhaustive-deps
  const [falta, setFalta] = useState(false);
  // Al marcar: el check «salta», un brillo recorre la fila y vibra corto.
  const [pop, setPop] = useState(0);
  const repsRef = useRef(null);
  const hecha = !!marcada;
  const anterior = sinCarga ? null : textoSerieAnterior(re, n, unidad, soloReps, false);
  const anteriorLeido = sinCarga ? null : textoSerieAnterior(re, n, unidad, soloReps);
  const asumido = sinCarga || soloReps ? null : pesoAsumido(re, n, unidad);
  // Una sola regla: lo gris de las cajitas es lo de la última vez EN ESA
  // serie (reps y peso). Con el ✓ se guarda tal cual; si hizo otra cosa,
  // escribe encima. Sin última vez no hay gris: se escribe (la meta del
  // coach es una sugerencia, no se pone sola).
  const previa = sinCarga ? null : valoresSerieAnterior(re, n, unidad);
  const repsAsumidas = previa && previa.reps != null ? previa.reps : null;
  // Con el cuerpo, la caja ya trae lo que toca hacer («12»): antes salía vacía y
  // no se entendía por qué unos ejercicios se escriben y otros solo se marcan.
  // Una regla para todos: si hizo lo que dice, ✓; si no, toca el número.
  // Con un rango (8-12) no se elige por la persona: va lo de la última vez.
  const conMeta = soloReps && grande;
  const meta1 = conMeta ? /^\s*(\d+)\s*(reps?)?\s*((por|\/|c\/)\s*(lado|pierna|brazo))?\s*$/i.exec(String(re.reps || '')) : null;
  const metaFija = meta1 ? Number(meta1[1]) : null;
  const repsPuestas = metaFija != null ? metaFija : repsAsumidas;
  // Ya marcada: contra la última vez EN ESA serie. Manda el peso («▲ +1,25»,
  // «▼ −2,5»); con el mismo peso (o sin peso, como las dominadas) mandan las
  // reps («▲ +2 reps», «▼ −1 rep»). Antes solo se miraba el peso: subir de 8 a
  // 10 dominadas seguía mostrando «8 reps» y con el mismo peso decía «= igual»,
  // y parecía que la app no había guardado.
  const cambio = (() => {
    if (!hecha) return null;
    const VERDE = { color: '#2A6A3A', fondo: 'rgba(70,150,90,0.14)' };
    const NARANJA = { color: '#B5552B', fondo: 'rgba(238,132,52,0.14)' };
    const IGUAL = { texto: '= igual', color: '#6E6E73', fondo: '#F0F0F2', leido: 'igual que la última vez', tipo: 'igual' };
    if (asumido != null && marcada?.peso != null && (marcada.unidad || unidad) === unidad) {
      const d = Math.round((Number(marcada.peso) - Number(asumido)) * 100) / 100;
      if (Number.isFinite(d) && d !== 0) {
        const pesoC = d > 0
          ? { texto: `▲ +${coma(d)} ${unidad}`, ...VERDE, leido: `${coma(d)} ${unidad} más que la última vez`, tipo: 'peso' }
          : { texto: `▼ −${coma(-d)} ${unidad}`, ...NARANJA, leido: `${coma(-d)} ${unidad} menos que la última vez`, tipo: 'peso' };
        // Si también cambiaron las reps, UNA etiqueta: la más relevante.
        //  · una sube y la otra baja: la que sube (es el progreso; con más
        //    peso es normal hacer menos reps, y al revés);
        //  · las dos suben o las dos bajan: la que más cambió en proporción
        //    (de 70 a 75 kg es +7 %; de 8 a 10 reps, +25 %).
        const dr = repsAsumidas != null && marcada?.reps != null ? Number(marcada.reps) - Number(repsAsumidas) : 0;
        if (!dr || !(Number(repsAsumidas) > 0)) return pesoC;
        const rep = (k) => `${k} ${k === 1 ? 'rep' : 'reps'}`;
        const repsC = dr > 0
          ? { texto: `▲ +${rep(dr)}`, ...VERDE, leido: `${rep(dr)} más que la última vez`, tipo: 'reps' }
          : { texto: `▼ −${rep(-dr)}`, ...NARANJA, leido: `${rep(-dr)} menos que la última vez`, tipo: 'reps' };
        // Bajó el peso y subió las reps: solo es progreso si el conjunto
        // rinde igual o más (peso × (1 + reps/30)). De 42,5 a 12 kg con dos
        // reps más no se celebra.
        const rinde = (kg, r) => Number(kg) * (1 + Number(r) / 30);
        if (d < 0 && dr > 0 && rinde(marcada.peso, marcada.reps) < rinde(asumido, repsAsumidas)) return pesoC;
        if ((d > 0) !== (dr > 0)) return d > 0 ? pesoC : repsC;
        return Math.abs(dr) / Number(repsAsumidas) > Math.abs(d) / Number(asumido) ? repsC : pesoC;
      }
    } else if (!soloReps) {
      return null;   // con peso y sin con qué comparar: queda lo de la última vez
    }
    if (repsAsumidas == null || marcada?.reps == null) return asumido != null ? IGUAL : null;
    const dr = Number(marcada.reps) - Number(repsAsumidas);
    if (!Number.isFinite(dr) || dr === 0) return IGUAL;
    const rep = (k) => `${k} ${k === 1 ? 'rep' : 'reps'}`;
    return dr > 0
      ? { texto: `▲ +${rep(dr)}`, ...VERDE, leido: `${rep(dr)} más que la última vez`, tipo: 'reps' }
      : { texto: `▼ −${rep(-dr)}`, ...NARANJA, leido: `${rep(-dr)} menos que la última vez`, tipo: 'reps' };
  })();
  // ¿Le ganó a su mejor marca de siempre? (la misma regla del servidor: más
  // peso; con el mismo peso, más reps; sin peso, más reps). El visto sale
  // amarillo y la fila lo dice, en el acto, sin abrir nada.
  const esMarca = (() => {
    const rec = hecha && !sinCarga && re?.ultima_vez?.record;
    if (!rec || marcada.reps == null) return false;
    const kg = (x, u) => (Number(x) > 0 ? Number(x) * (u === 'lb' ? 0.45359237 : 1) : null);
    const a = kg(marcada.peso, marcada.unidad || unidad), b = kg(rec.peso, rec.unidad);
    if (a != null && (b == null || a > b + 0.01)) return true;
    return (a != null ? b != null && Math.abs(a - b) <= 0.01 : b == null) && Number(marcada.reps) > Number(rec.reps);
  })();
  const vibroMarca = useRef(esMarca);
  useEffect(() => { if (esMarca && !vibroMarca.current && pop > 0) vibrar([18, 50, 30]); vibroMarca.current = esMarca; }, [esMarca, pop]);
  // Escribir no es hacer: con números y sin check la serie sigue «por
  // marcar» (el check gris lo dice; en ámbar parecía hecha) y al terminar la
  // rutina se pregunta por ellas.
  const escrita = !hecha && !sinCarga && !!(String(reps).trim() || String(peso).trim());
  useEffect(() => { asegurarCSS(); }, []);
  const celebrar = () => { setPop(p => p + 1); vibrar(12); };

  useEffect(() => {
    if (marcada) {
      setReps(marcada.reps != null ? String(marcada.reps) : '');
      setPeso(marcada.peso != null ? String(marcada.peso).replace('.', ',') : '');
    }
  }, [marcada]);

  const marcar = () => {
    if (hecha) { onDesmarcar(re, n); return; }
    if (sinCarga) {
      // «10» se guarda como 10; «3 min suave» o «30 s» no son reps: va vacío.
      const r = /^\s*\d+\s*$/.test(String(re.reps || '')) ? Number(re.reps) : null;
      onMarcar(re, n, r, null, descansoSeg, unidad);
      celebrar();
      return;
    }
    // Sin escribir las reps se guardan las de la última vez en esa serie:
    // ya se ven en gris en la cajita. Si no hay última vez, hay que escribirlas.
    const r = numero(reps) ?? repsPuestas;
    // Sin reps no se marca: no se inventa un número. Se lleva el dedo a la cajita.
    if (r == null) { setFalta(true); repsRef.current && repsRef.current.focus(); return; }
    setFalta(false);
    // Si no escribe el peso, se guarda el de la última vez: ya se ve en gris
    // en la cajita antes de marcar (antes se copiaba sin verse y confundía).
    // La primera vez que hace el ejercicio no hay peso que asumir.
    const p = soloReps ? null : numero(peso);
    onMarcar(re, n, r, p != null ? p : asumido, descansoSeg, unidad);
    celebrar();
  };
  // Ya marcada, los números se pueden tocar y corregir: al salir de la cajita
  // se guarda encima (sin desmarcar ni volver a arrancar el descanso).
  const corregir = () => {
    if (!hecha) return;
    const r = numero(reps);
    const p = soloReps ? null : numero(peso);
    if (r == null) { setReps(marcada.reps != null ? String(marcada.reps) : ''); return; }
    const pf = soloReps ? null : (p != null ? p : (marcada.peso ?? null));
    if (p == null && !soloReps) setPeso(marcada.peso != null ? String(marcada.peso).replace('.', ',') : '');
    if (r === Number(marcada.reps) && (soloReps || Number(pf) === Number(marcada.peso))) return;
    onMarcar(re, n, r, pf, descansoSeg, unidad, { corregir: true });
    vibrar(10);
  };
  const alEnter = (ev) => { if (ev.key === 'Enter') ev.currentTarget.blur(); };
  const brillo = pop > 0 && hecha ? <span key={pop} className="mt-barrido" aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', pointerEvents: 'none' }} /> : null;

  // Uno a la vez: la serie que toca va resaltada y su botón, lleno y de 48;
  // las demás de 44. El dedo cansado no falla y se sabe cuál sigue.
  const lado48 = activa && !hecha;
  const filaUno = grande ? { padding: lado48 ? '6px 6px 6px 4px' : '2px 6px 2px 4px', margin: '0 -4px', borderRadius: 18, background: lado48 ? FONDO_ACTIVA : 'transparent', transition: 'background .2s ease' } : {};
  const botonUno = grande ? { width: lado48 ? 48 : 44, height: lado48 ? 48 : 44, margin: lado48 ? 0 : '0 2px', ...(lado48 ? { background: GRAFITO, color: '#FFFFFF', boxShadow: 'none' } : {}) } : {};

  // Movilidad, estiramiento y cardio: la misma fila que fuerza (número de
  // serie, lo de la serie y el círculo a la derecha), sin nada que escribir:
  // la meta en negrita. Por tiempo («30 s»), además «▶ 30 s»: arranca la
  // cuenta atrás en la ventanita negra y al terminar se marca sola. Hecha, se
  // ve igual que en fuerza: el círculo negro con el visto amarillo.
  const segTiempo = sinCarga ? segundosDeTiempo(re.reps) : null;
  if (sinCarga) {
    const enCurso = !!(segTiempo && cuenta && cuenta.activa === idSerie);
    const meta = textoReps(re) || 'Hecho';
    return (
      <div data-serie={idSerie} data-serie-meta={segTiempo ? 'tiempo' : 'reps'} style={{
        display: 'flex', alignItems: 'center', gap: 8, padding: '3px 0', minHeight: 44,
        borderRadius: 12, position: 'relative', overflow: 'hidden', ...filaUno,
      }} data-activa={lado48 ? '1' : undefined}>
        {brillo}
        <div style={{ display: sinNumero ? 'none' : undefined, width: 22, flex: 'none', textAlign: 'center', fontSize: 14, fontWeight: 700, color: hecha ? TEXT : '#68686D' }}>{n}</div>
        <div data-meta style={{ flex: 1, minWidth: 0, paddingLeft: sinNumero ? 12 : 0, fontSize: grande ? 18 : 16, fontWeight: 700, color: TEXT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{meta}</div>
        {segTiempo && cuenta && !hecha && (
          <button data-empezar-tiempo onClick={() => cuenta.empezar(re, n, segTiempo, descansoSeg, unidad)} disabled={enCurso}
            aria-label={enCurso ? `Serie ${n} en curso` : `Empezar ${textoTiempo(segTiempo)}, serie ${n}`} style={{
            display: 'inline-flex', alignItems: 'center', gap: 6, height: 44, padding: '0 14px', borderRadius: 999, border: 'none',
            background: enCurso ? AMARILLO : GRAFITO, color: enCurso ? GRAFITO : '#FFFFFF', fontSize: 13, fontWeight: 700, cursor: enCurso ? 'default' : 'pointer', fontFamily: 'inherit',
            flex: 'none',
          }}>
            {enCurso ? 'En curso' : <><Play size={12} weight="fill" /> {textoTiempo(segTiempo)}</>}
          </button>
        )}
        <button key={pop} className={pop && hecha ? 'mt-pop' : undefined} onClick={marcar} aria-label={hecha ? `Deshacer serie ${n}` : `Marcar serie ${n}`} style={{
          flex: 'none', width: 38, height: 38, borderRadius: 99, cursor: 'pointer', border: 'none',
          background: hecha ? VERDE_HECHO : '#FFFFFF', boxShadow: hecha ? 'none' : 'inset 0 0 0 1.8px #8E8E93',
          color: hecha ? '#FFFFFF' : '#5F5F64', display: 'grid', placeItems: 'center', ...botonUno,
        }}><Check size={grande ? 20 : 18} weight="bold" /></button>
      </div>
    );
  }

  // Campos grises sin borde (42 px: se atinan con la mano cansada); al tocarlos, blancos
  // con contorno grafito. Ya
  // marcada, la serie queda en limpio: los números en negrita, sin caja.
  const campo = (malo) => ({
    width: '100%', height: 42, padding: '0 6px', borderRadius: 12, textAlign: 'center', border: 'none',
    background: hecha ? 'transparent' : CAMPO,
    boxShadow: malo ? 'inset 0 0 0 1.5px #D9785F' : 'none',
    fontSize: 19, fontWeight: 700, color: TEXT, outline: 'none', opacity: 1, WebkitTextFillColor: TEXT,
    fontFamily: 'inherit', WebkitAppearance: 'none', boxSizing: 'border-box',
  });

  return (
    <div data-serie={idSerie} data-escrita={escrita ? '1' : undefined} style={{
      display: 'flex', alignItems: 'center', gap: 8, padding: '2px 0',
      borderRadius: 12, position: 'relative', overflow: 'hidden', ...filaUno,
    }} data-activa={lado48 ? '1' : undefined} className={lado48 ? 'rv2-activa' : undefined}>
      {brillo}
      <div style={{ width: 22, flex: 'none', textAlign: 'center', fontSize: 14, fontWeight: 700, color: hecha ? TEXT : '#68686D' }}>{n}</div>
      <div style={conMeta ? { width: porLado(re) ? 58 : 68, flex: 'none' } : CAJA}>
        <input ref={repsRef} inputMode="numeric" value={reps} className={metaFija != null ? 'rv2-campo rv2-meta' : 'rv2-campo'}
          onChange={ev => { setReps(ev.target.value); if (falta) setFalta(false); }}
          placeholder={!hecha && repsPuestas != null ? String(repsPuestas) : undefined}
          onBlur={corregir} onKeyDown={alEnter} enterKeyHint="done"
          aria-label={hecha ? `Repeticiones serie ${n}, toca para corregir` : `Repeticiones serie ${n}`}
          style={campo(falta)} />
      </div>
      {conMeta && <div data-reps-texto style={{ flex: 1, minWidth: 0, fontSize: porLado(re) ? 16 : 18, lineHeight: 1.1, fontWeight: 700, color: TEXT }}>{porLado(re) ? 'por lado' : 'reps'}</div>}
      {!soloReps && (
      <div style={CAJA}>
        <input inputMode="decimal" value={peso} onChange={ev => setPeso(ev.target.value)} className="rv2-campo"
          placeholder={!hecha && asumido != null ? coma(asumido) : undefined}
          onBlur={corregir} onKeyDown={alEnter} enterKeyHint="done"
          aria-label={hecha ? `Peso serie ${n}, toca para corregir` : `Peso serie ${n}`} style={campo(false)} />
      </div>
      )}
      {/* Lo que hizo en esta serie la última vez, en gris: solo de dato (no
          se toca: las cajitas ya traen esos números en gris). */}
      {!sinCarga && hayUltima(re) && (
        (
          <div data-serie-anterior style={{ width: conMeta && !cambio ? 'auto' : ANCHO_ULTIMA, flex: 'none', textAlign: 'right', fontSize: 13, fontWeight: 600, color: '#68686D',
            whiteSpace: 'nowrap', overflow: cambio ? 'visible' : 'hidden', textOverflow: 'ellipsis', fontVariantNumeric: 'tabular-nums' }}>
            {cambio
              ? <span data-cambio={cambio.tipo} data-cambio-peso={cambio.tipo !== 'reps' ? '' : undefined} aria-label={cambio.leido} style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-end', gap: esMarca ? 0 : 3 }}>
                  {[cambio, cambio.extra].filter(Boolean).map((c, i) => (
                    <span key={i} aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', height: esMarca ? 17 : 22, color: c.color, fontSize: 13, fontWeight: 800 }}>{c.texto}</span>
                  ))}
                  {esMarca && <span data-mejor-marca data-letra-fija style={{ height: 17, color: '#8A6A0C', fontSize: 13, fontWeight: 800, letterSpacing: '-0.02em' }}>Mejor marca</span>}
                </span>
              : anterior && conMeta ? `Última: ${repsAsumidas ?? '–'}` : (anterior || '')}
          </div>
        )
      )}
      <button key={pop} className={pop && hecha ? 'mt-pop' : undefined} onClick={marcar} aria-label={hecha ? `Deshacer serie ${n}` : `Marcar serie ${n}`}
        data-marca={esMarca ? '1' : undefined} title={escrita ? 'Falta marcar esta serie' : esMarca ? 'Tu mejor marca' : undefined} style={{
        flex: 'none', width: 38, height: 38, borderRadius: 99, cursor: 'pointer', border: 'none',
        background: esMarca ? AMARILLO : hecha ? VERDE_HECHO : '#FFFFFF', boxShadow: hecha ? 'none' : 'inset 0 0 0 1.8px #8E8E93',
        color: esMarca ? GRAFITO : hecha ? '#FFFFFF' : '#5F5F64', display: 'grid', placeItems: 'center', ...botonUno,
      }}><Check size={grande ? 20 : 18} weight="bold" /></button>
    </div>
  );
}

// La primera vez con los botones en ícono: una nota corta que dice qué es
// cada uno. Se cierra con «Entendido» y no vuelve a salir.
const CLAVE_TIP_ICONOS = 'mt:tipIconosRutina';
export function TipIconos() {
  const [visto, setVisto] = useState(() => { try { return !!localStorage.getItem(CLAVE_TIP_ICONOS); } catch (e) { return true; } });
  if (visto) return null;
  const cerrar = () => { try { localStorage.setItem(CLAVE_TIP_ICONOS, '1'); } catch (e) { /* nada */ } setVisto(true); };
  const item = (Icono, texto) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 650, color: TEXT }}>
      <span style={{ width: 28, height: 28, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)', display: 'grid', placeItems: 'center' }}><Icono size={14} color={GRAFITO} /></span>
      {texto}
    </span>
  );
  return (
    <div data-tip-iconos style={{ ...TARJETA, background: '#F6F6F8', boxShadow: 'none', padding: '11px 13px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px' }}>
      {item(Info, 'Ficha')}{item(ClockCounterClockwise, 'Historial')}{item(ChatCircleText, 'Nota al coach')}
      <button onClick={cerrar} data-tip-entendido style={{ marginLeft: 'auto', border: 'none', borderRadius: 99, padding: '7px 13px', background: GRAFITO, color: '#fff', fontFamily: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>Entendido</button>
    </div>
  );
}
