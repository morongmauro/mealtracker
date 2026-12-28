// LA RUTINA EN SUS PARTES · el camino (Movilidad → Fuerza → Cardio → Estirar)
// y la parte de cardio que el coach deja para después de entrenar.
//
// Un solo entreno: el camino se ve igual en la tarjeta de Hoy y dentro de la
// rutina. El cardio es una parte con su nombre, su reloj, «Ya lo hice» y «Más
// tarde»; si lo deja para después, queda en Hoy como lo único que falta.
import React, { useEffect, useRef, useState } from 'react';
import { Check, Barbell, Wind, Heartbeat, PersonSimpleTaiChi, Pause, Play, CaretDown, Minus, Plus, PersonSimpleWalk, PersonSimpleRun, PersonSimpleSki, Bicycle, Stairs } from '@phosphor-icons/react';
import Actividad from './EntrenoActividad.jsx';
import { IconoActividad } from './iconosEntreno.jsx';
import { fotoCardio, tipoCardio } from './fotoCardio.js';
import { api, hoyLocal, CATALOGO_MINIMO } from './entrenoDatos.js';
import { prepararSonido, sonarInicioDescanso, programarFinDescanso, sonarFinDescanso } from './sonidoDescanso.js';
import { TEXT } from './theme.js';

const VERDE = '#46965A', AMARILLO = '#F2C94C', GRIS = '#5F5F64', GRAFITO = '#1F1F1F';
const ICONO = { calentamiento: Wind, fuerza: Barbell, cardio: Heartbeat, enfriamiento: PersonSimpleTaiChi };
const SOMBRA = '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)';

