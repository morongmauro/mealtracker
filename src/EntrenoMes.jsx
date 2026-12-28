// ─────────────────────────────────────────────────────────────────────────
// EL MES
//
// Para ver de un golpe si está cumpliendo. Un mes dice lo que una semana no:
// que llevas tres lunes seguidos sin entrenar, o que el plan empieza el 5.
//
// LA JERARQUÍA, OTRA VEZ
// ----------------------
// En cada casilla la rutina de fuerza es un bloque de color con el nombre. El
// cardio, los deportes y los eventos son PUNTOS, sin texto. Se ven, dicen que
// ese día pasó algo, y no compiten. Lo que el coach pidió REGISTRAR (medición
// corporal, peso, fotos) lleva su ícono: es una tarea, no un adorno.
//
// El texto aparece al tocar el día, en la hoja de abajo: ahí caben los
// nombres, los botones para registrar, y «mover a otro día».
//
// MOVER UNA RUTINA
// ----------------
// «El martes no puedo.» Se mantiene el dedo sobre la rutina y se arrastra a
// otro día; o, desde la hoja del día, «Mover a otro día». Cambia SOLO esa
// fecha: el plan semanal del coach no se toca. Si el destino tenía rutina,
// se intercambian.
//
// Visual nueva (v2): azul de Entrenamiento en vez de oliva, letra más grande
// en las casillas, íconos de línea y, debajo, «Lo que viene»: los próximos
// días con el nombre completo de cada cosa, que en una casilla no se lee.
// ─────────────────────────────────────────────────────────────────────────
import { fotoRutina } from './fotoRutina.js';
import { conCardio } from './momentos.js';
import { FaltaCardio, minutosCardio, resumenCardio } from './CardioRutina.jsx';
import { lote25, enPrueba } from './vistaApp.js';
import { vibrar as vibrarL25 } from './vibrar.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle, CaretRight, CaretLeft, ArrowsLeftRight, Plus, Check, Flag, FlagCheckered, CurrencyCircleDollar, CurrencyDollar, PersonSimpleRun, Moon, Info, Wind, Stack, VideoCamera, ArrowsClockwise, House, CalendarBlank, X } from '@phosphor-icons/react';
import { Bascula } from './iconosEntreno.jsx';
import Respira from './Respira.jsx';
import { api, hoyLocal, MESES, DIAS_CORTO, fechaLarga, CATALOGO_MINIMO, sumarDias, aFecha, nombreCorto, useAlVolverRed, guardado } from './entrenoDatos.js';
import { MUSCULO_POR_SLUG } from './musculos.js';
import Actividad, { ChipActividad, TarjetaCardioCoach, HojaCardioCoach } from './EntrenoActividad.jsx';
import { HojaMedida } from './EntrenoMedidas.jsx';
import { AusenciasCalendario, HojaAusencia, ausenciasVigentes, motivoTexto } from './Ausencias.jsx';
import { useMiCiclo, ROSA, ROSA_SUAVE } from './MiCiclo.jsx';
import { IconoEvento, REGISTRO, iconoDeActividad, esDeporte } from './iconosEntreno.jsx';
import { SoccerBall, Footprints, SneakerMove, Heartbeat, Bicycle } from '@phosphor-icons/react';
import { v2Activa, WHATSAPP_COACH } from './v2.js';
import { SECCION } from './theme.js';
import { Card, Boton, Titulo, Hoja, Cargando, Fallo, Marca, MARCAS,
         ACCENT, ACCENT_DARK, ACCENT_LIGHT, SURFACE, BORDER, BORDER_SOFT,
         TEXT, TEXT_MUTED, TEXT_LIGHT } from './entrenoUI.jsx';

const ACCENT_PASTEL_SUAVE = '#E7EBD6';
const MORADO = '#6D4FC2';          // lo que se registra: medición, peso, fotos

function paleta(v2) {
  return v2
    ? { base: SECCION.entreno.base, ink: SECCION.entreno.ink, tint: SECCION.entreno.tint, suave: '#ECEDEF' }
    : { base: ACCENT, ink: ACCENT_DARK, tint: ACCENT_LIGHT, suave: ACCENT_PASTEL_SUAVE };
}

const DIA_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const diaCorto = (f) => { const d = aFecha(f); return `${DIA_SEMANA[d.getDay()]} ${d.getDate()}`; };

// Con la visual nueva el calendario es otro (MesV2, abajo): semana y mes,
// estados «por hacer / hecho», ciclo, registros y corte de pago a la vista.
export default function Mes(props) {
  return v2Activa() ? <MesV2 {...props} /> : <MesClasico {...props} />;
}

// Visual nueva: lo de hoy y la semana en curso, para la pantalla Hoy.
// ── Cambios que se ven al instante ──
// Al mover, añadir o quitar una rutina el calendario cambia YA (antes
// esperaba la respuesta del servidor y parecía que no había pasado nada: la
// gente volvía a arrastrar). Mientras se guarda sale «Actualizando…»; si el
// servidor dice que no, todo vuelve a como estaba y se explica por qué.
export const ACTUALIZANDO = { cargando: true, texto: 'Actualizando…' };

// `cambios`: { fecha: { campos del día que cambian } } sobre la lista de días
// de un mes. Devuelve la lista nueva (o la misma si no toca ese mes).
export function aplicarCambios(dias, cambios) {
  if (!dias || !dias.some(d => d.fecha in cambios)) return dias;
  return dias.map(d => (d.fecha in cambios ? { ...d, ...cambios[d.fecha] } : d));
}

// Lo que cambia al mover `desde` → `hasta`: si el otro día tenía rutina, se
// intercambian; las dos quedan marcadas como movidas.
export function cambiosDeMover(dDesde, dHasta) {
  const otra = dHasta && dHasta.rutina && !dHasta.extra ? dHasta.rutina : null;
  return {
    [dDesde.fecha]: { rutina: otra, movida: !!otra, estado: null },
    [dHasta.fecha]: { rutina: dDesde.rutina, movida: true, extra: false, estado: null },
  };
}

export function AvisoFlotante({ aviso }) {
  if (!aviso) return null;
  const cargando = typeof aviso === 'object' && aviso.cargando;
  return (
    <div role="status" data-aviso={cargando ? 'actualizando' : 'listo'} style={{
      position: 'fixed', left: '50%', bottom: 'calc(96px + env(safe-area-inset-bottom, 0px))', transform: 'translateX(-50%)',
      zIndex: 70, background: TEXT, color: '#fff', borderRadius: 999, padding: '10px 16px',
      fontSize: 14, fontWeight: 650, boxShadow: '0 2px 6px rgba(31,31,31,0.10), 0 12px 30px rgba(31,31,31,0.18)', maxWidth: '88vw', textAlign: 'center',
      display: 'flex', alignItems: 'center', gap: 9, whiteSpace: cargando ? 'nowrap' : undefined,
    }}>
      {cargando && <span aria-hidden="true" className="mt-girando" style={{
        width: 14, height: 14, borderRadius: 99, border: '2px solid rgba(255,255,255,0.35)', borderTopColor: '#fff', flex: 'none',
      }} />}
      <span>{cargando ? aviso.texto : aviso}</span>
      <style>{'@keyframes mt-gira{to{transform:rotate(360deg)}}.mt-girando{animation:mt-gira .8s linear infinite}@media (prefers-reduced-motion: reduce){.mt-girando{animation-duration:2.4s}}'}</style>
    </div>
  );
}

export function HoySemana(props) {
  return <MesV2 {...props} modo="hoy" />;
}

function MesClasico({ nombre, alEntrenar }) {
  const v2 = v2Activa();
  const P = paleta(v2);
  const [ym, setYm] = useState(hoyLocal().slice(0, 7));
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const [abierto, setAbierto] = useState(null);     // la FECHA cuya hoja está abierta
  const [registrando, setRegistrando] = useState(null);
  const [catalogo, setCatalogo] = useState(null);
  const [aviso, setAviso] = useState(null);         // texto corto tras mover
  const [arrastre, setArrastreEstado] = useState(null);   // { desde, nombre, x, y, sobre }
  // Copia en un ref: soltar lee el valor actual sin meter el envío dentro de
  // un actualizador de estado (React puede llamarlo dos veces y movía dos veces).
  const arrastreRef = useRef(null);
  const setArrastre = (v) => { arrastreRef.current = typeof v === 'function' ? v(arrastreRef.current) : v; setArrastreEstado(arrastreRef.current); };

  const cargar = async (mes = ym) => {
    setError(null);
    const r = await api.mes(nombre, mes);
    if (!r.ok) { setError(r.motivo || 'error'); return; }
    setDatos(r);
  };
  useEffect(() => { setDatos(null); cargar(ym); /* eslint-disable-next-line */ }, [ym, nombre]);
  useAlVolverRed(() => cargar());
  useEffect(() => {
    api.catalogo(nombre).then(r => setCatalogo(r.ok && r.catalogo?.length ? r.catalogo : CATALOGO_MINIMO));
  }, [nombre]);
  useEffect(() => { if (!aviso || aviso.cargando) return; const t = setTimeout(() => setAviso(null), 3200); return () => clearTimeout(t); }, [aviso]);

  const mover = (delta) => {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setYm(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  // La rejilla arranca el lunes de la semana del día 1 para que el mes
  // siempre sean filas completas de siete.
  const celdas = useMemo(() => {
    if (!datos) return [];
    const dias = datos.dias;
    if (!dias.length) return [];
    const primera = new Date(dias[0].fecha + 'T00:00:00');
    const huecos = (primera.getDay() + 6) % 7;
    return [...Array.from({ length: huecos }, () => null), ...dias];
  }, [datos]);
  const porFecha = useMemo(() => Object.fromEntries((datos?.dias || []).map(d => [d.fecha, d])), [datos]);

  const hoy = hoyLocal();
  const puedeMover = (d) => !!(d && d.rutina && !d.fija && !d.hecho && d.estado !== 'completada' && d.fecha >= hoy);

  const moverRutina = async (desde, hasta) => {
    const d = porFecha[desde];
    if (!d || !d.rutina || desde === hasta) return;
    const antes = datos;
    setDatos(x => (x ? { ...x, dias: aplicarCambios(x.dias, cambiosDeMover(d, porFecha[hasta] || { fecha: hasta })) } : x));
    setAbierto(null);
    setAviso(ACTUALIZANDO);
    const r = await api.mover(nombre, { desde, hasta, rutina_id: d.rutina.id });
    if (!r.ok) {
      setDatos(antes);
      setAviso({
        pasado: 'Solo se mueven días de hoy en adelante.',
        fuera_de_fase: 'Ese día está fuera de tu fase.',
        ya_entrenada: 'Ese día ya tiene un entreno hecho.',
        sin_tabla: 'Mover días aún no está disponible. Avísale a tu coach.',
      }[r.motivo] || 'No se movió. Inténtalo en un momento.');
      return;
    }
    setAviso(r.intercambio
      ? `${r.movida.nombre} ↔ ${r.intercambio.nombre}`
      : `${r.movida.nombre} → ${fechaLarga(hasta)}`);
    setAbierto(null);
    cargar(ym);
  };

  // ── Arrastrar con el dedo ──
  // Se mantiene el dedo ~0,35 s sobre la rutina (así el scroll normal sigue
  // funcionando) y se suelta sobre otro día. Funciona igual con ratón.
  const presion = useRef(null);
  const empezar = (d, e) => {
    if (!puedeMover(d)) return;
    const x = e.clientX, y = e.clientY;
    presion.current = { t: setTimeout(() => {
      presion.current = { activo: true };
      if (navigator.vibrate) try { navigator.vibrate(10); } catch (er) {}
      setArrastre({ desde: d.fecha, nombre: d.rutina.nombre, x, y, sobre: null });
    }, 350), x, y };
  };
  useEffect(() => {
    const mueve = (e) => {
      const p = presion.current;
      if (!p) return;
      if (!p.activo) {
        // Se movió antes del tiempo: es scroll, no arrastre.
        if (Math.abs(e.clientX - p.x) > 8 || Math.abs(e.clientY - p.y) > 8) { clearTimeout(p.t); presion.current = null; }
        return;
      }
      e.preventDefault();
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const celda = el && el.closest && el.closest('[data-fecha]');
      setArrastre(a => a && { ...a, x: e.clientX, y: e.clientY, sobre: celda ? celda.getAttribute('data-fecha') : null });
    };
    const suelta = () => {
      const p = presion.current;
      presion.current = null;
      if (p && !p.activo) { clearTimeout(p.t); return; }
      const a = arrastreRef.current;
      setArrastre(null);
      if (a && a.sobre && a.sobre !== a.desde) moverRutina(a.desde, a.sobre);
    };
    window.addEventListener('pointermove', mueve, { passive: false });
    window.addEventListener('pointerup', suelta);
    window.addEventListener('pointercancel', suelta);
    return () => {
      window.removeEventListener('pointermove', mueve);
      window.removeEventListener('pointerup', suelta);
      window.removeEventListener('pointercancel', suelta);
    };
    // eslint-disable-next-line
  }, [porFecha]);

  const [y, m] = ym.split('-').map(Number);
  const diaAbierto = abierto ? porFecha[abierto] : null;

  // «Lo que viene»: de hoy a 7 días, lo que tenga algo.
  const viene = useMemo(() => {
    if (!v2 || !datos) return [];
    return Array.from({ length: 7 }, (_, i) => porFecha[sumarDias(hoy, i)]).filter(d => d && (d.rutina || d.eventos.length));
  }, [v2, datos, porFecha, hoy]);

  return (
    <div style={{ touchAction: arrastre ? 'none' : undefined }}>
      <Titulo>Tu mes</Titulo>

      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        margin: '10px 0 14px',
      }}>
        <button onClick={() => mover(-1)} aria-label="Mes anterior" style={flecha}>‹</button>
        <div style={{ fontWeight: 800, fontSize: v2 ? 17 : 15, textTransform: 'capitalize' }}>
          {MESES[m - 1]} {y}
        </div>
        <button onClick={() => mover(1)} aria-label="Mes siguiente" style={flecha}>›</button>
      </div>

      {error && <Fallo motivo={error} alReintentar={() => cargar(ym)} />}
      {!datos && !error && <Cargando />}

      {datos && (
        <>
          {datos.fase && (
            <div style={{ fontSize: v2 ? 14 : 12.5, color: TEXT_MUTED, marginBottom: 10, textAlign: 'center' }}>
              <b>Tu ciclo</b> · {fechaLarga(datos.fase.desde)} a {fechaLarga(datos.fase.hasta)}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 5 }}>
            {DIAS_CORTO.map(d => (
              <div key={d} style={{
                fontSize: v2 ? 12 : 12, fontWeight: 800, letterSpacing: '0.01em', color: TEXT_LIGHT, textAlign: 'center',
              }}>{d}</div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
            {celdas.map((d, i) => d
              ? <Celda key={d.fecha} dia={d} P={P} v2={v2}
                  sobre={arrastre && arrastre.sobre === d.fecha && arrastre.desde !== d.fecha}
                  origen={arrastre && arrastre.desde === d.fecha}
                  alTocar={() => { if (!arrastre) setAbierto(d.fecha); }}
                  alPresionar={(e) => empezar(d, e)} />
              : <div key={`h${i}`} />)}
          </div>

          <Leyenda P={P} v2={v2} />
          {v2 && <div style={{ fontSize: 12.5, color: TEXT_LIGHT, marginTop: 6 }}>
            Mantén el dedo sobre una rutina y arrástrala para cambiarla de día.
          </div>}

          {viene.length > 0 && (
            <div style={{ marginTop: 22 }}>
              <div style={{ fontSize: 19, fontWeight: 800, color: TEXT, letterSpacing: '-0.015em', marginBottom: 10 }}>Lo que viene</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {viene.map(d => <FilaViene key={d.fecha} dia={d} P={P} hoy={hoy} alTocar={() => setAbierto(d.fecha)} />)}
              </div>
            </div>
          )}
        </>
      )}

      {arrastre && (
        <div aria-hidden style={{
          position: 'fixed', left: arrastre.x, top: arrastre.y, transform: 'translate(-50%, -130%)', zIndex: 90,
          pointerEvents: 'none', background: P.base, color: '#fff', borderRadius: 12, padding: '6px 10px',
          fontSize: 13, fontWeight: 800, boxShadow: '0 2px 6px rgba(31,31,31,0.10), 0 12px 30px rgba(31,31,31,0.18)', whiteSpace: 'nowrap',
        }}>{arrastre.nombre}</div>
      )}

      <AvisoFlotante aviso={aviso} />

      <HojaDia
        dia={diaAbierto}
        P={P} v2={v2}
        nombre={nombre}
        catalogo={catalogo}
        porFecha={porFecha}
        puedeMover={puedeMover(diaAbierto)}
        alCerrar={() => setAbierto(null)}
        alEntrenar={(id, plan, hechaEl) => { setAbierto(null); alEntrenar(id, plan, hechaEl); }}
        alRegistrar={(fecha) => { setAbierto(null); setRegistrando(fecha); }}
        alMover={(hasta) => moverRutina(abierto, hasta)}
        alCambio={() => cargar(ym)}
      />

      <Actividad
        abierta={!!registrando}
        nombre={nombre}
        fecha={registrando}
        alCerrar={() => setRegistrando(null)}
        alGuardar={() => { setRegistrando(null); cargar(ym); }}
      />
    </div>
  );
}

// ── Una casilla ──────────────────────────────────────────────────────────
function Celda({ dia, P, v2, sobre, origen, alTocar, alPresionar }) {
  const hayRutina = !!dia.rutina;
  // Si ese día entrenó otra rutina, la casilla enseña lo que HIZO: el mes es
  // el registro de lo que pasó, no solo de lo que tocaba.
  const bloque = dia.hecho
    ? { nombre: dia.hecho.nombre, hecha: true }
    : hayRutina ? { nombre: dia.rutina.nombre, hecha: dia.estado === 'completada' } : null;
  const marca = MARCAS[dia.hecho ? 'completada' : dia.estado];
  const registros = dia.eventos.filter(e => e.registra);
  // Los puntos: uno por actividad registrada, uno por evento programado.
  // Sin texto a propósito — el nombre está al tocar.
  const puntos = [
    ...dia.actividades.map(() => P.base),
    ...dia.eventos.filter(e => !e.registra).map(() => TEXT_LIGHT),
  ].slice(0, 4);

  return (
    <button data-fecha={dia.fecha} onClick={alTocar} style={{
      aspectRatio: v2 ? '1 / 1.3' : '1 / 1.15',
      border: `${sobre ? 2 : 1}px ${sobre ? 'dotted' : 'solid'} ${sobre ? P.base : dia.es_hoy ? P.base : BORDER_SOFT}`,
      background: sobre ? P.tint : dia.es_hoy ? P.tint : SURFACE,
      opacity: origen ? 0.45 : 1,
      borderRadius: 12, padding: '5px 4px 4px', cursor: 'pointer',
      display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 2,
      fontFamily: 'inherit', overflow: 'hidden', WebkitUserSelect: 'none', userSelect: 'none',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2,
        fontSize: v2 ? 12.5 : 12, fontWeight: 700, color: dia.es_hoy ? P.ink : TEXT_MUTED,
      }}>
        <span>{Number(dia.fecha.slice(8))}</span>
        {marca && <span style={{ color: v2 && marca.simbolo === '✓' ? P.base : marca.color, fontSize: 12 }}>{marca.simbolo}</span>}
      </div>

      {/* La fuerza: un bloque sólido, lo único con peso visual */}
      {bloque && (
        <div onPointerDown={alPresionar} onContextMenu={e => e.preventDefault()} style={{
          background: bloque.hecha ? P.base : P.suave,
          color: bloque.hecha ? '#fff' : P.ink,
          borderRadius: 5, fontSize: v2 ? 12 : 12, fontWeight: 800, lineHeight: 1.2,
          padding: v2 ? '3px 3px' : '2px 3px', overflow: 'hidden', textOverflow: 'ellipsis',
          whiteSpace: v2 ? 'normal' : 'nowrap', textAlign: 'left',
          display: v2 ? '-webkit-box' : 'block', WebkitLineClamp: v2 ? 2 : undefined, WebkitBoxOrient: v2 ? 'vertical' : undefined,
          outline: dia.movida ? `1.5px dotted ${P.base}` : 'none', outlineOffset: 1,
          touchAction: 'pan-y', WebkitTouchCallout: 'none',
        }}>{bloque.nombre}</div>
      )}

      {/* Lo que hay que registrar: su ícono (lleno si ya está) */}
      {registros.length > 0 && (
        <div style={{ display: 'flex', gap: 2, justifyContent: 'center', color: MORADO }}>
          {registros.slice(0, 3).map(e => (
            <span key={e.id} style={{ display: 'grid', placeItems: 'center', opacity: e.hecho ? 0.45 : 1 }}>
              <IconoEvento tipo={e.tipo} size={v2 ? 13 : 11} />
            </span>
          ))}
        </div>
      )}

      {/* Lo complementario: puntos, y nada más */}
      {puntos.length > 0 && (
        <div style={{ display: 'flex', gap: 2.5, marginTop: 'auto', justifyContent: 'center' }}>
          {puntos.map((c, i) => (
            <span key={i} style={{ width: 4, height: 4, borderRadius: 999, background: c, opacity: .8 }} />
          ))}
        </div>
      )}
    </button>
  );
}

function Leyenda({ P, v2 }) {
  return (
    <div style={{
      display: 'flex', flexWrap: 'wrap', gap: '4px 14px',
      fontSize: v2 ? 12.5 : 12, color: TEXT_LIGHT, marginTop: 12, alignItems: 'center',
    }}>
      <span><Marca estado="completada" style={v2 ? { color: P.base } : undefined} /> entrenaste</span>
      <span><Marca estado="saltada" /> la saltaste</span>
      <span>
        <span style={{ display: 'inline-block', width: 5, height: 5, borderRadius: 999, background: P.base, marginRight: 4 }} />
        cardio o deporte
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: TEXT_LIGHT }}>
        <span style={{ color: MORADO, display: 'inline-flex' }}><IconoEvento tipo="peso" size={12} /></span>
        medir, pesarte o fotos
      </span>
      <span>
        <span style={{ display: 'inline-block', width: 5, height: 5, borderRadius: 999, background: TEXT_LIGHT, marginRight: 4 }} />
        lo que te puso tu coach
      </span>
    </div>
  );
}

// ── «Lo que viene»: una fila por día, con el nombre ENTERO ──────────────
function FilaViene({ dia, P, hoy, alTocar }) {
  const hecha = dia.estado === 'completada' || !!dia.hecho;
  return (
    <button onClick={alTocar} style={{
      display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 20,
      background: SURFACE, border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
      boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)',
    }}>
      <div style={{ width: 46, flex: 'none' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: dia.fecha === hoy ? P.ink : TEXT_LIGHT, letterSpacing: '0.01em' }}>
          {dia.fecha === hoy ? 'Hoy' : diaCorto(dia.fecha).split(' ')[0]}
        </div>
        <div style={{ fontSize: 20, fontWeight: 800, color: TEXT, lineHeight: 1.1 }}>{Number(dia.fecha.slice(8))}</div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        {dia.rutina && (
          <div style={{ fontSize: 15.5, fontWeight: 750, color: TEXT, lineHeight: 1.25, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: 99, background: P.base, flex: 'none' }} />
            <span style={{ minWidth: 0 }}>{dia.rutina.nombre}</span>
            {hecha && <CheckCircle size={17} weight="fill" color={P.base} style={{ flex: 'none' }} />}
          </div>
        )}
        {dia.eventos.map(e => (
          <div key={e.id} style={{ fontSize: 14, color: e.registra ? MORADO : TEXT_MUTED, marginTop: dia.rutina ? 3 : 0, display: 'flex', alignItems: 'center', gap: 6 }}>
            <IconoEvento tipo={e.tipo} size={15} />
            <span style={{ fontWeight: e.registra ? 650 : 500 }}>{e.registra ? (REGISTRO[e.tipo]?.nombre || e.titulo) : e.titulo}</span>
            {e.hecho && <CheckCircle size={15} weight="fill" color={MORADO} />}
          </div>
        ))}
      </div>
      <CaretRight size={16} color={TEXT_LIGHT} />
    </button>
  );
}

