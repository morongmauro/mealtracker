// ─────────────────────────────────────────────────────────────────────────
// DASH · cómo vas en todo, en una pantalla
//
// Es la portada de la app con la visual nueva. Arriba el saludo y los atajos
// que se usan a diario (recordatorios, el reto, escribirle al coach); luego
// las DOS gráficas protagonistas, en anillo como el logo de la marca:
//
//   · Constancia en el entrenamiento — entrenos hechos contra planeados
//   · Constancia en la alimentación  — días dentro de la meta de calorías,
//                                      y cómo va cada macro
//
// Todo lo demás (12 semanas, fuerza, volumen, proteína día a día, calorías
// contra la franja, el calendario de comidas) vive un toque más adentro, en
// «Profundiza». Anillos solo en los dos protagonistas: si todo es anillo,
// ninguno destaca.
//
// Igual que el resumen de la semana: NO se pone nota ni semáforo. Se enseñan
// los números y la persona saca su conclusión.
// ─────────────────────────────────────────────────────────────────────────
import React, { useEffect, useMemo, useRef, useState, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowsLeftRight, PauseCircle, SignOut, Briefcase, Presentation, Bell, CaretDown, Barbell, Stack, ForkKnife, Mountains, WhatsappLogo, ChatCircle, CaretRight, CaretLeft, CalendarBlank, Heartbeat, CalendarCheck, Sparkle, CheckCircle, BookOpenText, UsersThree, GearSix, Gauge, VideoCamera, CaretUp, Check, Sun } from '@phosphor-icons/react';
import Comunidad, { leerComunidad, firmaComunidad } from './Comunidad.jsx';
import RespuestaCoach from './RespuestaCoach.jsx';
import { publicarAvisos, useAvisosCoach } from './avisosCoach.js';
import Configuracion from './Configuracion.jsx';
import { leerAprendizaje, marcadaLocal, recomendarAprendizaje, vistaAhora, capsulaReciente, alVerAhora } from './aprendizaje.js';
import { api, hoyLocal, sumarDias, aFecha, nombreCorto, useAlVolverRed, guardadoDeEstaSemana } from './entrenoDatos.js';
import { aroSemana, partesSemana, progresoEntreno } from './aros.js';
import ExplicacionAro from './ExplicacionAro.jsx';
import AvisoInstalar from './InstalarApp.jsx';
import { precargar as planDe } from './Entrenamiento.jsx';
import { Hoja, CargandoModulo } from './entrenoUI.jsx';
import { IconoEvento } from './iconosEntreno.jsx';
import { HojaMedida } from './EntrenoMedidas.jsx';
import { encuestaEnVerTodo, abrirEncuesta } from './encuestaLuego.js';
import { WHATSAPP_COACH } from './v2.js';
import { Pastilla, BotonCristal, TONO_ATAJOS, FilaCristal } from './PastillaV2.jsx';
import { esCoach, abrirVistaCoach } from './vistaCoach.js';
import VentanaMarca, { BotonVentana } from './VentanaMarca.jsx';

const CLAVE_BIENVENIDA = 'mt:bienvenidaComunidad';
const bienvenidaVista = () => { try { return !!localStorage.getItem(CLAVE_BIENVENIDA); } catch (e) { return true; } };
const marcarBienvenida = () => { try { localStorage.setItem(CLAVE_BIENVENIDA, new Date().toISOString()); } catch (e) {} };
import Firma from './Firma.jsx';
import PrimerosPasos from './PrimerosPasos.jsx';
import CabeceraHoy from './CabeceraHoy.jsx';
import TarjetaBienestar from './Bienestar.jsx';
import { ListaGraficas, lineaFuerza, valorVolumen, valorIntensidad, valorMusculos, LineaPeso, paraEscalera, BarrasComida, Cambio as CambioCuerpo, conCuerpo, Lecturas, Constancia, Velocimetro, Discos, Fuerza, Volumen, CuerpoSemana,
  Recipientes, Plato, Calorias, MapaAlimentos, DiasRegistrados, Regla, Kilos, PesoGrasa, Tarjeta as TarjetaGraf } from './GraficasDash.jsx';
import TarjetaSemana from './TarjetaSemana.jsx';
import { TarjetaCiclo } from './MiCiclo.jsx';
import { enPrueba, lote25, DESVANECIDO_BORDE, verComposicion } from './vistaApp.js';
import { etiquetaDia } from './vozCoach.js';
import { resumenVistoEnServidor, marcarResumenEnServidor } from './resumenMes.js';
import { cierreDelCiclo, balanceDe, vistoLocal, marcarLocal, fechaCortaC, num as numC, conSigno } from './cierreCiclo.js';
import { PantallaCierre, PantallaBalance } from './CierreBalance.jsx';
import { enVerComo, abrirMuestra, enMuestra, muestraNueva, salirDeMuestra } from './verComo.js';
import { usoSeccion } from './usoApp.js';
import { guardarLineaFuerza } from './LineaGraficas.jsx';
import { reportarRecordatorios, reportarToque } from './recordatoriosReporte.js';
import { useAncho, Tarjeta as TarjetaBase, Globo, REJILLA, AnilloMarca, rielDe } from './GraficasV2.jsx';
import { RADIO, SOMBRA, C_FAT_TEXTO, C_PROTEIN_TEXTO,
  TEXT, TEXT_MUTED, TEXT_LIGHT,
  FONT_DISPLAY, C_PROTEIN, C_CARBS, C_FAT, C_KCAL, SECCION, DASH_AZUL,
} from './theme.js';

const AZUL = SECCION.entreno.base;       // el entrenamiento, en todo el Dash
// Los títulos de las tarjetas del Dash, en el azul del Dash: resaltan
// «Entrenamiento», «Alimentación»… y ordenan la lectura.
// Los títulos en grafito: el azul queda solo para lo que se toca.
const Tarjeta = (props) => <TarjetaBase {...props} />;
const VERDE = SECCION.comida.base;       // la alimentación
const AMBAR = '#EE8434';                  // el cuerpo (peso): naranja de marca, como en las gráficas
const NARANJA = SECCION.aprende.base;     // el aprendizaje
const CREMA = '#F4F1EB';                  // pastillas y bloques internos
// Lectura (21 nov): lo que es de lo mismo va pegado (interlineado 1,25–1,3) y
// lo que es otra cosa va separado. Cada gráfica es un grupo: una línea fina
// arriba, aire, su rótulo en oscuro y la gráfica pegada a él. Antes el rótulo
// gris de una gráfica quedaba justo debajo de las fechas de la anterior y se
// leía como su continuación.
const GRUPO = { marginTop: 16, paddingTop: 14, borderTop: '1px solid #EFECE4' };
const ROTULO_GRAFICA = { fontSize: 14, fontWeight: 700, color: TEXT, lineHeight: 1.25 };
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const fmt = (n, dec = 0) => (n == null || !Number.isFinite(Number(n)) ? '—'
  : Number(n).toLocaleString('es-CO', { minimumFractionDigits: 0, maximumFractionDigits: dec }));
const fechaCorta = (iso) => { const d = aFecha(iso); return `${d.getDate()} ${MESES_CORTOS[d.getMonth()]}`; };

// ── Datos de comida: salen del propio teléfono ────────────────────────────
// `history[fecha]` son los totales del día que el cliente ve en su pantalla;
// no se recalcula nada, solo se agrupa.
//
// Un día CUMPLE una meta así (y así lo dice la pantalla de «Profundiza»):
//   calorías  ±10 % de la meta
//   proteína  al menos el 90 % de la meta (pasarse de proteína no es fallar)
//   carbos    ±15 %
//   grasas    ±15 %
// La ventana son los 7 días ANTERIORES a hoy: hoy aún no termina y contarlo
// castigaría a quien apenas desayunó.
export const CUMPLE = {
  kcal: (v, m) => Math.abs(v - m) <= m * 0.10,
  p:    (v, m) => v >= m * 0.90,
  c:    (v, m) => Math.abs(v - m) <= m * 0.15,
  g:    (v, m) => Math.abs(v - m) <= m * 0.15,
};

export function datosComida(history = {}, goals = {}, hoy = hoyLocal()) {
  const dia = (f) => {
    const t = history[f];
    return t && typeof t === 'object' && Number(t.kcal) > 0
      ? { kcal: Number(t.kcal) || 0, p: Number(t.p) || 0, c: Number(t.c) || 0, g: Number(t.g) || 0 } : null;
  };
  const ultimos = [];
  for (let i = 13; i >= 0; i--) {
    const f = sumarDias(hoy, -i);
    ultimos.push({ fecha: f, ...(dia(f) || { kcal: null, p: null, c: null, g: null }) });
  }
  // Semanas de lunes a domingo, las mismas 12 del entrenamiento.
  const lunes = sumarDias(hoy, -((aFecha(hoy).getDay() + 6) % 7));
  const semanas = [];
  for (let s = 11; s >= 0; s--) {
    const desde = sumarDias(lunes, -7 * s);
    let dias = 0;
    for (let k = 0; k < 7; k++) {
      const f = sumarDias(desde, k);
      if (f <= hoy && dia(f)) dias++;
    }
    const transcurridos = s === 0 ? Math.min(7, (aFecha(hoy).getDay() + 6) % 7 + 1) : 7;
    semanas.push({ desde, dias, transcurridos });
  }
  const meta = {
    kcal: Number(goals && goals.kcal) || null, p: Number(goals && goals.p) || null,
    c: Number(goals && goals.c) || null, g: Number(goals && goals.g) || null,
  };
  const conDato = ultimos.filter(d => d.kcal != null);
  const enRango = meta.kcal ? conDato.filter(d => CUMPLE.kcal(d.kcal, meta.kcal)).length : null;

  // Los 7 días antes de hoy: cuántos cumplieron cada meta.
  const siete = ultimos.filter(d => d.fecha < hoy).slice(-7);
  const cumplidos = {};
  ['kcal', 'p', 'c', 'g'].forEach(k => {
    cumplidos[k] = meta[k] ? siete.filter(d => d.kcal != null && CUMPLE[k](d[k], meta[k])).length : null;
  });
  // Promedio de los días REGISTRADOS de esos 7: cuánto de la meta se cumple
  // en promedio (en % y en números), y cuántos días quedaron cerca de la
  // meta de calorías (±10 %) y cuántos no.
  const conDato7 = siete.filter(d => d.kcal != null);
  const prom = (k) => (conDato7.length ? conDato7.reduce((a, d) => a + (d[k] || 0), 0) / conDato7.length : null);
  const promedio = {};
  ['kcal', 'p', 'c', 'g'].forEach(k => {
    const v = prom(k);
    promedio[k] = v == null ? null : { valor: Math.round(v), pct: meta[k] ? Math.round((v / meta[k]) * 100) : null };
  });
  const cerca = meta.kcal ? conDato7.filter(d => CUMPLE.kcal(d.kcal, meta.kcal)).length : null;
  const semanaActual = semanas[semanas.length - 1];
  const estaSemana = ultimos.filter(d => d.fecha >= semanaActual.desde && d.p != null);
  return {
    ultimos, semanas, meta, metaK: meta.kcal, metaP: meta.p, enRango, conDato: conDato.length,
    siete, cumplidos, registrados7: conDato7.length, promedio, cerca,
    lejos: cerca == null ? null : conDato7.length - cerca, sinRegistro: siete.length - conDato7.length,
    proteinaSemana: estaSemana.length ? Math.round(estaSemana.reduce((a, d) => a + d.p, 0) / estaSemana.length) : null,
  };
}

// ── Lo que más come, de lo que registró ───────────────────────────────────
// Sale del detalle de cada comida (`historyDetail[fecha]` → comidas →
// alimentos), de los últimos `dias`. Un alimento se agrupa por su nombre
// (sin mayúsculas ni tildes). Cada lista trae los 5 primeros; `totales` suma
// todo lo registrado (para decir qué parte de la proteína sale de cada uno).
//   repetido  el que más veces aparece (al menos 2)
//   calorico  el de más calorías en una sola porción
//   proteina / carbos / grasa / azucar (añadida) / omega3 / fibra: el que más
//             aportó en total en esos días
export function alimentosDestacados(detalle = {}, hoy = hoyLocal(), dias = 30) {
  const porNombre = new Map();
  let porciones = 0;
  for (let i = 0; i < dias; i++) {
    const f = sumarDias(hoy, -i);
    (Array.isArray(detalle[f]) ? detalle[f] : []).forEach(en => (Array.isArray(en?.items) ? en.items : []).forEach(it => {
      const nombre = String(it?.name || '').trim();
      if (!nombre) return;
      const k = nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const a = porNombre.get(k) || { nombre, veces: 0, kcal: 0, p: 0, c: 0, g: 0, sugar: 0, omega3: 0, fiber: 0, maxKcal: 0 };
      a.veces++;
      ['kcal', 'p', 'c', 'g', 'sugar', 'omega3', 'fiber'].forEach(m => { a[m] += Number(it[m]) || 0; });
      a.maxKcal = Math.max(a.maxKcal, Number(it.kcal) || 0);
      porNombre.set(k, a);
      porciones++;
    }));
  }
  const lista = [...porNombre.values()];
  const top = (fn, min = 0) => lista.filter(x => fn(x) > min).sort((a, b) => fn(b) - fn(a)).slice(0, 5);
  const totales = {};
  ['p', 'c', 'g', 'sugar', 'fiber', 'veces'].forEach(m => { totales[m] = lista.reduce((a, x) => a + x[m], 0); });
  return {
    dias, porciones, alimentos: lista.length, totales,
    repetido: top(x => x.veces, 1), calorico: top(x => x.maxKcal),
    proteina: top(x => x.p, 1), carbos: top(x => x.c, 1), grasa: top(x => x.g, 1),
    azucar: top(x => x.sugar, 0.5), omega3: top(x => x.omega3, 0.05), fibra: top(x => x.fiber, 0.5),
  };
}

// ── Piezas ────────────────────────────────────────────────────────────────
// Pastilla crema con ícono y texto en negrita: los atajos de arriba.

// DASH CLARO · cinco reglas para que se sepa qué se toca y nada estorbe:
//   A. Una sola puerta por bloque, siempre en el mismo sitio: «Ver más ›»,
//      en píldora, arriba a la derecha (ya no hay botones largos al final).
//   B. Si tiene relleno, se toca. Un dato va sin caja.
//   C. Lo que está en cero o vacío no sale.
//   D. Un título por bloque.
//   E. Primero lo que invita (en Aprendizaje, «Lo próximo para ti»).
function VerMas({ onClick, children = 'Ver más', que }) {
  return (
    <button type="button" data-ver-mas={que} onClick={onClick} style={{
      border: 'none', background: 'rgba(118,118,128,0.13)', borderRadius: 999, padding: '7px 13px', display: 'inline-flex', alignItems: 'center', gap: 4, position: 'relative',
      fontFamily: 'inherit', fontSize: 13, fontWeight: 700, color: '#2F6CC4', cursor: 'pointer', whiteSpace: 'nowrap', flex: 'none', alignSelf: 'center',
    }}>{children}<span aria-hidden="true" style={{ fontWeight: 800 }}>›</span><span aria-hidden="true" style={{ position: 'absolute', inset: '-7px -4px' }} /></button>
  );
}