// partes: [{ k, texto, hecha, ahora, luego }]. `claro`: sobre foto.
export function CaminoRutina({ partes, claro = false, compacto = false, alTocar = null }) {
  if (!partes || partes.length < 2) return null;
  const n = partes.length, D = compacto ? 34 : 42;
  return (
    <div data-camino style={{ display: 'grid', gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
      {partes.map((p, i) => {
        const I = ICONO[p.k] || Barbell;
        const fondo = p.hecha ? (claro ? '#FFFFFF' : VERDE) : p.ahora ? AMARILLO : claro ? 'rgba(255,255,255,0.22)' : '#FFFFFF';
        const tinta = p.hecha ? (claro ? GRAFITO : '#FFFFFF') : p.ahora ? GRAFITO : claro ? '#FFFFFF' : GRIS;
        const B = alTocar ? 'button' : 'div';
        return (
          <B key={p.k} data-parte={p.k} data-estado={p.hecha ? 'hecha' : p.ahora ? 'ahora' : p.luego ? 'luego' : 'falta'}
            aria-label={alTocar ? `${p.texto}${p.hecha ? ', hecha' : p.ahora ? ', vas aquí' : p.luego ? ', para más tarde' : ''}` : undefined}
            onClick={alTocar ? () => alTocar(p.k) : undefined} style={{
              position: 'relative', border: 0, background: 'none', padding: '0 2px', margin: 0, fontFamily: 'inherit', cursor: alTocar ? 'pointer' : undefined,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: compacto ? 5 : 7, minWidth: 0, minHeight: 44,
            }}>
            {i < n - 1 && <span aria-hidden="true" style={{
              position: 'absolute', top: D / 2 - 1.5, left: `calc(50% + ${D / 2 + 5}px)`, width: `calc(100% - ${D + 10}px)`, height: 3, borderRadius: 99,
              background: p.hecha ? (claro ? 'rgba(255,255,255,0.9)' : VERDE) : claro ? 'rgba(255,255,255,0.28)' : 'rgba(31,31,31,0.10)', transition: 'background .3s ease',
            }} />}
            <span style={{
              width: D, height: D, borderRadius: 999, flex: 'none', display: 'grid', placeItems: 'center', background: fondo, color: tinta,
              boxShadow: !claro && !p.hecha && !p.ahora ? 'inset 0 0 0 1.5px rgba(31,31,31,0.10)' : 'none', transition: 'background .3s ease, color .3s ease',
            }}>{p.hecha ? <Check size={compacto ? 16 : 18} weight="bold" /> : <I size={compacto ? 18 : 20} weight={p.ahora ? 'bold' : 'regular'} />}</span>
            <span style={{ fontSize: 13, lineHeight: 1.2, fontWeight: p.ahora ? 800 : 600, color: claro ? '#FFFFFF' : p.ahora ? TEXT : GRIS, textAlign: 'center', textWrap: 'balance', overflowWrap: 'break-word', maxWidth: '100%' }}>{p.texto}</span>
          </B>
        );
      })}
    </div>
  );
}

// El mismo dibujo en la tarjeta de Hoy, solo para mirar: íconos de línea unidos,
// sin círculos (con círculo parecían botones). Hereda el color de la tarjeta.
export function EsquemaRutina({ partes }) {
  if (!partes || partes.length < 2) return null;
  return (
    <div data-esquema-rutina role="img" aria-label={`Tu rutina: ${partes.map(p => p.texto + (p.hecha ? ' (ya hecho)' : '')).join(', ')}`}
      style={{ display: 'grid', gridTemplateColumns: `repeat(${partes.length}, minmax(0, 1fr))`, margin: '16px -6px 2px' }}>
      {partes.map((p, i) => {
        const I = p.hecha ? Check : ICONO[p.k] || Barbell;
        return (
          <div key={p.k} data-esquema={p.k} style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 0, padding: '0 2px' }}>
            {i < partes.length - 1 && <span aria-hidden="true" style={{ position: 'absolute', top: 12, left: 'calc(50% + 21px)', width: 'calc(100% - 42px)', height: 2, borderRadius: 99, background: 'currentColor', opacity: 0.38 }} />}
            <span style={{ height: 26, display: 'grid', placeItems: 'center' }}><I size={24} weight={p.hecha ? 'bold' : 'regular'} /></span>
            <span style={{ fontSize: 13.5, fontWeight: 650, lineHeight: 1.2, letterSpacing: '-0.01em', textAlign: 'center' }}>{p.texto.replace(/ y /g, ' y\u00a0')}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Lo que hay que saber de un cardio del coach ──
const opcionesDe = (ev) => (ev && ev.opciones && ev.opciones.lista && ev.opciones.lista.length ? ev.opciones : null);
// «Caminadora después de entrenar» ya está en su sitio: sobra decir cuándo.
const nombreCardio = (t) => String(t || '').replace(/\s*[·,(-]?\s*(despu[eé]s de (entrenar|la rutina|la fuerza|las pesas)|al terminar|post ?entreno)\)?/i, '').trim() || 'Cardio';
const minutosDe = (ev) => { const o = opcionesDe(ev); return Number(ev && ev.duracion_min) || (o && o.minutos && o.minutos[0]) || null; };
export const minutosCardio = (lista) => (lista || []).reduce((t, ev) => t + (minutosDe(ev) || 0), 0);
export function resumenCardio(lista) {
  const min = minutosCardio(lista);
  return min ? `${min} min de cardio` : 'cardio';
}

// ── Las opciones: siempre las mismas seis a la vista. Si el coach dejó una en
// particular (o varias), va de primera y marcada; si no, la última que hizo.
const BASE = [
  { tipo: 'caminadora', nombre: 'Caminadora' }, { tipo: 'bici', nombre: 'Bicicleta' }, { tipo: 'eliptica', nombre: 'Elíptica' },
  { tipo: 'escaladora', nombre: 'Escaladora' }, { tipo: 'afuera', nombre: 'Al aire libre' }, { tipo: 'libre', nombre: 'Otro' },
];
const ICONO_TIPO = { caminadora: PersonSimpleWalk, bici: Bicycle, eliptica: PersonSimpleSki, escaladora: Stairs, afuera: PersonSimpleRun, libre: Plus };
export function opcionesCardio(ev) {
  const o = opcionesDe(ev), n = nombreCardio(ev && ev.titulo);
  const suyas = o ? o.lista : (ev && ev.slug && ev.slug !== 'otro') || tipoCardio({ nombre: n }) !== 'libre' || !/^(tu )?cardio$/i.test(n) ? [{ nombre: n, slug: (ev && ev.slug) || null }] : [];
  const lista = suyas.map(x => ({ ...x, tipo: tipoCardio(x), coach: true }));
  const ya = new Set(lista.map(x => x.tipo));
  return [...lista, ...BASE.filter(b => b.tipo === 'libre' || !ya.has(b.tipo))];
}
const kUltimo = 'mt:cardioUltimo';
const nombreHecho = (ev) => {
  if (!ev || !ev.hecho_tipo) return null;
  if (ev.hecho_titulo) return ev.hecho_titulo;
  const t = tipoCardio({ slug: ev.hecho_tipo }); return t === 'libre' ? null : BASE.find(b => b.tipo === t).nombre;
};
const queEs = (ev) => { const o = opcionesDe(ev); return !o ? nombreCardio(ev.titulo) : o.lista.length === 1 ? o.lista[0].nombre : 'Tu cardio'; };

// «Más tarde» y el reloj viven en el teléfono, por cardio y por día: la app se
// cierra sola en pleno cardio y al volver tiene que seguir donde iba.
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const poner = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
const kLuego = (id, fecha) => `mt:cardioLuego:${id}:${fecha}`;
const kReloj = (id, fecha) => `mt:cardioReloj:${id}:${fecha}`;
export const cardioLuego = (id, fecha) => !!leer(kLuego(id, fecha));
export const dejarParaLuego = (id, fecha, si = true) => poner(kLuego(id, fecha), si ? 1 : null);
export const cardioCorriendo = (id, fecha) => !!leer(kReloj(id, fecha));

export function CardioHecho({ ev }) {
  const m = ev.hecho_min || minutosDe(ev);
  return (
    <div data-cardio-coach={ev.id} data-hecho="si" className="rv2-entra" style={{ background: 'rgba(255,255,255,0.55)', borderRadius: 20, display: 'flex', alignItems: 'center', gap: 12, padding: '9px 14px', marginBottom: 9, minHeight: 46 }}>
      <span style={{ width: 26, height: 26, borderRadius: 99, background: VERDE, color: '#FFFFFF', display: 'grid', placeItems: 'center', flex: 'none' }}><Check size={14} weight="bold" /></span>
      <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 700, color: TEXT }}>{nombreHecho(ev) || queEs(ev)}</span>
      <span data-cardio-hecho style={{ fontSize: 14, color: GRIS, flex: 'none' }}>{m ? `${m} min` : 'Hecho'}</span>
    </div>
  );
}

// Mientras no le toca: la misma fila de los ejercicios que faltan.
export function FilaCardio({ ev, clave, luego = false, alAbrir }) {
  const m = minutosDe(ev);
  return (
    <button data-cerrado="1" data-cardio-cerrado={ev.id} data-luego={luego ? '1' : undefined} data-re-id={clave} onClick={alAbrir} style={{
      background: '#FFFFFF', borderRadius: 20, boxShadow: SOMBRA, width: '100%', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
      display: 'flex', alignItems: 'center', gap: 12, padding: '9px 14px 9px 10px', marginBottom: 9, minHeight: 64,
    }}>
      <img src={fotoCardio({})} alt="" style={{ width: 62, height: 46, borderRadius: 14, objectFit: 'cover', flex: 'none', display: 'block', background: '#F4F1EB' }} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontSize: 16, fontWeight: 750, color: TEXT, lineHeight: 1.2, letterSpacing: '-0.01em' }}>Tu cardio</span>
        <span style={{ display: 'block', fontSize: 14, color: GRIS, marginTop: 2 }}>{luego ? 'Lo dejaste para más tarde' : `${m ? `${m} min, tú` : 'Tú'} eliges cuál`}</span>
      </span>
      <CaretDown size={16} color="#6E6E73" />
    </button>
  );
}

const INTENSIDAD = { suave: 'A ritmo suave: puedes hablar sin problema.', moderada: 'A ritmo moderado: puedes hablar, pero te cuesta cantar.', alta: 'Fuerte: te cuesta hablar.' };
const botonFoto = { height: 48, border: 0, borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit', fontSize: 16, fontWeight: 750, background: 'rgba(255,255,255,0.20)', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7 };
const reloj = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// La tarjeta grande: le llega su turno al terminar la fuerza, o la abre desde
// Hoy si la dejó para después.
const FUERZAS = [['suave', 'Suave', 'Podías hablar normal'], ['moderada', 'Moderado', 'Podías hablar, no cantar'], ['fuerte', 'Fuerte', 'Te costaba hablar']];
export function PasoCardio({ ev, fecha, nombre, sesionId = null, antes = null, alCambio, alLuego = null }) {
  const o = opcionesDe(ev);
  const lista = React.useMemo(() => opcionesCardio(ev), [ev]);
  const clave = kReloj(ev.id, fecha);
  const [r, setR] = useState(() => leer(clave));          // { fin, total, pausa, sel } en ms
  // Una queda marcada para no arrancar de cero: la del coach; si no dejó
  // ninguna, la última que hizo. Las demás están al lado.
  const [sel, setSel] = useState(() => {
    const g = leer(clave); if (g && g.sel != null) return Math.min(g.sel, lista.length - 1);
    const u = leer(kUltimo), k = lista[0].coach || !u ? 0 : lista.findIndex(x => x.tipo === u.tipo);
    return Math.max(0, k);
  });
  const [min, setMin] = useState(() => minutosDe(ev) || (leer(kUltimo) || {}).min || 20);
  const [fin, setFin] = useState(null);                    // minutos hechos: falta decir qué tan fuerte
  const [fuerza, setFuerza] = useState(null);
  const [otro, setOtro] = useState('');
  const [mas, setMas] = useState(false);                   // la hoja con distancia y calorías
  const [guardando, setGuardando] = useState(false), [error, setError] = useState('');
  const [, setTic] = useState(0);
  const prog = useRef(null), sono = useRef(false);
  const cual = lista[sel] || lista[0];
  const futuro = fecha > hoyLocal();
  const queda = r ? Math.max(0, Math.ceil((r.pausa != null ? r.pausa : r.fin - Date.now()) / 1000)) : 0;
  const cumplido = !!r && r.pausa == null && queda <= 0;
  const hechoMin = () => (r ? Math.max(1, Math.round((r.total - queda * 1000) / 60000)) : min);
  const cambiar = (v) => { setR(v); poner(clave, v); };

  useEffect(() => {
    if (!r || r.pausa != null || cumplido) return undefined;
    const t = setInterval(() => setTic(x => x + 1), 500);
    const p = programarFinDescanso((r.fin - Date.now()) / 1000); prog.current = p;
    return () => { clearInterval(t); if (p && Date.now() < r.fin - 100) p.cancelar(); };
  }, [r, cumplido]);
  // Llegó a cero con la pantalla abierta: suena y pasa a decir cómo estuvo.
  const enVivo = useRef(false);
  useEffect(() => {
    if (r && !cumplido) enVivo.current = true;
    if (!cumplido || !enVivo.current || sono.current) return;
    sono.current = true;
    sonarFinDescanso({ yaProgramado: !!(prog.current && prog.current.vivo) });
    setFin(Math.round(r.total / 60000));
  }, [r, cumplido]);

  const empezar = () => {
    prepararSonido(); sonarInicioDescanso(); sono.current = false;
    dejarParaLuego(ev.id, fecha, false);
    cambiar({ fin: Date.now() + min * 60000, total: min * 60000, pausa: null, sel });
  };
  const pausar = () => { if (r.pausa == null) cambiar({ ...r, pausa: Math.max(0, r.fin - Date.now()) }); else { prepararSonido(); cambiar({ ...r, fin: Date.now() + r.pausa, pausa: null }); } };
  const listo = (act) => { poner(kUltimo, { tipo: cual.tipo, min: fin || min }); cambiar(null); dejarParaLuego(ev.id, fecha, false); alCambio?.(act); };
  // Con qué nombre lo guarda la base: el del catálogo si está; si no, «otro»
  // con su nombre escrito.
  const guardar = async () => {
    setGuardando(true); setError('');
    let slug = cual.slug && cual.slug !== 'otro' ? cual.slug : null;
    if (!slug && cual.tipo !== 'libre') {
      const c = await api.catalogo(nombre).catch(() => null), cat = c && c.ok && c.catalogo?.length ? c.catalogo : CATALOGO_MINIMO;
      const hit = cat.find(x => x.slug !== 'otro' && tipoCardio({ slug: x.slug, nombre: x.nombre }) === cual.tipo && (cual.tipo !== 'afuera' || x.slug === 'caminata'));
      slug = hit ? hit.slug : null;
    }
    const titulo = cual.tipo === 'libre' && !cual.coach ? otro.trim() || 'Cardio' : (cual.coach && o) || !slug || cual.tipo === 'afuera' ? cual.nombre : null;
    const x = await api.actividad(nombre, { tipo: slug || 'otro', fecha, titulo, duracion_min: fin, intensidad: fuerza, sesion_id: sesionId, evento_id: ev.id });
    setGuardando(false);
    if (!x || !x.ok) { setError('No se guardó. Inténtalo en un momento.'); return; }
    listo({ hecho_tipo: slug || 'otro', hecho_titulo: titulo, hecho_min: fin });
  };

  const foto = fotoCardio(cual);
  const nota = cual.coach ? [o && o.intensidad ? INTENSIDAD[o.intensidad] : null, ev.detalle && !/despu[eé]s de entrenar/i.test(ev.detalle) ? ev.detalle : null].filter(Boolean).join(' ') : '';
  const botonMin = ({ de, etiqueta, I, ...x }) => <button {...x} aria-label={etiqueta} onClick={() => setMin(m => Math.min(120, Math.max(5, (de > 0 ? Math.floor(m / 5) : Math.ceil(m / 5)) * 5 + de)))} style={{ ...botonFoto, width: 50, height: 50, flex: 'none' }}><I size={20} weight="bold" /></button>;
  return (
    <>
      <div data-paso-cardio={ev.id} data-cardio-coach={ev.id} data-hecho="no" data-foto={foto} data-cardio-paso={fin ? 'fin' : r ? 'reloj' : 'elige'} data-corre={r ? (r.pausa != null ? 'pausa' : cumplido ? 'cumplido' : 'si') : 'no'} className="rv2-entra" style={{
        borderRadius: 28, minHeight: r && !fin ? 400 : 520, padding: 18, marginBottom: 12, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', color: '#FFFFFF',
        backgroundColor: '#24262A', backgroundImage: `linear-gradient(180deg, rgba(15,15,17,0.08) 0%, rgba(15,15,17,0.46) 26%, rgba(15,15,17,0.90) 62%, rgba(15,15,17,0.96) 100%), url(${foto})`,
        backgroundSize: 'cover', backgroundPosition: 'center', boxShadow: '0 8px 24px rgba(31,31,31,0.18)',
      }}>
        {fin ? (<>
          <div style={{ fontSize: 16, fontWeight: 600, opacity: 0.95 }}>{cual.tipo === 'libre' && !cual.coach ? 'Tu cardio' : cual.nombre}, {fin} min</div>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.12, marginTop: 4, textWrap: 'balance' }}>¿Qué tan fuerte estuvo?</div>
          {cual.tipo === 'libre' && !cual.coach && <input data-cardio-otro value={otro} onChange={e => setOtro(e.target.value)} maxLength={60} placeholder="¿Qué hiciste? (opcional)" aria-label="Qué hiciste"
            style={{ marginTop: 14, height: 48, border: 0, borderRadius: 16, padding: '0 16px', fontFamily: 'inherit', fontSize: 16, fontWeight: 600, background: '#FFFFFF', color: GRAFITO }} />}
          <div role="group" aria-label="Qué tan fuerte estuvo" style={{ display: 'grid', gap: 9, margin: '14px 0' }}>
            {FUERZAS.map(([k, t, d], i) => { const si = fuerza === k; return (
              <button key={k} data-fuerza-cardio={k} aria-pressed={si} onClick={() => setFuerza(k)} style={{ display: 'flex', alignItems: 'center', gap: 14, minHeight: 64, padding: '8px 16px', border: 0, borderRadius: 20, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
                background: si ? '#FFFFFF' : 'rgba(255,255,255,0.18)', color: si ? GRAFITO : '#FFFFFF' }}>
                <span aria-hidden="true" style={{ display: 'flex', alignItems: 'flex-end', gap: 3, flex: 'none' }}>{[10, 17, 24].map((h, n) => <i key={h} style={{ width: 6, height: h, borderRadius: 4, background: n <= i ? (si ? '#D79A10' : AMARILLO) : si ? '#E2DED3' : 'rgba(255,255,255,0.28)' }} />)}</span>
                <span style={{ flex: 1, minWidth: 0 }}><b style={{ display: 'block', fontSize: 17, fontWeight: 800 }}>{t}</b><span style={{ fontSize: 14.5, fontWeight: 500, opacity: 0.88 }}>{d}</span></span>
                {si && <Check size={18} weight="bold" style={{ flex: 'none' }} />}
              </button>); })}
          </div>
          {error && <div role="alert" style={{ fontSize: 15, fontWeight: 600, marginBottom: 10 }}>{error}</div>}
          <button data-cardio-guardar disabled={!fuerza || guardando} onClick={guardar} style={{ ...botonFoto, height: 54, width: '100%', fontSize: 17, background: fuerza ? AMARILLO : 'rgba(255,255,255,0.20)', color: fuerza ? GRAFITO : 'rgba(255,255,255,0.75)', cursor: fuerza ? 'pointer' : 'default' }}>{guardando ? 'Guardando…' : fuerza ? 'Guardar' : 'Toca una para guardar'}</button>
          <button data-cardio-mas onClick={() => setMas(true)} style={{ ...botonFoto, height: 44, marginTop: 6, background: 'none', fontSize: 15, fontWeight: 650 }}>Agregar distancia o calorías</button>
        </>) : r ? (<>
          <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.12 }}>{cual.tipo === 'libre' && !cual.coach ? 'Tu cardio' : cual.nombre}</div>
          <div data-letra-fija aria-live="off" style={{ fontSize: 68, fontWeight: 800, letterSpacing: '-0.05em', lineHeight: 1, margin: '10px 0 14px', fontVariantNumeric: 'tabular-nums' }}>{cumplido ? `${Math.round(r.total / 60000)} min` : reloj(queda)}</div>
          <div aria-hidden="true" style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.25)', overflow: 'hidden', marginBottom: 16 }}>
            <div style={{ height: '100%', width: `${Math.min(100, 100 - (queda * 1000 / r.total) * 100)}%`, background: AMARILLO, borderRadius: 99, transition: 'width .5s linear' }} />
          </div>
          {cumplido
            ? <button data-cardio-termine onClick={() => setFin(Math.round(r.total / 60000))} style={{ ...botonFoto, height: 54, width: '100%', background: AMARILLO, color: GRAFITO, fontSize: 17 }}>Terminé</button>
            : <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
              <button data-cardio-pausa onClick={pausar} style={{ ...botonFoto, height: 54 }}>{r.pausa == null ? <><Pause size={18} weight="fill" /> Pausa</> : <><Play size={18} weight="fill" /> Seguir</>}</button>
              <button data-cardio-termine onClick={() => { const m = hechoMin(); if (r.pausa == null) pausar(); setFin(m); }} style={{ ...botonFoto, height: 54, background: AMARILLO, color: GRAFITO }}>Terminé</button>
            </div>}
        </>) : (<>
          {antes && <div style={{ fontSize: 16, fontWeight: 600, opacity: 0.95 }}>{antes}</div>}
          <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.12, marginTop: 4 }}>Elige tu cardio</div>
          <div role="group" aria-label="Elige tu cardio" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 14 }}>
            {lista.map((x, i) => { const I = ICONO_TIPO[x.tipo] || Heartbeat, si = sel === i; return (
              <button key={`${x.tipo}${i}`} data-elige-cardio={x.tipo} aria-pressed={si} onClick={() => setSel(i)} style={{ ...botonFoto, height: 'auto', minHeight: 46, padding: '6px 12px', fontSize: 15, fontWeight: 700, justifyContent: 'flex-start', textAlign: 'left', lineHeight: 1.15, borderRadius: 23, gap: 9, ...(x.nombre.length > 15 ? { gridColumn: '1 / -1' } : {}), ...(si ? { background: '#FFFFFF', color: GRAFITO } : { background: 'rgba(255,255,255,0.18)' }) }}>
                {si ? <Check size={20} weight="bold" style={{ flex: 'none' }} /> : x.tipo === 'libre' && x.coach ? <IconoActividad slug={x.slug} titulo={x.nombre} size={20} /> : <I size={20} style={{ flex: 'none' }} />}<span style={{ flex: 1, minWidth: 0 }}>{x.nombre}</span>
              </button>); })}
          </div>
          {nota && <div style={{ fontSize: 15, lineHeight: 1.4, marginTop: 12, opacity: 0.95 }}>{nota}</div>}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '14px 0' }}>
            {botonMin({ de: -5, etiqueta: '5 minutos menos', I: Minus, 'data-min-menos': '' })}
            <div aria-live="polite" data-cardio-min={min}><span data-letra-fija style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1 }}>{min}</span><span style={{ fontSize: 19, fontWeight: 700 }}> min</span></div>
            {botonMin({ de: 5, etiqueta: '5 minutos más', I: Plus, 'data-min-mas': '' })}
          </div>
          {futuro ? <div style={{ fontSize: 15, opacity: 0.95 }}>Todavía no es ese día.</div> : (<>
            <button data-cardio-empezar onClick={empezar} style={{ ...botonFoto, height: 54, width: '100%', fontSize: 17, background: AMARILLO, color: GRAFITO }}>Empezar</button>
            <div style={{ display: 'grid', gridTemplateColumns: alLuego ? '1fr 1fr' : '1fr', gap: 9, marginTop: 9 }}>
              <button data-ya-lo-hice onClick={() => setFin(min)} style={botonFoto}>Ya lo hice</button>
              {alLuego && <button data-cardio-luego onClick={() => { dejarParaLuego(ev.id, fecha); alLuego(); }} style={botonFoto}>Más tarde</button>}
            </div>
          </>)}
        </>)}
      </div>
      <Actividad
        abierta={mas} nombre={nombre} fecha={fecha} sesionId={sesionId} eventoId={ev.id}
        tipoInicial={null} duracionInicial={fin} titulo="Tu cardio"
        opciones={{ lista, minutos: [], intensidad: fuerza === 'fuerte' ? 'alta' : fuerza }} opcionInicial={sel}
        alCerrar={() => setMas(false)}
        alGuardar={(a) => { setMas(false); listo(a ? { hecho_tipo: a.tipo, hecho_titulo: a.titulo, hecho_min: a.duracion_min } : null); }}
      />
    </>
  );
}