// ── El día, al tocarlo ───────────────────────────────────────────────────
// Una rutina hecha un día que ya pasó: se abre «Lo que hiciste» (EntrenoHecha.jsx).
// La de hoy no: se abre como siempre, con lo que marcó y editable.
const hechaAntes = (dia, fecha) => (dia && dia.estado === 'completada' && fecha && fecha < hoyLocal() ? fecha : null);

function HojaDia({ dia, P, v2, nombre, catalogo, porFecha, puedeMover, alCerrar, alEntrenar, alRegistrar, alMover, alCambio, fase = null,
  destinosSemana = null, alAgregarRutina = null, alQuitarRutina = null, textoAnadir = null, alAnadir = null,
  alQuitarSegunda = null, alEntrenarEl = null, editableDesde = null }) {
  const [eligiendo, setEligiendo] = useState(false);
  useEffect(() => { setEligiendo(false); }, [dia && dia.fecha]);
  if (!dia) return null;
  const hoy = hoyLocal();
  const futuro = dia.fecha > hoy;
  // Lo de hace más de 7 días queda como quedó: no se llena ni se cambia.
  const pasada = dia.fecha < (editableDesde || lunesDeLocal(hoy));
  // A dónde se puede mover: los 10 días siguientes a hoy, dentro del mes cargado.
  const destinos = (destinosSemana || Array.from({ length: 10 }, (_, i) => sumarDias(hoy, i)))
    .filter(f => f !== dia.fecha && porFecha[f] && porFecha[f].semana && !porFecha[f].hecho && porFecha[f].estado !== 'completada');
  const t = v2 ? { cuerpo: 15, chico: 13.5 } : { cuerpo: 13.5, chico: 12 };

  return (
    <Hoja abierta={!!dia} alCerrar={alCerrar} titulo={`Calendario · ${fechaLarga(dia.fecha)}`} alto="78vh">
      {dia.semana && (
        <div style={{ fontSize: t.chico, color: TEXT_LIGHT, marginBottom: 12 }}>
          Semana {dia.semana} de tu plan
        </div>
      )}
      {v2 && <AvisosDia dia={dia} fase={fase} P={P} />}

      {dia.rutina ? (
        <Card onClick={() => alEntrenar(dia.rutina.id, !dia.extra && dia.estado !== 'completada' ? dia.fecha : null, hechaAntes(dia, dia.fecha))} style={{ padding: 15 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: v2 ? 17 : 15.5 }}>{dia.rutina.nombre}</div>
              <div style={{ fontSize: t.chico, color: TEXT_LIGHT }}>
                {dia.extra ? 'La añadiste tú a este día' : dia.movida ? 'La moviste a este día' : v2 ? 'Tu rutina de fuerza · toca para entrenar' : 'Tu rutina de fuerza'}
              </div>
            </div>
            {v2
              ? <EstadoChip hecha={dia.estado === 'completada'} P={P} />
              : dia.estado && <Marca estado={dia.estado} style={{ fontSize: 17 }} />}
          </div>
          {dia.rpe && (
            <div style={{ fontSize: 12, color: TEXT_MUTED, marginTop: 7 }}>
              Lo sentiste {dia.rpe} de 10
            </div>
          )}
        </Card>
      ) : !dia.hecho && (
        <div style={{ fontSize: t.cuerpo, color: TEXT_MUTED }}>
          Ese día no tienes rutina de fuerza.{dia.quitada ? <> <b style={{ color: TEXT }}>{nombreCorto(dia.quitada)}</b> la cambiaste de día o la quitaste esta semana.</> : null}
        </div>
      )}

      {/* DOBLE: la otra rutina que sumó ese día, con su propio estado. */}
      {dia.segunda && (
        <Card data-hoja-segunda onClick={() => (alEntrenarEl && dia.segunda.estado !== 'completada' ? alEntrenarEl(dia.segunda.id) : alEntrenar(dia.segunda.id, null, dia.segunda.estado === 'completada' && dia.fecha < hoy ? dia.fecha : null))} style={{ padding: 15, marginTop: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: v2 ? 17 : 15.5 }}>{dia.segunda.nombre}</div>
              <div style={{ fontSize: t.chico, color: TEXT_LIGHT }}>La sumaste a este día · haces las dos</div>
            </div>
            {v2 ? <EstadoChip hecha={dia.segunda.estado === 'completada'} P={P} /> : dia.segunda.estado && <Marca estado={dia.segunda.estado} style={{ fontSize: 17 }} />}
          </div>
        </Card>
      )}
      {alQuitarSegunda && dia.segunda && dia.segunda.estado !== 'completada' && (
        <button data-quitar-segunda onClick={alQuitarSegunda} style={{ ...botonSuave, marginTop: 8 }}>Quitar {nombreCorto(dia.segunda.nombre)} de este día</button>
      )}

      {/* Los bloques aparte de ese día, debajo de la fuerza. */}
      {bloquesDe(dia).map(b => (
        <Card key={b.id} onClick={() => alEntrenar(b.id)} style={{ padding: 13, marginTop: 8 }} data-hoja-bloque={b.id}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Stack size={18} weight="bold" color={TEXT_MUTED} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 750, fontSize: v2 ? 15.5 : 14.5 }}>{b.nombre}</div>
              <div style={{ fontSize: t.chico, color: TEXT_LIGHT }}>{b.opcional ? 'Opcional' : 'Bloque complementario'}{b.minutos ? ` · ~${b.minutos} min` : ''}</div>
            </div>
            {v2 ? <EstadoChip hecha={b.estado === 'completada'} P={P} /> : b.estado && <Marca estado={b.estado} style={{ fontSize: 17 }} />}
          </div>
        </Card>
      ))}

      {/* Visual nueva: lo que se puede añadir va DEBAJO de la rutina de fuerza,
          que es la protagonista del día (antes iba arriba y confundía).
          Cardio o deporte solo cuando el día ya llegó (lo que se registra es
          lo hecho); la rutina, en un día libre de esta semana. */}
      {/* Un solo botón: cardio, deporte u otra rutina (la de respaldo, hoy;
          una del ciclo, en un día libre). Pregunta qué vas a añadir. */}
      {v2 && textoAnadir && alAnadir && (
        <div data-acciones-dia style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button onClick={alAnadir} data-accion="anadir" style={{ ...botonAccion, background: '#fff', color: P.ink, border: `1.5px solid ${P.base}` }}>
            <Plus size={16} weight="bold" /> {textoAnadir}
          </button>
        </div>
      )}

      {((alAgregarRutina && !v2) || alQuitarRutina) && (
        <div style={{ marginTop: 10 }}>
          {alAgregarRutina && !v2 && <button onClick={alAgregarRutina} style={botonSuave}><Plus size={16} /> Añadir una rutina a este día</button>}
          {alQuitarRutina && dia.estado !== 'completada' && <button onClick={alQuitarRutina} style={botonSuave}>Quitar la rutina que añadiste</button>}
        </div>
      )}
      {puedeMover && (
        <div style={{ marginTop: 10 }}>
          {!eligiendo ? (
            <button onClick={() => setEligiendo(true)} style={botonSuave}>
              <ArrowsLeftRight size={16} /> Mover a otro día
            </button>
          ) : (
            <div>
              <div style={{ fontSize: t.chico, color: TEXT_MUTED, marginBottom: 8 }}>¿A qué día? Si ese día ya tiene rutina, eliges si las intercambias o haces las dos.</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {destinos.map(f => (
                  <button key={f} onClick={() => alMover(f)} style={{
                    border: `1px solid ${BORDER}`, background: SURFACE, borderRadius: 12, padding: '7px 10px',
                    cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
                  }}>
                    <div style={{ fontSize: 13.5, fontWeight: 750, color: TEXT }}>{f === hoy ? 'Hoy' : diaCorto(f)}</div>
                    <div style={{ fontSize: 12, color: TEXT_LIGHT }}>{porFecha[f].rutina ? (v2 ? nombreCorto(porFecha[f].rutina.nombre) : porFecha[f].rutina.nombre) : 'libre'}</div>
                  </button>
                ))}
                {!destinos.length && <div style={{ fontSize: t.chico, color: TEXT_LIGHT }}>{destinosSemana ? 'No quedan otros días libres cerca.' : 'No hay días libres cerca en este mes.'}</div>}
              </div>
            </div>
          )}
        </div>
      )}

      {dia.hecho && (
        <div onClick={dia.hecho.id && dia.fecha < hoyLocal() ? () => alEntrenar(dia.hecho.id, null, dia.fecha) : undefined} data-hoja-hecho
          style={{ fontSize: t.cuerpo, color: TEXT_MUTED, marginTop: dia.rutina ? 10 : 0, cursor: dia.hecho.id && dia.fecha < hoyLocal() ? 'pointer' : 'default' }}>
          <Marca estado="completada" /> Ese día entrenaste <b style={{ color: TEXT }}>{dia.hecho.nombre}</b>
          {dia.rutina ? ' en su lugar.' : '.'}{dia.hecho.id && dia.fecha < hoyLocal() ? <span style={{ fontWeight: 700, color: TEXT }}> Ver lo que hiciste ›</span> : null}
        </div>
      )}

      {dia.eventos.some(e => e.registra) && (
        <>
          <Rot>Para registrar</Rot>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {dia.eventos.filter(e => e.registra).map(ev => (
              <FilaRegistro key={ev.id} ev={ev} fecha={dia.fecha} nombre={nombre} futuro={dia.fecha > sumarDias(hoy, 1)} pasada={pasada} v2={v2} alCambio={alCambio} />
            ))}
          </div>
        </>
      )}

      {dia.eventos.some(e => !e.registra) && (
        <>
          <Rot>Lo que te puso tu coach</Rot>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {/* Cardio y deportes: con su «Ya lo hice». */}
            {dia.eventos.filter(e => e.tipo === 'actividad').map(ev => (
              <TarjetaCardioCoach key={ev.id} ev={ev} fecha={dia.fecha} nombre={nombre} alCambio={alCambio} conFuerza={!!dia.rutina} />
            ))}
            {dia.eventos.filter(e => !e.registra && e.tipo !== 'actividad').map(ev => (
              <div key={ev.id} style={{
                border: `1px dashed ${BORDER}`, borderRadius: 12, padding: '9px 12px', fontSize: t.cuerpo,
                display: 'flex', gap: 8, alignItems: 'flex-start',
              }}>
                {v2 && <span style={{ color: TEXT_MUTED, marginTop: 2 }}><IconoEvento tipo={ev.tipo} size={16} /></span>}
                <div>
                  <b>{ev.hora ? `${String(ev.hora).slice(0, 5)} · ` : ''}{ev.titulo}</b>
                  {ev.detalle && <div style={{ fontSize: t.chico, color: TEXT_LIGHT, marginTop: 2 }}>{ev.detalle}</div>}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {dia.actividades.length > 0 && (
        <>
          <Rot>Lo que registraste</Rot>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {dia.actividades.map(a => <ChipActividad key={a.id} actividad={a} catalogo={catalogo} />)}
          </div>
        </>
      )}

      {!futuro && !pasada && !v2 && (
        <div style={{ marginTop: 18 }}>
          <Boton ancho variante="suave" onClick={() => alRegistrar(dia.fecha)}>
            + Registrar cardio o deporte
          </Boton>
        </div>
      )}
      {futuro && (
        <div style={{ fontSize: 12.5, color: TEXT_LIGHT, marginTop: 16, textAlign: 'center' }}>
          El cardio o deporte lo registras cuando llegue el día.
        </div>
      )}
      {pasada && (
        <div data-semana-pasada style={{ fontSize: 12.5, color: TEXT_LIGHT, marginTop: 16, textAlign: 'center' }}>
          Esta semana ya pasó: queda como quedó.
        </div>
      )}
    </Hoja>
  );
}

// ── Medición corporal, peso o fotos: «ya lo hice» ────────────────────────
function FilaRegistro({ ev, fecha, nombre, futuro, pasada = false, v2, alCambio, compacta = false, plana = false, nombreFila = null, marca = null }) {
  const q = { ...(REGISTRO[ev.tipo] || REGISTRO.medicion), ...(nombreFila ? { nombre: nombreFila } : null) };
  const [hecho, setHecho] = useState(!!ev.hecho);
  const [peso, setPeso] = useState(ev.valor != null ? String(ev.valor).replace('.', ',') : '');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [midiendo, setMidiendo] = useState(false);
  const esMedicion = ev.tipo === 'medidas' || ev.tipo === 'medicion';
  useEffect(() => { setHecho(!!ev.hecho); }, [ev.hecho]);

  const marcar = async (valor) => {
    setEnviando(true); setError(null);
    const r = await api.registrar(nombre, { evento_id: ev.id, fecha, valor, hecho: true });
    setEnviando(false);
    if (!r.ok) { setError(r.motivo === 'valor_raro' ? 'Revisa el número.' : 'No se guardó. Inténtalo en un momento.'); return; }
    setHecho(true);
    alCambio && alCambio();
  };
  // «No tengo cómo pesarme»: se quita el compromiso (deja de salir) y el
  // coach se entera.
  const [quitado, setQuitado] = useState(false);
  const noPuedo = async () => {
    setEnviando(true); setError(null);
    const r = await api.registrar(nombre, { evento_id: ev.id, fecha, hecho: false, motivo: 'no_puedo' });
    setEnviando(false);
    if (!r.ok) { setError('No se guardó. Inténtalo en un momento.'); return; }
    setQuitado(true);
    alCambio && alCambio();
  };
  if (quitado) return (
    <div data-registro-quitado style={{ borderRadius: 12, padding: '10px 13px', background: SURFACE, fontSize: 13, color: TEXT_MUTED }}>
      Listo: no se te vuelve a pedir. Tu coach ya lo sabe.
    </div>
  );

  // Compacta (en «Hoy te toca»): una fila, el botón a la derecha; el peso con
  // su cajita al lado. Lo que ya está hecho se queda en una línea.
  if (compacta) {
    const btn = { ...botonPrimario, height: 36, padding: '0 14px', fontSize: 13.5, borderRadius: 12, flex: 'none', opacity: enviando ? 0.6 : 1, ...(plana ? BOTON_GRIS : null) };
    return (
      <div data-registro-compacto={ev.tipo} data-hecho={hecho ? 'si' : undefined} style={plana ? null : { borderRadius: 12, padding: hecho ? '4px 12px' : '9px 12px', background: hecho ? 'transparent' : SURFACE, border: `1px solid ${hecho ? 'transparent' : '#DCD4F2'}` }}>
        {/* Hecho: una línea limpia con el check verde (sin caja: ya no hay nada que tocar). */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 30, height: 30, borderRadius: 99, background: hecho ? 'transparent' : '#EEE9FB', color: MORADO, display: 'grid', placeItems: 'center', flex: 'none' }}>
            <IconoEvento tipo={ev.tipo} size={16} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            {marca && !hecho && <div data-marca-fila style={{ fontSize: 11.5, fontWeight: 750, color: '#8A6A10', lineHeight: 1.2, marginBottom: 1 }}>{marca}</div>}
            <div style={{ fontSize: 14.5, fontWeight: 750, color: TEXT, lineHeight: 1.2 }}>{q.nombre}</div>
            <div style={{ fontSize: 12, color: TEXT_LIGHT, lineHeight: 1.25 }}>
              {hecho ? `${ev.tipo === 'peso' && peso ? `${peso} kg · ` : ''}Enviado a tu coach`
                // El peso no lleva instrucción («en ayunas» no es obligatorio): solo si está atrasado, desde cuándo.
                : (ev.tipo === 'peso' ? (ev.atrasado ? ev.detalle : '') : (ev.detalle || (ev.titulo && ev.titulo !== q.nombre ? ev.titulo : null) || ''))}
            </div>
          </div>
          {hecho ? <CheckCircle size={20} weight="fill" color="#46965A" aria-label="Hecho" /> : !pasada && !futuro && (
            ev.tipo === 'peso' ? (
              <div style={{ display: 'flex', gap: 6, flex: 'none' }}>
                <input inputMode="decimal" value={peso} onChange={e => setPeso(e.target.value)} placeholder="kg" aria-label="Tu peso en kg"
                  style={{ width: 62, height: 36, borderRadius: 12, border: '1px solid #DCD4F2', padding: '0 10px', fontSize: 15, fontFamily: 'inherit', outline: 'none', textAlign: 'center' }} />
                <button disabled={enviando || !peso.trim()} onClick={() => marcar(peso)} style={{ ...btn, opacity: enviando || !peso.trim() ? 0.5 : 1 }}>Guardar</button>
              </div>
            ) : ev.tipo === 'fotos' && lote25() ? (
              <button data-tomar-foto-evento disabled={enviando} onClick={() => { try { window.dispatchEvent(new CustomEvent('mt:irFotos')); } catch (e) {} }} style={btn}>Registrar</button>
            ) : ev.tipo === 'fotos' && WHATSAPP_COACH ? (
              <a data-fotos-whatsapp href={`https://wa.me/${WHATSAPP_COACH}?text=${encodeURIComponent('Hola Mau! Te envío mis fotos de seguimiento 📸')}`}
                target="_blank" rel="noopener noreferrer" onClick={() => { if (!enviando) marcar(null); }}
                style={{ ...btn, display: 'inline-flex', alignItems: 'center', textDecoration: 'none', boxSizing: 'border-box' }}>Enviar</a>
            ) : esMedicion ? (
              // Medirse no se marca con «ya lo hice»: se registra (peso y % de grasa) y ahí queda hecho.
              <button data-registrar-medicion disabled={enviando} onClick={() => setMidiendo(true)} style={btn}>Registrar</button>
            ) : (
              <button disabled={enviando} onClick={() => marcar(null)} style={btn}>{q.boton}</button>
            )
          )}
        </div>
        {esMedicion && <HojaMedida abierta={midiendo} nombre={nombre} evento={{ id: ev.id, fecha }} alCerrar={() => setMidiendo(false)}
          alGuardar={() => { setMidiendo(false); setHecho(true); alCambio && alCambio(); }} />}
        {!hecho && !pasada && !futuro && ev.tipo === 'peso' && (
          <button data-no-puedo disabled={enviando} onClick={noPuedo} style={{ border: 'none', background: 'none', padding: '6px 0 0 40px', fontFamily: 'inherit', fontSize: 12.5, color: TEXT_MUTED, textDecoration: 'underline', textDecorationStyle: 'dotted', textUnderlineOffset: 3, cursor: 'pointer' }}>
            No tengo cómo pesarme
          </button>
        )}
        {error && <div style={{ fontSize: 12.5, color: '#B4533F', marginTop: 6 }}>{error}</div>}
      </div>
    );
  }

  return (
    <div style={{
      borderRadius: 12, padding: '12px 13px', background: hecho ? '#F1EEFA' : SURFACE,
      border: `1px solid ${hecho ? 'transparent' : '#DCD4F2'}`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ width: 34, height: 34, borderRadius: 99, background: '#EEE9FB', color: MORADO, display: 'grid', placeItems: 'center', flex: 'none' }}>
          <IconoEvento tipo={ev.tipo} size={18} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: v2 ? 15.5 : 14, fontWeight: 750, color: TEXT }}>{q.nombre}</div>
          {ev.tipo !== 'peso' && (ev.detalle || (ev.titulo && ev.titulo !== q.nombre)) && (
            <div style={{ fontSize: v2 ? 13 : 12, color: TEXT_LIGHT }}>{ev.detalle || ev.titulo}</div>
          )}
        </div>
        {hecho && <CheckCircle size={22} weight="fill" color="#46965A" aria-label="Hecho" />}
      </div>

      {!hecho && !futuro && !pasada && (
        ev.tipo === 'peso' ? (
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <input inputMode="decimal" value={peso} onChange={e => setPeso(e.target.value)} placeholder="Tu peso en kg"
              aria-label="Tu peso en kg" style={{
                flex: 1, height: 42, borderRadius: 12, border: '1px solid #DCD4F2', padding: '0 12px',
                fontSize: 16, fontFamily: 'inherit', outline: 'none', minWidth: 0,
              }} />
            <button disabled={enviando || !peso.trim()} onClick={() => marcar(peso)} style={{ ...botonPrimario, opacity: enviando || !peso.trim() ? 0.5 : 1 }}>
              {enviando ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        ) : ev.tipo === 'fotos' && lote25() ? (
          // Lote 26: las fotos se toman en la app (fotos de progreso). El
          // recordatorio se queda hasta que suba la foto de hoy: al guardarla,
          // la API marca este registro sola.
          <>
            <div style={{ fontSize: 13, color: TEXT_MUTED, marginTop: 10, lineHeight: 1.4 }}>Tómala aquí mismo: queda guardada con tu peso y tu coach la ve al momento.</div>
            <button data-tomar-foto-evento onClick={() => { try { window.dispatchEvent(new CustomEvent('mt:irFotos')); } catch (e) {} }}
              style={{ ...botonPrimario, width: '100%', marginTop: 10 }}>Tomar foto de hoy</button>
          </>
        ) : ev.tipo === 'fotos' && WHATSAPP_COACH ? (
          // Las fotos se mandan por WhatsApp: el botón abre el chat con el
          // mensaje listo y deja el registro marcado (el coach se entera).
          <>
            <div style={{ fontSize: 13, color: TEXT_MUTED, marginTop: 10, lineHeight: 1.4 }}>Mándale tus fotos a tu coach por WhatsApp. Al tocar, se abre el chat con el mensaje listo.</div>
            <a data-fotos-whatsapp href={`https://wa.me/${WHATSAPP_COACH}?text=${encodeURIComponent('Hola Mau! Te envío mis fotos de seguimiento 📸')}`}
              target="_blank" rel="noopener noreferrer" onClick={() => { if (!enviando) marcar(null); }}
              style={{ ...botonPrimario, width: '100%', marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', boxSizing: 'border-box', opacity: enviando ? 0.6 : 1 }}>
              {enviando ? 'Guardando…' : 'Enviar mis fotos por WhatsApp'}
            </a>
          </>
        ) : esMedicion ? (
          <>
            <button data-registrar-medicion disabled={enviando} onClick={() => setMidiendo(true)} style={{ ...botonPrimario, width: '100%', marginTop: 10 }}>Registrar peso y % de grasa</button>
            <HojaMedida abierta={midiendo} nombre={nombre} evento={{ id: ev.id, fecha }} alCerrar={() => setMidiendo(false)}
              alGuardar={() => { setMidiendo(false); setHecho(true); alCambio && alCambio(); }} />
          </>
        ) : (
          <button disabled={enviando} onClick={() => marcar(null)} style={{ ...botonPrimario, width: '100%', marginTop: 10, opacity: enviando ? 0.6 : 1 }}>
            {enviando ? 'Guardando…' : q.boton}
          </button>
        )
      )}
      {!hecho && futuro && (
        <div style={{ fontSize: 12.5, color: TEXT_LIGHT, marginTop: 8 }}>Lo marcas cuando llegue el día.</div>
      )}
      {hecho && (
        <div style={{ fontSize: 12.5, color: TEXT_MUTED, marginTop: 8 }}>
          {ev.tipo === 'peso' && peso ? `${peso} kg · ` : ''}Enviado a tu coach
          {ev.tipo === 'fotos' && !lote25() ? ' Si aún no se las mandaste, envíaselas por WhatsApp.' : ''}
        </div>
      )}
      {error && <div style={{ fontSize: 12.5, color: '#B4533F', marginTop: 6 }}>{error}</div>}
    </div>
  );
}

function Rot({ children }) {
  return (
    <div style={{
      fontSize: 12, fontWeight: 800, letterSpacing: '0.01em', color: TEXT_LIGHT, margin: '18px 0 8px',
    }}>{children}</div>
  );
}

const flecha = {
  width: 44, height: 44, borderRadius: 999, border: `1px solid ${BORDER}`,
  background: 'transparent', color: TEXT_MUTED, fontSize: 17, cursor: 'pointer',
  fontFamily: 'inherit', lineHeight: 1,
};
const botonSuave = {
  display: 'inline-flex', alignItems: 'center', gap: 7, height: 40, padding: '0 14px', borderRadius: 999,
  border: 'none', background: '#F2EFE8', color: TEXT, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 700,
};
const botonPrimario = {
  height: 42, padding: '0 16px', borderRadius: 12, border: 'none', background: TEXT, color: '#fff',
  cursor: 'pointer', fontFamily: 'inherit', fontSize: 14.5, fontWeight: 700,
};
// Dentro de «También hoy» los botones van grises: el negro (o el color de la
// sección) queda para lo principal del día.
const BOTON_GRIS = { background: '#EFF0F2', color: TEXT };

// Pesarse y medirse (% de grasa) es UN solo registro: una fila con «Registrar»
// que abre el formulario de peso y % de grasa. Junta lo de hoy, lo que quedó
// de días pasados y lo que pidió el coach; al guardar, todo queda hecho.
const esMedida = (t) => t === 'peso' || t === 'medidas' || t === 'medicion';
function FilaMedida({ eventos, coach, nombre, alCambio }) {
  const [abierta, setAbierta] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [quitado, setQuitado] = useState(false);
  const [error, setError] = useState(null);
  const pesos = eventos.filter(e => e.tipo === 'peso');
  const cierre = coach.find(x => x.id === 'cierre');
  const conGrasa = eventos.some(e => e.tipo !== 'peso') || coach.some(x => x.tipo !== 'peso');
  const titulo = cierre ? cierre.titulo : conGrasa ? 'Peso y % de grasa' : 'Peso';
  const atras = eventos.map(e => e.desde || e.pendiente_desde || e.fecha).filter(f => f < hoyLocal()).sort()[0];
  const sub = cierre ? cierre.sub : atras ? `Pendiente desde el ${diaCorto(atras)}`
    : (eventos.find(e => e.atrasado && e.detalle) || {}).detalle || (coach[0] && coach[0].sub) || '';
  // «No tengo cómo pesarme»: se quita el compromiso y el coach se entera.
  const noPuedo = async () => {
    setEnviando(true); setError(null);
    let bien = true;
    for (const e of pesos) {
      const r = await api.registrar(nombre, { evento_id: e.id, fecha: e.fecha, hecho: false, motivo: 'no_puedo' });
      if (!r.ok) bien = false;
    }
    setEnviando(false);
    if (!bien) { setError('No se guardó. Inténtalo en un momento.'); return; }
    setQuitado(true);
    alCambio && alCambio();
  };
  if (quitado && pesos.length === eventos.length && !coach.length) return (
    <div data-registro-quitado style={{ fontSize: 13, color: TEXT_MUTED }}>Listo: no se te vuelve a pedir. Tu coach ya lo sabe.</div>
  );
  return (
    <div data-fila-medida data-registro-compacto={conGrasa ? 'medidas' : 'peso'} data-eventos={eventos.map(e => e.id).join(',')}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ width: 30, height: 30, borderRadius: 99, background: '#EEE9FB', color: MORADO, display: 'grid', placeItems: 'center', flex: 'none' }}>
          <IconoEvento tipo="peso" size={16} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          {cierre && cierre.marca && <div data-marca-fila style={{ fontSize: 11.5, fontWeight: 750, color: '#8A6A10', lineHeight: 1.2, marginBottom: 1 }}>{cierre.marca}</div>}
          <div style={{ fontSize: 14.5, fontWeight: 750, color: TEXT, lineHeight: 1.2 }}>{titulo}</div>
          {sub && <div style={{ fontSize: 12, color: TEXT_LIGHT, lineHeight: 1.25 }}>{sub}</div>}
        </div>
        <button data-registrar-medida-hoy disabled={enviando} onClick={() => setAbierta(true)}
          style={{ ...botonPrimario, ...BOTON_GRIS, height: 36, padding: '0 14px', fontSize: 13.5, borderRadius: 12, flex: 'none' }}>Registrar</button>
      </div>
      {pesos.length > 0 && (
        <button data-no-puedo disabled={enviando} onClick={noPuedo} style={{ border: 'none', background: 'none', padding: '6px 0 0 40px', fontFamily: 'inherit', fontSize: 12.5, color: TEXT_MUTED, textDecoration: 'underline', textDecorationStyle: 'dotted', textUnderlineOffset: 3, cursor: 'pointer' }}>
          No tengo cómo pesarme
        </button>
      )}
      {error && <div style={{ fontSize: 12.5, color: '#B4533F', marginTop: 6 }}>{error}</div>}
      <HojaMedida abierta={abierta} nombre={nombre} eventos={eventos.map(e => ({ id: e.id, fecha: e.fecha }))}
        alCerrar={() => setAbierta(false)} alGuardar={() => { setAbierta(false); alCambio && alCambio(); }} />
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════
// CALENDARIO · visual nueva
//
// Dos vistas, y se recuerda la última:
//   · SEMANA — un renglón por día con todo escrito entero: la rutina, lo que
//     hay que registrar, lo del coach, lo que hizo. Es la que se lee.
//   · MES    — la foto del mes. Casillas altas para que el nombre quepa en
//     dos o tres líneas; lo demás, ícono.
//
// Los estados son dos, sin juzgar: POR HACER (borde azul) y HECHO (relleno
// azul). Un día que pasó sin entrenar no dice «la saltaste»: sigue por hacer,
// que se puede recuperar.
//
// Arrastrar: se mantiene el dedo sobre la rutina y se suelta en otro día.
// Va con eventos TÁCTILES y no con pointer: en el iPhone el scroll le roba el
// gesto al pointer a mitad de camino (llega un pointercancel) y el arrastre
// moría. Con touchmove no-pasivo, una vez que arrancó, el scroll se bloquea.
// ═════════════════════════════════════════════════════════════════════════
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS_V2 = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const AMBAR_PAGO = '#8A5A0C';
const lunesDeLocal = (f) => sumarDias(f, -((aFecha(f).getDay() + 6) % 7));
const cortaFecha = (f) => { const d = aFecha(f); return `${d.getDate()} ${MESES_CORTOS[d.getMonth()]}`; };
const unicos = (xs) => [...new Set(xs)];

function useArrastre(puedeMover, alSoltar) {
  const [arrastre, setEstado] = useState(null);
  const ref = useRef(null);
  const presion = useRef(null);
  const recien = useRef(0);   // para que el «click» que sigue a soltar no abra el día
  const set = (v) => { ref.current = v; setEstado(v); };
  const soltarRef = useRef(alSoltar);
  soltarRef.current = alSoltar;

  const empezar = (d, x, y) => {
    presion.current = { x, y, t: setTimeout(() => {
      presion.current = { activo: true };
      if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
      set({ desde: d.fecha, nombre: d.rutina.nombre, x, y, sobre: null });
    }, 380) };
  };
  const alTocar = (d) => (e) => { if (puedeMover(d) && e.touches && e.touches[0]) empezar(d, e.touches[0].clientX, e.touches[0].clientY); };
  const alRaton = (d) => (e) => { if (e.pointerType === 'mouse' && puedeMover(d)) empezar(d, e.clientX, e.clientY); };

  useEffect(() => {
    const sobreDe = (x, y) => {
      const el = document.elementFromPoint(x, y);
      const c = el && el.closest && el.closest('[data-fecha]');
      return c ? c.getAttribute('data-fecha') : null;
    };
    const mover = (x, y, e) => {
      const p = presion.current;
      if (!p) return;
      if (!p.activo) {
        // Se movió antes de tiempo: era scroll, no arrastre.
        if (Math.abs(x - p.x) > 8 || Math.abs(y - p.y) > 8) { clearTimeout(p.t); presion.current = null; }
        return;
      }
      if (e.cancelable) e.preventDefault();
      set({ ...ref.current, x, y, sobre: sobreDe(x, y) });
    };
    const fin = () => {
      const p = presion.current;
      presion.current = null;
      if (p && !p.activo) { clearTimeout(p.t); return; }
      const a = ref.current;
      if (!a) return;
      set(null);
      recien.current = Date.now();
      if (a.sobre && a.sobre !== a.desde) { vibrarL25('medio'); soltarRef.current(a.desde, a.sobre); }
    };
    const tm = (e) => { const t = e.touches && e.touches[0]; if (t) mover(t.clientX, t.clientY, e); };
    const pm = (e) => { if (e.pointerType === 'mouse') mover(e.clientX, e.clientY, e); };
    const pu = (e) => { if (e.pointerType === 'mouse') fin(); };
    window.addEventListener('touchmove', tm, { passive: false });
    window.addEventListener('touchend', fin);
    window.addEventListener('touchcancel', fin);
    window.addEventListener('pointermove', pm);
    window.addEventListener('pointerup', pu);
    return () => {
      window.removeEventListener('touchmove', tm);
      window.removeEventListener('touchend', fin);
      window.removeEventListener('touchcancel', fin);
      window.removeEventListener('pointermove', pm);
      window.removeEventListener('pointerup', pu);
    };
  }, []);
  const acabaDeSoltar = () => Date.now() - recien.current < 450;
  return { arrastre, alTocar, alRaton, acabaDeSoltar };
}

// La rutina: POR HACER con borde azul, HECHA rellena. `lineas`: cuántas
// líneas deja al nombre (en el mes, tres; en la semana, sin límite).
function ChipRutina({ nombre, hecha, movida, P, lineas, grande, arrastre, alTocar }) {
  return (
    <div {...(arrastre || {})} onClick={alTocar} onContextMenu={e => e.preventDefault()} data-chip={hecha ? 'hecha' : 'pendiente'} style={{
      display: grande ? 'flex' : lineas ? '-webkit-box' : 'block', alignItems: 'center', gap: 6,
      WebkitLineClamp: lineas || undefined, WebkitBoxOrient: lineas ? 'vertical' : undefined,
      overflow: 'hidden', wordBreak: 'normal', overflowWrap: 'break-word', letterSpacing: grande ? 'normal' : '-0.02em',
      background: hecha ? GRAFITO_CAL : '#FFFFFF', color: hecha ? '#fff' : P.ink,
      // Movida o añadida por el cliente: borde de puntitos (no rayas).
      border: `${movida && !hecha ? 2 : 1.5}px ${movida && !hecha ? 'dotted' : 'solid'} ${hecha ? GRAFITO_CAL : P.base}`,
      borderRadius: grande ? 12 : 6, padding: grande ? '8px 11px' : '3px 2px',
      fontSize: grande ? 15 : 13, fontWeight: 750, lineHeight: 1.18, textAlign: 'left',
      WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none', cursor: 'grab',
    }}>
      {grande && hecha && <Check size={16} weight="bold" color={AMARILLO_CAL} style={{ flex: 'none' }} />}
      {grande ? <span style={{ flex: 1, minWidth: 0 }}>{nombre}</span> : nombre}
    </div>
  );
}

function EstadoChip({ hecha, P }) {
  return (
    <span style={{
      flex: 'none', display: 'inline-flex', alignItems: 'center', gap: 4, height: 26, padding: '0 10px', borderRadius: 999,
      fontSize: 13, fontWeight: 750, background: hecha ? GRAFITO_CAL : '#FFFFFF', color: hecha ? '#fff' : P.ink,
      border: `1.5px solid ${hecha ? GRAFITO_CAL : P.base}`,
    }}>{hecha ? <><Check size={13} weight="bold" color={AMARILLO_CAL} /> Hecho</> : 'Por hacer'}</span>
  );
}

// Lo especial del día, arriba en la hoja: inicio o fin de ciclo, corte de pago.
function AvisosDia({ dia, fase, P }) {
  const items = [];
  if (dia.inicio_ciclo) items.push({ k: 'ini', Icono: Flag, color: P.ink, fondo: P.tint, texto: 'Empieza tu ciclo nuevo' });
  if (dia.fin_ciclo) items.push({ k: 'fin', Icono: FlagCheckered, color: P.ink, fondo: P.tint, texto: 'Último día de tu ciclo' });
  if (dia.corte_pago) items.push({ k: 'pago', Icono: CurrencyCircleDollar, color: AMBAR_PAGO, fondo: '#FBF1DC', texto: 'Fecha de corte de tu mensualidad' });
  if (!items.length) return null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
      {items.map(({ k, Icono, color, fondo, texto }) => (
        <div key={k} data-aviso-dia={k} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', borderRadius: 12, background: fondo, color, fontSize: 14.5, fontWeight: 700 }}>
          <Icono size={18} weight="fill" /> {texto}
        </div>
      ))}
    </div>
  );
}

// Los músculos que comparten dos rutinas, en nombre corto («Cuádriceps, Glúteo»).
const nombreMusculo = (m) => MUSCULO_POR_SLUG[m]?.corto || m;
const DIA_LARGO_V2 = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const diaDe = (f) => DIA_LARGO_V2[aFecha(f).getDay()];
const corto = (r) => (r ? (r.corto || nombreCorto(r.nombre)) : '');

// `modo`:
//   'mes' — el calendario: el mes, su leyenda y «Ten en cuenta».
//   'hoy' — la pantalla Hoy: lo que toca hoy (fuerza, registros, lo del
//           coach, añadir actividad) y debajo la semana en curso con detalle.
// Los meses ya traídos, por cliente, a nivel de módulo: al volver a Hoy o al
// Calendario se pinta lo último al instante y se refresca por detrás, sin el
// «cargando» de cada vez.
const cacheMeses = new Map();     // nombre → { 'YYYY-MM': respuesta }
const cacheCatalogo = new Map();  // nombre → catálogo de actividades

// Deja en caché los meses de la semana en curso (la app lo llama al abrir).
export async function precargarMeses(nombre) {
  const lunes = lunesDeLocal(hoyLocal());
  const meses = unicos([lunes.slice(0, 7), sumarDias(lunes, 6).slice(0, 7)]);
  await Promise.all(meses.map(async (m) => {
    if (cacheMeses.get(nombre)?.[m]) return;
    const r = await api.mes(nombre, m);
    if (r && r.ok) cacheMeses.set(nombre, { ...(cacheMeses.get(nombre) || {}), [m]: r });
  }));
}

function MesV2({ nombre, alEntrenar, modo = 'mes', ejerciciosDe = {}, videosHoy = [], partesDe = {}, alCambioHoy = null }) {
  // Mi ciclo (a prueba): los días de período y de energía baja en el mes.
  const ciclo = useMiCiclo(nombre);
  const cicloDe = (f) => (ciclo.activo ? ciclo.registros[f] : null);
  const P = paleta(true);
  const hoy = hoyLocal();
  const lunes = lunesDeLocal(hoy);
  const [ym, setYm] = useState(hoy.slice(0, 7));
  // Lo último que se vio de este mes y de los de esta semana (guardado en el
  // teléfono): el calendario abre al instante y se refresca por detrás.
  const [cache, setCacheEstado] = useState(() => cacheMeses.get(nombre) || (() => {
    const out = {};
    unicos([hoy.slice(0, 7), lunes.slice(0, 7), sumarDias(lunes, 6).slice(0, 7)]).forEach(m => { const g = guardado('mes', nombre, m); if (g && g.ok !== false) out[m] = g; });
    return out;
  })());
  const setCache = (f) => setCacheEstado(c => { const n = f(c); cacheMeses.set(nombre, n); return n; });
  const [error, setError] = useState(null);
  const [abierto, setAbierto] = useState(null);
  const [registrando, setRegistrando] = useState(null);
  const [diaSemana, setDiaSemana] = useState(null);     // el día abierto en «Tu semana»
  const [verSemana, setVerSemana] = useState(false);    // los siete días, uno por uno
  // Lo que se abre queda a la vista: la lista sale debajo de la fila, casi
  // siempre tapada por la barra, y parecía que el botón no hacía nada. Los
  // siete días suben con su título; un solo día sube lo justo para leerse.
  const semanaRef = useRef(null);
  useEffect(() => {
    if (!verSemana && !diaSemana) return undefined;
    const t = requestAnimationFrame(() => {
      const caja = semanaRef.current; if (!caja) return;
      const quieto = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
      const borde = verSemana ? caja.getBoundingClientRect().top - 64
        : caja.getBoundingClientRect().bottom + 16 - (window.innerHeight - 104);
      // Entreno se desplaza dentro de su propio contenedor, no en la página.
      let marco = caja.parentElement;
      while (marco && !(marco.scrollHeight > marco.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(marco).overflowY))) marco = marco.parentElement;
      if (borde > 4) (marco || window).scrollBy({ top: borde, behavior: quieto ? 'auto' : 'smooth' });
    });
    return () => cancelAnimationFrame(t);
  }, [verSemana, diaSemana]);
  const [directo, setDirecto] = useState(null);        // { ev, fecha }: lo que se tocó en «Tu semana»
  const [catalogo, setCatalogo] = useState(() => cacheCatalogo.get(nombre) || null);
  const [aviso, setAviso] = useState(null);
  const [confirmar, setConfirmar] = useState(null);     // { texto, si, accion }
  const [eligiendo, setEligiendo] = useState(null);     // fecha a la que se le añade rutina
  const [anadiendo, setAnadiendo] = useState(null);     // «¿Qué vas a añadir?» (fecha)
  const [soltada, setSoltada] = useState(null);         // arrastró una rutina a un día que ya tiene: { desde, hasta, choque }
  const [cambiando, setCambiando] = useState(null);     // «Cambiar o añadir» / «¿Qué hiciste ese día?» (fecha)
  // El calendario: «Mes» o «Semana». Siempre empieza en Mes (al entrar o al
  // volver de otra sección): es la vista que ordena el resto.
  const [vista, setVista] = useState('mes');
  const [lunesVer, setLunesVer] = useState(() => lunesDeLocal(hoyLocal()));
  const [ayuda, setAyuda] = useState(false);
  const [hojaAus, setHojaAus] = useState(null);         // { ausencia }: la hoja «Voy a estar fuera»

  const cargar = async (mes) => {
    setError(null);
    const r = await api.mes(nombre, mes);
    // Sin red pero con el mes guardado: se queda lo guardado, sin error.
    if (!r.ok) { if (!cacheMeses.get(nombre)?.[mes] && !cache[mes]) setError(r.motivo || 'error'); return; }
    setCache(c => ({ ...c, [mes]: r }));
  };
  const semana = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const semanaVer = Array.from({ length: 7 }, (_, i) => sumarDias(lunesVer, i));
  const hace7 = sumarDias(hoy, -7);
  const necesarios = modo === 'hoy' ? unicos([hace7.slice(0, 7), semana[0].slice(0, 7), semana[6].slice(0, 7)])
    : unicos([ym, hace7.slice(0, 7), semana[0].slice(0, 7), semana[6].slice(0, 7), ...(vista === 'semana' ? [semanaVer[0].slice(0, 7), semanaVer[6].slice(0, 7)] : [])]);
  // Lo que no está se trae; lo que ya estaba guardado se refresca por detrás
  // una vez por visita (cada vez que se entra), sin tapar la pantalla.
  const refrescados = useRef(new Set());
  useEffect(() => {
    necesarios.forEach(m => {
      const k = `${nombre}|${m}`;
      if (!refrescados.current.has(k)) { refrescados.current.add(k); cargar(m); }
    });
    /* eslint-disable-next-line */
  }, [necesarios.join(), nombre]);
  useAlVolverRed(() => necesarios.forEach(m => cargar(m)));
  useEffect(() => {
    api.catalogo(nombre).then(r => {
      if (!r.ok && cacheCatalogo.has(nombre)) return;
      const c = r.ok && r.catalogo?.length ? r.catalogo : CATALOGO_MINIMO;
      cacheCatalogo.set(nombre, c); setCatalogo(c);
    });
  }, [nombre]);
  useEffect(() => { if (!aviso || aviso.cargando) return; const t = setTimeout(() => setAviso(null), 3600); return () => clearTimeout(t); }, [aviso]);

  const porFecha = useMemo(() => {
    const out = {};
    Object.values(cache).forEach(c => (c.dias || []).forEach(d => { out[d.fecha] = d; }));
    return out;
  }, [cache]);
  const base = cache[hoy.slice(0, 7)] || cache[necesarios[0]] || {};
  const fase = base.fase || null;
  const rutinasCiclo = base.rutinas || [];
  const musculosDe = useMemo(() => Object.fromEntries(rutinasCiclo.map(r => [r.id, r.musculos || []])), [rutinasCiclo]);
  const listo = necesarios.every(m => cache[m]);
  const enSemana = (f) => f >= semana[0] && f <= semana[6];
  // Se puede cambiar de esta semana en adelante (dentro del ciclo: los días
  // del ciclo traen su número de semana). Las semanas que ya pasaron, no.
  // También los 7 días anteriores: lo que hizo y no anotó, lo que cambió.
  const editableDesde = base.editable_desde || hace7;
  const editable = (f) => !!f && f >= editableDesde;
  const recargar = (fechas) => unicos(fechas.map(f => f.slice(0, 7))).forEach(cargar);

  // Se mueve lo de esta semana (también un día que ya pasó: si perdiste el
  // lunes, lo pasas al jueves para compensar) y lo de las semanas que vienen,
  // sin hacer, y que sea del plan (lo añadido se quita y se vuelve a añadir).
  // Hecha con la de respaldo en su lugar: cuenta como hecha, pero la rutina
  // del día no se pierde (se puede pasar a otro día).
  const puedeMover = (d) => !!(d && d.rutina && !d.extra && !d.fija && (!d.hecho || d.hecho.reemplazo) && d.estado !== 'completada' && editable(d.fecha));
  const puedeAgregar = (d) => !!(d && !d.rutina && !d.hecho && !d.ausencia && d.semana && editable(d.fecha) && rutinasCiclo.length);
  // Plan B: las rutinas de respaldo se hacen HOY (empezarla es hacerla).
  const respaldos = base.respaldo || [];
  const puedeRespaldo = (d) => !!(d && d.fecha <= hoy && editable(d.fecha) && respaldos.length && d.estado !== 'completada' && !d.hecho);
  // Un solo botón «Añadir cardio, deporte u otra rutina». Si solo hay una
  // cosa posible, va directo a ella (sin respaldo ni día libre: cardio).
  const opcionesAnadir = (d, f) => ({
    respaldo: puedeRespaldo(d), ciclo: puedeAgregar(d),
    cardio: !!f && f <= hoy && editable(f),
  });
  // Un día con su rutina: «Cambiar o añadir» (o, si ya pasó, «¿Qué hiciste
  // ese día?»): cambiarla por otra, sumar otra, Plan B, cardio, moverla.
  const conCambio = (d, f) => !!(d && d.rutina && !d.hecho?.reemplazo && editable(f) && d.semana);
  const anadirEn = (f) => {
    const d = porFecha[f];
    if (conCambio(d, f)) { setCambiando(f); return; }
    const o = opcionesAnadir(d, f);
    if (!o.respaldo && !o.ciclo) { if (o.cardio) setRegistrando(f); return; }
    if (!o.respaldo && !o.cardio) { setEligiendo(f); return; }
    setAnadiendo(f);
  };
  const textoAnadir = (d, f) => {
    if (conCambio(d, f)) return f < hoy ? '¿Qué hiciste ese día?' : 'Cambiar o añadir';
    const o = opcionesAnadir(d, f);
    if (o.respaldo || o.ciclo) return o.cardio ? 'Añadir cardio, deporte u otra rutina' : 'Añadir una rutina';
    return o.cardio ? 'Añadir cardio o deporte' : null;
  };

  // ¿Queda pegada a una rutina que trabaja lo mismo? Mira el día anterior y
  // el siguiente (como quedarían después del cambio). No bloquea: avisa.
  const choque = (fecha, rutinaId, cambios = {}) => {
    const rutinaEn = (f) => (f in cambios ? cambios[f] : porFecha[f]?.rutina?.id || porFecha[f]?.hecho?.id || null);
    const mias = new Set(musculosDe[rutinaId] || []);
    for (const f of [sumarDias(fecha, -1), sumarDias(fecha, 1)]) {
      const otra = rutinaEn(f);
      if (!otra) continue;
      const comunes = (musculosDe[otra] || []).filter(m => mias.has(m));
      if (otra === rutinaId || comunes.length >= 2) {
        const nom = rutinasCiclo.find(r => r.id === otra);
        return { dia: diaDe(f), rutina: nom ? corto(nom) : 'otra rutina', musculos: comunes.slice(0, 3).map(nombreMusculo) };
      }
    }
    return null;
  };
  const textoChoque = (c, verbo) => `El ${c.dia} haces ${c.rutina}, que trabaja lo mismo${c.musculos.length ? ` (${c.musculos.join(', ')})` : ''}. `
    + `Lo ideal es dejar al menos un día de descanso entre rutinas que trabajan los mismos músculos. ¿${verbo} igual?`;

  // Cambia el calendario ya y devuelve cómo deshacerlo.
  const alInstante = (cambios) => {
    const antes = {};
    setCache(c => {
      const n = { ...c };
      Object.keys(n).forEach(m => {
        const dias = aplicarCambios(n[m].dias, cambios);
        if (dias !== n[m].dias) { antes[m] = n[m]; n[m] = { ...n[m], dias }; }
      });
      return n;
    });
    return () => setCache(c => ({ ...c, ...antes }));
  };
  const hacerMover = async (desde, hasta) => {
    const d = porFecha[desde];
    const deshacer = alInstante(cambiosDeMover(d, porFecha[hasta] || { fecha: hasta }));
    setAbierto(null);
    setAviso(ACTUALIZANDO);
    const r = await api.mover(nombre, { desde, hasta, rutina_id: d.rutina.id });
    if (!r.ok) {
      deshacer();
      setAviso({
        semana_pasada: 'Las semanas que ya pasaron no se cambian.',
        fuera_de_fase: 'Ese día está fuera de tu ciclo.',
        ya_entrenada: r.rutina ? `${r.rutina} ya está hecha el ${fechaLarga(r.fecha || hasta)}: esa no se mueve.` : 'Esa rutina ya está hecha: no se mueve.',
        es_extra: 'Una rutina que añadiste no se mueve: quítala y añádela en el otro día.',
        sin_tabla: 'Mover días aún no está disponible. Avísale a tu coach.',
      }[r.motivo] || 'No se movió. Inténtalo en un momento.');
      return;
    }
    setAviso(r.intercambio ? `${corto(r.movida)} ↔ ${corto(r.intercambio)}` : `${corto(r.movida)} → ${fechaLarga(hasta)}`);
    setAbierto(null);
    recargar([desde, hasta]);
  };
  const moverRutina = (desde, hasta) => {
    const d = porFecha[desde];
    if (!d || !d.rutina || desde === hasta) return;
    if (!editable(hasta)) { setAviso('Las semanas que ya pasaron no se cambian.'); return; }
    if (porFecha[hasta] && !porFecha[hasta].semana) { setAviso('Ese día está fuera de tu ciclo.'); return; }
    const destino = porFecha[hasta]?.rutina?.id || null;
    const c = choque(hasta, d.rutina.id, { [desde]: destino, [hasta]: d.rutina.id });
    // El destino ya tiene fuerza: las mismas opciones que al tocar el día
    // (intercambiarlas, hacer las dos o dejar solo la que llega).
    // (Lo complementario, el cardio o un deporte de ese día no preguntan nada:
    // conviven con la fuerza que llega.)
    const dest = porFecha[hasta];
    if (dest?.rutina) {
      if (dest.extra) { setAviso(`Ese día añadiste ${corto(dest.rutina)}. Quítala primero o elige otro día.`); return; }
      if (dest.rutina.id === d.rutina.id) { setAviso(`El ${diaDe(hasta)} ya tiene ${corto(d.rutina)}.`); return; }
      if (dest.estado === 'completada' && dest.segunda) { setAviso('Ese día ya tiene dos rutinas.'); return; }
      setAbierto(null);
      setSoltada({ desde, hasta, choque: c });
      return;
    }
    if (c) { setConfirmar({ texto: textoChoque(c, 'Moverla'), si: 'Moverla igual', accion: () => hacerMover(desde, hasta) }); return; }
    hacerMover(desde, hasta);
  };
  const hacerAgregar = async (fecha, rutinaId) => {
    const rut = rutinasCiclo.find(x => x.id === rutinaId);
    const deshacer = alInstante({ [fecha]: { rutina: rut ? { id: rut.id, nombre: rut.nombre, corto: rut.corto } : { id: rutinaId, nombre: 'Rutina' }, extra: true, movida: true } });
    setEligiendo(null);
    setAbierto(null);
    setAviso(ACTUALIZANDO);
    const r = await api.agregarRutina(nombre, { fecha, rutina_id: rutinaId });
    if (!r.ok) {
      deshacer();
      setAviso({
        ocupado: 'Ese día ya tiene rutina.', semana_pasada: 'Las semanas que ya pasaron no se cambian.', fuera_de_fase: 'Ese día está fuera de tu ciclo.',
        sin_tabla: 'Añadir rutinas aún no está disponible. Avísale a tu coach.',
      }[r.motivo] || 'No se añadió. Inténtalo en un momento.');
      return;
    }
    setAviso(`${corto(r.agregada)} añadida el ${diaDe(fecha)}`);
    setAbierto(null);
    recargar([fecha]);
  };
  const agregarRutina = (fecha, rutinaId) => {
    const c = choque(fecha, rutinaId);
    if (c) { setConfirmar({ texto: textoChoque(c, 'Añadirla'), si: 'Añadirla igual', accion: () => hacerAgregar(fecha, rutinaId) }); return; }
    hacerAgregar(fecha, rutinaId);
  };
  const quitarRutina = async (fecha) => {
    const deshacer = alInstante({ [fecha]: { rutina: null, extra: false, movida: false } });
    setAbierto(null);
    setAviso(ACTUALIZANDO);
    const r = await api.quitarRutina(nombre, { fecha });
    if (!r.ok) { deshacer(); setAviso(r.motivo === 'ya_entrenada' ? 'Ya la entrenaste: queda en tu registro.' : 'No se quitó. Inténtalo en un momento.'); return; }
    setAviso('Rutina quitada. Ese día vuelve a estar libre.');
    setAbierto(null);
    recargar([fecha]);
  };

  // ── Cambiar o añadir ──
  // Abrir una rutina para anotar lo que hizo un día que ya pasó.
  const entrenarEl = (id, f) => (f < hoy ? alEntrenar(id, null, null, { fecha: f, atrasada: true }) : alEntrenar(id));
  // El día de esa semana en que cae otra rutina (para traerla o intercambiar):
  // primero los que vienen, luego los de antes; sin hacer y editables.
  const diaDeRutina = (rutinaId, f) => {
    const l = lunesDeLocal(f);
    const cand = Array.from({ length: 7 }, (_, i) => sumarDias(l, i))
      .filter(x => x !== f && editable(x) && porFecha[x]?.rutina?.id === rutinaId && !porFecha[x].extra && porFecha[x].estado !== 'completada');
    return cand.find(x => x > f) || cand.reverse().find(x => x < f) || null;
  };
  const MOTIVOS_CAMBIO = {
    semana_pasada: 'Solo puedes cambiar hasta 7 días atrás.', fuera_de_fase: 'Ese día está fuera de tu ciclo.', ya_doble: 'Ese día ya tiene dos rutinas.',
    misma: 'Ya es esa rutina.', ya_entrenada: 'Esa rutina ya está hecha: no se cambia.', ocupado: 'Ese día ya tiene rutina.', sin_dia: 'Esa rutina no está en esta semana.',
    sin_tabla: 'Aún no disponible. Avísale a tu coach.',
  };
  const recargarTodo = () => recargar(unicos([...necesarios.map(m => `${m}-01`)]));
  const hacerCambio = async (f, rutinaId, despues, destino, desde) => {
    setCambiando(null); setAbierto(null); setAviso(ACTUALIZANDO);
    const r = await api.cambiarRutina(nombre, { fecha: f, rutina_id: rutinaId, despues, destino, desde });
    if (!r.ok) { setAviso(MOTIVOS_CAMBIO[r.motivo] || 'No se cambió. Inténtalo en un momento.'); return; }
    setAviso(f < hoy ? `Listo: ${diaDe(f)} hiciste ${corto(r.nueva)}` : `${corto(r.nueva)} ${f === hoy ? 'hoy' : `el ${diaDe(f)}`}${r.vieja?.a ? ` · ${corto(r.vieja)} → ${diaDe(r.vieja.a)}` : despues === 'quitar' ? ` · ${corto(r.vieja)} no va esta semana` : ''}`);
    recargarTodo();
    if (f < hoy) entrenarEl(rutinaId, f);
  };
  const hacerSumar = async (f, rutinaId, traer, desde) => {
    setCambiando(null); setAbierto(null); setAviso(ACTUALIZANDO);
    const r = await api.agregarRutina(nombre, { fecha: f, rutina_id: rutinaId, ademas: true, traer, desde });
    if (!r.ok) { setAviso(MOTIVOS_CAMBIO[r.motivo] || 'No se sumó. Inténtalo en un momento.'); return; }
    setAviso(`${corto(r.agregada)} sumada ${f === hoy ? 'a hoy' : `al ${diaDe(f)}`}${r.traida ? ` · el ${diaDe(r.traida)} queda libre` : ''}`);
    recargarTodo();
    if (f < hoy) entrenarEl(rutinaId, f);
  };
  const quitarSegunda = (f) => quitarRutina(f);

  const { arrastre, alTocar, alRaton, acabaDeSoltar } = useArrastre(puedeMover, moverRutina);
  const abrir = (f) => { if (!arrastre && !acabaDeSoltar()) setAbierto(f); };
  // En «Tu semana», cada cosa del día abre directo lo suyo (no la hoja del
  // día): la rutina, pesarse, las fotos o el cardio.
  const tocar = (fn) => { if (!arrastre && !acabaDeSoltar()) fn(); };
  const abrirEvento = (ev, f) => tocar(() => {
    // El cardio solo se registra el día que llega y en la semana en curso;
    // si no, no abre nada (lo que es ya se lee en la fila).
    if (ev.tipo === 'actividad' && (f > hoy || !editable(f) || ev.hecho)) return;
    setDirecto({ ev, fecha: f });
  });
  const arrastrable = (d) => (puedeMover(d) ? { onTouchStart: alTocar(d), onPointerDown: alRaton(d) } : null);

  const [y, m] = ym.split('-').map(Number);
  const cambiarMes = (delta) => { const d = new Date(y, m - 1 + delta, 1); setYm(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); };
  // La primera y la última fila se completan con los días del mes vecino si
  // ya están cargados (la semana en curso siempre lo está): a fin de mes se
  // puede mover del miércoles 30 al jueves 1 sin cambiar de pantalla.
  const celdas = useMemo(() => {
    const c = cache[ym];
    if (!c || !c.dias.length) return [];
    const primero = c.dias[0].fecha, ultimo = c.dias[c.dias.length - 1].fecha;
    const huecos = (aFecha(primero).getDay() + 6) % 7;
    const antes = Array.from({ length: huecos }, (_, i) => porFecha[sumarDias(primero, i - huecos)] || null);
    const colas = (7 - ((huecos + c.dias.length) % 7)) % 7;
    const despues = Array.from({ length: colas }, (_, i) => porFecha[sumarDias(ultimo, i + 1)] || null);
    return [...antes, ...c.dias, ...despues];
  }, [cache, ym, porFecha]);
  const dHoy = porFecha[hoy];
  const dHoySemana = dHoy?.semana || null;
  const semanasFase = fase?.desde && fase?.hasta ? Math.ceil((aFecha(fase.hasta) - aFecha(fase.desde)) / 864e5 / 7) : null;

  return (
    <div data-calendario-v2={modo} style={{ touchAction: arrastre ? 'none' : undefined }}>
      {modo === 'mes' && (
        <div data-cal-cabecera style={{ marginTop: -10 }}>
          <Segmentado valor={vista} alCambiar={setVista} opciones={[['mes', 'Mes'], ['semana', 'Semana']]} />
        </div>
      )}

      {error && <Fallo motivo={error} alReintentar={() => necesarios.forEach(cargar)} />}
      {!listo && !error && <Cargando />}

      {/* ── HOY TE TOCA ── */}
      {listo && modo === 'hoy' && (
        <HoyTeToca dia={dHoy} P={P} nombre={nombre} ejerciciosDe={ejerciciosDe} partesDe={partesDe} videosHoy={videosHoy} pendientes={(cache[hoy.slice(0, 7)] || {}).pendientes || []} delCoach={(cache[hoy.slice(0, 7)] || {}).del_coach || null}
          alEntrenar={alEntrenar} alRegistrarActividad={() => anadirEn(hoy)} textoAnadir={textoAnadir(dHoy, hoy)}
          alReabrir={async (id) => { const r = await api.reabrir(nombre, id, hoy); if (r && r.ok) { await cargar(hoy.slice(0, 7)); alEntrenar(id); } }}
          alQuitar={dHoy?.extra ? () => quitarRutina(hoy) : null}
          alQuitarSegunda={dHoy?.segunda ? () => quitarSegunda(hoy) : null}
          alCambio={() => { recargar([hoy]); alCambioHoy?.(); }} />
      )}

      {listo && modo === 'hoy' && (
        <>
          {/* Sin línea: lo separa el título y el espacio, como en el Dash. */}
          <div ref={semanaRef}>
          <h2 style={{ fontSize: 22, fontWeight: 750, color: TEXT, letterSpacing: '-0.02em', margin: '18px 2px 12px' }}>Tu semana</h2>
          {enPrueba() && <SemanaEnFila semana={semana} porFecha={porFecha} hoy={hoy} elegido={diaSemana} alElegir={(f) => setDiaSemana(x => (x === f ? null : f))}
            abierta={verSemana} alAbrir={() => { setVerSemana(v => !v); setDiaSemana(null); }} />}
          <div data-vista="semana" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: enPrueba() ? 8 : 0 }}>
            {semana.map((f, i) => {
              const d = porFecha[f];
              if (enPrueba() && !verSemana && diaSemana !== f) return null;
              return <FilaDiaV2 key={f} fecha={f} etiqueta={DIAS_V2[i]} dia={d} P={P} hoy={hoy} fase={fase} sinRegistrosHoy
                sobre={arrastre && arrastre.sobre === f && arrastre.desde !== f} origen={arrastre && arrastre.desde === f}
                arrastrable={arrastrable(d)}
                alEntrenar={(id, plan, hechaEl) => tocar(() => alEntrenar(id, plan, hechaEl))} alEvento={(ev) => abrirEvento(ev, f)} />;
            })}
          </div>
          </div>
        </>
      )}

      {/* ── EL MES: tarjeta de cristal; cada día dice su rutina ── */}
      {listo && modo === 'mes' && vista === 'mes' && (
        <div data-vista="mes" style={vidrioCal}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 2px 8px' }}>
            <button onClick={() => cambiarMes(-1)} aria-label="Anterior" style={flechaCal}><CaretLeft size={17} weight="bold" /></button>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 750, fontSize: 16, color: TEXT, }}>{MESES[m - 1].charAt(0).toUpperCase() + MESES[m - 1].slice(1)} {y}</div>
              {ym !== hoy.slice(0, 7) && (
                <button onClick={() => setYm(hoy.slice(0, 7))} style={{ border: 'none', background: 'none', color: TEXT_MUTED, fontWeight: 700, fontSize: 12.5, cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}>Volver a hoy</button>
              )}
            </div>
            <button onClick={() => cambiarMes(1)} aria-label="Siguiente" style={flechaCal}><CaretRight size={17} weight="bold" /></button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', columnGap: 3, marginBottom: 2 }}>
            {DIAS_V2.map(d => (
              <div key={d} style={{ fontSize: 12, fontWeight: 700, color: P.base, padding: '0 4px', letterSpacing: '.02em' }}>{d}</div>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', columnGap: 3 }}>
            {celdas.map((d, i) => d
              ? <CeldaCal key={d.fecha} dia={d} P={P} hoy={hoy} ajeno={d.fecha.slice(0, 7) !== ym} ciclo={cicloDe(d.fecha)}
                  sobre={arrastre && arrastre.sobre === d.fecha && arrastre.desde !== d.fecha}
                  origen={arrastre && arrastre.desde === d.fecha}
                  arrastrable={arrastrable(d)} alTocar={() => abrir(d.fecha)} />
              : <div key={`h${i}`} style={{ borderTop: '0.5px solid rgba(60,60,67,0.16)' }} />)}
          </div>
          <LeyendaCal ciclo={ciclo.activo} />
        </div>
      )}

      {/* ── LA SEMANA: cada día con su rutina y su estado, de un vistazo ── */}
      {listo && modo === 'mes' && vista === 'semana' && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '0 2px 10px' }}>
            <button onClick={() => setLunesVer(sumarDias(lunesVer, -7))} aria-label="Semana anterior" style={flechaCal}><CaretLeft size={17} weight="bold" /></button>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 750, fontSize: 16, color: TEXT }}>{cortaFecha(semanaVer[0])} – {cortaFecha(semanaVer[6])}</div>
              {lunesVer !== lunes && <button onClick={() => setLunesVer(lunes)} style={{ border: 'none', background: 'none', color: TEXT_MUTED, fontWeight: 700, fontSize: 12.5, cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}>Volver a esta semana</button>}
            </div>
            <button onClick={() => setLunesVer(sumarDias(lunesVer, 7))} aria-label="Semana siguiente" style={flechaCal}><CaretRight size={17} weight="bold" /></button>
          </div>
          <div data-vista="semana-cal" style={{ ...vidrioCal, padding: '4px 0' }}>
            {semanaVer.map((f, i) => {
              const d = porFecha[f];
              return <FilaSemanaCal key={f} primera={i === 0} fecha={f} etiqueta={DIAS_V2[i]} dia={d} P={P} hoy={hoy} fase={fase} ejerciciosDe={ejerciciosDe}
                sobre={arrastre && arrastre.sobre === f && arrastre.desde !== f} origen={arrastre && arrastre.desde === f}
                arrastrable={arrastrable(d)} alTocar={() => d && abrir(f)}
                alAgregar={puedeAgregar(d) ? () => setEligiendo(f) : null} />;
            })}
          </div>
          <ResumenSemana dias={semanaVer.map(f => porFecha[f]).filter(Boolean)} />
        </>
      )}

      {listo && modo === 'mes' && (
        <AusenciasCalendario ausencias={ausenciasVigentes(Object.values(cache), hoy)}
          alNueva={() => setHojaAus({ ausencia: null })} alEditar={(a) => setHojaAus({ ausencia: a })} />
      )}
      <HojaAusencia abierta={!!hojaAus} nombre={nombre} ausencia={hojaAus ? hojaAus.ausencia : null} alCerrar={() => setHojaAus(null)}
        alGuardar={(a, como) => {
          setHojaAus(null);
          setAviso(como === 'quitada' ? 'Listo: esos días vuelven a contar.' : 'Enviado a tu coach.');
          // Los meses que toca, y los que ya estaban en pantalla.
          const meses = new Set(necesarios);
          for (let f = a.desde; f && f <= a.hasta; f = sumarDias(f.slice(0, 7) + '-01', 32).slice(0, 7) + '-01') meses.add(f.slice(0, 7));
          meses.forEach(cargar);
        }} />

      {listo && modo === 'mes' && (
        <button data-ten-en-cuenta onClick={() => setAyuda(true)} style={{ ...vidrioCal, marginTop: 12, width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
          <Info size={22} weight="fill" color={TEXT} />
          <span style={{ flex: 1, fontSize: 15, fontWeight: 650, color: TEXT }}>Cómo mover o añadir rutinas</span>
          <CaretRight size={15} weight="bold" color="#8E8E93" />
        </button>
      )}
      <Hoja abierta={ayuda} alCerrar={() => setAyuda(false)} titulo="Calendario · Cómo mover o añadir rutinas" alto="72vh">
        <TenEnCuenta />
      </Hoja>

      {arrastre && (
        <div aria-hidden data-fantasma style={{
          position: 'fixed', left: arrastre.x, top: arrastre.y, transform: 'translate(-50%, -130%)', zIndex: 90,
          pointerEvents: 'none', background: P.base, color: '#fff', borderRadius: 12, padding: '8px 12px',
          fontSize: 14, fontWeight: 800, boxShadow: '0 2px 6px rgba(31,31,31,0.10), 0 12px 30px rgba(31,31,31,0.18)', whiteSpace: 'nowrap',
        }}>{nombreCorto(arrastre.nombre)}</div>
      )}
      <AvisoFlotante aviso={aviso} />

      {/* Por portal: tiene que quedar encima de la hoja de elegir rutina,
          que también va a <body>. */}
      {confirmar && createPortal(
        <div role="dialog" aria-label="Aviso de descanso" onClick={() => setConfirmar(null)} style={{
          position: 'fixed', inset: 0, zIndex: 95, background: 'rgba(31,31,31,0.38)', display: 'grid', placeItems: 'center', padding: 22,
        }}>
          <div onClick={e => e.stopPropagation()} data-confirmar style={{ background: '#fff', borderRadius: 28, padding: '20px 20px 16px', maxWidth: 380, boxShadow: '0 16px 44px rgba(31,31,31,0.20)' }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: TEXT, letterSpacing: '-0.01em' }}>{confirmar.titulo || 'Deja descansar esos músculos'}</div>
            <div style={{ fontSize: 14.5, color: TEXT_MUTED, marginTop: 8, lineHeight: 1.5 }}>{confirmar.texto}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button onClick={() => setConfirmar(null)} style={{ ...botonPrimario, flex: 1, background: TEXT }}>Mejor no</button>
              <button onClick={() => { const a = confirmar.accion; setConfirmar(null); a(); }} style={{ ...botonSuave, flex: 1, justifyContent: 'center', height: 42, borderRadius: 12 }}>{confirmar.si}</button>
            </div>
          </div>
        </div>, document.body
      )}

      <Hoja abierta={!!eligiendo} alCerrar={() => setEligiendo(null)} titulo={eligiendo ? `Añadir una rutina · ${fechaLarga(eligiendo)}` : ''} alto="70vh">
        <div style={{ fontSize: 14, color: TEXT_MUTED, marginBottom: 12, lineHeight: 1.45 }}>
          Solo cambia ese día: tu plan base no se toca. Evita repetir los mismos músculos dos días seguidos.
        </div>
        <div data-elegir-rutina style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rutinasCiclo.map(r => (
            <button key={r.id} onClick={() => agregarRutina(eligiendo, r.id)} style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 12, border: `1.5px solid ${P.base}`,
              background: '#fff', color: P.ink, fontFamily: 'inherit', fontSize: 15.5, fontWeight: 750, cursor: 'pointer', textAlign: 'left',
            }}>
              <Plus size={16} weight="bold" /> <span style={{ flex: 1 }}>{corto(r)}</span>
              {r.musculos?.length > 0 && <span style={{ fontSize: 12, fontWeight: 600, color: TEXT_LIGHT }}>{r.musculos.slice(0, 2).map(nombreMusculo).join(', ')}</span>}
            </button>
          ))}
        </div>
      </Hoja>

      <HojaCambiar fecha={cambiando} dia={cambiando ? porFecha[cambiando] : null} P={P} hoy={hoy}
        rutinas={rutinasCiclo} musculosDe={musculosDe} respaldos={respaldos} porFecha={porFecha}
        diaDeRutina={diaDeRutina} puedeMover={cambiando ? puedeMover(porFecha[cambiando]) : false}
        destinos={cambiando ? Array.from({ length: 14 }, (_, i) => sumarDias(lunesDeLocal(cambiando), i)).filter(f => f !== cambiando && f >= hoy && editable(f) && porFecha[f]?.semana && !porFecha[f].hecho && porFecha[f].estado !== 'completada') : []}
        libres={cambiando ? Array.from({ length: 7 }, (_, i) => sumarDias(lunesDeLocal(cambiando), i)).filter(f => f !== cambiando && editable(f) && porFecha[f]?.semana && !porFecha[f].rutina && !porFecha[f].hecho) : []}
        alCerrar={() => setCambiando(null)}
        alCambiar={(id, despues, destino) => hacerCambio(cambiando, id, despues, destino)}
        alSumar={(id, traer) => hacerSumar(cambiando, id, traer)}
        alRespaldo={(id) => { const f = cambiando; setCambiando(null); entrenarEl(id, f); }}
        alAtrasada={() => { const f = cambiando; setCambiando(null); entrenarEl(porFecha[f].rutina.id, f); }}
        alCardio={() => { const f = cambiando; setCambiando(null); setRegistrando(f); }}
        alMover={(hasta) => { const f = cambiando; setCambiando(null); moverRutina(f, hasta); }} />

      <HojaSoltar de={soltada} P={P} hoy={hoy} porFecha={porFecha} musculosDe={musculosDe}
        libres={soltada ? Array.from({ length: 7 }, (_, i) => sumarDias(lunesDeLocal(soltada.hasta), i)).filter(f => f !== soltada.hasta && f !== soltada.desde && f >= hoy && editable(f) && porFecha[f]?.semana && !porFecha[f].rutina && !porFecha[f].hecho && !porFecha[f].ausencia) : []}
        alCerrar={() => setSoltada(null)}
        alIntercambiar={() => { const s = soltada; setSoltada(null); hacerMover(s.desde, s.hasta); }}
        alLasDos={() => { const s = soltada; setSoltada(null); hacerSumar(s.hasta, porFecha[s.desde].rutina.id, true, s.desde); }}
        alSolo={(destino) => { const s = soltada; setSoltada(null); hacerCambio(s.hasta, porFecha[s.desde].rutina.id, destino ? 'otro_dia' : 'quitar', destino || undefined, s.desde); }} />

      <HojaAnadir fecha={anadiendo} dia={anadiendo ? porFecha[anadiendo] : null} P={P}
        opciones={anadiendo ? opcionesAnadir(porFecha[anadiendo], anadiendo) : null} respaldos={respaldos}
        alCerrar={() => setAnadiendo(null)}
        alCardio={() => { const f = anadiendo; setAnadiendo(null); setRegistrando(f); }}
        alCiclo={() => { const f = anadiendo; setAnadiendo(null); setEligiendo(f); }}
        alRespaldo={(id) => { const f = anadiendo; setAnadiendo(null); entrenarEl(id, f); }} />

      <HojaDia
        dia={abierto ? porFecha[abierto] : null} P={P} v2 fase={fase}
        nombre={nombre} catalogo={catalogo} porFecha={porFecha}
        puedeMover={puedeMover(abierto ? porFecha[abierto] : null)}
        destinosSemana={abierto ? Array.from({ length: 14 }, (_, i) => sumarDias(lunesDeLocal(abierto), i)).filter(editable) : semana}
        alAgregarRutina={abierto && puedeAgregar(porFecha[abierto]) ? () => setEligiendo(abierto) : null}
        textoAnadir={abierto ? textoAnadir(porFecha[abierto], abierto) : null}
        alAnadir={() => { const f = abierto; setAbierto(null); anadirEn(f); }}
        alQuitarRutina={abierto && porFecha[abierto]?.extra ? () => quitarRutina(abierto) : null}
        alQuitarSegunda={abierto && porFecha[abierto]?.segunda && editable(abierto) ? () => quitarSegunda(abierto) : null}
        alEntrenarEl={(id) => { const f = abierto; setAbierto(null); entrenarEl(id, f); }}
        editableDesde={editableDesde}
        alCerrar={() => setAbierto(null)}
        alEntrenar={(id, plan, hechaEl) => { setAbierto(null); alEntrenar(id, plan, hechaEl); }}
        alRegistrar={(fecha) => { setAbierto(null); setRegistrando(fecha); }}
        alMover={(hasta) => moverRutina(abierto, hasta)}
        alCambio={() => recargar([abierto])}
      />
      <Actividad abierta={!!registrando} nombre={nombre} fecha={registrando}
        alCerrar={() => setRegistrando(null)}
        alGuardar={() => { const f = registrando; setRegistrando(null); recargar([f]); }} />
      {directo && (
        <AccionDirecta key={`${directo.ev.id}:${directo.fecha}`} ev={directo.ev} fecha={directo.fecha} nombre={nombre}
          alCerrar={() => setDirecto(null)} alCambio={() => recargar([directo.fecha])} />
      )}
    </div>
  );
}