// Botón de «Profundiza»: toda la fila se toca. (Lo usan las pantallas de
// adentro; en el Dash la puerta es «Ver más ›».)
function Profundiza({ children, onClick, color }) {
  return (
    <button onClick={onClick} style={{
      marginTop: 14, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      // Un tono más oscuro que la crema de los bloques: se lee como botón.
      background: '#EBE6DC', border: 'none', borderRadius: 20, padding: '13px 14px 13px 16px', cursor: 'pointer',
      fontFamily: 'inherit', fontSize: 15, fontWeight: 650, color: TEXT, textAlign: 'left',
    }}>
      <span>{children}</span>
      <CaretRight size={18} weight="bold" color={color} />
    </button>
  );
}

// El anillo de la marca: trazo redondeado sobre su riel, y el punto blanco en
// la punta, como en el logo. Es el único lugar del Dash que lo usa.
// Con `alTocar`, el aro es un botón: abre qué lo compone (como los de las
// cabeceras). Todos los aros de la app se explican al tocarlos.
function Anillo({ valor, total, color, tam = 118, grosor = 11, centro, pie, alTocar }) {
  const frac = total > 0 ? valor / total : 0;
  const aro = (
    <AnilloMarca frac={frac} color={color} tam={tam} grosor={grosor} etiqueta={`${valor} de ${total}`}>
      <div style={{ fontSize: 28, fontWeight: 800, color: TEXT, lineHeight: 1, letterSpacing: '-0.02em' }}>{centro}</div>
      {pie && <div style={{ fontSize: 12, color: TEXT_MUTED, marginTop: 3, fontWeight: 600 }}>{pie}</div>}
    </AnilloMarca>
  );
  if (!alTocar) return aro;
  return (
    <button type="button" data-aro-tocar="1" onClick={alTocar} aria-label={`${pie || 'aro'}: ${centro}. Ver cómo se calcula`}
      style={{ border: 0, background: 'none', padding: 0, margin: 0, cursor: 'pointer', fontFamily: 'inherit', flex: 'none', display: 'block' }}>
      {aro}
    </button>
  );
}

// Una barrita por macro: cuánto de la meta se cumple en promedio, en % y en
// números. Pasarse se ve: la barra llena y el % arriba de 100.
function BarraPct({ etiqueta, pct, valor, meta, unidad = 'g', color }) {
  return (
    <div style={{ marginTop: 9 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 6, fontSize: 13.5, color: TEXT }}>
        <span style={{ fontWeight: 600 }}>{etiqueta}</span>
        <span style={{ color: TEXT_MUTED, fontVariantNumeric: 'normal', whiteSpace: 'nowrap' }}>
          {pct == null ? '—' : <><b style={{ color: TEXT }}>{pct} %</b> · {fmt(valor)}/{fmt(meta)} {unidad}</>}
        </span>
      </div>
      <div style={{ height: 6, borderRadius: 99, background: rielDe(color, 0.07, CREMA), marginTop: 5, overflow: 'hidden' }}>
        <div style={{ width: `${pct == null ? 0 : Math.min(100, pct)}%`, height: '100%', borderRadius: 99, background: color }} />
      </div>
    </div>
  );
}

// Una fila de la semana de entrenamiento: ícono, qué es y cuánto.
function FilaSemana({ Icono, etiqueta, valor }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '7px 0', borderBottom: `1px solid ${CREMA}` }}>
      {/* Ícono de línea, sin círculo: con círculo parecía un botón. */}
      <span data-icono-fila style={{ width: 24, height: 24, color: DASH_AZUL.ink, display: 'grid', placeItems: 'center', flex: 'none' }}>
        <Icono size={19} weight="regular" />
      </span>
      <span style={{ flex: 1, minWidth: 0, fontSize: 13.5, color: TEXT_MUTED, lineHeight: 1.25 }}>{etiqueta}</span>
      <span style={{ fontSize: 15, fontWeight: 750, color: TEXT, fontVariantNumeric: 'normal', whiteSpace: 'nowrap' }}>{valor}</span>
    </div>
  );
}

// La línea de una tendencia: con sus picos (tramos rectos, no suavizada), un
// punto por medición con su valor encima y el degradado debajo. Sin ejes:
// los números van sobre los puntos. Si no caben todos, se escriben cada
// tantos, siempre el último y el más alto y el más bajo.
// `extremos(p)`: el texto del primer y el último punto, que van debajo de la
// línea en sus puntas (de dónde partiste y dónde vas), sin tener que tocarla.
// `valor(p)`: el número corto que va sobre cada punto.
const ALTO_ETIQUETA = 16, ALTO_ABAJO = 14;
// Si el último punto trae `curso` (la semana que va en curso), no se dibuja su
// valor a medias, que se leía como una caída: va punteado y hueco, a la altura
// del anterior, con «va 1 de 3». La escala no cambia.
// `enDos`: en las tarjetas angostas (dos por fila) el pie va en dos líneas,
// valor arriba y fecha abajo: en una sola línea se pisaban los dos extremos.
function Linea({ puntos, color, alto = 46, textoValor, extremos, valor, enDos = false }) {
  const [ref, ancho] = useAncho();
  const [sel, setSel] = useState(null);
  const curso = puntos.length >= 2 && puntos[puntos.length - 1].curso ? puntos[puntos.length - 1].curso : null;
  const cerrados = curso ? puntos.slice(0, -1) : puntos;
  const vals = puntos.map(p => p.v);
  const min = Math.min(...vals), max = Math.max(...vals);
  const rango = max - min || 1;
  const pad = 6, padX = 14;
  const arriba = ALTO_ETIQUETA;
  const x = (i) => padX + (puntos.length === 1 ? (ancho - padX * 2) / 2 : (i / (puntos.length - 1)) * (ancho - padX * 2));
  const y = (v) => arriba + pad + (1 - (v - min) / rango) * (alto - pad * 2);
  // Con picos: tramos rectos entre medición y medición.
  const d = cerrados.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const ult = puntos.length - 1;
  const ultCerrado = cerrados.length - 1;
  const base = arriba + alto;
  const area = `${d} L${x(ultCerrado)},${base} L${x(0)},${base} Z`;
  const yCurso = curso ? y(vals[ultCerrado]) : 0;
  const texto = valor || ((p) => fmt(p.v, Number.isInteger(p.v) ? 0 : 1));
  // Qué puntos llevan número: todos si caben (≈34 px por número); si no,
  // cada tantos, más el último, el más alto y el más bajo.
  const paso = puntos.length > 1 ? (ancho - padX * 2) / (puntos.length - 1) : ancho;
  const cada = Math.max(1, Math.ceil(34 / Math.max(paso, 1)));
  const iMax = vals.indexOf(max), iMin = vals.indexOf(min);
  const conNumero = (i) => i === ult || i % cada === 0 && (ult - i) >= cada || i === iMax || i === iMin;
  const GRIS_CURSO = '#A9AFB8';
  // El número va del lado donde no pasa la línea: debajo si los vecinos
  // quedan más arriba (un valle, o el final de una bajada); si no, arriba.
  const abajo = (i) => {
    const v = vals[i], a = i > 0 ? vals[i - 1] : null, b = i < ult ? vals[i + 1] : null;
    const masAlto = (w) => w != null && w > v;
    if (a == null) return masAlto(b);
    if (b == null) return masAlto(a);
    return masAlto(a) && masAlto(b);
  };
  const tocar = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left);
    let mejor = 0;
    puntos.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(mejor) - px)) mejor = i; });
    setSel(sel === mejor ? null : mejor);
  };
  return (
    <div ref={ref} style={{ position: 'relative', paddingTop: textoValor ? 24 : 0, width: '100%', minWidth: 0, minHeight: alto }}>
      {ancho > 0 && <svg width={ancho} height={alto + arriba + ALTO_ABAJO} style={{ display: 'block', overflow: 'visible', cursor: textoValor ? 'pointer' : 'default' }}
        onClick={textoValor ? tocar : undefined}>
        <defs>
          <linearGradient id={`g-${color.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.22" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#g-${color.slice(1)})`} />
        <path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {curso && <path data-tramo-curso d={`M${x(ultCerrado).toFixed(1)},${yCurso.toFixed(1)} L${x(ult).toFixed(1)},${yCurso.toFixed(1)}`}
          fill="none" stroke={GRIS_CURSO} strokeWidth="2" strokeDasharray="3 4" strokeLinecap="round" />}
        {sel != null && <line x1={x(sel)} x2={x(sel)} y1={arriba} y2={base} stroke={REJILLA} strokeWidth="1" />}
        {puntos.map((p, i) => curso && i === ult
          ? <circle key={i} cx={x(i)} cy={yCurso} r="4.5" fill="#fff" stroke={GRIS_CURSO} strokeWidth="2" data-punto-linea data-punto-curso />
          : (i === (curso ? ultCerrado : ult) || i === sel)
          ? <circle key={i} cx={x(i)} cy={y(p.v)} r="4.5" fill={color} stroke="#fff" strokeWidth="2" data-punto-linea />
          : <circle key={i} cx={x(i)} cy={y(p.v)} r="2.8" fill="#fff" stroke={color} strokeWidth="1.8" data-punto-linea />)}
        {puntos.map((p, i) => conNumero(i) && (curso && i === ult
          ? <text key={`t${i}`} x={x(i)} y={yCurso + 18} textAnchor="end" fontSize="12" fontWeight="700" fill={TEXT_LIGHT}
              style={{ paintOrder: 'stroke', stroke: '#fff', strokeWidth: 3, fontVariantNumeric: 'normal' }} data-valor-linea>{curso.texto}</text>
          : <text key={`t${i}`} x={x(i)} y={abajo(i) ? y(p.v) + 16 : y(p.v) - 8} textAnchor={i === 0 && puntos.length > 1 ? 'start' : i === ult && puntos.length > 1 ? 'end' : 'middle'}
            fontSize={i === ult ? 11.5 : 10.5} fontWeight={i === ult ? 800 : 650} fill={i === ult ? TEXT : TEXT_MUTED}
            style={{ paintOrder: 'stroke', stroke: '#fff', strokeWidth: 3, fontVariantNumeric: 'normal' }} data-valor-linea>{texto(p)}</text>
        ))}
      </svg>}
      {textoValor && sel != null && <Globo x={x(sel)} ancho={ancho} texto={textoValor(puntos[sel])} />}
      {extremos && puntos.length >= 2 && enDos && (
        <div data-extremos style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginTop: 6, fontSize: 12.5, lineHeight: 1.25, color: TEXT_MUTED, fontVariantNumeric: 'normal' }}>
          {[0, ult].map((i, k) => {
            const [v, f] = String(extremos(puntos[i])).split(' · ');
            return (
              <span key={i} style={{ textAlign: k ? 'right' : 'left', minWidth: 0 }}>
                <span style={{ display: 'block', whiteSpace: 'nowrap', ...(k ? { color: TEXT, fontWeight: 650 } : {}) }}>{v}</span>
                {f && <span style={{ display: 'block', whiteSpace: 'nowrap', fontSize: 12, fontWeight: 500, color: TEXT_LIGHT }}>{f}</span>}
              </span>
            );
          })}
        </div>
      )}
      {extremos && puntos.length >= 2 && !enDos && (
        <div data-extremos style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12.5, color: TEXT_MUTED, fontVariantNumeric: 'normal' }}>
          <span>{extremos(puntos[0])}</span>
          {curso
            ? <span data-extremo-curso style={{ color: TEXT_LIGHT, fontWeight: 600 }}>Esta semana</span>
            : <span style={{ color: TEXT, fontWeight: 650 }}>{extremos(puntos[ult])}</span>}
        </div>
      )}
    </div>
  );
}

// `dec`: decimales de la resta (peso y % de grasa del cliente: 2).
const Cambio = ({ desde, hasta, unidad, bueno = 'sube', dec = 1 }) => {
  if (desde == null || hasta == null) return null;
  const dif = Math.round((hasta - desde) * 10 ** dec) / 10 ** dec;
  if (dif === 0) return <span style={{ color: TEXT_MUTED }}>igual</span>;
  const sube = dif > 0;
  const esBueno = bueno === 'sube' ? sube : bueno === 'baja' ? !sube : null;
  return (
    <span style={{ color: esBueno == null ? TEXT_MUTED : esBueno ? '#3E6B3D' : TEXT_MUTED, fontWeight: 650 }}>
      {sube ? '▲' : '▼'} {fmt(Math.abs(dif), dec)} {unidad}
    </span>
  );
};

// FUERA del componente a propósito: definido dentro, cada render de la app
// crearía un componente nuevo y se perdería lo que se tocó en las gráficas.
// Menos aire en la página principal del Dash (10 nov): el interlineado que
// se heredaba (1,5) baja a 1,3, los títulos van más pegados a lo suyo y los
// espacios entre bloques y filas se acortan cerca de un tercio. Solo espacio
// vertical: tamaños, colores y contenido no cambian. Las páginas de adentro
// (gráficas, composición, configuración) quedan como estaban.
// Los atajos llevan el mismo estilo en toda la app (FondoBlanco.jsx); aquí, solo
// el margen y el ancho cuando son cinco o más (coach y muestra).
const CSS_DASH_COMPACTO = `
html[data-fondo-blanco] [data-dash-inicio] [data-fila-cristal][data-atajos]{margin:8px 0 4px!important}
html[data-fondo-blanco] [data-dash-inicio] [data-atajos]:has(>:nth-child(5)) [data-boton-cristal]{width:auto!important;flex:1 1 auto!important}
[data-dash-inicio]{line-height:1.3}
[data-dash-inicio] h2{line-height:1.15!important}
[data-dash-inicio] h3{line-height:1.2!important}
[data-dash-inicio] [data-seccion]{margin-top:13px!important}
[data-dash-inicio] section[data-tarjeta],[data-dash-inicio] section[data-tarjeta-semana]{padding-top:14px!important;padding-bottom:13px!important;margin-top:9px!important}
[data-dash-inicio] section [style*="margin-top: 10px"]{margin-top:7px!important}
[data-dash-inicio] section [style*="margin-top: 12px"]{margin-top:8px!important}
[data-dash-inicio] section [style*="margin-top: 14px"]{margin-top:9px!important}
[data-dash-inicio] section [style*="margin-top: 16px"]{margin-top:11px!important}
[data-dash-inicio] section [style*="margin-top: 18px"]{margin-top:12px!important}
[data-dash-inicio] section [style*="padding: 7px 0px"]{padding-top:4px!important;padding-bottom:4px!important}
`;
const Marco = React.forwardRef(({ children, inicio = false }, ref) => (
  <div ref={ref} {...(inicio ? { 'data-dash-inicio': '' } : { 'data-pantalla': '' })} style={{
    // Vista en prueba: 20 px a los lados, como Entrenamiento y Alimentación.
    position: 'relative', maxWidth: 560, margin: '0 auto', padding: enPrueba() ? '0 20px' : '0 16px',
    paddingTop: 'calc(62px + env(safe-area-inset-top, 0px))',
    paddingBottom: 'calc(104px + env(safe-area-inset-bottom, 0px))',
  }}>{children}<Firma style={{ marginTop: 28 }} /></div>
));

// ── La pantalla ───────────────────────────────────────────────────────────
// `acciones`: { recordatorios, reto, calendarioComida } — las abre la app.
// Lo último traído, por cliente: al volver al Dash se pinta al instante y se
// refresca por detrás (antes cada vuelta mostraba «Cargando…»).
const cacheDash = new Map();
const cacheAprende = new Map();