// En Hoy, con la rutina ya hecha: lo único que falta.
export function FaltaCardio({ ev, fecha, nombre, alCambio }) {
  const [abierta, setAbierta] = useState(() => cardioCorriendo(ev.id, fecha));
  const m = minutosDe(ev);
  if (abierta) return <PasoCardio ev={ev} fecha={fecha} nombre={nombre} alCambio={alCambio} />;
  return (
    <div data-falta-cardio={ev.id} style={{ background: '#FFFFFF', borderRadius: 24, boxShadow: SOMBRA, padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
        <span style={{ width: 48, height: 48, borderRadius: 16, background: AMARILLO, color: GRAFITO, display: 'grid', placeItems: 'center', flex: 'none' }}><Heartbeat size={24} weight="bold" /></span>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 18, fontWeight: 800, color: TEXT, letterSpacing: '-0.01em', lineHeight: 1.2 }}>Te falta tu cardio</div>
          <div style={{ fontSize: 15, color: GRIS, lineHeight: 1.35, marginTop: 2 }}>{m ? `${m} min, tú` : 'Tú'} eliges cuál</div>
        </div>
      </div>
      <button data-falta-empezar onClick={() => setAbierta(true)} style={{ width: '100%', height: 48, marginTop: 14, border: 0, borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit', fontSize: 16, fontWeight: 750, background: GRAFITO, color: '#FFFFFF' }}>Elegir mi cardio</button>
    </div>
  );
}