// Lo que abre cada cosa de «Tu semana» al tocarla: pesarse o medirse → la
// ventana de la medida (y el coach se entera); las fotos → mandarlas por
// WhatsApp; el cardio → su formulario (tiempo, km… opcionales).
function AccionDirecta({ ev, fecha, nombre, alCerrar, alCambio }) {
  const hoy = hoyLocal();
  const pasada = fecha < lunesDeLocal(hoy);
  const futuro = fecha > sumarDias(hoy, 1);
  if (ev.tipo === 'actividad') {
    return <HojaCardioCoach abierta ev={ev} fecha={fecha} nombre={nombre} alCerrar={alCerrar}
      alGuardar={() => { alCerrar(); alCambio(); }} />;
  }
  if (esMedida(ev.tipo) && !ev.hecho && !pasada && !futuro) {
    return <HojaMedida abierta nombre={nombre} evento={{ id: ev.id, fecha }}
      titulo={ev.tipo === 'peso' ? 'Actualiza tu peso' : 'Tu medición corporal'}
      alCerrar={alCerrar} alGuardar={() => { alCerrar(); alCambio(); }} />;
  }
  return (
    <Hoja abierta alCerrar={alCerrar} titulo={`Registro · ${REGISTRO[ev.tipo]?.nombre || ev.titulo}`} alto="52vh">
      <div data-accion-directa={ev.tipo}>
        <FilaRegistro ev={ev} fecha={fecha} nombre={nombre} futuro={futuro} pasada={pasada} v2 alCambio={alCambio} />
      </div>
    </Hoja>
  );
}