export default function Dash({ name, history, detalle = {}, goals, goalsHistory = null, entrenoOn = true, alIr, racha = 0, pendientes = 0, acciones = {}, avisoPago = null, kcalHoy = 0, reinicio = 0, abrir = null }) {
  const hoy = hoyLocal();
  const [ent, setEnt] = useState(() => cacheDash.get(name) || guardadoDeEstaSemana('dash', name) || null);
  // El plan de la semana (la rutina de hoy, para el bloque «Hoy»): el mismo
  // que precarga Entrenamiento, así no se pide dos veces.
  const [plan, setPlan] = useState(null);
  useEffect(() => { let vivo = true; if (name && entrenoOn) planDe(name).then(r => { if (vivo && r) setPlan(r); }); return () => { vivo = false; }; }, [name, entrenoOn]);
  // «¿Cómo se calcula?»: la hoja que abre el aro de la cabecera.
  const [explicar, setExplicar] = useState(false);
  const [falloEnt, setFalloEnt] = useState(false);
  const [midiendo, setMidiendo] = useState(false);
  // Primeros pasos: lleva a la tarjeta donde siempre se registran el peso y las
  // fotos, y la señala. Se quita al tocar «Entendido» o al volver a entrar.
  const [guiaCuerpo, setGuiaCuerpo] = useState(false);
  const irAComposicion = () => {
    setGuiaCuerpo(true);
    setTimeout(() => { const el = document.querySelector('[data-guia-cuerpo]'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 80);
  };
  const [vista, setVista] = useState('inicio');
  const [elegirMuestra, setElegirMuestra] = useState(false);   // solo el coach: qué cliente enseñar
  // Visual nueva: el Dash queda montado por detrás al ir a otra sección.
  // Al volver a él desde la barra (reinicio cambia) se abre en su inicio,
  // como siempre, pero sin armarse de cero ni volver a pedir los datos.
  useEffect(() => { if (reinicio) { setVista('inicio'); setDesde(null); } }, [reinicio]);
  // Para el coach (Enganche en el CRM): si abrió la Comunidad ese día.
  useEffect(() => {
    if (vista === 'comunidad') usoSeccion('comunidad');
    if (['entreno', 'comida', 'composicion'].includes(vista)) usoSeccion(`graficas_${vista}`);   // Enganche: quién mira sus gráficas
  }, [vista]);
  // Vino desde Entreno o Comida (LineaGraficas): «volver» lo deja allá.
  const [desde, setDesde] = useState(null);
  const volver = () => { setVista('inicio'); if (desde) { alIr(desde, 'hoy'); setDesde(null); } };
  // Desde «Más» (vista compacta) se puede pedir abrir directo Configuración o
  // la Comunidad. Va DESPUÉS del de arriba: si llegan juntos, gana este.
  useEffect(() => { if (abrir && abrir.v) { setVista(abrir.v); setDesde(abrir.desde || null); } }, [abrir && abrir.n]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Qué aro se está explicando (las props de ExplicacionAro), o null.
  const [explicarAro, setExplicarAro] = useState(null);
  const [aprende, setAprende] = useState(() => (cacheAprende.has(name) ? cacheAprende.get(name) : undefined));   // undefined = cargando, null = sin datos
  // Comunidad: cuántas publicaciones no ha visto (el número en su pastilla)
  // y la firma de la más nueva (el puntito del Dash en la barra).
  const [nuevosComunidad, setNuevosComunidad] = useState(0);
  // La bienvenida a la Comunidad (la escribe el coach en el CRM): una sola
  // vez, la primera vez que entra, cuando no hay otra ventana encima.
  const [bienvenida, setBienvenida] = useState(null);
  const cerrarBienvenida = (ir) => { marcarBienvenida(); setBienvenida(null); if (ir) setVista('comunidad'); };
  // Relojes: si hay uno conectado, su tarjeta con el último día.
  const [reloj, setReloj] = useState(null);
  useEffect(() => {
    if (!name) return;
    let vivo = true;
    const q = encodeURIComponent(name);
    fetch(`/api/relojes?accion=estado&name=${q}`).then(r => r.json()).then(r => {
      if (!vivo || !r || !r.ok || !Object.keys(r.conectados || {}).length) return;
      setReloj(r);
      // Que traiga lo nuevo (el servidor lo hace como mucho cada 3 horas).
      fetch('/api/relojes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'sincronizar', name }) }).catch(() => {});
    }).catch(() => {});
    return () => { vivo = false; };
  }, [name]);
  const raizRef = useRef(null);
  useEffect(() => {
    let vivo = true;
    if (name && vista === 'inicio') leerComunidad(name).then(r => {
      if (!vivo || !r || !r.ok) return;
      setNuevosComunidad(r.posts.filter(p => !p.visto).length);
      setBienvenida(r.bienvenida && !bienvenidaVista() ? r.bienvenida : null);
      if (acciones.firmaComunidad) acciones.firmaComunidad(firmaComunidad(r));
    });
    return () => { vivo = false; };
  }, [name, vista]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let vivo = true;
    if (name) leerAprendizaje(name).then(r => {
      if (!vivo) return;
      if (r || !cacheAprende.get(name)) { cacheAprende.set(name, r); setAprende(r); }
    });
    return () => { vivo = false; };
  }, [name]);

  const cargar = async () => {
    setFalloEnt(false);
    const r = await api.dash(name);
    if (r && r.ok) {
      cacheDash.set(name, r); setEnt(r);
      // Su sexo (ficha del CRM): el centro y el avance de Aprendizaje lo usan
      // para mostrar o no las piezas solo para mujeres.
      try {
        if ((r.sexo === 'F' || r.sexo === 'M') && localStorage.getItem('mt:sexo') !== r.sexo) {
          localStorage.setItem('mt:sexo', r.sexo);
          window.dispatchEvent(new CustomEvent('mt-sexo', { detail: r.sexo }));
        }
      } catch (e) {}
    }
    else if (!cacheDash.has(name)) setFalloEnt(true);
  };
  useEffect(() => { if (name) cargar(); /* eslint-disable-next-line */ }, [name]);
  useAlVolverRed(() => { if (name) cargar(); });
  // Al entrar o salir de «Profundiza» se sube al principio.
  useEffect(() => {
    const sc = raizRef.current && raizRef.current.closest('[data-view="dash"]');
    if (sc) sc.scrollTo({ top: 0 });
  }, [vista]);

  // Entreno › Tu semana enseña el ejercicio que más subió (LineaGraficas.jsx).
  useEffect(() => { if (ent && name) guardarLineaFuerza(name, lineaFuerza(ent.pesos)); }, [ent, name]);

  // Lo que falta por leer en la campanita (además de las notas del coach sin cumplir).
  const { sinLeer: sinLeerAvisos } = useAvisosCoach();
  const comida = useMemo(() => datosComida(history, goals, hoy), [history, goals, hoy]);
  // El cierre del ciclo que terminó (se abre una vez al empezar el nuevo) y
  // Tu balance (una vez por medición nueva). Uno a la vez; el cierre primero.
  const cierre = useMemo(() => (enPrueba() && ent ? cierreDelCiclo({ ciclo: ent.ciclo, history, goals, goalsHistory }) : null),
    [ent, history, goals, goalsHistory]);
  const balance = useMemo(() => (enPrueba() && ent ? balanceDe(ent.medidas || [], hoy) : null), [ent, hoy]);
  const [verResumen, setVerResumen] = useState(null);   // 'cierre' | 'balance' | null
  useEffect(() => {
    if (verResumen || vista !== 'inicio' || bienvenida || acciones.ventanaLibre === false) return undefined;
    const cola = [cierre && ['cierre', cierre.clave], balance && ['balance', balance.clave]].filter(Boolean)
      .filter(([tipo, clave]) => !vistoLocal(tipo, name, clave));
    if (!cola.length) return undefined;
    const [tipo, clave] = cola[0];
    let vivo = true;
    // Antes de abrirlo, se pregunta si ya lo vio en otro teléfono o navegador.
    resumenVistoEnServidor(name, clave).then(visto => {
      if (!vivo || vistoLocal(tipo, name, clave)) return;
      marcarLocal(tipo, name, clave);
      if (visto) return;
      if (!enVerComo()) marcarResumenEnServidor(name, clave);
      setVerResumen(tipo);
    });
    return () => { vivo = false; };
  }, [cierre && cierre.clave, balance && balance.clave, vista, bienvenida, acciones.ventanaLibre, verResumen]);   // eslint-disable-line react-hooks/exhaustive-deps
  const destacados = useMemo(() => alimentosDestacados(detalle, hoy), [detalle, hoy]);
  const ultimaSemana = ent?.semanas?.[ent.semanas.length - 1];
  // La semana en curso, con el bono de su actividad extra (cardio, deportes…).
  // (y lo poquito que resta lo que el coach le programó y no marcó).
  const semana = ultimaSemana ? { ...ultimaSemana, bono: ent?.semana?.bono || 0, penal: ent?.semana?.penal || 0,
    // Sin deuda: lo planeado hasta hoy (ver armarDash).
    planeados_hoy: ent?.semana?.fuerza?.planeados_hoy } : ultimaSemana;
  const nombre = String(name || '').split(' ')[0];
  const wa = WHATSAPP_COACH
    ? `https://wa.me/${WHATSAPP_COACH}?text=${encodeURIComponent('Hola Mau!')}`
    : null;

  if (vista === 'entreno') return <Marco ref={raizRef}><Volver alVolver={volver} a={desde === 'entreno' ? 'Entreno' : desde === 'comida' ? 'Comida' : 'Dash'} />
    <DetalleEntreno ent={ent} falloEnt={falloEnt} cargar={cargar} plan={plan} hoy={hoy} /></Marco>;
  if (vista === 'comida') return <Marco ref={raizRef}><Volver alVolver={volver} a={desde === 'entreno' ? 'Entreno' : desde === 'comida' ? 'Comida' : 'Dash'} />
    <DetalleComida comida={comida} history={history} hoy={hoy} destacados={destacados} alCalendario={acciones.calendarioComida} /></Marco>;
  if (vista === 'composicion') return <Marco ref={raizRef}><Volver alVolver={() => setVista('inicio')} />
    <DetalleComposicion ent={ent} cargando={entrenoOn && !ent && !falloEnt} alMedir={() => setMidiendo(true)} />
    <HojaMedida abierta={midiendo} nombre={name} alCerrar={() => setMidiendo(false)} alGuardar={() => { setMidiendo(false); cargar(); }} /></Marco>;
  if (vista === 'comunidad') return <Marco ref={raizRef}><Volver alVolver={() => setVista('inicio')} />
    <Comunidad name={name} /></Marco>;
  if (vista === 'config') return <Marco ref={raizRef}><Volver alVolver={() => setVista('inicio')} />
    <Configuracion name={name} whatsapp={wa} alRecorrido={() => { setVista('inicio'); acciones.recorrido && acciones.recorrido(); }} alPrograma={acciones.programa} alActivarPush={acciones.activarPush} alCerrarSesion={acciones.cerrarSesion} vistaApp={acciones.vista} /></Marco>;

  // Constancia del entrenamiento en las últimas 8 semanas (% de lo planeado).
  // La semana que va en curso no se pinta como un porcentaje a medias (un 33 %
  // el martes se leía como una caída): va como «va 1 de 3» (Linea › curso).
  const ochoSemanas = (ent?.semanas || []).slice(-8).filter(w => w.planeados > 0)
    .map(w => ({ v: Math.min(100, Math.round((w.hechos / w.planeados) * 100)), fecha: w.desde,
      ...(ent?.semana?.desde && w.desde === ent.semana.desde && w.hechos < w.planeados ? { curso: { texto: `va ${w.hechos} de ${w.planeados}` } } : {}) }));
  const promedio8 = ochoSemanas.length ? Math.round(ochoSemanas.reduce((a, p) => a + p.v, 0) / ochoSemanas.length) : null;
  const avance = paraEscalera(ent?.pesos).length > 0;
  const metaSemana = comida.metaK && comida.registrados7 ? comida.siete : null;
  const kcal14 = comida.ultimos.filter(d => d.kcal != null).map(d => ({ v: d.kcal, fecha: d.fecha }));

  return (
    <Marco ref={raizRef} inicio>
      <style>{CSS_DASH_COMPACTO}</style>
      {/* Saludo: con la misma letra y la voz del coach de las cabeceras de Hoy. */}
      <CabeceraHoy tema="dash" sangria={enPrueba() ? '20px' : '16px'} arriba="calc(62px + env(safe-area-inset-top, 0px))"
        voz={{ etiqueta: etiquetaDia(hoy), a: `Hola${nombre ? `, ${nombre}` : ''}.`, b: racha >= 3 ? `${racha} días seguidos.` : 'Mira cómo vas.' }}
        aro={{ ...aroSemana(semana, history, goals, aprende, hoy), alTocar: () => setExplicar(true) }} />
      {/* Atajos: botones de cristal chicos (círculo con el símbolo y la
          palabra debajo), en una sola línea, para no quitarle el
          protagonismo a las gráficas. */}
      {/* Cuatro botones juntos (con «space-between» quedaban regados por todo el ancho). */}
      <FilaCristal data-atajos style={{ marginTop: 6, justifyContent: 'flex-start', gap: 6 }}>
        {/* Respira vive donde hace falta (el día de descanso, el cierre de la
            rutina y Ajustes); el Reto vuelve aquí cuando haya un reto. */}
        {wa && <BotonCristal tono={TONO_ATAJOS.dash} icono={enPrueba() ? WhatsappLogo : ChatCircle} color="#25A35A" ancho={66} href={wa}>Coach</BotonCristal>}
        <BotonCristal tono={TONO_ATAJOS.dash} icono={UsersThree} color="#2F6CC4" ancho={66} badge={nuevosComunidad} data-abrir-comunidad rotulo="Comunidad"
          aria-label={`Comunidad${nuevosComunidad ? ` · ${nuevosComunidad} ${nuevosComunidad === 1 ? 'nueva' : 'nuevas'}` : ''}`}
          onClick={() => setVista('comunidad')}>Comunidad</BotonCristal>
        {acciones.recordatorios && <BotonCristal tono={TONO_ATAJOS.dash} icono={Bell} color="#C95F17" ancho={66} badge={pendientes + sinLeerAvisos} rotulo="Avisos" data-campanita onClick={acciones.recordatorios}>Recordatorios</BotonCristal>}
        <BotonCristal tono={TONO_ATAJOS.dash} icono={GearSix} color="#636366" ancho={66} data-abrir-config rotulo="Ajustes" onClick={() => setVista('config')}>Configuración</BotonCristal>
        {/* Solo el coach: el CRM dentro de la app (vistaCoach.js). */}
        {esCoach(name) && <BotonCristal tono={TONO_ATAJOS.dash} icono={Briefcase} color="#1F1F1F" ancho={66} data-vista-coach-btn rotulo="CRM" aria-label="Vista coach (CRM)" onClick={() => abrirVistaCoach(name)}>Vista coach</BotonCristal>}
        {/* Y al lado, la app en uso con un cliente inventado, para enseñársela a un interesado. */}
        {esCoach(name) && <BotonCristal tono={TONO_ATAJOS.dash} icono={Presentation} color="#1F1F1F" ancho={66} data-abrir-muestra rotulo="Muestra" aria-label="Muestra de la app para un interesado" onClick={() => setElegirMuestra(true)}>Muestra</BotonCristal>}
        {enMuestra() && <BotonCristal tono={TONO_ATAJOS.dash} icono={ArrowsLeftRight} color="#1F1F1F" ancho={66} data-cambiar-muestra rotulo={muestraNueva() ? '+30 días' : 'Nuevo'}
          aria-label={muestraNueva() ? 'Ver la app de un cliente de más de 30 días' : 'Ver la app de un cliente nuevo'} onClick={() => abrirMuestra(!muestraNueva())}>{muestraNueva() ? 'Más de 30 días' : 'Cliente nuevo'}</BotonCristal>}
        {enMuestra() && <BotonCristal tono={TONO_ATAJOS.dash} icono={SignOut} color="#1F1F1F" ancho={66} data-salir-muestra rotulo="Salir" aria-label="Salir de la muestra y volver a mi cuenta" onClick={salirDeMuestra}>Salir</BotonCristal>}
      </FilaCristal>
      {elegirMuestra && createPortal(<ElegirMuestra alCerrar={() => setElegirMuestra(false)} />, document.body)}

      {/* El coach respondió una nota suya (Bandeja del CRM): arriba, hasta «Entendido». */}
      <RespuestaCoach name={name} whatsapp={wa} />

      {/* En el navegador del teléfono (no instalada): instalarla, primero. */}
      <AvisoInstalar />

      {/* Recordatorios a la vista: los dos primeros, y «Ver todos». La
          campanita sigue; esto es una ayudita para quien no va a buscarla. */}
      <RecordatoriosLinea name={name} hoy={hoy} aprende={aprende} medidas={ent?.medidas} cierre={ent?.cierre} cargandoMedidas={entrenoOn && !ent && !falloEnt}
        coach={acciones.recordatoriosCoach || []} alMarcarCoach={acciones.marcarRecordatorio}
        alPrograma={acciones.programa} alMedir={() => setMidiendo(true)} alAbrir={acciones.abrirAprendizaje}
        plan={entrenoOn ? plan : null} coachHoy={entrenoOn ? (ent?.semana?.hoy || []) : []} pedidosCoach={entrenoOn ? (ent?.pedidos_coach || []) : []} lecturasCoach={entrenoOn ? (ent?.lecturas_coach || []) : []} pausas={ent?.pausas || []} kcalHoy={kcalHoy} metaKcal={comida.metaK || null} alIr={alIr} />

      {entrenoOn && ent && ent.primeros && enPrueba() && (
        <PrimerosPasos name={name} primeros={ent.primeros} hoy={hoy} history={history} detalle={detalle} medidas={ent.medidas} plan={plan} aprende={aprende}
          libre={vista === 'inicio' && acciones.ventanaLibre !== false && !bienvenida && !verResumen && !midiendo && (!guiaCuerpo || ((ent?.medidas || []).length > 0 && Number(ent?.primeros?.fotos) > 0))}
          alComposicion={irAComposicion} alIr={alIr} />
      )}

      {explicar && (
        <ExplicacionSemana semana={semana} history={history} goals={goals} hoy={hoy} alCerrar={() => setExplicar(false)} />
      )}
      {explicarAro && <ExplicacionAro {...explicarAro} alCerrar={() => setExplicarAro(null)} />}

      {reloj && <TarjetaReloj reloj={reloj} />}

      {/* Mensualidad pendiente (primeros 5 días de mora). */}
      {avisoPago}

      {bienvenida && acciones.ventanaLibre !== false && (
        <VentanaMarca data-bienvenida-comunidad simbolo={<UsersThree size={28} weight="fill" color="#2F6CC4" />} titulo={bienvenida.titulo}>
          <div style={{ fontSize: 16, color: '#3A3A3C', lineHeight: 1.5, whiteSpace: 'pre-line', textAlign: 'center' }}>{bienvenida.texto}</div>
          <BotonVentana onClick={() => cerrarBienvenida(true)}>Ver la comunidad</BotonVentana>
          <BotonVentana secundario onClick={() => cerrarBienvenida(false)}>Ahora no</BotonVentana>
        </VentanaMarca>
      )}
      {/* Bienestar cada 15 días (sueño, energía, estrés): solo cuando le toca. */}
      {entrenoOn && <TarjetaBienestar name={name} />}
      {entrenoOn && <TarjetaCiclo name={name} />}
      <Seccion>Tu semana</Seccion>
      {/* La semana pasada (lunes completa, de martes a sábado corta) y, el
          domingo, esta semana contra la pasada (TarjetaSemana.jsx). */}
      <TarjetaSemana semanas={ent?.semanas} history={history} goals={goals} hoy={hoy} alIr={alIr} />

      {/* Protagonista 1: entrenamiento */}
      {entrenoOn && avance && !falloEnt && (
        <LineaPeso pesos={ent.pesos} accion={<VerMas que="entreno" onClick={() => setVista('entreno')} />} />
      )}
      {entrenoOn && !(avance && !falloEnt) && (
        <Tarjeta titulo="Entrenamiento" accion={<VerMas que="entreno" onClick={() => setVista('entreno')} />}
          detalle={ent?.semana ? `Esta semana · ${fechaCorta(ent.semana.desde)} al ${fechaCorta(ent.semana.hasta)}` : 'Esta semana'}>
          {falloEnt ? (
            <div style={{ fontSize: 14, color: TEXT_MUTED, marginTop: 12 }}>
              No pude traer tus datos. <button onClick={cargar} style={{ border: 'none', background: 'none', color: AZUL, fontWeight: 700, fontFamily: 'inherit', fontSize: 14, padding: 0, cursor: 'pointer' }}>Reintentar</button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 14 }}>
              {/* El progreso de la semana: rutinas hechas de las planeadas.
                  Tocarlo explica cuántas ya tocaban y se quedaron sin hacer. */}
              {(() => {
                const pe = progresoEntreno(semana);
                return <Anillo valor={pe ? pe.hechas : 0} total={pe ? pe.planeadas : 0} color={AZUL}
                  centro={pe ? `${pe.hechas}/${pe.planeadas}` : '—'} pie={pe ? 'rutinas' : 'fuerza'}
                  alTocar={() => setExplicarAro({
                    titulo: 'Entrenamiento de la semana', grande: pe ? `${pe.hechas} de ${pe.planeadas}` : '—',
                    que: pe ? 'rutinas de fuerza hechas esta semana' : 'sin rutinas planeadas esta semana',
                    partes: pe ? [
                      { nombre: 'Al día', valor: pe.pendientes ? `${pe.pendientes} sin hacer` : 'Sí', detalle: pe.pendientes ? `${pe.pendientes} rutina${pe.pendientes === 1 ? '' : 's'} que ya tocaba${pe.pendientes === 1 ? '' : 'n'} y no está${pe.pendientes === 1 ? '' : 'n'} hecha${pe.pendientes === 1 ? '' : 's'}.` : 'Todo lo que ya tocaba está hecho. Lo que viene después no te resta nada.' },
                      ...(Number(semana.bono) > 0 ? [{ nombre: 'Cardio y deportes', valor: `+${semana.bono}`, detalle: 'Suman a tu adherencia en el CRM de tu coach.' }] : []),
                      // Antes iba suelto en la tarjeta («−3 por lo de tu coach sin marcar») y no se entendía: aquí se explica.
                      ...(Number(ent?.semana?.penal) > 0 ? [{ nombre: 'Lo de tu coach', valor: `−${String(ent.semana.penal).replace('.', ',')}`, detalle: 'Lo que tu coach te asignó (cardio, actividades, registros) y no marcaste como hecho resta un poco a tu cumplimiento. Márcalo cuando lo hagas.' }] : []),
                    ] : [],
                  })} />;
              })()}
              <div data-semana-entreno style={{ flex: 1, minWidth: 0 }}>
                {/* Lo que está en cero o vacío no sale: una fila aparece cuando hay algo que contar. */}
                {ent?.semana?.cardio?.dias > 0 && <FilaSemana Icono={Heartbeat} etiqueta="Días de cardio" valor={ent.semana.cardio.dias} />}
                {ent?.semana?.coach?.total > 0 && <FilaSemana Icono={CalendarCheck} etiqueta="De tu coach" valor={`${ent.semana.coach.hechos}/${ent.semana.coach.total}`} />}
                {ent?.semana?.extra?.dias > 0 && <FilaSemana Icono={Sparkle} etiqueta="Actividad extra" valor={`${ent.semana.extra.dias} ${ent.semana.extra.dias === 1 ? 'día' : 'días'}`} />}
                {ent?.semana?.intensidad?.prom != null && <FilaSemana Icono={Gauge} etiqueta="Intensidad promedio" valor={`${fmt(ent.semana.intensidad.prom, 1)}/10`} />}
                {(() => { const pe = progresoEntreno(semana); return pe && pe.pendientes > 0 && (
                  <div data-sin-hacer style={{ fontSize: 12.5, color: '#B4541D', fontWeight: 600, paddingTop: 7, lineHeight: 1.25 }}>{pe.pendientes} rutina{pe.pendientes === 1 ? '' : 's'} pendiente{pe.pendientes === 1 ? '' : 's'}</div>
                ); })()}

              </div>
            </div>
          )}
          {/* Lo que movió su performance aparte de la fuerza: el cardio y los
              deportes suman; lo del coach sin marcar resta poquito. */}
          {/* El «+1 por cardio y deportes» ya no va suelto (no se entendía): se
              explica al tocar el aro. Lo del coach sin marcar sí se dice. */}
          {/* Misma forma que la tarjeta de alimentación: anillo y cifras
              arriba, la línea de tendencia a lo ancho debajo. */}
          {!falloEnt && ochoSemanas.length >= 2 && (
            <div style={GRUPO}>
              <div style={ROTULO_GRAFICA}>Fuerza por semana{promedio8 != null ? <span style={{ fontWeight: 500, color: TEXT_MUTED }}> · {promedio8} % de lo planeado</span> : null}</div>
              <Linea puntos={ochoSemanas} color={AZUL} alto={54} valor={(p) => `${p.v}%`}
                textoValor={(p) => p.curso ? `Esta semana: ${p.curso.texto}` : `Semana del ${fechaCorta(p.fecha)}: ${p.v} %`} extremos={(p) => `${p.v} % · ${fechaCorta(p.fecha)}`} />
            </div>
          )}
        </Tarjeta>
      )}

      {/* Protagonista 2: alimentación */}
      {metaSemana && <BarrasComida accion={<VerMas que="comida" onClick={() => setVista('comida')} />} meta={comida.metaK} metas={comida.meta} promedio={comida.promedio}
        dias={metaSemana} />}
      {!metaSemana && <Tarjeta titulo="Alimentación" accion={<VerMas que="comida" onClick={() => setVista('comida')} />} detalle={comida.metaK && comida.registrados7 ? 'Tu promedio de los últimos 7 días registrados, contra tu meta.' : null}>
        {!comida.metaK ? (
          <div style={{ fontSize: 14, color: TEXT_MUTED, marginTop: 12 }}>Tu coach aún no carga tu meta. Cuando lo haga, aquí ves cómo vas con ella.</div>
        ) : !comida.registrados7 ? (
          <div style={{ fontSize: 14, color: TEXT_MUTED, marginTop: 8, lineHeight: 1.3 }}>Registra tu comida y aquí ves tu promedio de la semana contra tu meta.</div>
        ) : (
          <>
            <div data-comida-promedio style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 14 }}>
              <Anillo valor={Math.min(100, comida.promedio.kcal.pct || 0)} total={100} color={C_KCAL}
                centro={`${comida.promedio.kcal.pct} %`} pie="de tus calorías"
                alTocar={() => setExplicarAro({
                  titulo: 'Calorías de la semana', grande: `${comida.promedio.kcal.pct} %`, que: 'de tu meta diaria, en promedio',
                  partes: [
                    { nombre: 'Cómo se calcula', detalle: `El promedio de calorías de los ${comida.registrados7} día${comida.registrados7 === 1 ? '' : 's'} que registraste esta semana (${fmt(comida.promedio.kcal.valor)} kcal) contra tu meta (${fmt(comida.metaK)} kcal). Los días sin registrar no entran.` },
                    { nombre: 'Proteína, carbos y grasas', detalle: 'Las barras de al lado: cada una contra su meta, en promedio.' },
                  ],
                })} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, color: TEXT_MUTED }}>Calorías en promedio</div>
                <div style={{ fontSize: 22, fontWeight: 750, color: TEXT, letterSpacing: '-0.02em', marginTop: 1 }}>
                  {fmt(comida.promedio.kcal.valor)}<span style={{ fontSize: 13, fontWeight: 500, color: TEXT_MUTED }}> de {fmt(comida.metaK)} kcal</span>
                </div>
                <BarraPct etiqueta="Proteína" pct={comida.promedio.p?.pct} valor={comida.promedio.p?.valor} meta={comida.meta.p} color={C_PROTEIN} />
                <BarraPct etiqueta="Carbos" pct={comida.promedio.c?.pct} valor={comida.promedio.c?.valor} meta={comida.meta.c} color={C_CARBS} />
                <BarraPct etiqueta="Grasas" pct={comida.promedio.g?.pct} valor={comida.promedio.g?.valor} meta={comida.meta.g} color={C_FAT} />
              </div>
            </div>
            {/* Un dato, sin caja (las tres cajitas parecían botones): los días
                cerca de la meta. Si no hubo ninguno, no sale. */}
            {comida.cerca > 0 && (
              <div data-comida-cerca style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14.5, color: TEXT, marginTop: 12 }}>
                <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 99, background: VERDE, flex: 'none' }} />
                <span><b style={{ fontWeight: 750 }}>{comida.cerca} de {comida.cerca + comida.lejos + (comida.sinRegistro || 0)} días</b> cerca de tu meta</span>
              </div>
            )}
            {kcal14.length >= 2 && (
              <div style={GRUPO}>
                <div style={ROTULO_GRAFICA}>Tus calorías <span style={{ fontWeight: 500, color: TEXT_MUTED }}>· últimos 14 días</span></div>
                <Linea puntos={kcal14} color={VERDE} alto={54} valor={(p) => `${(p.v / 1000).toFixed(1).replace('.', ',')}k`}
                  textoValor={(p) => `${fechaCorta(p.fecha)}: ${fmt(p.v)} kcal`} extremos={(p) => `${fmt(p.v)} kcal · ${fechaCorta(p.fecha)}`} />
              </div>
            )}
          </>
        )}
      </Tarjeta>}

      {/* Composición y Aprendizaje van abiertas: plegadas, casi nadie las veía. */}
      <TuCuerpo medidas={ent?.medidas || []} cargando={entrenoOn && !ent && !falloEnt} alMedir={() => setMidiendo(true)}
        guia={guiaCuerpo ? { peso: (ent?.medidas || []).length > 0, fotos: Number(ent?.primeros?.fotos) > 0, cerrar: () => setGuiaCuerpo(false) } : null}
        accion={verComposicion(name) ? <VerMas que="composicion" onClick={() => setVista('composicion')} /> : null} />
      <HojaMedida abierta={midiendo} nombre={name} alCerrar={() => setMidiendo(false)}
        alGuardar={() => { setMidiendo(false); cargar(); }} />

      <TuAprendizaje name={name} aprende={aprende} alAbrir={enPrueba() ? acciones.abrirAprendizaje : null} lecturas={entrenoOn ? (ent?.lecturas_coach || []) : []} />

      {cierre && <Plegable id="cierre" titulo="Tu último ciclo" dato={cierre.titulo.join(' ')}
        accion={<VerMas que="cierre" onClick={() => setVerResumen('cierre')}>Ver cierre</VerMas>}><TarjetaCierre cierre={cierre} /></Plegable>}
      {balance && <Plegable id="balance" titulo="Tu balance" dato={balance.titulo.join(' ')}
        accion={<VerMas que="balance" onClick={() => setVerResumen('balance')}>Ver balance</VerMas>}><TarjetaBalance balance={balance} /></Plegable>}
      {verResumen === 'cierre' && cierre && <PantallaCierre cierre={cierre} alCerrar={() => setVerResumen(null)} />}
      {verResumen === 'balance' && balance && <PantallaBalance name={name} balance={balance} alCerrar={() => setVerResumen(null)} />}
    </Marco>
  );
}