// ── Lo que toca hoy, todo junto ──────────────────────────────────────────
// Lo que el coach le pidió desde el CRM (fotos, peso, medidas), la medición
// del mes y el fin de ciclo: filas en «También hoy». No se repite lo que ya
// está en su calendario de hoy o pendiente de días pasados.
function filasDelCoach(delCoach, registros, pendientes) {
  if (!delCoach) return [];
  const ya = new Set([...registros, ...pendientes].map(e => (e.tipo === 'medicion' ? 'medidas' : e.tipo)));
  const out = [];
  // Fin de ciclo: la composición en su fila. Las fotos van en SU fila (la del
  // calendario, con la misma marca «Fin de ciclo»); solo si no hay ninguna
  // fila de fotos, esta las nombra también.
  const hayFotos = registros.some(e => e.tipo === 'fotos') || pendientes.some(e => e.tipo === 'fotos');
  if (delCoach.cierre) out.push({ id: 'cierre', tipo: 'medidas', marca: 'Fin de ciclo', titulo: delCoach.cierre.fotos || hayFotos ? 'Tu composición' : 'Tu composición y tus fotos', sub: 'Peso y % de grasa para cerrar el ciclo' });
  (delCoach.pedidos || []).filter(p => !ya.has(p.tipo) && !(p.tipo !== 'fotos' && delCoach.cierre)).forEach(p => out.push({
    id: `p-${p.id}`, tipo: p.tipo,
    titulo: p.tipo === 'fotos' ? 'Enviar tus fotos' : p.tipo === 'peso' ? 'Registrar tu peso' : 'Tu medición corporal',
    sub: p.tipo === 'fotos' ? 'Te las pidió tu coach · van por WhatsApp' : p.tipo === 'peso' ? 'Te lo pidió tu coach' : 'Te la pidió tu coach',
  }));
  const medidaYa = out.some(x => x.tipo !== 'fotos') || ya.has('medidas') || ya.has('peso');
  if (delCoach.medida_mes && !medidaYa) out.push({ id: 'mes', tipo: 'medidas', titulo: 'Tu peso y composición de este mes', sub: 'Una vez al mes' });
  return out;
}

function HoyTeToca({ dia, P, nombre, ejerciciosDe, partesDe = {}, videosHoy = [], alEntrenar, alReabrir, alRegistrarActividad, textoAnadir = 'Añadir cardio o deporte', alQuitar, alQuitarSegunda = null, alCambio, pendientes = [], delCoach = null }) {
  const [reabriendo, setReabriendo] = useState(false);
  const hoy = hoyLocal();
  const r = dia?.rutina;
  const hecha = dia?.estado === 'completada';
  const registros = (dia?.eventos || []).filter(e => e.registra && !e.saltado);
  const otros = (dia?.eventos || []).filter(e => !e.registra);
  const n = r ? ejerciciosDe[r.id] : null;
  const foto = enPrueba() && r ? fotoRutina(r.nombre) : null;
  const bloques = bloquesDe(dia);
  const [respira, setRespira] = useState(false);
  const delCoachFilas = filasDelCoach(delCoach, registros, pendientes);
  // El cardio que el coach dejó para después de entrenar es parte de la
  // rutina: va en su camino, no en una fila suelta. Con la rutina hecha y el
  // cardio pendiente, es lo único que falta.
  const [marcado, setMarcado] = useState({});
  const partesR = r && !(dia.hecho && dia.hecho.reemplazo) && dia.estado !== 'saltada' ? partesDe[r.id] || null : null;
  const cardioR = partesR ? otros.filter(ev => ev.tipo === 'actividad' && ev.despues).map(ev => (marcado[ev.id] ? { ...ev, hecho: true } : ev)) : [];
  const partesTexto = (() => {
    const t = (conCardio(partesR, cardioR.length > 0) || []).map((p, i) => (i ? p.texto.toLowerCase() : p.texto) + (p.k === 'cardio' && cardioR.every(ev => ev.hecho) ? ' (ya hecho)' : ''));
    return t.length > 1 ? `${t.slice(0, -1).join(', ')} y ${t[t.length - 1]}` : null;
  })();
  return (
    <div data-hoy-te-toca>
      <h2 style={{ fontSize: 22, fontWeight: 750, color: TEXT, letterSpacing: '-0.02em', margin: '4px 2px 12px' }}>Hoy te toca</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {r && dia.hecho?.reemplazo ? (
          // Plan B: hoy hizo la de respaldo en lugar de la del día.
          <div data-hoy-reemplazo style={{ ...cajaDia, flexDirection: 'column', alignItems: 'stretch', gap: 6, border: `1.5px solid ${P.base}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle size={20} weight="fill" color={P.base} />
              <span>Hoy entrenaste <b style={{ color: TEXT }}>{dia.hecho.nombre}</b> en lugar de {r.nombre}.</span>
            </div>
            <div style={{ fontSize: 13.5, color: TEXT_MUTED, lineHeight: 1.4 }}>Cuenta como tu entreno de hoy. {r.nombre} no se pierde: si quieres, la pasas a otro día desde tu semana.</div>
            {dia.hecho.id && (
              <button onClick={() => alEntrenar(dia.hecho.id)} style={{ ...botonSuave, alignSelf: 'flex-start', marginTop: 2 }}>Ver lo que hiciste <CaretRight size={14} weight="bold" /></button>
            )}
          </div>
        ) : r ? (<>
          <button onClick={() => alEntrenar(r.id)} data-hoy-rutina style={{
            // Siempre relleno del color de la sección (también ya hecha: con
            // el chulo blanco), para que lo de hoy sea lo primero que se ve.
            width: '100%', textAlign: 'left', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
            background: P.base, color: '#fff', borderRadius: 20, padding: '16px 18px',
            boxShadow: '0 8px 22px color-mix(in srgb, var(--ent-accent, #5F6670) 28%, transparent)',
            // La foto de su tipo de rutina (Upper, Lower, Push, Pull, Leg): se
            // elige sola por el nombre. Sin tipo, queda en su color.
            ...(foto ? { backgroundColor: '#24262A', backgroundImage: `linear-gradient(180deg, rgba(15,15,17,0.12) 0%, rgba(15,15,17,0.55) 38%, rgba(15,15,17,0.90) 100%), url(${foto})`, backgroundSize: 'cover', backgroundPosition: 'center 28%',
              borderRadius: 28, minHeight: hecha ? 190 : 248, padding: 18, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' } : {}),
          }} data-foto={foto || undefined}>
            <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.85, display: foto && !hecha && dia.estado !== 'en_curso' && !dia.extra ? 'none' : undefined }}>
              {hecha ? 'Ya la hiciste' : dia.estado === 'en_curso' ? 'A medias' : dia.extra ? 'La añadiste tú' : 'Fuerza'}
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15, marginTop: 2 }}>{r.nombre}</div>
            {(n || r.minutos) && (
              <div style={{ fontSize: 13.5, lineHeight: 1.3, marginTop: 3, display: 'flex', alignItems: 'center', gap: 6, opacity: 0.9 }}>
                {cardioR.length && n ? `${n} ejercicio${n === 1 ? '' : 's'}${r.minutos && minutosCardio(cardioR) ? ` · ~${r.minutos + minutosCardio(cardioR)} min con cardio` : ` y ${resumenCardio(cardioR)}`}` : [n ? `${n} ejercicio${n === 1 ? '' : 's'}` : null, r.minutos ? `~${r.minutos} min` : null].filter(Boolean).join(' · ')}
              </div>
            )}
            {/* Qué trae, en una línea. El camino con íconos va solo ADENTRO,
                donde dice en cuál va: aquí y allá se veía repetido (dic 2026). */}
            {partesTexto && !hecha && <div data-partes-hoy style={{ fontSize: 13.5, lineHeight: 1.35, marginTop: 3, opacity: 0.9, textWrap: 'balance' }}>{partesTexto}</div>}
            {hecha && cardioR.length > 0 && cardioR.every(ev => ev.hecho) && <div data-cardio-tambien style={{ fontSize: 13.5, lineHeight: 1.35, marginTop: 3, opacity: 0.9 }}>Y tu cardio también.</div>}
            {/* Que se vea que esto es lo que se toca para entrar a la rutina. */}
            <span data-hoy-empezar style={{
              marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 6, background: '#fff', color: P.ink,
              borderRadius: 999, padding: '9px 14px 9px 16px', fontSize: 15, fontWeight: 800,
              ...(foto ? { marginTop: 14, justifyContent: 'center', height: 52, fontSize: 16.5, color: '#1F1F1F' } : {}),
            }}>
              {hecha && <CheckCircle size={17} weight="fill" color={P.base} />}
              {hecha ? 'Ver lo que hiciste' : dia.estado === 'en_curso' ? 'Seguir la rutina' : 'Empezar la rutina'}
              <CaretRight size={15} weight="bold" />
            </span>
          </button>
          {/* La terminó hace poco y se equivocó (un toque de más): se reabre
              con todo lo marcado, para corregir y cerrar otra vez. Solo 3 h. */}
          {hecha && dia.reabrible && alReabrir && (
            <button data-reabrir disabled={reabriendo} onClick={async () => { setReabriendo(true); try { await alReabrir(r.id); } finally { setReabriendo(false); } }} style={{
              alignSelf: 'flex-start', border: 'none', background: 'none', padding: '0 4px', marginTop: -2, cursor: 'pointer', fontFamily: 'inherit',
              fontSize: 13.5, fontWeight: 600, color: TEXT_MUTED, textDecoration: 'underline', textDecorationStyle: 'dotted', textUnderlineOffset: 3, opacity: reabriendo ? 0.6 : 1,
            }}>{reabriendo ? 'Reabriendo…' : '¿Te equivocaste al terminar? Reabrir la rutina'}</button>
          )}
          {hecha && cardioR.filter(ev => !ev.hecho).map(ev => <FaltaCardio key={ev.id} ev={ev} fecha={hoy} nombre={nombre}
            alCambio={() => { setMarcado(m => ({ ...m, [ev.id]: true })); alCambio?.(); }} />)}
          {/* DOBLE: la otra rutina que sumó hoy, con su propio botón. */}
          {dia.segunda && (
            <TarjetaSegunda r={dia.segunda} P={P} n={ejerciciosDe[dia.segunda.id]} alEntrenar={alEntrenar} alQuitar={alQuitarSegunda} />
          )}
        </>) : dia?.hecho ? (
          <div style={{ ...cajaDia, border: `1.5px solid ${P.base}` }}>
            <CheckCircle size={20} weight="fill" color={P.base} /> <span>Hoy entrenaste <b>{dia.hecho.nombre}</b>.</span>
          </div>
        ) : (
          <div style={{ ...cajaDia, flexWrap: 'wrap' }}>
            <Moon size={19} color={TEXT_LIGHT} /> <span style={{ flex: 1, minWidth: 0 }}>{bloques.length
              ? <><b style={{ color: TEXT }}>Hoy no toca fuerza.</b> Te queda tu bloque de abajo.</>
              : <><b style={{ color: TEXT }}>Hoy descansas.</b></>}</span>
            <button data-descanso-respira onClick={() => setRespira(true)} style={{
              flexBasis: '100%', marginTop: 4, padding: '11px 14px', borderRadius: 12, border: 0, background: '#EFF0F2', color: '#454B54',
              fontSize: 14.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}><Wind size={17} weight="fill" /> Respira unos minutos</button>
          </div>
        )}
        {respira && <Respira alCerrar={() => setRespira(false)} inicial={3} origen="descanso" />}

        {/* «También hoy»: todo lo demás que dejó el coach para hoy, debajo
            de la fuerza (que sigue siendo lo primero que se ve): los bloques
            aparte (un recovery), el cardio y la caminata, y pesarse o las
            fotos. */}
        {(bloques.length > 0 || registros.length > 0 || otros.length > cardioR.length || pendientes.length > 0 || delCoachFilas.length > 0 || (videosHoy.length > 0 && r && !hecha)) && (
          <div data-tambien-hoy style={{ fontSize: 13.5, fontWeight: 750, color: TEXT_MUTED, margin: '4px 2px -2px' }}>También hoy</div>
        )}
        {bloques.map(b => <TarjetaBloque key={b.id} b={b} P={P} n={ejerciciosDe[b.id]} alEntrenar={alEntrenar} />)}

        {/* Una sola tarjeta, sin contornos y con una raya fina entre filas:
            los recordatorios no pesan más que «Hoy te toca». Botones grises. */}
        {(() => {
          const medPend = [
            ...registros.filter(e => esMedida(e.tipo) && !e.hecho).map(e => ({ ...e, fecha: hoy })),
            ...pendientes.filter(e => esMedida(e.tipo)),
          ];
          const medCoach = delCoachFilas.filter(x => x.tipo !== 'fotos');
          const medHechas = registros.filter(e => esMedida(e.tipo) && e.hecho);
          const medHecha = medHechas.find(e => e.tipo === 'peso') || medHechas[0];
          const filas = [];
          otros.filter(ev => ev.tipo === 'actividad' && !cardioR.some(c => c.id === ev.id)).forEach(ev => filas.push(
            <TarjetaCardioCoach key={ev.id} ev={ev} fecha={hoy} nombre={nombre} alCambio={alCambio} conFuerza={!!r} plana />
          ));
          if (medPend.length || medCoach.length) filas.push(
            <FilaMedida key="medida" eventos={medPend} coach={medCoach} nombre={nombre} alCambio={alCambio} />
          );
          // Fotos de fin de ciclo: una sola fila, con la marca y desde cuándo las debe.
          const finFotos = !!(delCoach && delCoach.cierre && !delCoach.cierre.fotos);
          const desdeTxt = (f) => `pendientes desde el ${diaCorto(f)}`;
          registros.filter(e => !esMedida(e.tipo)).forEach(ev => filas.push(
            <FilaRegistro key={ev.id} fecha={hoy} nombre={nombre} futuro={false} v2 compacta plana alCambio={alCambio}
              ev={ev.pendiente_desde && !ev.hecho ? { ...ev, detalle: [ev.detalle || (ev.titulo && ev.titulo !== 'Fotos' ? ev.titulo : ''), desdeTxt(ev.pendiente_desde)].filter(Boolean).join(' · ') } : ev}
              {...(ev.tipo === 'fotos' && finFotos ? { marca: 'Fin de ciclo', nombreFila: 'Tus fotos' } : {})} />
          ));
          if (medHecha) filas.push(
            <FilaRegistro key={`h-${medHecha.id}`} ev={medHecha} fecha={hoy} nombre={nombre} futuro={false} v2 compacta plana alCambio={alCambio}
              nombreFila={medHechas.some(e => e.tipo !== 'peso') ? 'Peso y % de grasa' : null} />
          );
          // El video que pidió el coach de un ejercicio de la rutina de hoy.
          if (videosHoy.length > 0 && r && !hecha) filas.push(
            <div key="video" data-hoy-video>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 30, height: 30, borderRadius: 99, background: '#FDEBDD', color: '#EE8434', display: 'grid', placeItems: 'center', flex: 'none' }}>
                  <VideoCamera size={16} weight="fill" />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 750, color: TEXT, lineHeight: 1.2 }}>{videosHoy.length === 1 ? 'Hoy toca grabar' : `Hoy toca grabar ${videosHoy.length} videos`}</div>
                  {/* Uno: el nombre debajo. Varios: uno por línea, hasta tres, y
                      «y N más» (en la rutina cada ejercicio trae su marca). */}
                  {videosHoy.slice(0, 3).map(v => (
                    <div key={v.id || v.nombre} data-hoy-video-ej style={{ fontSize: 12.5, color: TEXT_MUTED, lineHeight: 1.35, display: 'flex', alignItems: 'baseline', gap: 6 }}>
                      {videosHoy.length > 1 && <span style={{ width: 5, height: 5, borderRadius: 12, background: '#EE8434', flex: 'none', transform: 'translateY(-2px)' }} />}
                      <span style={{ minWidth: 0 }}>{v.nombre}</span>
                    </div>
                  ))}
                  {videosHoy.length > 3 && (
                    <div data-hoy-video-mas style={{ fontSize: 12.5, color: TEXT_MUTED, lineHeight: 1.35, fontWeight: 650, marginTop: 1 }}>y {videosHoy.length - 3} más</div>
                  )}
                </div>
                <button data-hoy-video-ir onClick={() => alEntrenar(r.id)} style={{ ...botonPrimario, ...BOTON_GRIS, height: 36, padding: '0 14px', fontSize: 13.5, borderRadius: 12, flex: 'none' }}>Grabar</button>
              </div>
            </div>
          );
          // Las fotos que quedaron de días pasados: con su fecha, hasta que las registre.
          pendientes.filter(p => !esMedida(p.tipo)).forEach(p => filas.push(
            <div key={`p-${p.id}`} data-registro-pendiente={p.id}>
              <FilaRegistro ev={{ ...p, detalle: `Pendiente desde el ${diaCorto(p.desde || p.fecha)}` }} fecha={p.fecha} nombre={nombre} futuro={false} v2 compacta plana alCambio={alCambio}
                {...(p.tipo === 'fotos' && delCoach && delCoach.cierre && !delCoach.cierre.fotos ? { marca: 'Fin de ciclo', nombreFila: 'Tus fotos' } : {})} />
            </div>
          ));
          delCoachFilas.filter(x => x.tipo === 'fotos').forEach(x => filas.push(
            <div key={x.id} data-del-coach={x.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 30, height: 30, borderRadius: 99, background: '#F1EAFB', color: '#8E5BD8', display: 'grid', placeItems: 'center', flex: 'none' }}>
                <IconoEvento tipo="fotos" size={16} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14.5, fontWeight: 750, color: TEXT, lineHeight: 1.2 }}>{x.titulo}</div>
                <div style={{ fontSize: 12.5, color: TEXT_MUTED, lineHeight: 1.35 }}>{x.sub}</div>
              </div>
              {WHATSAPP_COACH ? <a data-del-coach-ir href={`https://wa.me/${WHATSAPP_COACH}`} target="_blank" rel="noopener" style={{ ...botonPrimario, ...BOTON_GRIS, height: 36, padding: '0 14px', fontSize: 13.5, borderRadius: 12, flex: 'none', display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>Enviar</a> : null}
            </div>
          ));
          otros.filter(ev => ev.tipo !== 'actividad').forEach(ev => filas.push(
            <div key={ev.id} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14.5, lineHeight: 1.4, color: TEXT_MUTED }}>
              <IconoEvento tipo={ev.tipo} size={18} />
              <span><b style={{ color: TEXT }}>{ev.hora ? `${String(ev.hora).slice(0, 5)} · ` : ''}{ev.titulo}</b>{ev.detalle ? ` · ${ev.detalle}` : ''} <span style={{ color: TEXT_LIGHT }}>· de tu coach</span></span>
            </div>
          ));
          if (!filas.length) return null;
          return (
            <div data-tambien-caja style={{ background: '#fff', borderRadius: 20, padding: '2px 14px', boxShadow: cajaDia.boxShadow }}>
              {filas.map((f, n2) => (
                <div key={f.key} style={{ padding: '12px 0', borderTop: n2 ? '1px solid rgba(31,31,31,0.08)' : 'none' }}>{f}</div>
              ))}
            </div>
          );
        })()}

        {(dia?.actividades || []).filter(a => !(a.evento_id && cardioR.some(ev => ev.id === a.evento_id))).map(a => <ChipActividad key={a.id} actividad={a} />)}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {textoAnadir && (
            <button onClick={alRegistrarActividad} data-hoy-actividad data-hoy-anadir style={{ ...botonSuave, flex: '1 1 auto', justifyContent: 'center', height: 46, background: '#fff', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' }}>
              <Plus size={16} weight="bold" /> {textoAnadir}
            </button>
          )}
          {alQuitar && !hecha && (
            <button onClick={alQuitar} style={{ ...botonSuave, flex: '1 1 auto', justifyContent: 'center', height: 46 }}>Quitar la rutina añadida</button>
          )}
        </div>
      </div>
    </div>
  );
}
// ── Bloques complementarios (un recovery, una movilidad diaria) ──────────
// Rutinas aparte que el coach pone el mismo día que la fuerza. Siempre van
// DEBAJO de la fuerza y más chicas: la fuerza es lo que se viene a hacer.
const bloquesDe = (dia) => (Array.isArray(dia?.complementarias) ? dia.complementarias : []);
// La segunda rutina de fuerza del día (la sumó él: hace las dos).
function TarjetaSegunda({ r, P, n, alEntrenar, alQuitar }) {
  const hecha = r.estado === 'completada';
  const aMedias = r.estado === 'en_curso';
  const meta = [n ? `${n} ejercicio${n === 1 ? '' : 's'}` : null, r.minutos ? `~${r.minutos} min` : null].filter(Boolean).join(' · ');
  return (
    <div data-hoy-segunda={r.id} style={{ ...cajaDia, flexDirection: 'column', alignItems: 'stretch', gap: 8, padding: '12px 14px', background: hecha ? '#FBF5E2' : '#fff' }}>
      <button onClick={() => alEntrenar(r.id)} style={{ display: 'flex', alignItems: 'center', gap: 10, border: 'none', background: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', width: '100%' }}>
        <span style={{ width: 38, height: 38, borderRadius: 12, background: P.tint, color: P.ink, display: 'grid', placeItems: 'center', flex: 'none' }}>
          <Plus size={19} weight="bold" />
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 12, fontWeight: 700, color: TEXT_MUTED }}>{hecha ? 'También hoy · ya la hiciste' : aMedias ? 'También hoy · a medias' : 'También hoy · la sumaste tú'}</span>
          <span style={{ display: 'block', fontSize: 16.5, fontWeight: 800, color: TEXT, letterSpacing: '-0.01em', marginTop: 1 }}>{r.nombre}</span>
          {meta && <span style={{ display: 'block', fontSize: 13, color: TEXT_LIGHT, marginTop: 1 }}>{meta}</span>}
        </span>
        {hecha
          ? <CheckCircle size={24} weight="fill" color={P.base} />
          : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 14, fontWeight: 800, color: P.ink, flex: 'none' }}>{aMedias ? 'Seguir' : 'Empezar'} <CaretRight size={14} weight="bold" /></span>}
      </button>
      {alQuitar && !hecha && !aMedias && (
        <button data-quitar-segunda onClick={alQuitar} style={{ alignSelf: 'flex-start', border: 'none', background: 'none', padding: 0, fontFamily: 'inherit', fontSize: 13, fontWeight: 600, color: TEXT_MUTED, cursor: 'pointer', textDecoration: 'underline', textDecorationStyle: 'dotted', textUnderlineOffset: 3 }}>Mejor no: quitarla de hoy</button>
      )}
    </div>
  );
}