// ── Aprendizaje ───────────────────────────────────────────────────────────
// El total de cápsulas (la pesa que se llena), cuánto lleva de cada tema y lo
// próximo que le toca, con la pregunta que responde:
// lo que le dejó su coach o, si no, la misma lista de Aprende › Hoy.
const TIPO_PIEZA = { hub: 'Acerca del programa', guia: 'Guía de alimentación', capsula: 'Cápsula', podcast: 'Video' };
function TuAprendizaje({ name, aprende, alAbrir, lecturas }) {
  // Al terminar una lectura en el centro, lo próximo cambia al momento.
  const [, setVistas] = useState(0);
  useEffect(() => alVerAhora(() => setVistas(x => x + 1)), []);
  if (!aprende || !aprende.bloques.some(b => b.k === 'capsula' && b.total)) {
    return (
      <TarjetaGraf etiqueta="Aprendizaje">
        {aprende === undefined ? (lote25() ? <CargandoModulo tono="aprende" barras={false} /> : <div style={{ fontSize: 15, color: TEXT_MUTED }}>Cargando…</div>)
          : <div style={{ fontSize: 15, color: TEXT_MUTED, marginTop: 6 }}>No pude traer tu avance ahora. Vuelve a intentarlo en un rato.</div>}
      </TarjetaGraf>
    );
  }
  // Lo que acaba de leer ya cuenta, sin esperar a que el centro lo devuelva.
  const leida = (p) => p.vista || marcadaLocal(name, 'capsula', `cap:${p.id}`) || vistaAhora(`cap:${p.id}`);
  const alDia = { ...aprende, bloques: aprende.bloques.map(b => { if (b.k !== 'capsula') return b; const piezas = b.piezas.map(p => ({ ...p, vista: leida(p) })); return { ...b, piezas, vistas: piezas.filter(p => p.vista).length }; }) };
  const caps = alDia.bloques.find(b => b.k === 'capsula').piezas;
  const suya = lecturas.map(l => caps.find(p => p.id === l.capsula && !p.vista)).find(Boolean);
  const r = suya ? null : recomendarAprendizaje(alDia, 1)[0];
  const prox = suya ? { ...suya, destino: `cap:${suya.id}`, dice: 'Te la dejó tu coach' }
    : r ? { id: r.id, title: r.title, destino: r.destino, dice: r.bloque === 'capsula' ? 'Tu próxima cápsula' : `Sigue: ${TIPO_PIEZA[r.bloque] || r.bloqueTitulo}`, capsula: r.bloque === 'capsula' } : null;
  return <Lecturas aprende={alDia} alAbrir={alAbrir} proximo={prox} reciente={capsulaReciente()} />;
}