function TarjetaBloque({ b, P, n, alEntrenar }) {
  const hecha = b.estado === 'completada';
  const aMedias = b.estado === 'en_curso';
  // Opcional: con la nota del coach («antes de la fuerza») y sin presión.
  const meta = [n ? `${n} ejercicio${n === 1 ? '' : 's'}` : null, b.minutos ? `~${b.minutos} min` : null, b.opcional ? (b.nota || 'si no alcanzas, no pasa nada') : null].filter(Boolean).join(' · ');
  return (
    <button data-hoy-bloque={b.id} data-opcional={b.opcional ? '1' : undefined} onClick={() => alEntrenar(b.id)} style={{
      ...cajaDia, width: '100%', textAlign: 'left', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '12px 14px',
      background: hecha ? '#FBF5E2' : '#fff',
    }}>
      <span style={{ width: 38, height: 38, borderRadius: 12, background: P.tint, color: P.ink, display: 'grid', placeItems: 'center', flex: 'none' }}>
        <Stack size={19} weight="bold" />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 12, fontWeight: 700, color: TEXT_MUTED }}>
          {b.opcional
            ? (hecha ? 'Opcional · ya lo hiciste' : aMedias ? 'Opcional · a medias' : 'Opcional · si te da el tiempo')
            : (hecha ? 'Bloque complementario · ya lo hiciste' : aMedias ? 'Bloque complementario · a medias' : 'Bloque complementario')}
        </span>
        <span style={{ display: 'block', fontSize: 16.5, fontWeight: 800, color: TEXT, letterSpacing: '-0.01em', marginTop: 1 }}>{b.nombre}</span>
        {meta && <span style={{ display: 'block', fontSize: 13, color: TEXT_LIGHT, marginTop: 1 }}>{meta}</span>}
      </span>
      {hecha
        ? <CheckCircle size={24} weight="fill" color={P.base} />
        : <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 14, fontWeight: 800, color: P.ink, flex: 'none' }}>{aMedias ? 'Seguir' : 'Empezar'} <CaretRight size={14} weight="bold" /></span>}
    </button>
  );
}
// En la semana y el calendario: una píldora chica, por debajo de la de fuerza.
function ChipBloque({ b, chico = false, alTocar }) {
  const hecha = b.estado === 'completada';
  return (
    <div data-chip-bloque={b.id} onClick={alTocar} style={{
      display: 'flex', alignItems: 'center', gap: chico ? 2 : 5, alignSelf: chico ? 'stretch' : 'flex-start', maxWidth: '100%', minWidth: 0,
      padding: chico ? '1px 3px' : '4px 9px', borderRadius: chico ? 6 : 9,
      border: `1px solid ${hecha ? 'transparent' : 'rgba(31,31,31,0.16)'}`, background: hecha ? '#FBF5E2' : 'rgba(255,255,255,0.9)',
      color: hecha ? '#8A6A12' : TEXT_MUTED, fontSize: chico ? 12 : 12.5, fontWeight: 700, lineHeight: 1.15, letterSpacing: chico ? '-0.03em' : 0,
    }}>
      {hecha ? <Check size={chico ? 8 : 12} weight="bold" style={{ flex: 'none' }} /> : <Stack size={chico ? 8 : 12} weight="bold" style={{ flex: 'none' }} />}
      <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: chico ? 'nowrap' : 'normal' }}>{chico ? nombreCorto(b.nombre) : b.nombre}</span>
    </div>
  );
}

// ── «¿Qué vas a añadir hoy?» ─────────────────────────────────────────────
// Un solo botón para cardio, deporte u otra rutina. «Otra rutina» muestra
// primero las de respaldo que dejó el coach (Plan B: en casa, de viaje) y
// después «Del ciclo» (una de su ciclo en un día libre). La de respaldo
// cuenta como el entreno del día en lugar de la que tocaba.
function HojaAnadir({ fecha, dia, P, opciones, respaldos = [], alCerrar, alCardio, alCiclo, alRespaldo }) {
  const [paso, setPaso] = useState('menu');
  useEffect(() => { setPaso('menu'); }, [fecha]);
  if (!fecha || !opciones) return null;
  const otra = opciones.respaldo || opciones.ciclo;
  const enRutinas = paso === 'rutina' || !opciones.cardio;
  const base = dia?.rutina?.nombre || null;
  const fila = (extra) => ({
    display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '14px 14px', borderRadius: 20, border: '1px solid rgba(31,31,31,0.10)',
    background: '#fff', color: TEXT, fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left',
    boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)', ...extra,
  });
  const icono = (I, fondo, color) => (
    <span style={{ width: 44, height: 44, borderRadius: 12, background: fondo, color, display: 'grid', placeItems: 'center', flex: 'none' }}><I size={21} weight="fill" /></span>
  );
  const nombresResp = respaldos.slice(0, 2).map(r => r.corto || r.nombre).join(', ');
  return (
    <Hoja abierta alCerrar={alCerrar} titulo={enRutinas ? 'Otra rutina' : `¿Qué vas a añadir${fecha === hoyLocal() ? ' hoy' : ''}?`} alto="72vh">
      {!enRutinas ? (
        <div data-anadir-menu style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 14.5, color: TEXT_MUTED, marginTop: -4, marginBottom: 2 }}>Elige y te muestro tus opciones.</div>
          {otra && (
            <button data-anadir="rutina" onClick={() => (opciones.respaldo ? setPaso('rutina') : alCiclo())} style={fila()}>
              {icono(ArrowsClockwise, '#EFF0F2', '#454B54')}
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 16.5, fontWeight: 750 }}>Otra rutina</span>
                <span style={{ display: 'block', fontSize: 13.5, color: TEXT_MUTED, marginTop: 2, lineHeight: 1.35 }}>
                  {opciones.respaldo
                    ? `Tu${respaldos.length === 1 ? '' : 's'} rutina${respaldos.length === 1 ? '' : 's'} de respaldo${nombresResp ? ` (${nombresResp}${respaldos.length > 2 ? '…' : ''})` : ''}`
                    : 'Una de tu ciclo en este día libre'}
                </span>
              </span>
              <CaretRight size={16} weight="bold" color={TEXT_LIGHT} />
            </button>
          )}
          <button data-anadir="actividad" onClick={alCardio} style={fila()}>
            {icono(Heartbeat, '#E7F1E9', '#46965A')}
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 16.5, fontWeight: 750 }}>Cardio o deporte</span>
              <span style={{ display: 'block', fontSize: 13.5, color: TEXT_MUTED, marginTop: 2, lineHeight: 1.35 }}>Caminata, running, bici, natación, fútbol…</span>
            </span>
            <CaretRight size={16} weight="bold" color={TEXT_LIGHT} />
          </button>
        </div>
      ) : (
        <div data-anadir-rutinas style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {opciones.cardio && (
            <button onClick={() => setPaso('menu')} style={{ alignSelf: 'flex-start', border: 'none', background: 'none', padding: 0, marginTop: -6, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: TEXT, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <CaretLeft size={14} weight="bold" /> Atrás
            </button>
          )}
          {opciones.respaldo && (<>
            <div style={{ fontSize: 14.5, color: TEXT_MUTED, lineHeight: 1.45 }}>Las que te dejó tu coach para cuando no puedes hacer la de siempre.</div>
            {respaldos.map(r => (
              <button key={r.id} data-respaldo={r.id} onClick={() => alRespaldo(r.id)} style={fila()}>
                {icono(House, '#FFF4D6', '#8A6A10')}
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 16.5, fontWeight: 750 }}>{r.nombre}</span>
                  {(r.minutos || r.descripcion) && (
                    <span style={{ display: 'block', fontSize: 13.5, color: TEXT_MUTED, marginTop: 2, lineHeight: 1.35 }}>
                      {[r.minutos ? `~${r.minutos} min` : null, r.descripcion ? String(r.descripcion).slice(0, 70) : null].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </span>
                <CaretRight size={16} weight="bold" color={TEXT_LIGHT} />
              </button>
            ))}
            {base && (
              <div data-respaldo-nota style={{ background: '#FFF4D6', borderRadius: 12, padding: '12px 14px', fontSize: 14, lineHeight: 1.45, color: '#3A3320' }}>
                Si la haces, cuenta como tu entreno de hoy <b>en lugar de {base}</b>. {base} no se pierde: la puedes mover a otro día.
              </div>
            )}
          </>)}
          {opciones.ciclo && (<>
            <div style={{ fontSize: 12.5, fontWeight: 800, letterSpacing: '.06em', color: TEXT_LIGHT, marginTop: opciones.respaldo ? 6 : 0 }}>DEL CICLO</div>
            <button data-anadir="ciclo" onClick={alCiclo} style={fila()}>
              {icono(Plus, '#EFF0F2', '#454B54')}
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 16.5, fontWeight: 750 }}>Una rutina de tu ciclo</span>
                <span style={{ display: 'block', fontSize: 13.5, color: TEXT_MUTED, marginTop: 2 }}>La añades a este día libre</span>
              </span>
              <CaretRight size={16} weight="bold" color={TEXT_LIGHT} />
            </button>
          </>)}
        </div>
      )}
    </Hoja>
  );
}

// ── «Cambiar o añadir» (un día con rutina) ───────────────────────────────
// Hoy o un día que viene: cambiarla por otra, sumar otra (hacer las dos),
// Plan B, cardio o deporte, o pasarla a otro día. Un día que ya pasó (hasta
// 7 días): «¿Qué hiciste ese día?» — la hice y no la marqué, hice otra en
// su lugar, hice otra además, hice cardio.
function HojaCambiar({ fecha, dia, P, hoy, rutinas = [], musculosDe = {}, respaldos = [], porFecha = {}, diaDeRutina, puedeMover = false,
  destinos = [], libres = [], alCerrar, alCambiar, alSumar, alRespaldo, alAtrasada, alCardio, alMover }) {
  const [paso, setPaso] = useState('menu');       // menu | cambiar | sumar | que | mover
  const [elegida, setElegida] = useState(null);   // la rutina nueva
  const [modo, setModo] = useState(null);         // cambiar | sumar
  const [opcion, setOpcion] = useState(null);     // intercambiar | otro_dia | quitar | traer | de_mas
  const [destino, setDestino] = useState(null);
  useEffect(() => { setPaso('menu'); setElegida(null); setModo(null); setOpcion(null); setDestino(null); }, [fecha]);
  if (!fecha || !dia || !dia.rutina) return null;
  const pasado = fecha < hoy;
  const base = dia.rutina;
  const hecha = dia.estado === 'completada';
  const cuando = fecha === hoy ? 'hoy' : pasado ? 'ese día' : `el ${diaDe(fecha)}`;
  const fila = (extra) => ({
    display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '13px 14px', borderRadius: 20, border: '1px solid rgba(31,31,31,0.10)',
    background: '#fff', color: TEXT, fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left',
    boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)', ...extra,
  });
  const icono = (I, fondo, color) => (
    <span style={{ width: 42, height: 42, borderRadius: 12, background: fondo, color, display: 'grid', placeItems: 'center', flex: 'none' }}><I size={20} weight="fill" /></span>
  );
  const opcionMenu = (k, I, fondo, color, titulo, sub, onClick) => (
    <button key={k} data-cambiar={k} onClick={onClick} style={fila()}>
      {icono(I, fondo, color)}
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 16, fontWeight: 750 }}>{titulo}</span>
        <span style={{ display: 'block', fontSize: 13.5, color: TEXT_MUTED, marginTop: 2, lineHeight: 1.35 }}>{sub}</span>
      </span>
      <CaretRight size={16} weight="bold" color={TEXT_LIGHT} />
    </button>
  );
  const atras = (a) => (
    <button onClick={() => setPaso(a)} style={{ alignSelf: 'flex-start', border: 'none', background: 'none', padding: 0, marginTop: -6, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: TEXT, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
      <CaretLeft size={14} weight="bold" /> Atrás
    </button>
  );
  // ¿Se complementan o trabajan lo mismo? (2 o más músculos en común)
  const relacion = (r) => {
    const mias = new Set(musculosDe[base.id] || []);
    const comunes = (musculosDe[r.id] || []).filter(m => mias.has(m));
    return comunes.length >= 2 ? { t: `Trabaja lo mismo que ${corto(base)}`, c: '#9A5B12', f: '#FDEBDD' } : (musculosDe[r.id] || []).length ? { t: 'Se complementan', c: '#2F6B3C', f: '#E2F1E5' } : null;
  };
  const deDia = (r) => diaDeRutina(r.id, fecha);
  const elegir = (r, m) => {
    setElegida(r); setModo(m); setDestino(null);
    const d = deDia(r);
    setOpcion(m === 'sumar' ? (d ? 'traer' : 'de_mas') : (d ? 'intercambiar' : (libres.length ? 'otro_dia' : 'quitar')));
    setPaso('que');
  };
  const radio = (k, titulo, sub, rec = false, deshabilitado = false) => (
    <button key={k} data-opcion={k} disabled={deshabilitado} onClick={() => setOpcion(k)} style={{
      display: 'flex', gap: 10, alignItems: 'flex-start', textAlign: 'left', width: '100%', fontFamily: 'inherit', cursor: deshabilitado ? 'default' : 'pointer',
      background: '#fff', borderRadius: 20, padding: opcion === k ? 11 : 12, border: opcion === k ? `2px solid ${TEXT}` : '1px solid rgba(31,31,31,0.10)', opacity: deshabilitado ? 0.45 : 1,
    }}>
      <span style={{ width: 20, height: 20, borderRadius: '50%', flex: 'none', marginTop: 1, border: opcion === k ? `6px solid ${TEXT}` : '2px solid #C9C6BE' }} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 15, fontWeight: 800, color: TEXT }}>{titulo}{rec && <span style={{ fontSize: 10.5, fontWeight: 850, background: AMARILLO_CAL, color: TEXT, borderRadius: 99, padding: '1px 7px', marginLeft: 6, verticalAlign: 1, whiteSpace: 'nowrap' }}>RECOMENDADO</span>}</span>
        <span style={{ display: 'block', fontSize: 13, color: TEXT_MUTED, lineHeight: 1.38, marginTop: 2 }}>{sub}</span>
      </span>
    </button>
  );
  const lista = (m) => {
    const otras = rutinas.filter(r => r.id !== base.id && r.id !== dia.segunda?.id);
    return (
      <div data-cambiar-lista={m} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {atras('menu')}
        <div style={{ fontSize: 14.5, color: TEXT_MUTED, lineHeight: 1.45 }}>
          {m === 'sumar' ? `${pasado ? 'Además de' : 'Haces las dos:'} ${corto(base)} + la que elijas.` : `${pasado ? 'La que hiciste' : 'La que haces'} ${cuando} en lugar de ${corto(base)}.`}
        </div>
        {otras.map(r => {
          const rel = relacion(r), d = deDia(r);
          return (
            <button key={r.id} data-rutina-opcion={r.id} onClick={() => elegir(r, m)} style={fila()}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 16, fontWeight: 750 }}>{corto(r)}</span>
                <span style={{ display: 'block', fontSize: 13, color: TEXT_MUTED, marginTop: 2 }}>{d ? `La tienes el ${diaDe(d)} ${Number(d.slice(8))}` : 'No la tienes esta semana'}</span>
                {rel && <span style={{ display: 'inline-block', marginTop: 5, fontSize: 11.5, fontWeight: 800, borderRadius: 99, padding: '2px 8px', background: rel.f, color: rel.c }}>{rel.t}</span>}
              </span>
              <CaretRight size={16} weight="bold" color={TEXT_LIGHT} />
            </button>
          );
        })}
        {m === 'cambiar' && pasado && respaldos.length > 0 && (<>
          <div style={{ fontSize: 12.5, fontWeight: 800, letterSpacing: '.06em', color: TEXT_LIGHT, marginTop: 6 }}>TU PLAN B</div>
          {respaldos.map(r => (
            <button key={r.id} data-respaldo={r.id} onClick={() => alRespaldo(r.id)} style={fila()}>
              {icono(House, '#FFF4D6', '#8A6A10')}
              <span style={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: 750 }}>{r.nombre}</span>
              <CaretRight size={16} weight="bold" color={TEXT_LIGHT} />
            </button>
          ))}
        </>)}
      </div>
    );
  };
  const titulo = paso === 'menu' ? (pasado ? '¿Qué hiciste ese día?' : 'Cambiar o añadir')
    : paso === 'mover' ? `Pasar ${corto(base)} a otro día`
    : paso === 'que' && elegida ? (modo === 'sumar' ? `¿Sumas ${corto(elegida)}?` : `${pasado ? 'Ese día hiciste' : fecha === hoy ? 'Hoy haces' : 'Ese día haces'} ${corto(elegida)}`)
    : paso === 'planb' ? 'Plan B' : modo === 'sumar' || paso === 'sumar' ? 'Sumar otra rutina' : 'Cambiar por otra rutina';
  const d = elegida ? deDia(elegida) : null;
  return (
    <Hoja abierta alCerrar={alCerrar} titulo={titulo} alto="80vh">
      <div data-hoja-cambiar={paso} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {paso === 'menu' && (<>
          <div style={{ fontSize: 14, color: TEXT_MUTED, marginTop: -4 }}>
            {pasado ? `${fechaLarga(fecha)} · tocaba ${corto(base)}. Puedes corregir hasta 7 días atrás.` : `${fecha === hoy ? 'Hoy' : fechaLarga(fecha)} toca ${corto(base)}.`}
          </div>
          {pasado ? [
            !hecha && opcionMenu('atrasada', CheckCircle, '#E2F1E5', '#2F6B3C', 'La hice, no la marqué', 'Anotas tus series de ese día', alAtrasada),
            !hecha && !dia.extra && !dia.segunda && opcionMenu('cambiar', ArrowsClockwise, '#EFF0F2', '#454B54', 'Hice otra rutina', `Del ciclo${respaldos.length ? ' o tu Plan B' : ''}, en lugar de ${corto(base)}`, () => setPaso('cambiar')),
            !dia.segunda && opcionMenu('sumar', Plus, '#E2F1E5', '#2F6B3C', 'Hice otra además', `${corto(base)} + otra rutina ese día`, () => setPaso('sumar')),
            opcionMenu('cardio', Heartbeat, '#E7F1E9', '#46965A', 'Hice cardio o deporte', 'Lo sumas a ese día', alCardio),
          ] : [
            !hecha && !dia.extra && !dia.segunda && opcionMenu('cambiar', ArrowsClockwise, '#EFF0F2', '#454B54', 'Cambiar por otra rutina', `${cuando === 'hoy' ? 'Hoy' : 'Ese día'} otra en vez de ${corto(base)}`, () => setPaso('cambiar')),
            !dia.segunda && opcionMenu('sumar', Plus, '#E2F1E5', '#2F6B3C', 'Sumar otra rutina', `Haces las dos: ${corto(base)} + otra`, () => setPaso('sumar')),
            fecha === hoy && !hecha && respaldos.length > 0 && opcionMenu('planb', House, '#FFF4D6', '#8A6A10', 'Plan B', `La de casa o de viaje, en lugar de ${corto(base)}`, () => setPaso('planb')),
            fecha === hoy && opcionMenu('cardio', Heartbeat, '#E7F1E9', '#46965A', 'Cardio o deporte', 'Caminata, running, bici, fútbol…', alCardio),
            puedeMover && opcionMenu('mover', ArrowsLeftRight, '#EFF0F2', '#454B54', 'Pasarla a otro día', `${cuando === 'hoy' ? 'Hoy no puedes' : 'Ese día no puedes'}: ${corto(base)} se mueve`, () => setPaso('mover')),
          ].filter(Boolean)}
        </>)}

        {paso === 'cambiar' && lista('cambiar')}
        {paso === 'sumar' && lista('sumar')}

        {paso === 'planb' && (<>
          {atras('menu')}
          <div style={{ fontSize: 14.5, color: TEXT_MUTED, lineHeight: 1.45 }}>Las que te dejó tu coach para cuando no puedes hacer la de siempre. Cuenta como tu entreno de hoy en lugar de {corto(base)}.</div>
          {respaldos.map(r => (
            <button key={r.id} data-respaldo={r.id} onClick={() => alRespaldo(r.id)} style={fila()}>
              {icono(House, '#FFF4D6', '#8A6A10')}
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 16, fontWeight: 750 }}>{r.nombre}</span>
                {(r.minutos || r.descripcion) && <span style={{ display: 'block', fontSize: 13, color: TEXT_MUTED, marginTop: 2 }}>{[r.minutos ? `~${r.minutos} min` : null, r.descripcion ? String(r.descripcion).slice(0, 70) : null].filter(Boolean).join(' · ')}</span>}
              </span>
              <CaretRight size={16} weight="bold" color={TEXT_LIGHT} />
            </button>
          ))}
        </>)}

        {paso === 'mover' && (<>
          {atras('menu')}
          <div style={{ fontSize: 14, color: TEXT_MUTED }}>¿A qué día? Si ese día ya tiene rutina, eliges si las intercambias o haces las dos.</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {destinos.map(f => (
              <button key={f} data-destino={f} onClick={() => alMover(f)} style={{ border: `1px solid ${BORDER}`, background: SURFACE, borderRadius: 12, padding: '8px 11px', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
                <div style={{ fontSize: 14, fontWeight: 750, color: TEXT }}>{f === hoy ? 'Hoy' : diaCorto(f)}</div>
                <div style={{ fontSize: 12, color: TEXT_LIGHT }}>{porFecha[f]?.rutina ? nombreCorto(porFecha[f].rutina.nombre) : 'libre'}</div>
              </button>
            ))}
            {!destinos.length && <div style={{ fontSize: 13.5, color: TEXT_LIGHT }}>No quedan otros días cerca.</div>}
          </div>
        </>)}

        {paso === 'que' && elegida && (<>
          {atras(modo)}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, margin: '2px 0' }}>
            <span style={{ background: modo === 'sumar' ? TEXT : '#C9C6BE', color: '#fff', fontWeight: 800, fontSize: 15, borderRadius: 99, padding: '7px 14px', textDecoration: modo === 'sumar' ? 'none' : 'line-through' }}>{corto(base)}</span>
            <span style={{ fontWeight: 900, fontSize: 19, color: TEXT_LIGHT }}>{modo === 'sumar' ? '+' : '→'}</span>
            <span style={{ background: P.base, color: '#fff', fontWeight: 800, fontSize: 15, borderRadius: 99, padding: '7px 14px' }}>{corto(elegida)}</span>
          </div>
          {d && <div style={{ fontSize: 13, fontWeight: 700, color: TEXT_MUTED, textAlign: 'center' }}>{corto(elegida)} estaba el {diaDe(d)} {Number(d.slice(8))}</div>}
          {modo === 'sumar' ? (<>
            {d && radio('traer', `Traerla del ${diaDe(d)}`, `El ${diaDe(d)} queda libre para descansar. Tu semana sigue con las mismas rutinas.`, true)}
            {radio('de_mas', 'Hacerla de más', d ? `El ${diaDe(d)} sigue con ${corto(elegida)}. Esta semana harías una más.` : 'Esta semana harías una más.')}
            {!pasado && <div style={{ background: '#EFEDE7', borderRadius: 12, padding: '10px 12px', fontSize: 13, lineHeight: 1.45, color: '#3A3A3E' }}>Empieza por la que más te exige y descansa 5–10 min entre las dos. Si vas cansado, la segunda la puedes quitar.</div>}
            <button data-confirmar-cambio onClick={() => alSumar(elegida.id, opcion === 'traer')} style={{ ...botonPrimario, background: TEXT, marginTop: 4 }}>
              {pasado ? `Anotar ${corto(elegida)} ese día` : `Sumar ${corto(elegida)} ${fecha === hoy ? 'a hoy' : 'a ese día'}`}
            </button>
          </>) : (<>
            {radio('intercambiar', 'Intercambiarlas', d ? `${corto(base)} pasa al ${diaDe(d)}. Tu semana queda con las mismas rutinas.` : `${corto(elegida)} no está en esta semana.`, !!d, !d)}
            {radio('otro_dia', `${corto(base)} a otro día`, libres.length ? 'Eliges uno libre de esta semana.' : 'No quedan días libres esta semana.', false, !libres.length)}
            {opcion === 'otro_dia' && libres.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: -2 }}>
                {libres.map(f => (
                  <button key={f} data-libre={f} onClick={() => setDestino(f)} style={{ border: destino === f ? `2px solid ${TEXT}` : `1px solid ${BORDER}`, background: SURFACE, borderRadius: 12, padding: '7px 11px', cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 750, color: TEXT }}>
                    {f === hoy ? 'Hoy' : diaCorto(f)}
                  </button>
                ))}
              </div>
            )}
            {radio('quitar', `Esta semana no hago ${corto(base)}`, 'La quitas de esta semana. Tu coach lo ve.')}
            <button data-confirmar-cambio disabled={opcion === 'otro_dia' && !destino} onClick={() => alCambiar(elegida.id, opcion, opcion === 'otro_dia' ? destino : undefined)}
              style={{ ...botonPrimario, background: TEXT, marginTop: 4, opacity: opcion === 'otro_dia' && !destino ? 0.5 : 1 }}>
              {pasado ? `Anotar ${corto(elegida)} ese día` : `Hacer ${corto(elegida)} ${fecha === hoy ? 'hoy' : 'ese día'}`}
            </button>
          </>)}
        </>)}
      </div>
    </Hoja>
  );
}

// ── Soltó una rutina sobre un día que ya tiene la suya ────────────────────
// Lo mismo que se puede al tocar el día, en un toque: intercambiarlas, hacer
// las dos ese día, o dejar solo la que llega (y decir qué pasa con la otra).
function HojaSoltar({ de, P, hoy, porFecha = {}, musculosDe = {}, libres = [], alCerrar, alIntercambiar, alLasDos, alSolo }) {
  const [paso, setPaso] = useState('menu');       // menu | otra
  useEffect(() => { setPaso('menu'); }, [de]);
  const origen = de ? porFecha[de.desde] : null, dest = de ? porFecha[de.hasta] : null;
  if (!origen?.rutina || !dest?.rutina) return null;
  // «Lower» y «Upper» bastan si son distintas; si las dos son Lower, el nombre entero.
  const [nLlega, nEsta] = [corto(origen.rutina), corto(dest.rutina)];
  const [aL, aE] = [nLlega, nEsta].map(n => n.split(' · ')[0]);
  const [llega, esta] = aL !== aE ? [aL, aE] : [nLlega, nEsta];
  const { desde, hasta } = de;
  const pasado = hasta < hoy;
  const dia = hasta === hoy ? 'Hoy' : `El ${diaDe(hasta)}`;
  const deDonde = desde === hoy ? 'Hoy' : `El ${diaDe(desde)} ${Number(desde.slice(8))}`;
  const aDonde = desde === hoy ? 'pasa a hoy' : `pasa al ${diaDe(desde)} ${Number(desde.slice(8))}`;
  const hecha = dest.estado === 'completada', reemplazo = !!dest.hecho?.reemplazo;
  const mias = new Set(musculosDe[dest.rutina.id] || []);
  const iguales = (musculosDe[origen.rutina.id] || []).filter(m => mias.has(m)).length >= 2;
  const opcion = (k, I, fondo, color, titulo, sub, onClick, ojo = null) => (
    <button key={k} data-soltar={k} onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '13px 14px', borderRadius: 20, border: '1px solid rgba(31,31,31,0.10)',
      background: '#fff', color: TEXT, fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)',
    }}>
      <span style={{ width: 42, height: 42, borderRadius: 12, background: fondo, color, display: 'grid', placeItems: 'center', flex: 'none' }}><I size={20} weight="bold" /></span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 16, fontWeight: 750 }}>{titulo}</span>
        <span style={{ display: 'block', fontSize: 14, color: TEXT_MUTED, marginTop: 2, lineHeight: 1.35 }}>{sub}</span>
        {ojo && <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: '#8A4B08', marginTop: 4, lineHeight: 1.35 }}>{ojo}</span>}
      </span>
      <CaretRight size={16} weight="bold" color={TEXT_LIGHT} />
    </button>
  );
  const c = de.choque;
  return (
    <Hoja abierta alCerrar={alCerrar} titulo={paso === 'otra' ? `¿Qué pasa con la otra? · ${nEsta.replace(' · ', ': ')}` : `${dia} ya ${pasado ? 'tenía' : 'tiene'} · ${nEsta.replace(' · ', ': ')}`} alto="80vh">
      <div data-hoja-soltar={paso} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {paso === 'menu' && (<>
          <div style={{ fontSize: 14.5, color: TEXT_MUTED, marginTop: -4, lineHeight: 1.45 }}>¿Qué hacemos con {nLlega}?</div>
          {!hecha && opcion('intercambiar', ArrowsLeftRight, '#EFF0F2', '#454B54', 'Intercambiarlas', `${esta} ${aDonde}. Tu semana queda con las mismas rutinas.`, alIntercambiar)}
          {!dest.segunda && !reemplazo && opcion('las_dos', Plus, '#E2F1E5', '#2F6B3C', 'Hacer las dos', `${dia}: ${esta} + ${llega}. ${deDonde} queda libre.`, alLasDos, iguales ? 'Trabajan los mismos músculos: va a ser pesado.' : null)}
          {!hecha && !dest.segunda && !reemplazo && opcion('solo', ArrowsClockwise, '#EFF0F2', '#454B54', `Solo ${llega}`, `${esta} pasa a otro día, o no la haces esta semana.`, () => setPaso('otra'))}
          {c && <div data-soltar-ojo style={{ fontSize: 14, color: TEXT_MUTED, lineHeight: 1.45, padding: '2px 4px' }}><b style={{ color: TEXT }}>Ten en cuenta:</b> el {c.dia} haces {c.rutina}, que trabaja lo mismo que {llega}. Lo ideal es dejar un día de descanso entre las dos.</div>}
        </>)}
        {paso === 'otra' && (<>
          <button onClick={() => setPaso('menu')} style={{ alignSelf: 'flex-start', border: 'none', background: 'none', padding: '6px 0', marginTop: -10, fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: TEXT, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <CaretLeft size={14} weight="bold" /> Atrás
          </button>
          {libres.map(f => opcion(f, CalendarBlank, '#E2F1E5', '#2F6B3C', `Pasarla ${f === hoy ? 'a hoy' : `al ${diaDe(f)} ${Number(f.slice(8))}`}`, 'Ese día está libre.', () => alSolo(f)))}
          {opcion('quitar', X, '#EFF0F2', '#454B54', 'Esta semana no la hago', 'La quitas de esta semana. Tu coach lo ve.', () => alSolo(null))}
        </>)}
      </div>
    </Hoja>
  );
}

const cajaDia = {
  display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderRadius: 20, background: '#fff', color: TEXT_MUTED,
  fontSize: 15, lineHeight: 1.4, boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)',
};

// Lo que hay que saber antes de mover o añadir, en viñetas que se leen.
function TenEnCuenta() {
  const P = paleta(true);
  const items = [
    ['Mover', 'Mantén el dedo sobre una rutina y arrástrala a otro día. Si ese día ya tiene rutina, eliges: intercambiarlas, hacer las dos o dejar solo una. También la de un día que ya pasó: si lo perdiste, la mueves para compensar.'],
    ['Añadir', 'Toca un día: en uno libre de esta semana añades una rutina, y en cualquier día que ya llegó, cardio o deporte. Hoy también puedes hacer una de tus rutinas de respaldo en lugar de la del día.'],
    ['Tu plan no cambia', 'Mover o añadir solo cambia esos días. El plan que armó tu coach sigue igual.'],
    ['Descanso', 'No repitas los mismos músculos dos días seguidos: deja al menos un día entre rutinas que trabajan lo mismo (por ejemplo, dos días de pierna seguidos). Si pasa, la app te avisa.'],
  ];
  return (
    <div data-ten-en-cuenta style={{ marginTop: 12, background: '#fff', borderRadius: 20, padding: '14px 14px 10px', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 800, color: P.ink, background: P.tint, borderRadius: 999, padding: '4px 10px' }}>Léelo · ten en cuenta</div>
      <ul style={{ margin: '10px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.map(([t, d]) => (
          <li key={t} style={{ display: 'flex', gap: 9, fontSize: 14, color: TEXT_MUTED, lineHeight: 1.42 }}>
            <span style={{ width: 6, height: 6, borderRadius: 99, background: P.base, flex: 'none', marginTop: 8 }} />
            <span><b style={{ color: TEXT }}>{t}.</b> {d}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Semana: un renglón por día, todo escrito ────────────────────────────
function FilaDiaV2({ fecha, etiqueta, dia, P, hoy, fase, sobre, origen, arrastrable, alTocar, alEntrenar, alEvento, sinRegistrosHoy = false }) {
  // Tocar una cosa del día abre esa cosa. El resto de la fila no abre nada:
  // lo del día ya se ve completo aquí mismo (abrir la hoja del día era repetir).
  const directo = (fn) => (fn ? (e) => { e.stopPropagation(); fn(); } : undefined);
  const esHoy = fecha === hoy;
  const nada = !dia || (!dia.rutina && !dia.hecho && !bloquesDe(dia).length && !dia.eventos.length && !dia.actividades.length && !dia.inicio_ciclo && !dia.corte_pago && !dia.fin_ciclo);
  return (
    <div data-fecha={fecha} onClick={alTocar} style={{
      display: 'flex', gap: 12, padding: '11px 12px', borderRadius: 20, cursor: alTocar ? 'pointer' : 'default',
      // Hoy no se resalta aquí: lo de hoy se hace desde «Hoy te toca».
      background: sobre ? P.tint : SURFACE, opacity: origen ? 0.5 : 1,
      border: sobre ? `2px dotted ${P.base}` : '1.5px solid transparent',
      boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)',
    }}>
      <div style={{ width: 42, flex: 'none', textAlign: 'center' }}>
        <div style={{ fontSize: 12.5, fontWeight: 800, color: P.base, letterSpacing: '0.01em' }}>{esHoy ? 'Hoy' : etiqueta}</div>
        <div style={{ fontSize: 22, fontWeight: 800, color: TEXT, lineHeight: 1.1 }}>{Number(fecha.slice(8))}</div>
      </div>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6, justifyContent: 'center' }}>
        {dia?.inicio_ciclo && <Etiqueta Icono={Flag} color={P.ink} fondo={P.tint}>Empieza tu ciclo nuevo</Etiqueta>}
        {dia?.fin_ciclo && <Etiqueta Icono={FlagCheckered} color={P.ink} fondo={P.tint}>Último día de tu ciclo</Etiqueta>}
        {dia?.rutina && !dia.hecho?.reemplazo && (
          <ChipRutina grande nombre={`${corto(dia.rutina)}${dia.extra ? ' · añadida' : ''}`} hecha={dia.estado === 'completada'} movida={dia.movida || dia.extra} P={P} arrastre={arrastrable}
            alTocar={directo(alEntrenar && (() => alEntrenar(dia.rutina.id, !dia.extra && dia.estado !== 'completada' ? fecha : null, hechaAntes(dia, fecha))))} />
        )}
        {dia?.segunda && (
          <ChipRutina grande nombre={`+ ${corto(dia.segunda)}`} hecha={dia.segunda.estado === 'completada'} movida P={P}
            alTocar={directo(alEntrenar && (() => alEntrenar(dia.segunda.id, null, dia.segunda.estado === 'completada' && fecha < hoyLocal() ? fecha : null)))} />
        )}
        {dia?.hecho && <ChipRutina grande nombre={`${corto(dia.hecho)}${dia.rutina && !dia.hecho.reemplazo ? ' (en su lugar)' : ''}`} hecha P={P}
          alTocar={directo(alEntrenar && dia.hecho.id && (() => alEntrenar(dia.hecho.id, null, fecha < hoyLocal() ? fecha : null)))} />}
        {/* Plan B: la de respaldo contó como el entreno del día. La del día no
            se pierde: se arrastra desde aquí a otro día. */}
        {dia?.rutina && dia.hecho?.reemplazo && (
          <div {...(arrastrable || {})} data-reemplazo onContextMenu={e => e.preventDefault()} style={{ fontSize: 13, color: TEXT_MUTED, marginTop: -2, WebkitUserSelect: 'none', userSelect: 'none' }}>
            En lugar de <b style={{ color: TEXT }}>{corto(dia.rutina)}</b>
          </div>
        )}
        {bloquesDe(dia).map(b => <ChipBloque key={b.id} b={b} alTocar={directo(alEntrenar && (() => alEntrenar(b.id)))} />)}
        {/* En «Tu semana» lo de registrar de HOY no se repite: ya está arriba
            en «Hoy te toca» (los demás días sí lo anuncian). */}
        {dia?.eventos.filter(e => e.registra && !e.saltado && !(sinRegistrosHoy && esHoy)).map(e => (
          <Etiqueta key={e.id} Icono={null} tipo={e.tipo} color={MORADO} fondo={e.hecho ? '#EEE9FB' : '#FFFFFF'} borde={e.hecho ? 'transparent' : '#CFC3EF'} hecho={e.hecho}
            alTocar={directo(alEvento && (() => alEvento(e)))} data-evento={e.tipo}>
            {REGISTRO[e.tipo]?.nombre || e.titulo}
          </Etiqueta>
        ))}
        {dia?.eventos.filter(e => !e.registra).map(e => (
          <div key={e.id} data-evento={e.tipo} onClick={e.tipo === 'actividad' ? directo(alEvento && (() => alEvento(e))) : undefined}
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: TEXT_MUTED, cursor: e.tipo === 'actividad' ? 'pointer' : undefined }}>
            {e.tipo === 'actividad' ? React.createElement(iconoDeActividad(e), { size: 16, color: colorAct(e), weight: 'bold' }) : <IconoEvento tipo={e.tipo} size={16} />} <span style={{ minWidth: 0 }}>{e.hora ? `${String(e.hora).slice(0, 5)} · ` : ''}{e.titulo}</span>
          </div>
        ))}
        {dia?.actividades.map(a => (
          <div key={a.id} style={{ fontSize: 13.5, color: TEXT_MUTED, display: 'flex', alignItems: 'center', gap: 6 }}>
            {React.createElement(iconoDeActividad(a), { size: 16, color: colorAct(a), weight: 'bold' })} {a.titulo || a.tipo}{a.duracion_min ? ` · ${a.duracion_min} min` : ''}
          </div>
        ))}
        {/* Un aviso, no un botón: sin la píldora rellena (se confundía con
            las etiquetas que sí se tocan, como Peso o Registro fotográfico). */}
        {dia?.corte_pago && (
          <div data-corte-pago style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 650, color: AMBAR_PAGO }}>
            <CurrencyCircleDollar size={16} weight="fill" /> <span style={{ minWidth: 0 }}>Corte de tu mensualidad</span>
          </div>
        )}
        {nada && <div style={{ fontSize: 14, color: TEXT_LIGHT, display: 'flex', alignItems: 'center', gap: 6 }}><Moon size={15} /> {dia ? (dia.ausencia ? `${motivoTexto(dia.ausencia)} · no cuenta en tu semana` : 'Descanso') : '—'}</div>}
      </div>
    </div>
  );
}

function Etiqueta({ Icono, tipo, color, fondo, borde = 'transparent', hecho, alTocar, children, ...resto }) {
  return (
    <div {...resto} onClick={alTocar} style={{ cursor: alTocar ? 'pointer' : undefined, display: 'flex', alignItems: 'center', gap: 7, padding: '6px 10px', borderRadius: 12, background: fondo, color, border: `1.5px solid ${borde}`, fontSize: 14, fontWeight: 700, alignSelf: 'flex-start', maxWidth: '100%' }}>
      {Icono ? <Icono size={16} weight="fill" /> : <IconoEvento tipo={tipo} size={16} />}
      <span style={{ minWidth: 0 }}>{children}</span>
      {hecho && <CheckCircle size={16} weight="fill" />}
    </div>
  );
}

const botonAccion = {
  flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, height: 46, borderRadius: 12,
  fontFamily: 'inherit', fontSize: 15, fontWeight: 750, cursor: 'pointer', padding: '0 10px',
};


// ═════════════════════════════════════════════════════════════════════════
// CALENDARIO ESTILO APPLE (visual nueva): una tarjeta de cristal sobre el
// fondo de la sección. En el mes, cada día dice su rutina: hecha en grafito
// con ✓, por hacer en gris, movida o añadida punteada y la que se pasó sin
// hacer, tachada. Los puntitos: cardio (verde), peso/fotos (morado) y corte
// de pago (amarillo).
// ═════════════════════════════════════════════════════════════════════════
const GRAFITO_CAL = '#1D1D1F';
const AMARILLO_CAL = '#F2C94C';
const GRIS_CAL = '#F2F2F7';
const vidrioCal = {
  background: 'rgba(255,255,255,0.86)', WebkitBackdropFilter: 'blur(20px)', backdropFilter: 'blur(20px)',
  borderRadius: 28, padding: '12px 10px 14px', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)',
};
// Se ve un círculo de 34 px, pero se toca en 44 (lo que pide Apple): el
// círculo es el fondo dibujado al centro de una caja más grande.
const flechaCal = {
  width: 44, height: 44, margin: -5, borderRadius: 999, border: 'none', color: TEXT, cursor: 'pointer',
  background: 'radial-gradient(circle, rgba(118,118,128,0.12) 0 16.5px, rgba(118,118,128,0) 17px)',
  display: 'grid', placeItems: 'center',
};
const PUNTO = { cardio: '#46965A', deporte: '#EE8434', registro: '#2F6CC4', pago: AMARILLO_CAL };
// Cardio en verde, deportes en naranja.
const colorAct = (a) => (esDeporte(a) ? PUNTO.deporte : PUNTO.cardio);

function Segmentado({ valor, alCambiar, opciones }) {
  return (
    // Como el de alimentación: carril gris ovalado y la opción elegida en una
    // píldora blanca, con el texto en el color de la sección.
    <div data-segmentado role="group" style={{ display: 'flex', gap: 2, padding: 3, borderRadius: 999, background: 'rgba(118,118,128,0.12)', marginBottom: 14 }}>
      {opciones.map(([v, t]) => (
        <button key={v} onClick={() => alCambiar(v)} aria-pressed={valor === v} style={{
          flex: 1, height: 36, border: 'none', borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit', fontSize: 15, fontWeight: valor === v ? 700 : 600,
          color: valor === v ? SECCION.entreno.ink : TEXT_MUTED,
          background: valor === v ? '#fff' : 'transparent', boxShadow: valor === v ? '0 3px 8px rgba(0,0,0,0.12), 0 3px 1px rgba(0,0,0,0.04)' : 'none',
        }}>{t}</button>
      ))}
    </div>
  );
}

// Estado de la rutina de un día: hecha, movida (o añadida), perdida o por hacer.
// Lo de cardio, deporte y actividad del día (lo del coach y lo que registró
// el cliente), cada uno con su ícono y sin repetir.
function iconosActividad(dia) {
  const out = [];
  const meter = (I, t, c) => { if (!out.some(x => x.I === I)) out.push({ I, t, c }); };
  (dia?.eventos || []).filter(e => e.tipo === 'actividad').forEach(e => meter(iconoDeActividad(e), e.titulo, colorAct(e)));
  (dia?.actividades || []).forEach(a => meter(iconoDeActividad(a), a.titulo || a.tipo, colorAct(a)));
  return out;
}