// ── Una sección en una fila: título, su dato clave y la flecha. Al tocarla se
// abre ahí mismo. Lo que dejó abierto se recuerda mientras use la app. ──
const abiertosDash = new Set();
function Plegable({ id, titulo, dato, accion = null, children }) {
  const [abierto, setAbierto] = useState(() => abiertosDash.has(id) || (typeof window !== 'undefined' && window.__mtDashAbierto === true));   // __mtDashAbierto: solo las pruebas
  const cambiar = () => { if (abierto) abiertosDash.delete(id); else abiertosDash.add(id); setAbierto(!abierto); };
  return (
    <div data-plegable={id} data-abierto={abierto ? '1' : '0'}>
      <div data-seccion style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8, minHeight: 64, padding: abierto ? '0 4px 0 2px' : '10px 14px 10px 18px',
        ...(abierto ? {} : { background: '#FFFFFF', borderRadius: RADIO.tarjeta, boxShadow: SOMBRA.tarjeta }) }}>
        <button type="button" onClick={cambiar} aria-expanded={abierto} style={{ flex: 1, minWidth: 0, minHeight: 44, display: 'flex', alignItems: 'center', gap: 10, border: 0, background: 'none', padding: 0,
          fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span role="heading" aria-level={2} style={{ display: 'block', fontSize: abierto ? 22 : 17, fontWeight: 750, color: TEXT, letterSpacing: '-0.015em' }}>{titulo}</span>
            {!abierto && dato && <span data-plegable-dato style={{ display: 'block', fontSize: 15, color: TEXT_MUTED, marginTop: 1, lineHeight: 1.3 }}>{dato}</span>}
          </span>
          {!(abierto && accion) && <CaretDown size={18} weight="bold" color={TEXT_MUTED} style={{ flex: 'none', transform: abierto ? 'rotate(180deg)' : 'none' }} />}
        </button>
        {abierto && accion}
        {abierto && accion && <button type="button" onClick={cambiar} aria-label={`Cerrar ${titulo}`} style={{ width: 44, height: 44, flex: 'none', border: 0, background: 'none', padding: 0, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><CaretDown size={18} weight="bold" color={TEXT_MUTED} style={{ transform: 'rotate(180deg)' }} /></button>}
      </div>
      {abierto && children}
    </div>
  );
}

// ── Tu último ciclo y Tu balance: lo esencial, sin caja (son datos). La
// pantalla completa se abre desde «Ver cierre» / «Ver balance». ──
function TarjetaCierre({ cierre }) {
  const color = { logro: '#2A6A3A', medio: '#24579F', aliento: '#B5561A' }[cierre.tono];
  return (
    <Tarjeta>
      <div data-tarjeta-cierre>
        <div style={{ fontSize: 20, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em' }}>{cierre.titulo[0]} <span style={{ color }}>{cierre.titulo[1]}</span></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 12px', marginTop: 12 }}>
          {cierre.filas.slice(0, 4).map(f => (
            <div key={f.clave}>
              <div style={{ fontSize: 21, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{f.valor}</div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: TEXT_MUTED, lineHeight: 1.25, marginTop: 1 }}>{f.etiqueta}</div>
            </div>
          ))}
        </div>
      </div>
    </Tarjeta>
  );
}
function TarjetaBalance({ balance }) {
  return (
    <Tarjeta>
      <div data-tarjeta-balance>
        <div style={{ fontSize: 20, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em' }}>{balance.titulo.join(' ')}</div>
        <div style={{ fontSize: 12.5, fontWeight: 600, color: TEXT_MUTED, marginTop: 2 }}>{fechaCortaC(balance.fecha)}{balance.previo ? ` · contra el ${fechaCortaC(balance.previo)}` : ''}</div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${balance.filas.length}, 1fr)`, gap: 12, marginTop: 12 }}>
          {balance.filas.map(f => (
            <div key={f.clave}>
              <div style={{ fontSize: 21, fontWeight: 800, color: f.color, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>{f.cambio != null ? conSigno(f.cambio) : `${numC(f.actual)}`}</div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: TEXT_MUTED, lineHeight: 1.25, marginTop: 1 }}>{f.etiqueta.toLowerCase()}{f.cambio == null ? ` (${f.unidad})` : ` · ${f.unidad === '%' ? 'pts' : f.unidad}`}</div>
            </div>
          ))}
        </div>
      </div>
    </Tarjeta>
  );
}

// Título de sección con una línea fina encima: separa lo que es de otra cosa.
// Sin línea: el título separa solo (como en Apple y Headspace), y el aire
// de arriba y de abajo va más apretado para no desperdiciar pantalla.
// `accion`: la puerta del bloque («Ver más ›»), a la derecha del título.
function Seccion({ children, accion = null }) {
  return (
    <div data-seccion style={{ marginTop: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingRight: accion ? 4 : 0 }}>
      <h2 style={{ fontSize: 22, fontWeight: 750, color: TEXT, letterSpacing: '-0.02em', margin: '0 2px 0' }}>{children}</h2>
      {accion}
    </div>
  );
}

// El último día que trajo el reloj (el más reciente con algún dato).
function TarjetaReloj({ reloj }) {
  const d = (reloj.dias || []).find(x => x.pasos != null || x.sueno_min != null || x.fc_reposo != null || x.recuperacion != null);
  if (!d) return null;
  const marcas = { fitbit: 'Fitbit', oura: 'Oura', whoop: 'Whoop', polar: 'Polar', garmin: 'Garmin', apple: 'Apple Watch' };
  const datos = [
    d.pasos != null && ['Pasos', Number(d.pasos).toLocaleString('es-CO')],
    d.sueno_min != null && ['Sueño', `${Math.floor(d.sueno_min / 60)} h ${String(d.sueno_min % 60).padStart(2, '0')}`],
    d.fc_reposo != null && ['Pulso en reposo', `${d.fc_reposo} lpm`],
    d.recuperacion != null && ['Recuperación', `${d.recuperacion} %`],
  ].filter(Boolean);
  return (
    <div data-tarjeta-reloj style={{ marginTop: 10, background: '#FFFFFF', borderRadius: 20, padding: '14px 16px', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 15.5, fontWeight: 750, color: TEXT }}>Tu reloj · {marcas[d.proveedor] || d.proveedor}</span>
        <span style={{ fontSize: 12.5, color: TEXT_LIGHT }}>{fechaCorta(d.fecha)}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(datos.length, 4)}, minmax(0, 1fr))`, gap: 8, marginTop: 10 }}>
        {datos.map(([k, v]) => (
          <div key={k}><div style={{ fontSize: 17, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em' }}>{v}</div><div style={{ fontSize: 12, color: TEXT_MUTED }}>{k}</div></div>
        ))}
      </div>
    </div>
  );
}

function Volver({ alVolver, a = 'Dash' }) {
  // Vista nueva: la flecha redonda arriba a la derecha, la misma de la receta.
  // Antes no había (se volvía tocando «Dash» en la barra) y la gente quedaba
  // sin saber cómo salir de Comunidad, Configuración o las gráficas.
  if (enPrueba()) {
    return (
      <button onClick={alVolver} aria-label={a === 'Dash' ? 'Volver al Dash' : `Volver a ${a}`} data-volver-dash
        className="fixed rounded-full flex items-center justify-center active:scale-90 transition"
        style={{
          zIndex: 10,
          top: 'calc(env(safe-area-inset-top, 0px) + 10px)', right: '16px',
          width: '38px', height: '38px', border: 'none', cursor: 'pointer', padding: 0,
          background: 'rgba(255,255,255,0.88)',
          backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
          boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 6px 18px rgba(60,70,50,0.16)',
        }}>
        <CaretLeft size={18} weight="bold" color={TEXT} />
      </button>
    );
  }
  return (
    <button onClick={alVolver} style={{
      display: 'inline-flex', alignItems: 'center', gap: 4, height: 38, padding: '0 14px 0 10px',
      borderRadius: 999, background: CREMA, border: 'none', cursor: 'pointer',
      fontFamily: 'inherit', fontSize: 14.5, fontWeight: 650, color: TEXT, marginTop: 4,
    }}>
      <CaretLeft size={16} weight="bold" /> Dash
    </button>
  );
}

function Titular({ children, bajada }) {
  return (
    <>
      <h1 style={{ fontFamily: FONT_DISPLAY, fontSize: 28, lineHeight: 1.1, margin: '14px 2px 0', color: TEXT, fontWeight: 800, letterSpacing: '-0.02em' }}>{children}</h1>
      {bajada && <div style={{ fontSize: 15, color: TEXT_MUTED, margin: '6px 2px 0', lineHeight: 1.45 }}>{bajada}</div>}
    </>
  );
}

// ── Profundiza: entrenamiento ─────────────────────────────────────────────
function DetalleEntreno({ ent, falloEnt, cargar, plan, hoy }) {
  if (falloEnt) {
    return (<><Titular>Tus gráficas de entrenamiento</Titular>
      <Tarjeta titulo="Sin señal" detalle="No pude traer tus datos de entrenamiento. Inténtalo en un momento.">
        <button onClick={cargar} style={{ marginTop: 10, border: 'none', background: CREMA, borderRadius: 999, padding: '9px 16px', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, color: TEXT, cursor: 'pointer' }}>Reintentar</button>
      </Tarjeta></>);
  }
  if (!ent) return <><Titular>Tus gráficas de entrenamiento</Titular>{lote25() ? <div style={{ marginTop: 16 }}><CargandoModulo tono="entreno" /></div> : <div style={{ fontSize: 14, color: TEXT_LIGHT, marginTop: 16 }}>Cargando…</div>}</>;
  // Los músculos de la rutina de hoy, si todavía no la hizo.
  const d = plan && Array.isArray(plan.dias) ? plan.dias.find(x => x.fecha === hoy) : null;
  const deHoy = d && d.rutina && !d.hecha ? (ent.semana?.musculos_rutina?.[d.rutina.id] || []) : [];
  const mus = ent.semana?.musculos;
  return (
    <>
      <Titular bajada="Las últimas 12 semanas de tu entrenamiento.">Tus gráficas de entrenamiento</Titular>
      {/* Dos abiertas (lo que más mira) y las demás en una lista. */}
      <Discos pesos={ent.pesos} />
      <Constancia semanas={ent.semanas} hoy={hoy} plan={plan} />
      <ListaGraficas filas={[
        // Qué tan duro se sintió cada entreno, del 1 al 10 (lo marca al terminar).
        (ent.intensidad?.dias || []).length > 0 && { id: 'intensidad', titulo: 'Qué tan duro entrenas', valor: valorIntensidad(ent.intensidad.dias), ver: <Velocimetro dias={ent.intensidad.dias} /> },
        { id: 'fuerza', titulo: 'Tu fuerza máxima', valor: ent.ejercicios?.[0] ? `${fmt(ent.ejercicios[0].actual, 1)} kg` : null, ver: <Fuerza ejercicios={ent.ejercicios} /> },
        { id: 'volumen', titulo: 'Cuánto peso mueves', valor: valorVolumen(ent.semanas), ver: <Volumen semanas={ent.semanas} /> },
        mus && (Object.keys(mus).length > 0 || deHoy.length > 0) && { id: 'musculos', titulo: 'Músculos de la semana', valor: valorMusculos(mus), ver: <CuerpoSemana musculos={mus} deHoy={deHoy} /> },
      ]} />
    </>
  );
}

// ── Profundiza: alimentación ──────────────────────────────────────────────
function DetalleComida({ comida, history, hoy, destacados, alCalendario }) {
  const hay = comida.registrados7 > 0;
  return (
    <>
      <Titular bajada="Tus metas de calorías y macros, día a día.">Tus gráficas de alimentación</Titular>
      {!hay && <TarjetaGraf etiqueta="Tu última semana" titulo="Registra tu comida y aquí ves cómo vas"><div style={{ fontSize: 15, color: TEXT_MUTED, marginTop: 8, lineHeight: 1.35 }}>Con un día anotado en el chat ya salen tus gráficas.</div></TarjetaGraf>}
      {comida.metaK && hay && <Recipientes comida={comida} cumple={CUMPLE} />}
      {comida.metaK && (hay || comida.conDato > 0) && <Calorias history={history} meta={comida.metaK} hoy={hoy} />}
      <ListaGraficas filas={[
        hay && { id: 'plato', titulo: 'De qué está hecho tu plato', ver: <Plato siete={comida.siete} meta={comida.meta} /> },
        destacados && destacados.porciones > 0 && { id: 'alimentos', titulo: 'Tus alimentos', ver: <MapaAlimentos d={destacados} /> },
        { id: 'dias', titulo: 'Días registrados', ver: <DiasRegistrados history={history} meta={comida.metaK} hoy={hoy} /> },
      ]} />
      <TarjetaGraf etiqueta="Cómo se cuenta"><div style={{ fontSize: 15, color: TEXT_MUTED, marginTop: 6, lineHeight: 1.4 }}>Un día cumple calorías si queda a ±10 % de tu meta; proteína, si llegas al menos al 90 %; carbohidratos y grasas, a ±15 %. Hoy no cuenta hasta que termine.</div></TarjetaGraf>
      {alCalendario && (
        <Profundiza color={VERDE} onClick={alCalendario}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><CalendarBlank size={18} /> Tu calendario de comidas: mes, semana y día</span>
        </Profundiza>
      )}
    </>
  );
}

function BotonesCuerpo({ alMedir, guia = null }) {
  const punto = guia ? { boxShadow: '0 0 0 3px #F2C94C' } : null;
  return (
    <>
      {guia && <div data-guia-cuerpo role="status" style={{ marginTop: 14, borderTop: '1px solid #E6E2D7', paddingTop: 14 }}>
        <div style={{ fontSize: 18, fontWeight: 750, letterSpacing: '-0.015em' }}>{guia.peso && guia.fotos ? 'Listo, ya quedó todo' : guia.peso ? 'Ahora tus fotos' : 'Aquí van tu peso y tus fotos'}</div>
        <div style={{ fontSize: 15.5, color: '#3A3A3C', lineHeight: 1.45, marginTop: 2 }}>{guia.peso && guia.fotos ? 'Cuando te toque actualizarlos, los encuentras aquí mismo.' : guia.peso ? 'Súbelas en «Mis fotos»: de frente, de lado y de espalda.' : '«Registrar» guarda tu peso. «Mis fotos» sube tus fotos. Siempre los encuentras aquí.'}</div>
      </div>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
        <button type="button" data-registrar-medida onClick={alMedir} style={{ border: 'none', background: 'rgba(118,118,128,0.13)', borderRadius: 999, height: 44, padding: '0 16px',
          fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: '#A8460B', cursor: 'pointer', ...(guia && !guia.peso ? punto : {}) }}>+ Registrar</button>
        {/* Sus fotos de progreso (antes y ahora): la entrada fija vive aquí, junto a su composición. */}
        <button type="button" data-ver-fotos onClick={() => { try { window.dispatchEvent(new CustomEvent('mt:irFotos')); } catch (e) {} }} style={{ border: 'none', background: 'rgba(118,118,128,0.13)', borderRadius: 999, height: 44, padding: '0 16px',
          fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: '#A8460B', cursor: 'pointer', ...(guia && !guia.fotos ? punto : {}) }}>Mis fotos</button>
        {guia && <button type="button" data-guia-cerrar onClick={guia.cerrar} style={{ border: 0, background: 'none', height: 44, padding: '0 10px', fontFamily: 'inherit', fontSize: 15, fontWeight: 650, color: '#5F5F64', cursor: 'pointer' }}>Entendido</button>}
      </div>
    </>
  );
}
// Con dos mediciones de peso y % de grasa se ve qué cambió (grasa y masa
// magra); con menos, la línea de lo que haya.
function TuCuerpo({ medidas, cargando, alMedir, accion, guia = null }) {
  const pie = <BotonesCuerpo alMedir={alMedir} guia={guia} />;
  if (cargando) return <TarjetaGraf etiqueta="Composición corporal" accion={accion}>{lote25() ? <CargandoModulo tono="dash" /> : <div style={{ fontSize: 15, color: TEXT_MUTED }}>Cargando…</div>}</TarjetaGraf>;
  if (conCuerpo(medidas).length >= 2) return <CambioCuerpo medidas={medidas} accion={accion} pie={pie} />;
  return <PesoGrasa medidas={medidas} etiqueta="Composición corporal" accion={accion} pie={pie} />;
}

// ── Profundiza en tu composición ──────────────────────────────────────────
// La tabla de referencia del % de grasa de la International Sports Sciences
// Association (ISSA) —Table 7.1 Bodyfat Percentage Norms—, por sexo (el de su ficha en el CRM), con dónde está él
// según su última medición; debajo, sus gráficas de peso y % de grasa.
// Las categorías y los rangos van tal cual en la tabla de ISSA, en inglés
// (decisión del coach). Un valor entre dos rangos (16,5 %) cuenta en el de abajo.
const GRASA_ISSA = {
  F: [
    { k: 'essential', nombre: 'Low / Essential', rango: '10–12 %', desde: 10, color: '#9AA3AE' },
    { k: 'athletic', nombre: 'Athletic', rango: '13–20 %', desde: 13, color: '#3C7BD6' },
    { k: 'fit', nombre: 'Fit', rango: '21–24 %', desde: 21, color: '#46965A' },
    { k: 'average', nombre: 'Average', rango: '25–31 %', desde: 25, color: '#F2C94C' },
    { k: 'high', nombre: 'High / Overweight', rango: '32 % o más', desde: 32, color: '#EE8434' },
  ],
  M: [
    { k: 'essential', nombre: 'Low / Essential', rango: '4–6 %', desde: 4, color: '#9AA3AE' },
    { k: 'athletic', nombre: 'Athletic', rango: '7–10 %', desde: 7, color: '#3C7BD6' },
    { k: 'fit', nombre: 'Fit', rango: '11–16 %', desde: 11, color: '#46965A' },
    { k: 'average', nombre: 'Average', rango: '17–25 %', desde: 17, color: '#F2C94C' },
    { k: 'high', nombre: 'High / Overweight', rango: '26 % o más', desde: 26, color: '#EE8434' },
  ],
};
const TOPE_ISSA = { F: 40, M: 34 };   // dónde termina la barra (la última franja no tiene techo)
const categoriaIssa = (filas, v) => {
  let c = -1;
  filas.forEach((f, i) => { if (v >= f.desde) c = i; });
  return Math.max(0, c);
};
// Dónde va la marca: dentro de su franja, en proporción (las franjas se
// dibujan del mismo ancho para que se lean todas).
const posIssa = (filas, tope, v) => {
  const i = categoriaIssa(filas, v);
  const ini = filas[i].desde, fin = filas[i + 1] ? filas[i + 1].desde : tope;
  const dentro = Math.min(1, Math.max(0, (v - ini) / Math.max(1, fin - ini)));
  return ((i + (v < filas[0].desde ? 0 : dentro)) / filas.length) * 100;
};

function ReferenciaGrasa({ sexo, grasa, fecha }) {
  const tablas = sexo === 'F' || sexo === 'M' ? [sexo] : ['F', 'M'];
  return (
    <Tarjeta titulo="Tu % de grasa, en referencia" detalle={grasa != null ? `Tu última medición: ${fmt(grasa, 1)} % · ${fechaCorta(fecha)}` : 'Registra tu % de grasa y aquí ves dónde estás.'}>
      <div data-referencia-grasa>
        {tablas.map(sx => {
          const filas = GRASA_ISSA[sx];
          const i = grasa != null ? categoriaIssa(filas, grasa) : -1;
          return (
            <div key={sx} data-tabla-issa={sx} style={{ marginTop: 14 }}>
              {tablas.length > 1 && <div style={{ fontSize: 13, fontWeight: 700, color: TEXT_MUTED, marginBottom: 6 }}>{sx === 'F' ? 'Mujeres' : 'Hombres'}</div>}
              {grasa != null && (
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 10 }}>
                  <span style={{ fontSize: 30, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em', fontVariantNumeric: 'normal' }}>{fmt(grasa, 1)}<span style={{ fontSize: 17, fontWeight: 700 }}> %</span></span>
                  <span data-categoria-issa style={{ fontSize: 13.5, fontWeight: 750, color: TEXT, background: filas[i].color + '33', borderRadius: 999, padding: '4px 10px' }}>{filas[i].nombre}</span>
                </div>
              )}
              {/* La barra: una franja por categoría y la marca de dónde está. */}
              <div style={{ position: 'relative', paddingTop: grasa != null ? 22 : 0 }}>
                {grasa != null && (
                  <div data-marca-issa style={{ position: 'absolute', top: 0, left: `${posIssa(filas, TOPE_ISSA[sx], grasa)}%`, transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 800, color: TEXT, lineHeight: 1 }}>Tú</span>
                    <span style={{ width: 0, height: 0, borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderTop: `6px solid ${TEXT}`, marginTop: 3 }} />
                  </div>
                )}
                <div style={{ display: 'flex', gap: 3, height: 12 }}>
                  {filas.map((f, k) => <div key={f.k} style={{ flex: 1, background: f.color, borderRadius: k === 0 ? '99px 4px 4px 99px' : k === filas.length - 1 ? '4px 99px 99px 4px' : 4, opacity: i < 0 || k === i ? 1 : 0.45 }} />)}
                </div>
              </div>
              <div style={{ marginTop: 12 }}>
                {filas.map((f, k) => (
                  <div key={f.k} data-fila-issa={f.k} data-tu-fila={k === i ? '1' : undefined} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 12, background: k === i ? CREMA : 'transparent' }}>
                    <span style={{ width: 10, height: 10, borderRadius: 99, background: f.color, flex: 'none' }} />
                    <span style={{ flex: 1, fontSize: 14.5, fontWeight: k === i ? 750 : 500, color: TEXT }}>{f.nombre}{k === i ? ' · tú' : ''}</span>
                    <span style={{ fontSize: 14, color: k === i ? TEXT : TEXT_MUTED, fontWeight: k === i ? 700 : 500, fontVariantNumeric: 'normal' }}>{f.rango}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        <div data-fuente-issa style={{ fontSize: 12, color: TEXT_LIGHT, marginTop: 12, lineHeight: 1.4 }}>Fuente: International Sports Sciences Association (ISSA).</div>
      </div>
    </Tarjeta>
  );
}

function DetalleComposicion({ ent, cargando, alMedir }) {
  const medidas = ent?.medidas || [];
  const ult = medidas.filter(m => m.grasa_pct != null).slice(-1)[0] || null;
  return (
    <>
      <Titular bajada="Dónde está tu % de grasa según la tabla de referencia, y cómo cambian tu peso y tu grasa.">Tu composición</Titular>
      {/* Sin el sexo en su ficha, las dos tablas; sin medición, solo la tabla. */}
      {ult && GRASA_ISSA[ent?.sexo] ? <Regla filas={GRASA_ISSA[ent.sexo]} tope={TOPE_ISSA[ent.sexo]} medidas={medidas} sexo={ent.sexo} />
        : <ReferenciaGrasa sexo={ent?.sexo || null} grasa={ult ? ult.grasa_pct : null} fecha={ult ? ult.fecha : null} />}
      <Kilos medidas={medidas} />
      {cargando ? <CargandoModulo tono="dash" /> : <PesoGrasa medidas={medidas} pie={<BotonesCuerpo alMedir={alMedir} />} />}
    </>
  );
}

// ── Recordatorios del Dash ────────────────────────────────────────────────
// Una línea por recordatorio, dos a la vista y el resto con «Ver todos».
// Además de los que pone el coach, la app recuerda sola:
//   · leer «Sobre el programa», hasta que lo haya visto;
//   · registrar el peso y la composición del mes, hasta que haya una medida
//     este mes (o la marque como hecha);
//   · leer las cápsulas y ver los videos, mientras falte alguno.
// El círculo de la izquierda marca como hecho (los del coach y el del
// mes); tocar la línea lleva a donde se hace.
// Primero LO DE HOY (la rutina, lo que puso el coach para hoy, registrar la
// comida), con «N de M» como performance del día; lo demás (recordatorios
// del coach, cierre de ciclo, medida del mes, cápsulas y videos) se despliega
// con «Ver todo». Un recordatorio de leer no tapa el entreno de hoy.
// Cada pendiente en dos partes: cómo se llama («Lower Body», «Lectura») y el
// detalle en gris («Cuándo subir el peso»). Cerrada, la tarjeta dice los nombres
// seguidos; abierta, un renglón por cada uno.
function hoyPartes(it) {
  const t = String(it.texto || '').replace(/ · te l[oa]s? pidió tu coach$/, '');
  if (it.id === 'hoy-rutina') {
    // «Lower Body · Glúteo y femoral» → «Lower Body» y, en gris, lo demás.
    const [a, ...b] = String(it.nombre || '').split(/\s+·\s+/);
    return /\b(upper|lower|push|pull|legs?|full)\b/i.test(a) ? [a.trim(), b.join(', ') || 'Tu rutina de hoy'] : [t.replace(/^(Entrenar: |Entrenaste )/, ''), 'Tu rutina de hoy'];
  }
  if (it.id === 'hoy-comida') return ['Meta nutricional', it.meta ? `${mil(it.kcal)} de ${mil(it.meta)} kcal` : it.kcal ? `${mil(it.kcal)} kcal` : 'Anota lo que comes'];
  if (it.id === 'hoy-cierre') return ['Cierre de ciclo', t.replace(/^Fin de ciclo · t/, 'T')];
  if (it.id === 'hoy-medida') return ['Tu peso del mes', 'Peso y composición'];
  if (/^hoy-l-/.test(it.id)) return ['Lectura', t.replace(/^(Leer|Leíste) «|»$/g, '')];
  if (/^hoy-v-/.test(it.id)) return ['Video', t.replace(/^Grabar video: /, '')];
  if (/fotos/i.test(t)) return ['Tus fotos', /ciclo/.test(t) ? 'Fin de ciclo' : 'Fotos de progreso'];
  if (/peso/i.test(t) && /^(Registrar|Peso)/.test(t)) { const d = t.split(' · ')[1]; return ['Tu peso', d ? d[0].toUpperCase() + d.slice(1) : /grasa/.test(t) ? 'Y tu % de grasa' : 'Un toque y listo']; }
  const f = t.replace(/^Hiciste /, '').split(' · '), n = f[0].trim() || t;
  if (/despu[eé]s de (entrenar|la rutina)/i.test(n)) return ['Cardio', f.slice(1).join(', ') || 'Después de entrenar'];
  return [n, f.slice(1).join(', ')];
}
const mil = (n) => Math.round(Number(n) || 0).toLocaleString('es-CO');
// «Lower Body, meta nutricional, cardio y lectura»: hasta cuatro; de ahí en
// adelante, «y N más».
const TOPE_HOY = 4;
function nombresHoy(lista) {
  const f = [...new Set(lista.map(it => hoyPartes(it)[0]))].map((n, i) => (i && /^(Meta|Cardio|Lectura|Video|Tus? |Cierre|Caminata)/.test(n) ? n[0].toLowerCase() + n.slice(1) : n));
  if (f.length > TOPE_HOY) return `${f.slice(0, TOPE_HOY - 1).join(', ')} y ${f.length - TOPE_HOY + 1} más`;
  return f.length > 1 ? `${f.slice(0, -1).join(', ')} y ${f[f.length - 1]}` : f[0] || '';
}
function RecordatoriosLinea({ name, hoy, aprende, medidas, cierre = null, cargandoMedidas, coach, alMarcarCoach, alPrograma, alMedir, alAbrir,
  plan = null, coachHoy = [], pedidosCoach = [], lecturasCoach = [], pausas = [], kcalHoy = 0, metaKcal = null, alIr = null }) {
  const [todos, setTodos] = useState(false);
  // Al terminar una lectura en el centro, su pendiente se marca hecho al momento.
  const [, setVistas] = useState(0);
  useEffect(() => alVerAhora(() => setVistas(x => x + 1)), []);
  const [abierta, setAbierta] = useState(false);   // «y N más» de la tarjeta de hoy
  const hoyItems = [];
  const d = plan && Array.isArray(plan.dias) ? plan.dias.find(x => x.es_hoy || x.fecha === hoy) : null;
  // Sin la duración: ocupaba espacio. Se ve en Entreno › Hoy y al abrir la rutina.
  if (d && d.rutina) hoyItems.push({ id: 'hoy-rutina', nombre: d.rutina.nombre, texto: d.hecha ? `Entrenaste ${nombreCorto(d.rutina.nombre)}` : `Entrenar: ${nombreCorto(d.rutina.nombre)}`, hecho: !!d.hecha, ir: alIr ? () => alIr('entreno', 'hoy') : null, Icono: Barbell, color: AZUL });
  // Los opcionales no son un pendiente del día (se ven en Entreno › Hoy).
  (d?.complementarias || []).filter(c => !c.opcional || c.hecha).forEach(c => hoyItems.push({ id: `hoy-b-${c.id}`, texto: c.hecha ? `Hiciste ${c.nombre}` : c.nombre, hecho: !!c.hecha, ir: alIr ? () => alIr('entreno', 'hoy') : null, Icono: Stack, color: AZUL }));
  // El video que pidió el coach: en Hoy si ese ejercicio toca hoy; si no, en
  // «Ver todo». Se va solo cuando el coach lo marca como llegado.
  const videos = plan && Array.isArray(plan.videos) ? plan.videos : [];
  videos.filter(v => v.hoy).forEach(v => hoyItems.push({ id: `hoy-v-${v.id}`, texto: `Grabar video: ${v.nombre}`, hecho: false, ir: alIr ? () => alIr('entreno', 'hoy') : null, Icono: VideoCamera, color: '#C9672B' }));
  // Lo atrasado (de días pasados, sin hacer) dice desde cuándo.
  const fechaDesde = (ev) => ev.desde || (ev.atrasado ? ev.fecha : null);
  const desdeDe = (ev) => (fechaDesde(ev) && !ev.hecho ? ` · desde el ${new Date(fechaDesde(ev) + 'T12:00:00').toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric' }).replace('.', '')}` : '');
  // Fin de ciclo sin fotos: la fila de fotos lo dice («Fin de ciclo · tus fotos»).
  const finFotos = !!(cierre && !cierre.composicion && !cierre.fotos);
  const esMedida = (t) => t === 'peso' || t === 'medidas' || t === 'medicion';
  // Primero lo que se hace (caminata, cardio); después lo que se registra (fotos).
  coachHoy.filter(ev => !esMedida(ev.tipo)).sort((x, y) => (x.tipo === 'actividad' ? 0 : 1) - (y.tipo === 'actividad' ? 0 : 1)).forEach(ev => {
    const texto = ev.tipo === 'actividad' ? `${ev.titulo}${ev.duracion_min ? ` · ${ev.duracion_min} min` : ''}` : ev.hecho ? 'Fotos registradas' : finFotos && ev.tipo === 'fotos' ? 'Fin de ciclo · tus fotos' : 'Registrar tus fotos';
    hoyItems.push({ id: `hoy-e-${ev.id}`, texto: texto + desdeDe(ev), hecho: !!ev.hecho, ir: alIr ? () => alIr('entreno', 'hoy') : null, Icono: (p) => <IconoEvento tipo={ev.tipo} {...p} />, color: ev.tipo === 'actividad' ? AZUL : '#8E5BD8' });
  });
  // Pesarse y medirse (% de grasa) es UN solo registro: un renglón, como en
  // Entreno › Hoy. Lo pendiente (de hoy o atrasado) va junto; lo hecho, aparte.
  const medEvs = coachHoy.filter(ev => esMedida(ev.tipo));
  const medPend = medEvs.filter(ev => !ev.hecho);
  if (medPend.length) {
    const viejo = medPend.filter(ev => fechaDesde(ev)).sort((x, y) => String(fechaDesde(x)).localeCompare(String(fechaDesde(y))))[0];
    hoyItems.push({ id: `hoy-e-${medPend[0].id}`, texto: (medPend.some(ev => ev.tipo !== 'peso') ? 'Registrar peso y % de grasa' : 'Registrar tu peso') + (viejo ? desdeDe(viejo) : ''),
      hecho: false, ir: alIr ? () => alIr('entreno', 'hoy') : null, Icono: (p) => <IconoEvento tipo="peso" {...p} />, color: '#8E5BD8' });
  } else if (medEvs.length) {
    hoyItems.push({ id: `hoy-e-${medEvs[0].id}`, texto: medEvs.some(ev => ev.tipo !== 'peso') ? 'Peso y % de grasa registrados' : 'Peso registrado',
      hecho: true, ir: null, Icono: (p) => <IconoEvento tipo="peso" {...p} />, color: '#8E5BD8' });
  }
  // Lo que el coach le pidió desde el CRM (fotos, peso, medidas): en Hoy hasta
  // que lo haga. Si ya está en su calendario como pendiente, no se repite.
  const TIPO_EV = { fotos: ['fotos'], peso: ['peso'], medidas: ['medidas', 'medicion'] };
  const yaEnHoy = (t) => coachHoy.some(ev => !ev.hecho && TIPO_EV[t].includes(ev.tipo));
  // Peso y medición pedidos: un solo renglón (y ninguno si ya hay uno pendiente del calendario).
  const pedidoMedida = pedidosCoach.filter(pc => pc.tipo === 'peso' || pc.tipo === 'medidas');
  const pedidosUnidos = [
    ...pedidosCoach.filter(pc => pc.tipo === 'fotos'),
    ...(pedidoMedida.length && !medPend.length ? [{ ...pedidoMedida[0], tipo: pedidoMedida.some(pc => pc.tipo === 'medidas') ? 'medidas' : 'peso' }] : []),
  ];
  pedidosUnidos.filter(pc => TIPO_EV[pc.tipo] && !yaEnHoy(pc.tipo)).forEach(pc => {
    const texto = pc.tipo === 'fotos' ? 'Registrar tus fotos · te las pidió tu coach' : pc.tipo === 'peso' ? 'Registrar tu peso · te lo pidió tu coach' : 'Registrar peso y % de grasa · te lo pidió tu coach';
    // Las fotos, en Fotos de progreso; peso y medidas, en su hoja.
    const ir = pc.tipo === 'fotos' ? () => { try { window.dispatchEvent(new CustomEvent('mt:irFotos')); } catch (e) { /* nada */ } } : alMedir;
    hoyItems.push({ id: `hoy-p-${pc.id}`, texto, hecho: false, ir, Icono: (p) => <IconoEvento tipo={pc.tipo === 'medidas' ? 'medicion' : pc.tipo} {...p} />, color: '#8E5BD8' });
  });
  // La meta de comida va siempre, entrene o no, y queda hecha cuando llega a
  // su meta (con un 10 % de aire), no con la primera cosa que anota.
  const comida = Number(kcalHoy) > 0 && (!enPrueba() || !metaKcal || Number(kcalHoy) >= metaKcal * 0.9);
  hoyItems.push({ id: 'hoy-comida', kcal: Number(kcalHoy) || 0, meta: metaKcal, texto: Number(kcalHoy) > 0 ? `Comida registrada · ${Math.round(kcalHoy).toLocaleString('es-CO')} kcal` : 'Registrar lo que comiste', hecho: comida, ir: alIr ? () => alIr('comida', 'chat') : null, Icono: ForkKnife, color: '#46965A' });
  const ym = hoy.slice(0, 7);
  const bloque = (k) => (aprende && aprende.bloques ? aprende.bloques.find(b => b.k === k) : null);
  // Lo que el coach le pidió leer (Toques › Cápsulas): en Hoy hasta que lo
  // lea. Al terminarlo aquí mismo queda hecho; si ya lo había leído antes, no sale.
  const capB = bloque('capsula'), guiaB = bloque('guia');
  // Lo pedido puede ser una cápsula («ent-04-…») o un capítulo de la guía («guia:<id>»).
  const esGuia = (id) => String(id).indexOf('guia:') === 0;
  const idSin = (id) => (esGuia(id) ? String(id).slice(5) : id);
  const bloqueDe = (id) => (esGuia(id) ? guiaB : capB);
  const leidaAntes = (id) => { const b = bloqueDe(id); return !!(b && b.piezas.some(p => p.id === idSin(id) && p.vista)); };
  const leidaAhora = (id) => (esGuia(id) ? (marcadaLocal(name, 'guia', idSin(id)) || vistaAhora(idSin(id))) : (marcadaLocal(name, 'capsula', `cap:${id}`) || vistaAhora(`cap:${id}`)));
  const lecturasPend = [];
  lecturasCoach.forEach(lc => {
    if (aprende === undefined || leidaAntes(lc.capsula)) return;
    const b = bloqueDe(lc.capsula), pieza = b && b.piezas.find(p => p.id === idSin(lc.capsula));
    const t = (pieza && pieza.title) || lc.titulo || (esGuia(lc.capsula) ? 'el capítulo de la guía' : 'la cápsula');
    const hecho = leidaAhora(lc.capsula);
    const ir = alAbrir ? () => alAbrir(esGuia(lc.capsula) ? lc.capsula : `cap:${lc.capsula}`) : (alIr ? () => alIr('aprende', 'lecturas') : null);
    hoyItems.push({ id: `hoy-l-${lc.id}`, texto: hecho ? `Leíste «${t}»` : `Leer «${t}» · te lo pidió tu coach`, hecho, ir: hecho ? null : ir, Icono: BookOpenText, color: '#C95F17' });
    if (!hecho) lecturasPend.push({ id: `lec:${lc.capsula}`, capsula: lc.capsula, texto: `Tu coach te pidió leer «${t}»`, ir });
  });
  const items = [];
  // Sobre el programa (para quien empieza).
  const hub = bloque('hub');
  const programaVisto = (hub && hub.piezas.some(p => p.id === 'programa' && p.vista)) || marcadaLocal(name, 'hub', 'programa');
  if (aprende !== undefined && !programaVisto) items.push({ id: 'programa', texto: 'Lee «Acerca del programa»: cómo funciona tu proceso', ir: alPrograma, Icono: BookOpenText, color: '#C95F17' });
  // Fin de ciclo y la medición del mes: van en HOY (antes quedaban en «Ver
  // todo» y la del mes se podía tachar sin hacerla). Se quedan hasta que
  // registre su medición; no se pueden descartar con el circulito.
  const cierrePendiente = !!(cierre && !cierre.composicion);
  const medidaPedida = hoyItems.some(i => !i.hecho && /^hoy-(p|e)-/.test(i.id) && /medición|peso|grasa/i.test(i.texto));
  // El cierre de ciclo ya pide la composición: no se repite con otro renglón de peso o medición.
  if (cierrePendiente) for (let k = hoyItems.length - 1; k >= 0; k--) { const it = hoyItems[k]; if (!it.hecho && /^hoy-(p|e)-/.test(it.id) && /peso|medición|grasa/i.test(it.texto)) hoyItems.splice(k, 1); }
  const filaFotos = hoyItems.some(i => /fotos/i.test(i.texto));
  // Junto a la de fotos (las dos del fin de ciclo, seguidas).
  if (cierrePendiente) {
    const filaCierre = { id: 'hoy-cierre', texto: `Fin de ciclo · tu composición${cierre.fotos || filaFotos ? '' : ' y tus fotos'}`, hecho: false, ir: alMedir, Icono: Heartbeat, color: AMBAR };
    const k = hoyItems.findIndex(i => !i.hecho && /^Fin de ciclo · tus fotos/.test(i.texto));
    if (k >= 0) hoyItems.splice(k, 0, filaCierre); else hoyItems.push(filaCierre);
  }
  const medidaMes = (medidas || []).some(m => String(m.fecha || '').slice(0, 7) === ym);
  if (!cierrePendiente && !medidaPedida && !cargandoMedidas && medidas && !medidaMes) hoyItems.push({ id: 'hoy-medida', texto: 'Registra tu peso y composición de este mes', hecho: false, ir: alMedir, Icono: Heartbeat, color: AMBAR });
  // La comida, justo después de la rutina.
  if (enPrueba()) { const c = hoyItems.findIndex(i => i.id === 'hoy-comida'), [x] = hoyItems.splice(c, 1); hoyItems.splice(hoyItems[0] && hoyItems[0].id === 'hoy-rutina' ? 1 : 0, 0, x); }
  const hoyHechos = hoyItems.filter(i => i.hecho).length;
  // La encuesta de la app, si dijo «Ahora no»: aquí, sin insistir, hasta que la responda.
  if (encuestaEnVerTodo()) items.push({ id: 'encuesta', texto: 'Cuéntame cómo te va con la app · 1 minuto', ir: abrirEncuesta, Icono: ChatCircle, color: '#2F6CC4' });
  // Los del coach, pendientes.
  coach.filter(r => !r.done_at).forEach(r => items.push({ id: 'c-' + r.id, texto: r.text, marcar: alMarcarCoach ? () => alMarcarCoach(r.id) : null, Icono: Bell, color: '#E0A21A', coach: true }));
  videos.filter(v => !v.hoy).forEach(v => items.push({ id: `v-${v.id}`, texto: `Video pedido: ${v.nombre}`, ir: alIr ? () => alIr('entreno', 'hoy') : null, Icono: VideoCamera, color: '#C9672B', coach: true }));
  // Cápsulas y videos que faltan: el siguiente de cada uno.
  const cap = bloque('capsula'), pod = bloque('podcast');
  const sigCap = cap && cap.piezas.find(p => !p.vista && !lecturasPend.some(l => l.capsula === p.id));
  const sigPod = pod && pod.piezas.find(p => !p.vista);
  // Una sola línea para lo de aprender. Dice QUÉ toca (el título) y al
  // tocarla abre esa pieza en Aprendizaje, no una pantalla intermedia.
  if (sigCap || sigPod) {
    const texto = sigCap ? `Aprendizaje: lee «${sigCap.title}»` : `Aprendizaje: mira «${sigPod.title}»`;
    const destino = sigCap ? `cap:${sigCap.id}` : `pod:${sigPod.id}`;
    const ir = alAbrir ? () => alAbrir(destino) : (alIr ? () => alIr('aprende', sigCap ? 'lecturas' : 'videos') : null);
    items.push({ id: 'aprende', rid: `aprende:${sigCap ? sigCap.id : ''}:${sigPod ? sigPod.id : ''}`, texto, ir, Icono: BookOpenText, color: '#C95F17' });
  }
  // Para el coach: cada toque se le cuenta (ver recordatoriosReporte.js).
  const conToque = (it, tipo) => {
    const rid = it.rid || it.id;
    const avisar = (f) => (f ? () => { reportarToque(hoy, rid, tipo); f(); } : null);
    return { ...it, rid, tipoRep: tipo, ir: avisar(it.ir), marcar: avisar(it.marcar) };
  };
  for (let k = 0; k < hoyItems.length; k++) hoyItems[k] = conToque(hoyItems[k], 'hoy');
  for (let k = 0; k < items.length; k++) items[k] = conToque(items[k], items[k].coach ? 'coach' : 'app');
  // Lo que no es de hoy vive en la campanita («Avisos de tu coach»): se le
  // publica aquí, menos las notas escritas del coach (esas ya las tiene ella).
  // Pausa del plan que su coach aprobó: el mensaje va en la campanita.
  const MESES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fCorta = (f) => `${Number(f.slice(8, 10))} ${MESES_C[Number(f.slice(5, 7)) - 1]}`;
  const avisosPausa = (pausas || []).map(pz => ({
    id: `pausa:${pz.id}`, Icono: PauseCircle, color: '#3C7BD6',
    texto: `Pausamos tu plan ${pz.dias} días (${fCorta(pz.desde)} al ${fCorta(pz.hasta)})`,
    sub: pz.restantes ? `Cuando retomes, te quedan ${pz.restantes} días de tu ciclo. Buen viaje.` : 'Tu ciclo no corre esos días. Buen viaje.',
    ir: alIr ? () => alIr('entreno', 'calendario') : null,
  }));
  const avisos = [
    ...avisosPausa,
    ...lecturasPend.map(l => ({ id: l.id, texto: l.texto, sub: 'Se marca sola al terminar de leerla', Icono: BookOpenText, color: '#C95F17', ir: l.ir })),
    ...items.filter(i => !/^c-/.test(i.id)).map(i => ({
      id: i.rid, texto: i.texto, Icono: i.Icono, color: i.color, ir: i.ir, enDash: i.id === 'aprende',
    })),
  ];
  const firmaAvisos = avisos.map(x => `${x.id}|${x.texto}`).join('¦');
  useEffect(() => { publicarAvisos('dash', avisos); /* eslint-disable-next-line */ }, [firmaAvisos]);
  // Pendientes primero; lo hecho, al final y en gris con su chulo.
  const deHoy = [...hoyItems.filter(i => !i.hecho), ...hoyItems.filter(i => i.hecho)];
  const visibles = todos ? [...deHoy, ...items] : deHoy;
  const todoHecho = hoyItems.length > 0 && hoyHechos === hoyItems.length;
  const fila = (it, i, hecho = false) => (
    <div key={it.id} data-recordatorio={it.id} data-hecho={hecho ? '1' : undefined} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 36, borderTop: i ? '1px solid #F0EDE6' : 0, opacity: hecho ? 0.6 : 1 }}>
      {hecho ? (
        <span aria-hidden="true" style={{ width: 22, height: 22, flex: 'none', borderRadius: 99, background: TEXT, color: '#F2C94C', display: 'grid', placeItems: 'center' }}><CheckCircle size={14} weight="bold" /></span>
      ) : it.marcar ? (
        <button onClick={it.marcar} aria-label="Marcar como hecho" data-marcar style={{ width: 22, height: 22, flex: 'none', borderRadius: 99, border: `2px solid ${it.color}`, background: 'transparent', cursor: 'pointer', padding: 0 }} />
      ) : (
        // Ícono de línea, sin círculo de fondo: con círculo parecía un botón.
        <span aria-hidden="true" data-icono-hoy style={{ width: 22, height: 22, flex: 'none', color: it.color, display: 'grid', placeItems: 'center' }}><it.Icono size={19} weight="regular" /></span>
      )}
      <button onClick={it.ir || it.marcar || undefined} style={{ flex: 1, minWidth: 0, minHeight: 44, display: 'flex', alignItems: 'center', gap: 6, border: 0, background: 'none', padding: '6px 4px 6px 0', fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
        {/* Peso normal (no negrita en cada renglón) y hasta dos líneas: el
            texto completo, sin «…» a la mitad. */}
        <span style={{ flex: 1, minWidth: 0, fontSize: 14.5, fontWeight: 500, color: TEXT, lineHeight: 1.3, letterSpacing: '-0.005em', display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden', textDecoration: hecho ? 'line-through' : 'none' }}>{it.texto}</span>
        {it.ir && !hecho && <CaretRight size={16} color={TEXT_LIGHT} style={{ flex: 'none' }} />}
      </button>
    </div>
  );
  // Vista en prueba: lo primero que falta hoy es la protagonista (grande y
  // con su botón); lo demás de hoy, en chips chicos debajo.
  const pendHoy = hoyItems.filter(i => !i.hecho);
  // Qué le sale y qué de eso está en pantalla (lo demás queda en «Ver todo»):
  // se le cuenta al coach cuando cambia, con un respiro mientras carga.
  const TOPE = pendHoy.length > TOPE_HOY ? TOPE_HOY - 1 : TOPE_HOY;   // los que la tarjeta cerrada dice con su nombre
  const enPantalla = new Set((enPrueba() ? (abierta ? deHoy : pendHoy.slice(0, TOPE)) : visibles).map(i => i.id));
  const reporte = [
    ...hoyItems.map(i => ({ id: i.rid, texto: i.texto, hecho: !!i.hecho, visible: enPantalla.has(i.id), tipo: 'hoy' })),
    ...items.map(i => ({ id: i.rid, texto: i.texto, hecho: false, visible: enPantalla.has(i.id), tipo: i.tipoRep })),
  ];
  const firmaReporte = JSON.stringify(reporte);
  useEffect(() => {
    const t = setTimeout(() => reportarRecordatorios(hoy, JSON.parse(firmaReporte)), 2000);
    return () => clearTimeout(t);
  }, [firmaReporte, hoy]);
  if (enPrueba() && hoyItems.length) {
    const sombra = '0 2px 4px rgba(20,20,30,.04), 0 14px 32px rgba(20,30,60,.08)';
    // Aún no llega qué toca entrenar: no se dice «todo listo» antes de tiempo.
    if (!pendHoy.length && cargandoMedidas) return <section data-recordatorios-dash aria-busy="true" style={{ marginTop: 12, height: 88, background: '#FFFFFF', borderRadius: 28, boxShadow: sombra }} />;
    // Una sola tarjeta: el sol y «Hoy», lo del día con su nombre, y la flecha
    // hacia abajo que la abre. Todo hecho: el sol cambia por el chulo.
    const listo = !pendHoy.length;
    const Flecha = abierta ? CaretUp : CaretDown;
    return (
      <section data-recordatorios-dash data-prota-dash data-hoy-listo={listo ? '1' : undefined} data-hoy-hechos={`${hoyHechos}/${hoyItems.length}`} style={{ marginTop: 12, background: '#FFFFFF', borderRadius: 28, padding: abierta ? '10px 16px 4px' : '10px 16px', boxShadow: sombra }}>
        <button data-hoy-mas aria-expanded={abierta} onClick={() => setAbierta(a => !a)} style={{ width: '100%', minHeight: 54, display: 'flex', alignItems: 'center', gap: 13, border: 0, background: 'none', padding: '4px 0', fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
          <span aria-hidden="true" data-icono-hoy style={{ width: 46, height: 46, flex: 'none', borderRadius: 99, background: listo ? '#E3F0E5' : '#FBEFC9', color: listo ? '#3B8350' : '#D79A10', display: 'grid', placeItems: 'center' }}>{listo ? <CheckCircle size={28} weight="fill" /> : <Sun size={27} weight="fill" />}</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <b style={{ display: 'block', fontSize: 18, fontWeight: 800, letterSpacing: '-0.015em', lineHeight: 1.2, color: TEXT }}>{listo ? 'Hoy, todo listo' : 'Hoy'}</b>
            {listo || abierta
              ? <span style={{ display: 'block', fontSize: 15, fontWeight: 500, lineHeight: 1.32, color: TEXT_MUTED, marginTop: 1 }}>{listo ? (hoyItems.length > 1 ? `Hiciste las ${hoyItems.length} de hoy` : 'Hiciste lo de hoy') : `Llevas ${hoyHechos} de ${hoyItems.length}`}</span>
              : <span data-hoy-nombres style={{ display: 'block', fontSize: 15.5, fontWeight: 700, lineHeight: 1.32, color: TEXT, marginTop: 1 }}>{nombresHoy(pendHoy)}</span>}
          </span>
          <span aria-hidden="true" style={{ width: 34, height: 34, flex: 'none', borderRadius: 99, background: '#F1F2F4', color: TEXT, display: 'grid', placeItems: 'center' }}><Flecha size={15} weight="bold" /></span>
        </button>
        {abierta && (
          <div data-hoy-renglones style={{ marginTop: 6 }}>
            {hoyItems.map(it => {
              const [n, d] = hoyPartes(it), va = it.id === 'hoy-comida' && it.meta ? Math.min(1, it.kcal / it.meta) : 0;
              return (
                <button key={it.id} data-recordatorio={it.id} data-hecho={it.hecho ? '1' : undefined} onClick={it.ir || (it.hecho ? undefined : it.marcar) || undefined} style={{ width: '100%', minHeight: 58, display: 'flex', alignItems: 'center', gap: 13, border: 0, borderTop: '1px solid #F0EDE6', background: 'none', padding: '6px 0', fontFamily: 'inherit', textAlign: 'left', cursor: it.ir || it.marcar ? 'pointer' : 'default' }}>
                  <span aria-hidden="true" style={{ width: 46, flex: 'none', display: 'grid', placeItems: 'center' }}>
                    {it.hecho ? <span style={{ width: 28, height: 28, borderRadius: 99, background: it.id === 'hoy-comida' ? '#46965A' : '#F2C94C', color: it.id === 'hoy-comida' ? '#FFFFFF' : TEXT, display: 'grid', placeItems: 'center' }}><Check size={14} weight="bold" /></span>
                      : va > 0 ? <svg width="28" height="28" viewBox="0 0 28 28" style={{ transform: 'rotate(-90deg)' }}><circle cx="14" cy="14" r="11.5" fill="none" stroke="#E6E3DA" strokeWidth="4" /><circle cx="14" cy="14" r="11.5" fill="none" stroke="#46965A" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${72.26 * va} 80`} /></svg>
                        : <span style={{ width: 28, height: 28, borderRadius: 99, boxShadow: 'inset 0 0 0 2px #CFCBC0' }} />}
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ display: 'block', fontSize: 16, fontWeight: 750, lineHeight: 1.25, color: TEXT }}>{n}</b>
                    {(it.hecho && it.id !== 'hoy-comida' ? 'Hecho' : d) && <span style={{ display: 'block', fontSize: 14, fontWeight: 500, lineHeight: 1.3, color: TEXT_MUTED, marginTop: 1 }}>{it.hecho && it.id !== 'hoy-comida' ? 'Hecho' : d}</span>}
                  </span>
                  {it.ir && <CaretRight size={16} color={TEXT_LIGHT} style={{ width: 34, flex: 'none' }} />}
                </button>
              );
            })}
          </div>
        )}
      </section>
    );
  }
  return (
    <section data-recordatorios-dash data-hoy-hechos={`${hoyHechos}/${hoyItems.length}`} style={{ marginTop: 10, background: '#FFFFFF', borderRadius: 20, boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)', padding: '7px 6px 3px 14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 8px 0 0', minHeight: 20 }}>
        <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.06em', color: TEXT_MUTED }}>
          HOY{hoyItems.length ? <span style={{ color: todoHecho ? '#2A6A3A' : TEXT }}> · {todoHecho ? 'todo listo ✓' : `${hoyHechos} de ${hoyItems.length}`}</span> : null}
        </span>
        {items.length > 0 && (
          <button data-ver-recordatorios onClick={() => setTodos(t => !t)} style={{ border: 0, background: 'none', padding: '12px 8px', margin: '-12px -4px', fontFamily: 'inherit', fontSize: 12.5, fontWeight: 700, color: TEXT, cursor: 'pointer' }}>
            {todos ? 'Ver menos' : `Ver todo (${items.length})`}
          </button>
        )}
      </div>
      {visibles.map((it, i) => fila(it, i, !!it.hecho))}
    </section>
  );
}

// ¿Cómo se calcula el aro de la cabecera? Lo abre el aro mismo: el % de la
// semana completada y sus dos partes, con lo que se quedó atrás.
function ExplicacionSemana({ semana, history, goals, hoy, alCerrar }) {
  const partes = partesSemana(semana, history, goals, hoy);
  const pct = (f) => (f == null ? '—' : `${Math.round(f * 100)}%`);
  const con = partes.map(p => p.frac).filter(x => x != null);
  const total = con.length ? con.reduce((a, x) => a + x, 0) / con.length : null;
  const atras = partes.reduce((a, p) => a + (p.pendientes || 0), 0);
  return (
    <ExplicacionAro titulo="Tu semana" grande={pct(total)} alCerrar={alCerrar}
      que={`de la semana completada · ${atras ? `${atras} cosa${atras === 1 ? '' : 's'} sin hacer` : 'vas al día'}`}
      partes={partes.map(p => ({ nombre: p.nombre, valor: pct(p.frac), detalle: p.detalle, atras: p.atras }))}
      nota="El aro se llena con la semana (rutinas hechas y días de comida registrados). «Al día» es que nada de lo que ya tocaba se quedó sin hacer. El aprendizaje no entra: es de todo el programa y lo ves abajo, en su tarjeta." />
  );
}

// Solo el coach: la app con un cliente inventado, en sus dos momentos.
function ElegirMuestra({ alCerrar }) {
  const fila = { width: '100%', display: 'flex', alignItems: 'center', gap: 14, minHeight: 72, padding: '12px 16px', marginTop: 10, border: 0, borderRadius: 20, background: '#F3F1EB', color: '#1F1F1F', fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' };
  return (
    <div data-elegir-muestra role="dialog" aria-modal="true" aria-label="Qué cliente quieres mostrar" onClick={(e) => { if (e.target === e.currentTarget) alCerrar(); }}
      style={{ position: 'fixed', inset: 0, zIndex: 8900, background: 'rgba(24,24,26,.42)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: 480, background: '#fff', borderRadius: '32px 32px 0 0', padding: '18px 20px calc(20px + env(safe-area-inset-bottom, 0px))' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <h2 style={{ flex: 1, margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: '-0.025em' }}>¿Qué cliente muestras?</h2>
          <button aria-label="Cerrar" onClick={alCerrar} style={{ width: 44, height: 44, border: 0, borderRadius: 99, background: '#F3F1EB', fontSize: 20, color: '#1F1F1F', cursor: 'pointer' }}>×</button>
        </div>
        {[[true, 'Cliente nuevo', 'Empieza hoy, con sus primeros pasos'], [false, 'Cliente de más de 30 días', '16 semanas, con su avance y sus gráficas']].map(([n, t, d]) => (
          <button key={t} data-muestra={n ? 'nuevo' : 'viejo'} onClick={() => abrirMuestra(n)} style={fila}>
            <span style={{ flex: 1, minWidth: 0 }}><b style={{ display: 'block', fontSize: 18, fontWeight: 700 }}>{t}</b><span style={{ fontSize: 15, color: '#5F5F64' }}>{d}</span></span>
            <CaretRight size={17} weight="bold" color="#8A857A" />
          </button>))}
      </div>
    </div>
  );
}