function estadoCal(dia, hoy) {
  if (!dia) return null;
  if (dia.rutina) {
    if (dia.estado === 'completada' || dia.hecho?.reemplazo) return 'hecha';
    if (dia.movida || dia.extra) return 'movida';
    if (dia.fecha < hoy && !dia.hecho) return 'perdida';
    return 'pendiente';
  }
  return dia.hecho ? 'hecha' : null;
}

// El nombre corto que cabe en la casilla: «Lower + Core» → «Lower», «Full Body
// (Home)» → «Full Body». Completo al tocar el día.
export function nombreCal(t) {
  const base = String(t || '').split(/\s*(?:\+|·|\(|\/|:)\s*/)[0].trim() || String(t || '').trim();
  const pal = base.split(/\s+/).slice(0, 2);
  const una = (w) => (w.length > 7 ? `${w.slice(0, 6)}.` : w);
  return pal.length > 1 && pal[0].length <= 7 && pal[1].length <= 7 ? pal.join(' ') : una(pal[0]);
}

function ChipCal({ nombre, estado, arrastre }) {
  const hecha = estado === 'hecha';
  // Lleno = hecha. Con borde = le falta (gris si ya pasó, de rayitas si la movió).
  const borde = (c, tipo = 'solid') => ({ background: '#FFFFFF', color: c, boxShadow: tipo === 'solid' ? `inset 0 0 0 1.5px ${c}` : 'none', outline: tipo === 'dashed' ? `1.5px dashed ${c}` : 'none', outlineOffset: -1.5 });
  const st = hecha ? { background: GRAFITO_CAL, color: '#fff' } : estado === 'movida' ? borde(GRAFITO_CAL, 'dashed')
    : estado === 'perdida' ? { ...borde('#6E6E73'), boxShadow: 'inset 0 0 0 1.5px #C9C6BE' } : borde(GRAFITO_CAL);
  return (
    <div {...(arrastre || {})} onContextMenu={e => e.preventDefault()} aria-label={`${nombre}${hecha ? ', hecha' : estado === 'perdida' ? ', sin hacer' : ''}`} data-chip={hecha ? 'hecha' : estado === 'movida' ? 'movida' : estado === 'perdida' ? 'perdida' : 'pendiente'} style={{
      ...st, borderRadius: 12, padding: '5px 1px', fontSize: 13, fontWeight: 700, lineHeight: 1.12, letterSpacing: '-0.04em', textAlign: 'center',
      overflow: 'hidden', WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none', cursor: arrastre ? 'grab' : 'pointer',
    }}>
      {nombreCal(nombre)}
    </div>
  );
}

function CeldaCal({ dia, P, hoy, sobre, origen, arrastrable, alTocar, ajeno, ciclo = null }) {
  const esHoy = dia.fecha === hoy;
  const est = estadoCal(dia, hoy);
  // Lo que hay ese día, con su ícono: cardio o deporte (persona trotando),
  // peso / fotos / medidas (báscula) y el corte del pago ($).
  // Cada actividad con su propio ícono (caminadora, caminando, pelota,
  // bici…), sin repetir el mismo dos veces; si no caben en una fila, la
  // casilla crece.
  const marcas = [
    ...iconosActividad(dia).map((m, i) => ({ k: `act${i}`, I: m.I, c: m.c || PUNTO.cardio, t: m.t })),
    dia.eventos.some(e => e.registra) && { k: 'registro', I: Bascula, c: PUNTO.registro, t: 'Peso / fotos' },
    dia.corte_pago && { k: 'pago', I: CurrencyDollar, c: AMBAR_PAGO, t: 'Pago' },
  ].filter(Boolean);
  const nom = dia.hecho?.reemplazo ? corto(dia.hecho) : dia.rutina ? corto(dia.rutina) : dia.hecho ? corto(dia.hecho) : null;
  // Fuera (viaje, enfermedad…): rayado suave y el motivo; no cuenta.
  const fuera = dia.ausencia && !nom;
  return (
    <button data-fecha={dia.fecha} data-ausente={dia.ausencia ? dia.ausencia : undefined} data-periodo={ciclo && ciclo.periodo ? '1' : undefined} onClick={alTocar} style={{
      minHeight: 74, padding: '4px 2px 5px', cursor: 'pointer', fontFamily: 'inherit', border: 'none', borderTop: '0.5px solid rgba(60,60,67,0.16)',
      display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 3, minWidth: 0, borderRadius: sobre ? 10 : 0,
      background: sobre ? P.tint : dia.ausencia ? 'repeating-linear-gradient(135deg, rgba(95,102,112,.12) 0 6px, rgba(95,102,112,.04) 6px 12px)' : ciclo && ciclo.periodo ? ROSA_SUAVE : 'transparent', opacity: origen ? 0.45 : ajeno ? 0.5 : 1, outline: sobre ? `2px dotted ${P.base}` : 'none',
      WebkitUserSelect: 'none', userSelect: 'none',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
        <span style={{
          width: 24, height: 24, borderRadius: 99, display: 'grid', placeItems: 'center', flex: 'none',
          fontSize: 14, fontWeight: esHoy ? 800 : 600, background: esHoy ? GRAFITO_CAL : 'transparent', color: esHoy ? '#fff' : TEXT,
        }}>{Number(dia.fecha.slice(8))}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {est === 'hecha' && <span data-hecha-check aria-label="Hecha" style={{ width: 13, height: 13, borderRadius: 99, background: AMARILLO_CAL, color: GRAFITO_CAL, display: 'grid', placeItems: 'center' }}><Check size={9} weight="bold" /></span>}
          {dia.inicio_ciclo && <Flag size={10} weight="fill" color={TEXT_MUTED} aria-label="Inicio de ciclo" />}
          {ciclo && ciclo.energia === 'baja' && <span data-energia-baja aria-label="Energía baja" style={{ width: 7, height: 7, borderRadius: 99, background: ROSA }} />}
        </span>
      </div>
      {nom && <ChipCal nombre={nom} estado={est} arrastre={dia.rutina ? arrastrable : null} />}
      {dia.segunda && <ChipCal nombre={corto(dia.segunda)} estado={dia.segunda.estado === 'completada' ? 'hecha' : dia.fecha < hoy ? 'perdida' : 'movida'} />}
      {fuera && <span data-chip-ausencia style={{ alignSelf: 'flex-start', fontSize: 11.5, fontWeight: 800, color: '#454B54', background: '#fff', borderRadius: 6, padding: '2px 4px', lineHeight: 1.15, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>{motivoTexto(dia.ausencia)}</span>}
      {bloquesDe(dia).map(b => <ChipBloque key={b.id} b={b} chico />)}
      {marcas.length > 0 && (
        <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '2px 3px', padding: '0 1px', marginTop: 'auto' }}>
          {marcas.map(m => <span key={m.k} data-marca-cal={m.k} aria-label={m.t} style={{ display: 'inline-flex' }}><m.I size={13} weight="bold" color={m.c} /></span>)}
        </span>
      )}
    </button>
  );
}

// Plegada: se lee una vez y después solo ocupaba siete líneas. Se abre con
// «¿Qué significa cada ícono?».
function LeyendaCal({ ciclo = false }) {
  const [abierta, setAbierta] = useState(false);
  const item = (muestra, texto) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>{muestra}{texto}</span>;
  const caja = (st) => <span style={{ width: 14, height: 10, borderRadius: 3, ...st }} />;
  const icono = (I, c) => <I size={13} weight="bold" color={c} />;
  // Agrupada en tres filas con su título (eran 10 símbolos seguidos).
  const grupo = (titulo, items) => (
    <div data-leyenda-grupo style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', alignItems: 'center' }}>
      <span style={{ width: '100%', fontSize: 12, fontWeight: 800, letterSpacing: '0.01em', color: TEXT_LIGHT }}>{titulo}</span>
      {items}
    </div>
  );
  const boton = (
    <button type="button" data-leyenda-abrir aria-expanded={abierta} onClick={() => setAbierta(a => !a)} style={{
      display: 'flex', alignItems: 'center', gap: 6, border: 0, background: 'transparent', padding: '4px 4px 0', minHeight: 44, cursor: 'pointer',
      fontFamily: 'inherit', fontSize: 13, fontWeight: 700, color: TEXT_MUTED,
    }}>
      <Info size={15} weight="bold" />¿Qué significa cada ícono?
      <CaretRight size={12} weight="bold" style={{ transform: abierta ? 'rotate(90deg)' : 'none', transition: 'transform .2s' }} />
    </button>
  );
  if (!abierta) return boton;
  return (<>
    {boton}
    <div data-leyenda style={{ display: 'grid', gap: 8, fontSize: 12, color: TEXT_MUTED, padding: '10px 4px 0', lineHeight: 1.3 }}>
      {grupo('Rutinas', <>
        {item(<span style={{ width: 13, height: 13, borderRadius: 99, background: AMARILLO_CAL, color: GRAFITO_CAL, display: 'grid', placeItems: 'center' }}><Check size={9} weight="bold" /></span>, 'Entrenaste ese día')}
        {item(caja({ background: GRAFITO_CAL }), 'Rutina hecha')}
        {item(caja({ background: '#fff', boxShadow: `inset 0 0 0 1.5px ${GRAFITO_CAL}` }), 'Por hacer')}
        {item(caja({ background: '#fff', boxShadow: 'inset 0 0 0 1.5px #C9C6BE' }), 'Sin hacer')}
        {item(caja({ outline: `1.5px dashed ${GRAFITO_CAL}`, outlineOffset: -1.5 }), 'Movida o añadida por ti')}
      </>)}
      {grupo('Actividad extra', <>
        {item(icono(Heartbeat, PUNTO.cardio), 'Cardio tras entrenar o en máquina')}
        {item(icono(Footprints, PUNTO.cardio), 'Caminata')}
        {item(icono(SneakerMove, PUNTO.cardio), 'Trote')}
        {item(icono(Bicycle, PUNTO.cardio), 'Bici')}
        {item(icono(SoccerBall, PUNTO.deporte), 'Deporte')}
      </>)}
      {grupo('Otros', <>
        {item(icono(Bascula, PUNTO.registro), 'Peso / fotos')}
        {item(icono(CurrencyDollar, AMBAR_PAGO), 'Pago')}
      </>)}
      {ciclo && grupo('Mi ciclo', <>
        {item(caja({ background: ROSA_SUAVE }), 'Período')}
        {item(<span style={{ width: 8, height: 8, borderRadius: 99, background: ROSA }} />, 'Energía baja')}
      </>)}
    </div>
  </>);
}

// «Tu semana» de un vistazo: los siete días en una fila, y debajo de cada uno
// su nombre (Upper, Tenis, Libre), para no adivinar qué significa el dibujo:
// visto amarillo = hecho, anillo negro = hoy, anillo suave = por hacer, raya =
// no se hizo, luna = descanso, ícono de la actividad = ese día va esa actividad.
// Tocar un día abre lo suyo debajo; «Ver los siete días» los muestra todos.
const cabe = (t) => { const w = String(t || '').trim().split(/\s+/)[0] || ''; return w.length <= 6 ? w : ''; };
function diaDeSemana(d, hoy, f) {
  const est = estadoCal(d, hoy);
  if (d && (d.rutina || d.hecho)) {
    const nombre = nombreCal(corto(d.hecho && d.hecho.reemplazo ? d.hecho : d.rutina || d.hecho));
    return { k: est === 'hecha' ? 'hecha' : f === hoy ? 'hoy' : est === 'perdida' ? 'perdida' : 'pendiente', palabra: cabe(nombre) || `${nombre.slice(0, 5)}.` };
  }
  if (d && d.ausencia) return { k: 'libre', palabra: 'Pausa' };
  const act = iconosActividad(d)[0];
  if (act) {
    const hecha = !!(d.actividades || []).length;
    return { k: hecha ? 'hecha' : f === hoy ? 'hoy' : f < hoy ? 'perdida' : 'pendiente', I: act.I, palabra: cabe(act.t) || (act.c === PUNTO.deporte ? 'Activo' : 'Cardio') };
  }
  return { k: 'libre', palabra: 'Libre' };
}
function SemanaEnFila({ semana, porFecha, hoy, elegido, alElegir, abierta, alAbrir }) {
  return (
    <div data-semana-fila style={{ background: '#fff', borderRadius: 28, padding: '14px 8px 6px', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
        {semana.map((f, i) => {
          const d = porFecha[f], esHoy = f === hoy, { k, I, palabra } = diaDeSemana(d, hoy, f);
          const nombre = d && (d.hecho || d.rutina) ? corto(d.hecho && d.hecho.reemplazo ? d.hecho : d.rutina || d.hecho) : d && d.ausencia ? motivoTexto(d.ausencia) : I ? palabra : 'descanso';
          const leido = { hecha: ', hecho', hoy: ', es hoy', pendiente: ', por hacer', perdida: ', no se hizo', libre: '' }[k];
          return (
            <button key={f} data-dia-fila={f} data-estado={k} aria-pressed={elegido === f} aria-label={`${DIAS_V2[i]} ${Number(f.slice(8))}: ${nombre}${leido}`} onClick={() => alElegir(f)}
              style={{ border: 0, background: elegido === f ? 'rgba(118,118,128,0.10)' : 'transparent', borderRadius: 16, padding: '6px 0 8px', minHeight: 84, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 14, fontWeight: esHoy ? 800 : 600, color: esHoy ? TEXT : '#5F5F64' }}>{esHoy ? 'Hoy' : 'LMXJVSD'[i]}</span>
              <span style={{ width: 34, height: 34, borderRadius: 99, display: 'grid', placeItems: 'center', boxSizing: 'border-box', color: k === 'perdida' || k === 'libre' ? '#8E8A80' : TEXT,
                background: k === 'hecha' ? AMARILLO_CAL : 'transparent', border: esHoy && k !== 'hecha' ? `2.5px solid ${TEXT}` : k === 'pendiente' ? '2px solid #D3CEC2' : 'none' }}>
                {k === 'hecha' ? (I ? <I size={18} weight="bold" /> : <Check size={17} weight="bold" />)
                  : I && k !== 'perdida' ? <I size={17} weight="bold" />
                  : k === 'perdida' ? <i style={{ width: 11, height: 3, borderRadius: 9, background: '#B9B4A8' }} />
                  : k === 'libre' ? <Moon size={17} weight="fill" /> : null}
              </span>
              <span data-dia-palabra data-letra-fija style={{ fontSize: 13, fontWeight: esHoy ? 800 : 600, letterSpacing: '-0.02em', lineHeight: 1.1, whiteSpace: 'nowrap', color: k === 'libre' || k === 'perdida' ? '#6A6860' : TEXT }}>{palabra}</span>
            </button>
          );
        })}
      </div>
      <button data-ver-siete onClick={alAbrir} aria-expanded={abierta} style={{ width: '100%', minHeight: 44, border: 0, background: 'none', fontFamily: 'inherit', fontSize: 14.5, fontWeight: 700, color: '#2F6CC4', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        {abierta ? 'Ver menos' : 'Ver los siete días'}<CaretRight size={13} weight="bold" style={{ transform: abierta ? 'rotate(-90deg)' : 'rotate(90deg)' }} />
      </button>
    </div>
  );
}

function FilaSemanaCal({ primera, fecha, etiqueta, dia, P, hoy, fase, ejerciciosDe, sobre, origen, arrastrable, alTocar, alAgregar }) {
  const esHoy = fecha === hoy;
  const est = estadoCal(dia, hoy);
  const rem = !!(dia?.rutina && dia?.hecho?.reemplazo);
  const r = rem ? dia.hecho : (dia?.rutina || dia?.hecho || null);
  const n = r ? ejerciciosDe[r.id] : null;
  const sub = !r ? null : rem ? `En lugar de ${corto(dia.rutina)}` : est === 'hecha' ? 'Hecha' : est === 'movida' ? (dia.extra ? 'La añadiste tú' : 'La moviste tú') : est === 'perdida' ? 'No se hizo' : ([n ? `${n} ejercicio${n === 1 ? '' : 's'}` : null, r.minutos ? `~${r.minutos} min` : null].filter(Boolean).join(' · ') || 'Por hacer');
  const extras = [
    // Con los mismos íconos que el mes y la leyenda: báscula, persona trotando y $.
    ...(dia?.eventos || []).map(e => ({ k: e.id, c: e.registra ? PUNTO.registro : e.tipo === 'actividad' ? colorAct(e) : TEXT_LIGHT,
      I: e.registra ? Bascula : e.tipo === 'actividad' ? iconoDeActividad(e) : null, t: e.registra ? (REGISTRO[e.tipo]?.nombre || e.titulo) : e.titulo })),
    ...(dia?.actividades || []).map(a => ({ k: 'a' + a.id, c: colorAct(a), I: iconoDeActividad(a), t: `${a.titulo || a.tipo}${a.duracion_min ? ` · ${a.duracion_min} min` : ''}` })),
    ...(dia?.corte_pago ? [{ k: 'pago', c: AMBAR_PAGO, I: CurrencyDollar, t: 'Corte de tu mensualidad' }] : []),
    ...(dia?.inicio_ciclo ? [{ k: 'ini', c: TEXT_MUTED, I: Flag, t: 'Empieza tu ciclo nuevo' }] : []),
  ];
  // Menos cosas a la vez: los siete días iguales y solo resalta hoy. Lo hecho
  // lleva su chulo amarillo; lo que falta, nada (se ve en el nombre).
  const calma = enPrueba();
  const estilo = calma ? (esHoy ? { padding: 0 } : { padding: 0 }) : est === 'hecha' ? { background: GRAFITO_CAL, color: '#fff' }
    : est === 'movida' ? { outline: `1.5px dashed ${GRAFITO_CAL}`, outlineOffset: -1.5, background: 'rgba(255,255,255,0.7)', color: GRAFITO_CAL }
    : est === 'perdida' ? { background: '#fff', boxShadow: 'inset 0 0 0 1.5px #D5D2CA', color: '#6E6E73' } : { background: '#fff', boxShadow: `inset 0 0 0 1.5px ${GRAFITO_CAL}`, color: GRAFITO_CAL };
  return (
    <div data-fecha={fecha} role="button" tabIndex={0} onClick={alTocar} style={{
      display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', cursor: dia ? 'pointer' : 'default',
      borderTop: primera || (calma && esHoy) ? 'none' : '0.5px solid rgba(60,60,67,0.12)', background: sobre ? P.tint : calma && esHoy ? GRAFITO_CAL : 'transparent', opacity: origen ? 0.5 : 1,
      ...(calma ? { minHeight: 64, ...(esHoy ? { color: '#fff', borderRadius: 20, margin: '0 6px', padding: '10px 10px' } : {}) } : {}),
    }} data-hoy-cal={esHoy ? '1' : undefined}>
      <div style={{ width: 40, flex: 'none', textAlign: 'center' }}>
        <div style={{ fontSize: calma ? 14 : 12, fontWeight: calma ? 600 : 700, color: calma && esHoy ? 'rgba(255,255,255,0.8)' : TEXT_MUTED, letterSpacing: '0.01em', }}>{etiqueta}</div>
        <div style={{ width: 30, height: 30, margin: '2px auto 0', borderRadius: 99, display: 'grid', placeItems: 'center', fontSize: 16, fontWeight: 750,
          background: esHoy && !calma ? GRAFITO_CAL : 'transparent', color: esHoy ? (calma ? AMARILLO_CAL : '#fff') : TEXT }}>{Number(fecha.slice(8))}</div>
      </div>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: calma ? 3 : 5 }}>
        {r ? (
          <div {...(dia?.rutina ? (arrastrable || {}) : {})} data-chip={est === 'hecha' ? 'hecha' : est || 'pendiente'} data-reemplazo={rem ? '1' : undefined} onContextMenu={e => e.preventDefault()} style={{
            padding: '9px 12px', borderRadius: 12, WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none', ...estilo,
          }}>
            <div style={{ fontSize: 16, fontWeight: 750 }}>
              {est === 'hecha' && !calma && <span style={{ color: AMARILLO_CAL }}>✓ </span>}{corto(r)}
            </div>
            {sub && !(calma && est === 'hecha') && <div style={{ fontSize: calma ? 14 : 12.5, opacity: calma ? 0.75 : est === 'hecha' ? 0.7 : 0.62, marginTop: 1 }}>{sub}</div>}
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 30 }}>
            <span style={{ fontSize: 15, fontWeight: 600, color: calma && esHoy ? '#fff' : dia && dia.ausencia ? '#2F6CC4' : '#68686D' }}>{dia ? (dia.ausencia ? `${motivoTexto(dia.ausencia)} · no cuenta` : 'Descanso') : '—'}</span>
            {alAgregar && <button onClick={(e) => { e.stopPropagation(); alAgregar(); }} style={{ border: 'none', background: 'none', fontFamily: 'inherit', fontSize: 13.5, fontWeight: 650, color: TEXT_MUTED, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}><Plus size={13} weight="bold" /> Añadir</button>}
          </div>
        )}
        {dia?.segunda && (
          <div data-chip-segunda style={{ padding: '7px 12px', borderRadius: 12, ...(dia.segunda.estado === 'completada' ? { background: GRAFITO_CAL, color: '#fff' } : { outline: `1.5px dashed ${GRAFITO_CAL}`, outlineOffset: -1.5, background: 'rgba(255,255,255,0.7)', color: GRAFITO_CAL }) }}>
            <div style={{ fontSize: 15, fontWeight: 750 }}>{dia.segunda.estado === 'completada' && <span style={{ color: AMARILLO_CAL }}>✓ </span>}+ {corto(dia.segunda)}</div>
            <div style={{ fontSize: 12.5, opacity: 0.65, marginTop: 1 }}>{dia.segunda.estado === 'completada' ? 'Hecha' : 'La sumaste tú'}</div>
          </div>
        )}
        {bloquesDe(dia).map(b => <ChipBloque key={b.id} b={b} />)}
        {extras.map(x => (
          <div key={x.k} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: calma ? 14 : 13, color: calma && esHoy ? 'rgba(255,255,255,0.8)' : TEXT_MUTED }}>
            {x.I ? <span style={{ display: 'inline-flex', flex: 'none' }}><x.I size={14} weight="bold" color={x.c} /></span>
              : <i style={{ width: 6, height: 6, borderRadius: 99, background: x.c, flex: 'none', margin: '0 4px' }} />}
            <span style={{ minWidth: 0 }}>{x.t}</span>
          </div>
        ))}
      </div>
      {calma && r && (est === 'hecha' || rem) && <span aria-hidden="true" data-hecha-cal style={{ width: 28, height: 28, borderRadius: 99, background: AMARILLO_CAL, color: GRAFITO_CAL, display: 'grid', placeItems: 'center', flex: 'none' }}><Check size={15} weight="bold" /></span>}
    </div>
  );
}

function ResumenSemana({ dias }) {
  const conRutina = dias.filter(d => d.rutina || d.hecho);
  const hechas = conRutina.filter(d => d.estado === 'completada' || (!d.rutina && d.hecho) || d.hecho?.reemplazo).length;
  const cardio = dias.filter(d => d.actividades.length > 0).length;
  const caja = (k, v, u) => (
    <div style={{ ...vidrioCal, flex: 1, padding: '12px 16px' }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: TEXT_MUTED, letterSpacing: '.06em' }}>{k}</div>
      <div style={{ fontSize: 24, fontWeight: 800, color: TEXT, marginTop: 2 }}>{v} <span style={{ fontSize: 14.5, color: TEXT_MUTED, fontWeight: 600 }}>{u}</span></div>
    </div>
  );
  return (
    <div data-resumen-semana style={{ display: 'flex', gap: 10, marginTop: 12 }}>
      {caja('Esta semana', hechas, `de ${conRutina.length} rutina${conRutina.length === 1 ? '' : 's'}`)}
      {caja('Cardio', cardio, cardio === 1 ? 'día' : 'días')}
    </div>
  );
}
