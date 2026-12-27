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
import { ArrowsLeftRight, PauseCircle, SignOut, Briefcase, Presentation, Bell, CaretDown, Barbell, Stack, ForkKnife, Mountains, WhatsappLogo, ChatCircle, CaretRight, CaretLeft, CalendarBlank, Heartbeat, CalendarCheck, Sparkle, CheckCircle, BookOpenText, UsersThree, GearSix, Gauge, VideoCamera, CaretUp } from '@phosphor-icons/react';
import Comunidad, { leerComunidad, firmaComunidad } from './Comunidad.jsx';
import RespuestaCoach from './RespuestaCoach.jsx';
import { publicarAvisos, useAvisosCoach } from './avisosCoach.js';
import Configuracion from './Configuracion.jsx';
import { leerAprendizaje, marcadaLocal, recomendarAprendizaje, vistaAhora, alVerAhora } from './aprendizaje.js';
import { api, hoyLocal, sumarDias, aFecha, nombreCorto, useAlVolverRed, guardadoDeEstaSemana } from './entrenoDatos.js';
import { aroSemana, partesSemana, progresoEntreno } from './aros.js';
import ExplicacionAro from './ExplicacionAro.jsx';
import AvisoInstalar from './InstalarApp.jsx';
import { precargar as planDe } from './Entrenamiento.jsx';
import { Hoja, CargandoModulo } from './entrenoUI.jsx';
import { IconoEvento } from './iconosEntreno.jsx';
import { HojaMedida } from './EntrenoMedidas.jsx';
import { encuestaEnVerTodo, abrirEncuesta } from './encuestaLuego.js';
import { WHATSAPP_COACH, nombresEj } from './v2.js';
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
import { mejorAvance, fraseAvance, GraficaAvance, GraficaMedida, diasDeMeta, fraseMeta, GraficaMeta } from './DashGraficas.jsx';
import TarjetaSemana from './TarjetaSemana.jsx';
import { TarjetaCiclo } from './MiCiclo.jsx';
import { enPrueba, lote25, DESVANECIDO_BORDE, verComposicion } from './vistaApp.js';
import { etiquetaDia } from './vozCoach.js';
import { resumenVistoEnServidor, marcarResumenEnServidor } from './resumenMes.js';
import { cierreDelCiclo, balanceDe, vistoLocal, marcarLocal, fechaCortaC, num as numC, conSigno } from './cierreCiclo.js';
import { PantallaCierre, PantallaBalance } from './CierreBalance.jsx';
import { enVerComo, abrirMuestra, enMuestra, muestraNueva, salirDeMuestra } from './verComo.js';
import { usoSeccion } from './usoApp.js';
import { reportarRecordatorios, reportarToque } from './recordatoriosReporte.js';
import { useAncho, Tarjeta as TarjetaBase, Leyenda, Globo, Columnas, niceTope, REJILLA, AnilloMarca, rielDe } from './GraficasV2.jsx';
import { RADIO, SOMBRA, C_FAT_TEXTO, C_PROTEIN_TEXTO,
  TEXT, TEXT_MUTED, TEXT_LIGHT,
  FONT_DISPLAY, C_PROTEIN, C_CARBS, C_FAT, SECCION, DASH_AZUL,
} from './theme.js';

const AZUL = SECCION.entreno.base;       // el entrenamiento, en todo el Dash
// Los títulos de las tarjetas del Dash, en el azul del Dash: resaltan
// «Entrenamiento», «Alimentación»… y ordenan la lectura.
// Los títulos en grafito: el azul queda solo para lo que se toca.
const Tarjeta = (props) => <TarjetaBase {...props} />;
const VERDE = SECCION.comida.base;       // la alimentación
const AMBAR = '#EE8434';                  // el cuerpo (peso): naranja de marca, como en las gráficas
const GRASA = C_FAT;                      // el % de grasa: el mismo tono de las grasas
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
const DIA_LETRA = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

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
// (sin mayúsculas ni tildes). Cada lista trae los 3 primeros.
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
  const top = (fn, min = 0) => lista.filter(x => fn(x) > min).sort((a, b) => fn(b) - fn(a)).slice(0, 3);
  return {
    dias, porciones, alimentos: lista.length,
    repetido: top(x => x.veces, 1), calorico: top(x => x.maxKcal),
    proteina: top(x => x.p, 1), carbos: top(x => x.c, 1), grasa: top(x => x.g, 1),
    azucar: top(x => x.sugar, 0.5), omega3: top(x => x.omega3, 0.05), fibra: top(x => x.fiber, 0.5),
  };
}

// ── Piezas ────────────────────────────────────────────────────────────────
// Cifra compacta: la etiqueta con el número al lado, y el cambio debajo.
// Un dato del cuerpo en su columna: el nombre arriba, la cifra grande debajo y
// el cambio al pie, todo alineado a la izquierda. Antes nombre y cifra iban en
// la misma línea, en los extremos: la cifra del peso quedaba pegada al nombre
// «% grasa» de al lado y no se sabía cuál era cuál. La segunda columna lleva
// una línea fina a su izquierda.
function Dato({ etiqueta, valor, unidad, pie, color, segundo = false }) {
  return (
    <div data-dato style={{ flex: 1, minWidth: 0, ...(segundo ? { borderLeft: '1px solid #EFECE4', paddingLeft: 16 } : { paddingRight: 16 }) }}>
      <div style={{ fontSize: 13, fontWeight: 650, color: TEXT_MUTED, display: 'flex', alignItems: 'center', gap: 6, lineHeight: 1.2 }}>
        {color && <span style={{ width: 8, height: 8, borderRadius: 99, background: color, flex: 'none' }} />}{etiqueta}
      </div>
      <div style={{ marginTop: 4, display: 'flex', alignItems: 'baseline', gap: 3 }}>
        <span style={{ fontSize: 26, fontWeight: 800, color: TEXT, lineHeight: 1.05, letterSpacing: '-0.03em' }}>{valor}</span>
        {unidad && <span style={{ fontSize: 14, fontWeight: 650, color: TEXT_MUTED }}>{unidad}</span>}
      </div>
      {pie && <div style={{ fontSize: 12.5, color: TEXT_LIGHT, marginTop: 4, lineHeight: 1.25 }}>{pie}</div>}
    </div>
  );
}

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
        <span style={{ color: TEXT_MUTED, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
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
      <span style={{ fontSize: 15, fontWeight: 750, color: TEXT, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{valor}</span>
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
              style={{ paintOrder: 'stroke', stroke: '#fff', strokeWidth: 3, fontVariantNumeric: 'tabular-nums' }} data-valor-linea>{curso.texto}</text>
          : <text key={`t${i}`} x={x(i)} y={abajo(i) ? y(p.v) + 16 : y(p.v) - 8} textAnchor={i === 0 && puntos.length > 1 ? 'start' : i === ult && puntos.length > 1 ? 'end' : 'middle'}
            fontSize={i === ult ? 11.5 : 10.5} fontWeight={i === ult ? 800 : 650} fill={i === ult ? TEXT : TEXT_MUTED}
            style={{ paintOrder: 'stroke', stroke: '#fff', strokeWidth: 3, fontVariantNumeric: 'tabular-nums' }} data-valor-linea>{texto(p)}</text>
        ))}
      </svg>}
      {textoValor && sel != null && <Globo x={x(sel)} ancho={ancho} texto={textoValor(puntos[sel])} />}
      {extremos && puntos.length >= 2 && enDos && (
        <div data-extremos style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginTop: 6, fontSize: 12.5, lineHeight: 1.25, color: TEXT_MUTED, fontVariantNumeric: 'tabular-nums' }}>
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
        <div data-extremos style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12.5, color: TEXT_MUTED, fontVariantNumeric: 'tabular-nums' }}>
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
const CSS_DASH_COMPACTO = `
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
  const [vista, setVista] = useState('inicio');
  const [elegirMuestra, setElegirMuestra] = useState(false);   // solo el coach: qué cliente enseñar
  // Visual nueva: el Dash queda montado por detrás al ir a otra sección.
  // Al volver a él desde la barra (reinicio cambia) se abre en su inicio,
  // como siempre, pero sin armarse de cero ni volver a pedir los datos.
  useEffect(() => { if (reinicio) setVista('inicio'); }, [reinicio]);
  // Para el coach (Enganche en el CRM): si abrió la Comunidad ese día.
  useEffect(() => { if (vista === 'comunidad') usoSeccion('comunidad'); }, [vista]);
  // Desde «Más» (vista compacta) se puede pedir abrir directo Configuración o
  // la Comunidad. Va DESPUÉS del de arriba: si llegan juntos, gana este.
  useEffect(() => { if (abrir && abrir.v) setVista(abrir.v); }, [abrir && abrir.n]);   // eslint-disable-line react-hooks/exhaustive-deps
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

  if (vista === 'entreno') return <Marco ref={raizRef}><Volver alVolver={() => setVista('inicio')} />
    <DetalleEntreno ent={ent} falloEnt={falloEnt} cargar={cargar} /></Marco>;
  if (vista === 'comida') return <Marco ref={raizRef}><Volver alVolver={() => setVista('inicio')} />
    <DetalleComida comida={comida} destacados={destacados} alCalendario={acciones.calendarioComida} /></Marco>;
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
  const avance = enPrueba() ? mejorAvance(ent?.pesos) : null;
  const metaSemana = enPrueba() && comida.metaK && comida.registrados7 ? (() => { const d = diasDeMeta(history, comida.metaK, hoy); return d.some(x => x.kcal != null) ? d : null; })() : null;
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
        plan={entrenoOn ? plan : null} coachHoy={entrenoOn ? (ent?.semana?.hoy || []) : []} pedidosCoach={entrenoOn ? (ent?.pedidos_coach || []) : []} lecturasCoach={entrenoOn ? (ent?.lecturas_coach || []) : []} pausas={ent?.pausas || []} kcalHoy={kcalHoy} alIr={alIr} />

      {entrenoOn && ent && ent.primeros && enPrueba() && (
        <PrimerosPasos name={name} primeros={ent.primeros} hoy={hoy} history={history} detalle={detalle} medidas={ent.medidas} plan={plan} aprende={aprende}
          libre={vista === 'inicio' && acciones.ventanaLibre !== false && !bienvenida && !verResumen && !midiendo}
          alMedir={() => setMidiendo(true)} alIr={alIr} alAbrir={acciones.abrirAprendizaje} />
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
        <Tarjeta titulo="Entrenamiento" accion={<VerMas que="entreno" onClick={() => setVista('entreno')} />} detalle={fraseAvance(avance)}>
          <GraficaAvance e={avance} hoy={hoy} />
        </Tarjeta>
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
      <Tarjeta titulo="Alimentación" accion={<VerMas que="comida" onClick={() => setVista('comida')} />} detalle={metaSemana ? fraseMeta(metaSemana) : comida.metaK && comida.registrados7 ? 'Tu promedio de los últimos 7 días registrados, contra tu meta.' : null}>
        {metaSemana && <GraficaMeta dias={metaSemana} metaK={comida.metaK} />}
        {metaSemana ? (
          <div style={{ marginTop: 4 }}>
            <BarraPct etiqueta="Proteína" pct={comida.promedio.p?.pct} valor={comida.promedio.p?.valor} meta={comida.meta.p} color={C_PROTEIN} />
          </div>
        ) : !comida.metaK ? (
          <div style={{ fontSize: 14, color: TEXT_MUTED, marginTop: 12 }}>Tu coach aún no carga tu meta. Cuando lo haga, aquí ves cómo vas con ella.</div>
        ) : !comida.registrados7 ? (
          <div style={{ fontSize: 14, color: TEXT_MUTED, marginTop: 8, lineHeight: 1.3 }}>Registra tu comida y aquí ves tu promedio de la semana contra tu meta.</div>
        ) : (
          <>
            <div data-comida-promedio style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 14 }}>
              <Anillo valor={Math.min(100, comida.promedio.kcal.pct || 0)} total={100} color={VERDE}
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
      </Tarjeta>

      {/* Lo de abajo, en una fila cada uno con su dato clave; se abre al tocarlo
          (antes el Dash medía 3,4 pantallas y casi nadie llegaba al final). */}
      <Plegable id="composicion" titulo="Composición corporal" dato={datoCuerpo(ent?.medidas || [], entrenoOn && !ent && !falloEnt)}
        accion={verComposicion(name) ? <VerMas que="composicion" onClick={() => setVista('composicion')} /> : null}>
        <Cuerpo medidas={ent?.medidas || []} cargando={entrenoOn && !ent && !falloEnt} alMedir={() => setMidiendo(true)} />
      </Plegable>
      <HojaMedida abierta={midiendo} nombre={name} alCerrar={() => setMidiendo(false)}
        alGuardar={() => { setMidiendo(false); cargar(); }} />

      {/* Aprendizaje: solo el resumen (lo próximo y cuánto ha visto). */}
      <Plegable id="aprendizaje" titulo="Aprendizaje" dato={datoAprende(aprende, enPrueba() ? acciones.abrirAprendizaje : null)}>
        <TarjetaAprende aprende={aprende} alAbrir={enPrueba() ? acciones.abrirAprendizaje : null} />
      </Plegable>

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
// Lo próximo que le toca del centro (la misma lista de Aprende › Hoy).
const TIPO_PIEZA = { hub: 'Acerca del programa', guia: 'Guía de alimentación', capsula: 'Cápsula', podcast: 'Video' };
function LoProximo({ aprende, alAbrir, arriba = false }) {
  const r = alAbrir && aprende ? recomendarAprendizaje(aprende, 1)[0] : null;
  if (!r) return null;
  return (
    <button type="button" data-lo-proximo onClick={() => alAbrir(r.destino)} style={{ width: '100%', marginTop: arriba ? 0 : 14, marginBottom: arriba ? 6 : 0, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
      border: 'none', borderRadius: 20, background: 'rgba(238,132,52,0.10)', fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
      <span style={{ flex: 'none', width: 40, height: 40, borderRadius: 12, background: '#fff', display: 'grid', placeItems: 'center' }}>
        {r.bloque === 'podcast' ? <VideoCamera size={20} color={NARANJA} /> : <BookOpenText size={20} color={NARANJA} />}
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 12, fontWeight: 800, letterSpacing: '0.01em', color: '#B4541D', }}>Lo próximo para ti</span>
        <span style={{ display: 'block', fontSize: 16, fontWeight: 700, color: TEXT, marginTop: 2 }}>{r.title}</span>
        <span style={{ display: 'block', fontSize: 13.5, color: TEXT_MUTED }}>{TIPO_PIEZA[r.bloque] || r.bloqueTitulo} · {r.motivo}</span>
      </span>
      <CaretRight size={18} weight="bold" color={NARANJA} style={{ flex: 'none' }} />
    </button>
  );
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
function datoCuerpo(medidas, cargando) {
  if (cargando) return 'Cargando…';
  const ult = (k) => [...medidas].reverse().find(m => m[k] != null);
  const p = ult('peso'), g = ult('grasa_pct');
  if (!p && !g) return 'Registra tu peso y mira cómo cambia';
  return [p && `${fmt(p.peso, 1)} kg`, g && `${fmt(g.grasa_pct, 1)} % de grasa`].filter(Boolean).join(' · ');
}
function datoAprende(aprende, alAbrir) {
  if (aprende === undefined) return 'Cargando…';
  if (!aprende) return 'Tus lecturas y videos';
  const r = alAbrir ? recomendarAprendizaje(aprende, 1)[0] : null;
  return r ? `Sigue: ${r.title}` : 'Tus lecturas y videos';
}

// Un título (el de la sección, afuera, con su «Ver más ›»). Primero lo que
// invita: «Lo próximo para ti». El avance va en barras, sin el aro del «7 %»
// (un porcentaje bajo de todo el programa desanimaba más de lo que decía).
function TarjetaAprende({ aprende, alAbrir = null }) {
  return (
    <Tarjeta>
      {aprende === undefined ? (lote25() ? <div><CargandoModulo tono="aprende" barras={false} /></div> :
        <div style={{ fontSize: 14, color: TEXT_LIGHT }}>Cargando…</div>
      ) : !aprende ? (
        <div style={{ fontSize: 14, color: TEXT_MUTED }}>No pude traer tu avance ahora. Vuelve a intentarlo en un rato.</div>
      ) : (
        <div data-aprende>
          <LoProximo aprende={aprende} alAbrir={alAbrir} arriba />
          <div>
            {aprende.bloques.map(b => (
              <div key={b.k} style={{ marginTop: 7 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, color: TEXT }}>
                  <span style={{ fontWeight: 600 }}>{b.titulo}</span>
                  <span style={{ color: TEXT_MUTED, fontVariantNumeric: 'tabular-nums' }}>{b.vistas}/{b.total}</span>
                </div>
                <div style={{ height: 6, borderRadius: 99, background: rielDe(NARANJA, 0.07, CREMA), marginTop: 4, overflow: 'hidden' }}>
                  <div style={{ width: `${b.total ? (b.vistas / b.total) * 100 : 0}%`, height: '100%', borderRadius: 99, background: NARANJA }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Tarjeta>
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

function Volver({ alVolver }) {
  // Vista nueva: la flecha redonda arriba a la derecha, la misma de la receta.
  // Antes no había (se volvía tocando «Dash» en la barra) y la gente quedaba
  // sin saber cómo salir de Comunidad, Configuración o las gráficas.
  if (enPrueba()) {
    return (
      <button onClick={alVolver} aria-label="Volver al Dash" data-volver-dash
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
// Progreso de pesos: los ejercicios más representativos primero (los que más
// sesiones tienen y, a igualdad, los más pesados); el resto se despliega con
// «Ver todos» para que no sea una lista sin fin.
const PESOS_VISIBLES = 4;
export const ordenPesos = (pesos) => pesos
  .map((e, i) => ({ e, i }))
  .sort((a, b) => (b.e.puntos.length - a.e.puntos.length) || ((b.e.actual || 0) - (a.e.actual || 0)) || (a.i - b.i))
  .map(x => x.e);
function ProgresoPesos({ pesos }) {
  const [todos, setTodos] = useState(false);
  const orden = ordenPesos(pesos);
  const ver = todos ? orden : orden.slice(0, PESOS_VISIBLES);
  const resto = orden.length - PESOS_VISIBLES;
  return (
    <Tarjeta titulo="Progreso de pesos" detalle="Lo más pesado que moviste en cada sesión, en los ejercicios de tu programa.">
      <div data-progreso-pesos-dash style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10, marginTop: 14 }}>
        {ver.map(e => {
          const ult = e.puntos[e.puntos.length - 1];
          return (
            <div key={e.id} data-peso-ej={e.alias || e.nombre} style={{ background: CREMA, borderRadius: 20, padding: '12px 13px 8px', minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: TEXT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nombresEj(e).grande}</div>
              {nombresEj(e).chico && (
                <div style={{ fontSize: 12, color: TEXT_LIGHT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nombresEj(e).chico}</div>
              )}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 4 }}>
                <span style={{ fontSize: 22, fontWeight: 750, color: TEXT, letterSpacing: '-0.02em' }}>{fmt(e.actual, 1)}</span>
                <span style={{ fontSize: 12.5, color: TEXT_MUTED }}>kg{ult.reps ? ` × ${ult.reps}` : ''}</span>
              </div>
              {e.puntos.length >= 2 ? (<>
                <div style={{ fontSize: 12, marginTop: 1 }}>
                  <Cambio desde={e.inicio} hasta={e.actual} unidad="kg" />
                  <span style={{ color: TEXT_LIGHT }}> desde {fechaCorta(e.puntos[0].fecha)}</span>
                </div>
                <Linea puntos={e.puntos.map(p => ({ v: p.kg, fecha: p.fecha }))} color={AZUL}
                  textoValor={(p) => `${fechaCorta(p.fecha)}: ${fmt(p.v, 1)} kg`} extremos={(p) => `${fmt(p.v, 1)} kg · ${fechaCorta(p.fecha)}`} enDos />
              </>) : (
                <div style={{ fontSize: 12, color: TEXT_LIGHT, marginTop: 1, paddingBottom: 4 }}>Una sesión ({fechaCorta(ult.fecha)}). La línea sale con la segunda.</div>
              )}
            </div>
          );
        })}
      </div>
      {resto > 0 && (
        <button data-pesos-ver-mas onClick={() => setTodos(t => !t)} aria-expanded={todos} style={{
          marginTop: 12, width: '100%', border: 'none', background: CREMA, borderRadius: 999, padding: '10px 16px',
          fontFamily: 'inherit', fontWeight: 700, fontSize: 14, color: TEXT, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
        }}>
          {todos ? 'Ver menos' : `Ver todos (${resto} más)`}
          <CaretDown size={15} weight="bold" style={{ transform: todos ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
        </button>
      )}
    </Tarjeta>
  );
}

function DetalleEntreno({ ent, falloEnt, cargar }) {
  if (falloEnt) {
    return (<><Titular>Tus gráficas de entrenamiento</Titular>
      <Tarjeta titulo="Sin señal" detalle="No pude traer tus datos de entrenamiento. Inténtalo en un momento.">
        <button onClick={cargar} style={{ marginTop: 10, border: 'none', background: CREMA, borderRadius: 999, padding: '9px 16px', fontFamily: 'inherit', fontWeight: 700, fontSize: 14, color: TEXT, cursor: 'pointer' }}>Reintentar</button>
      </Tarjeta></>);
  }
  if (!ent) return <><Titular>Tus gráficas de entrenamiento</Titular>{lote25() ? <div style={{ marginTop: 16 }}><CargandoModulo tono="entreno" /></div> : <div style={{ fontSize: 14, color: TEXT_LIGHT, marginTop: 16 }}>Cargando…</div>}</>;
  return (
    <>
      <Titular bajada="Las últimas 12 semanas de tu entrenamiento.">Tus gráficas de entrenamiento</Titular>

      <Tarjeta titulo="Constancia" detalle="Entrenos hechos por semana, contra los que tenías planeados.">
        <Columnas
          datos={ent.semanas.map(w => ({ ...w, valor: w.hechos }))}
          color={AZUL}
          marca={(w) => w.planeados}
          etiquetaX={(w, i) => (i % 3 === 2 || i === 11 ? fechaCorta(w.desde) : '')}
          textoValor={(w) => `${fechaCorta(w.desde)}: ${w.hechos}${w.planeados ? ` de ${w.planeados}` : ''}`}
        />
        <Leyenda items={[{ label: 'Hechos', color: AZUL }, { label: 'Planeados', color: 'rgba(31,31,31,0.55)', tipo: 'linea' }]} />
      </Tarjeta>

      {/* Intensidad: lo duro que se sintió cada entreno (1 a 10), en promedio
          y acumulado (la suma) del día, la semana y el mes. */}
      {ent.intensidad && (
        <Tarjeta titulo="Intensidad" detalle="Qué tan duro se sintió cada entreno, del 1 al 10 (lo marcas al terminar). Promedio y acumulado.">
          <div data-intensidad style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginTop: 14 }}>
            {[['Esta semana', ent.intensidad.semana], ['Este mes', ent.intensidad.mes]].map(([t, r]) => (
              <div key={t} style={{ background: CREMA, borderRadius: 20, padding: '12px 13px' }}>
                <div style={{ fontSize: 13, color: TEXT_MUTED }}>{t}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 2 }}>
                  <span style={{ fontSize: 24, fontWeight: 750, color: TEXT, letterSpacing: '-0.02em' }}>{r.prom != null ? fmt(r.prom, 1) : '—'}</span>
                  {r.prom != null && <span style={{ fontSize: 12.5, color: TEXT_MUTED }}>/10 promedio</span>}
                </div>
                <div style={{ fontSize: 12.5, color: TEXT_LIGHT, marginTop: 1 }}>
                  {r.n ? `Acumulado ${r.suma} · ${r.n} ${r.n === 1 ? 'entreno' : 'entrenos'}` : 'Sin entrenos todavía'}
                </div>
              </div>
            ))}
          </div>
          {ent.semanas.some(w => w.rpe_n > 0) && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 13.5, color: TEXT_MUTED }}>Promedio por semana</div>
              <Columnas
                datos={ent.semanas.map(w => ({ ...w, valor: w.rpe_prom || 0 }))}
                color={AZUL} tope={10}
                etiquetaX={(w, i) => (i % 3 === 2 || i === 11 ? fechaCorta(w.desde) : '')}
                textoValor={(w) => `${fechaCorta(w.desde)}: ${w.rpe_prom != null ? `${fmt(w.rpe_prom, 1)}/10 · acumulado ${w.rpe_suma}` : 'sin entrenos'}`}
              />
            </div>
          )}
          {ent.intensidad.dias.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 13.5, color: TEXT_MUTED }}>Día a día · últimos 28 días</div>
              <Columnas
                datos={ent.intensidad.dias.map(d => ({ ...d, valor: d.prom }))}
                color={AZUL} tope={10}
                etiquetaX={(d, i, todos) => (i === 0 || i === ent.intensidad.dias.length - 1 ? fechaCorta(d.fecha) : '')}
                textoValor={(d) => `${fechaCorta(d.fecha)}: ${fmt(d.prom, 1)}/10${d.n > 1 ? ` · acumulado ${d.suma} en ${d.n} entrenos` : ''}`}
              />
            </div>
          )}
        </Tarjeta>
      )}

      <Tarjeta titulo="Fuerza · tu 1RM estimado"
        detalle="El 1RM es el peso máximo que podrías levantar UNA sola vez. No tienes que probarlo: lo calculamos con tu mejor serie de cada día. Por ejemplo, 60 kg × 10 reps ≈ 80 kg de 1RM. Si la línea sube, te estás haciendo más fuerte, aunque cambies el peso o las reps.">
        {ent.ejercicios.length === 0 ? (
          <div style={{ fontSize: 14, color: TEXT_LIGHT, marginTop: 12 }}>Aparece cuando repitas un mismo ejercicio en dos sesiones.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10, marginTop: 14 }}>
            {ent.ejercicios.map(e => (
              <div key={e.id} style={{ background: CREMA, borderRadius: 20, padding: '12px 13px 8px', minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: TEXT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nombresEj(e).grande}</div>
                {nombresEj(e).chico && (
                  <div style={{ fontSize: 12, color: TEXT_LIGHT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{nombresEj(e).chico}</div>
                )}
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 4 }}>
                  <span style={{ fontSize: 22, fontWeight: 750, color: TEXT, letterSpacing: '-0.02em' }}>{fmt(e.actual, 1)}</span>
                  <span style={{ fontSize: 12.5, color: TEXT_MUTED }}>kg</span>
                </div>
                <div style={{ fontSize: 12, marginTop: 1 }}>
                  <Cambio desde={e.inicio} hasta={e.actual} unidad="kg" />
                  <span style={{ color: TEXT_LIGHT }}> desde {fechaCorta(e.puntos[0].fecha)}</span>
                </div>
                <Linea puntos={e.puntos.map(p => ({ v: p.e1rm, fecha: p.fecha }))} color={AZUL}
                  textoValor={(p) => `${fechaCorta(p.fecha)}: ${fmt(p.v, 1)} kg`} extremos={(p) => `${fmt(p.v, 1)} kg · ${fechaCorta(p.fecha)}`} enDos />
              </div>
            ))}
          </div>
        )}
      </Tarjeta>

      {/* Progreso de pesos: cada ejercicio de su programa, con lo más pesado
          que movió en cada sesión (el peso de verdad, no un estimado). Primero
          los más representativos; el resto, al tocar «Ver todos». */}
      {(ent.pesos || []).length > 0 && <ProgresoPesos pesos={ent.pesos} />}

      {ent.semanas.some(w => w.volumen_kg > 0) && (
        <Tarjeta titulo="Volumen" detalle="Kilos movidos por semana: peso × repeticiones de todas tus series.">
          <Columnas
            datos={ent.semanas.map(w => ({ ...w, valor: w.volumen_kg }))}
            color={AZUL}
            etiquetaX={(w, i) => (i % 3 === 2 || i === 11 ? fechaCorta(w.desde) : '')}
            textoValor={(w) => `${fechaCorta(w.desde)}: ${fmt(w.volumen_kg)} kg`}
          />
        </Tarjeta>
      )}
    </>
  );
}

// ── Profundiza: alimentación ──────────────────────────────────────────────
function DetalleComida({ comida, destacados, alCalendario }) {
  return (
    <>
      <Titular bajada="Tus metas de calorías y macros, día a día.">Tus gráficas de alimentación</Titular>

      {/* Qué tan cerca de cada meta: el promedio de los días registrados y
          cuántos de los 7 cumplieron. */}
      {comida.metaK && comida.registrados7 > 0 && (
        <Tarjeta titulo="Qué tan cerca estuviste" detalle={`Promedio de los ${comida.registrados7} días que registraste de los últimos 7.`}>
          <div data-cercania style={{ marginTop: 6 }}>
            {[
              { k: 'kcal', nombre: 'Calorías', color: VERDE, u: 'kcal' },
              { k: 'p', nombre: 'Proteína', color: C_PROTEIN, u: 'g' },
              { k: 'c', nombre: 'Carbohidratos', color: C_CARBS, u: 'g' },
              { k: 'g', nombre: 'Grasas', color: C_FAT, u: 'g' },
            ].filter(m => comida.meta[m.k] && comida.promedio[m.k]).map(m => {
              const pr = comida.promedio[m.k];
              return (
                <div key={m.k} style={{ padding: '10px 0', borderTop: `1px solid ${CREMA}` }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 6 }}>
                    <span style={{ fontSize: 14.5, fontWeight: 700, color: TEXT }}>{m.nombre}</span>
                    <span style={{ fontSize: 13.5, color: TEXT_MUTED, fontVariantNumeric: 'tabular-nums' }}>
                      <b style={{ color: TEXT }}>{fmt(pr.valor)}</b> / {fmt(comida.meta[m.k])} {m.u} · <b style={{ color: m.color }}>{pr.pct} %</b>
                    </span>
                  </div>
                  <div style={{ position: 'relative', height: 8, borderRadius: 99, background: rielDe(m.color, 0.07, CREMA), marginTop: 7, overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, (pr.pct / 130) * 100)}%`, height: '100%', borderRadius: 99, background: m.color }} />
                    <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${(100 / 130) * 100}%`, width: 2, background: TEXT, opacity: 0.55 }} />
                  </div>
                  <div style={{ fontSize: 12.5, color: TEXT_LIGHT, marginTop: 5 }}>
                    {comida.cumplidos[m.k]} de {comida.registrados7} días en meta
                  </div>
                </div>
              );
            })}
          </div>
        </Tarjeta>
      )}

      {comida.metaK && comida.conDato > 0 && (
        <Tarjeta titulo="Calorías" detalle={`Últimos 14 días. La franja es tu meta de ${fmt(comida.metaK)} kcal, ±10 %.`}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 10 }}>
            <span style={{ fontSize: 30, fontWeight: 750, color: TEXT, letterSpacing: '-0.02em', lineHeight: 1 }}>{comida.enRango}</span>
            <span style={{ fontSize: 14, color: TEXT_MUTED }}>de {comida.conDato} días registrados dentro de la franja</span>
          </div>
          <Alineacion dias={comida.ultimos} meta={comida.metaK} />
          <Leyenda items={[{ label: 'Tus calorías', color: VERDE }, { label: 'Meta ±10 %', color: 'rgba(70,150,90,0.16)', tipo: 'banda' }]} />
        </Tarjeta>
      )}

      <Tarjeta titulo="Proteína"
        detalle={comida.metaP ? `Últimos 14 días. La raya es tu meta de ${fmt(comida.metaP)} g.` : 'Últimos 14 días.'}>
        {comida.conDato === 0 ? (
          <div style={{ fontSize: 14, color: TEXT_LIGHT, marginTop: 12 }}>Registra tu comida en el chat y aquí ves tu proteína día a día.</div>
        ) : (
          <Columnas
            datos={comida.ultimos.map(d => ({ ...d, valor: d.p }))}
            color={C_PROTEIN}
            marca={() => comida.metaP}
            etiquetaX={(d) => DIA_LETRA[aFecha(d.fecha).getDay()]}
            textoValor={(d) => (d.p == null ? `${fechaCorta(d.fecha)}: sin registro` : `${fechaCorta(d.fecha)}: ${fmt(d.p)} g`)}
          />
        )}
      </Tarjeta>

      {[
        { k: 'c', titulo: 'Carbohidratos', color: C_CARBS, meta: comida.meta.c },
        { k: 'g', titulo: 'Grasas', color: C_FAT, meta: comida.meta.g },
      ].filter(() => comida.conDato > 0).map(m => (
        <Tarjeta key={m.k} titulo={m.titulo} detalle={m.meta ? `Últimos 14 días. La raya es tu meta de ${fmt(m.meta)} g.` : 'Últimos 14 días.'}>
          <Columnas
            datos={comida.ultimos.map(d => ({ ...d, valor: d[m.k] }))}
            color={m.color}
            marca={() => m.meta}
            etiquetaX={(d) => DIA_LETRA[aFecha(d.fecha).getDay()]}
            textoValor={(d) => (d[m.k] == null ? `${fechaCorta(d.fecha)}: sin registro` : `${fechaCorta(d.fecha)}: ${fmt(d[m.k])} g`)}
          />
        </Tarjeta>
      ))}

      {destacados && destacados.porciones > 0 && <TusAlimentos d={destacados} />}

      <Tarjeta titulo="Días registrados" detalle="Días de cada semana con tu comida registrada.">
        <Columnas
          datos={comida.semanas.map(w => ({ ...w, valor: w.dias }))}
          color={VERDE} alto={110} tope={7}
          marca={(w) => w.transcurridos}
          etiquetaX={(w, i) => (i % 3 === 2 || i === 11 ? fechaCorta(w.desde) : '')}
          textoValor={(w) => `${fechaCorta(w.desde)}: ${w.dias} de ${w.transcurridos} días`}
        />
      </Tarjeta>

      <Tarjeta titulo="Cómo se cuenta"
        detalle="Un día cumple calorías si queda a ±10 % de tu meta; proteína, si llegas al menos al 90 %; carbohidratos y grasas, a ±15 %. Hoy no cuenta hasta que termine." />

      {alCalendario && (
        <Profundiza color={VERDE} onClick={alCalendario}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><CalendarBlank size={18} /> Tu calendario de comidas: mes, semana y día</span>
        </Profundiza>
      )}
    </>
  );
}

// Lo que más come y lo que más le aporta, de lo que registró. Cada fila: qué
// mide, el alimento que encabeza y los dos que le siguen.
function TusAlimentos({ d }) {
  const g = (v) => `${fmt(Math.round(v))} g`;
  const filas = [
    { id: 'repetido', titulo: 'El que más repites', color: VERDE, lista: d.repetido, valor: (x) => `${x.veces} veces` },
    { id: 'calorico', titulo: 'El más calórico por porción', color: '#C95F17', lista: d.calorico, valor: (x) => `${fmt(Math.round(x.maxKcal))} kcal` },
    { id: 'proteina', titulo: 'El que más proteína te dio', color: C_PROTEIN, lista: d.proteina, valor: (x) => g(x.p) },
    { id: 'carbos', titulo: 'El que más carbohidratos te dio', color: C_CARBS, lista: d.carbos, valor: (x) => g(x.c) },
    { id: 'grasa', titulo: 'El que más grasa te dio', color: C_FAT, lista: d.grasa, valor: (x) => g(x.g) },
    { id: 'omega3', titulo: 'Grasa buena (omega-3)', color: '#178A8F', lista: d.omega3, valor: (x) => `${fmt(Math.round(x.omega3 * 10) / 10)} g` },
    { id: 'fibra', titulo: 'El que más fibra te dio', color: '#2A6A3A', lista: d.fibra, valor: (x) => g(x.fiber) },
    { id: 'azucar', titulo: 'El de más azúcar añadida', color: '#C2413B', lista: d.azucar, valor: (x) => g(x.sugar) },
  ].filter(f => f.lista.length);
  return (
    <Tarjeta titulo="Tus alimentos" detalle={`Lo que registraste en los últimos ${d.dias} días: ${d.alimentos} alimentos distintos.`}>
      <div data-tus-alimentos style={{ marginTop: 6 }}>
        {filas.map(f => {
          const [uno, ...resto] = f.lista;
          return (
            <div key={f.id} data-alimento={f.id} style={{ display: 'flex', gap: 10, padding: '10px 0', borderTop: `1px solid ${CREMA}` }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: f.color, marginTop: 6, flex: 'none' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: TEXT_MUTED }}>{f.titulo}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginTop: 1 }}>
                  <span style={{ fontSize: 15.5, fontWeight: 750, color: TEXT, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{uno.nombre}</span>
                  <span style={{ fontSize: 14, fontWeight: 750, color: f.color, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{f.valor(uno)}</span>
                </div>
                {resto.length > 0 && (
                  <div style={{ fontSize: 12.5, color: TEXT_LIGHT, marginTop: 2 }}>
                    Le siguen: {resto.map(x => `${x.nombre} (${f.valor(x)})`).join(' · ')}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Tarjeta>
  );
}

// Puntos de calorías sobre la franja de la meta. Puntos y no barras: lo que
// se lee es la distancia a la franja, no el tamaño.
function Alineacion({ dias, meta }) {
  const [ref, ancho] = useAncho();
  const [sel, setSel] = useState(null);
  const alto = 104, arriba = 14, abajo = 20, izq = 34;
  const vals = dias.filter(d => d.kcal != null).map(d => d.kcal);
  const min = Math.min(meta * 0.7, ...vals), max = Math.max(meta * 1.3, ...vals);
  const y = (v) => arriba + (1 - (v - min) / (max - min)) * (alto - arriba - abajo);
  const paso = (ancho - izq) / dias.length;
  const cx = (i) => izq + paso * i + paso / 2;
  return (
    <div ref={ref} style={{ position: 'relative', marginTop: 8, width: '100%', minWidth: 0, minHeight: alto }}>
      {ancho > 0 && <svg width={ancho} height={alto} style={{ display: 'block', overflow: 'visible' }}>
        <rect x={izq} width={ancho - izq} y={y(meta * 1.1)} height={y(meta * 0.9) - y(meta * 1.1)} fill="rgba(70,150,90,0.12)" rx="6" />
        <line x1={izq} x2={ancho} y1={y(meta)} y2={y(meta)} stroke="rgba(70,150,90,0.35)" strokeWidth="1" />
        <text x={izq - 6} y={y(meta) + 3.5} textAnchor="end" fontSize="12" fill={TEXT_LIGHT}>{fmt(meta)}</text>
        {dias.map((d, i) => (
          <g key={d.fecha} onClick={() => setSel(sel === i ? null : i)} style={{ cursor: 'pointer' }}>
            <rect x={cx(i) - paso / 2} y={0} width={paso} height={alto - abajo} fill="transparent" />
            {d.kcal != null && (
              <>
                <line x1={cx(i)} x2={cx(i)} y1={y(meta)} y2={y(d.kcal)} stroke={VERDE} strokeWidth="2" opacity="0.35" />
                <circle cx={cx(i)} cy={y(d.kcal)} r={sel === i ? 5.5 : 4.5} fill={VERDE} />
              </>
            )}
            <text x={cx(i)} y={alto - 5} textAnchor="middle" fontSize="12" fill={TEXT_LIGHT}>{DIA_LETRA[aFecha(d.fecha).getDay()]}</text>
          </g>
        ))}
      </svg>}
      {sel != null && (
        <Globo x={cx(sel)} ancho={ancho}
          texto={dias[sel].kcal == null ? `${fechaCorta(dias[sel].fecha)}: sin registro`
            : `${fechaCorta(dias[sel].fecha)}: ${fmt(dias[sel].kcal)} kcal`} />
      )}
    </div>
  );
}


function Cuerpo({ medidas, cargando, alMedir }) {
  const conPeso = medidas.filter(m => m.peso != null);
  const conGrasa = medidas.filter(m => m.grasa_pct != null);
  const ultPeso = conPeso[conPeso.length - 1];
  const ultGrasa = conGrasa[conGrasa.length - 1];
  return (
    // Un título (el de la sección, afuera, con «Ver más ›»). Los dos datos
    // van sin caja y «+ Registrar», que sí se toca, en píldora al final.
    <Tarjeta>
      {cargando ? (lote25() ? <div><CargandoModulo tono="dash" /></div> :
        <div style={{ fontSize: 14, color: TEXT_LIGHT }}>Cargando…</div>
      ) : !medidas.length ? (
        <div style={{ fontSize: 14, color: TEXT_MUTED, lineHeight: 1.5 }}>Registra tu peso y tu % de grasa cuando te midas, y aquí ves cómo cambian.</div>
      ) : (
        <>
          <div style={{ display: 'flex' }}>
            <Dato etiqueta="Peso" color={AMBAR} valor={ultPeso ? fmt(ultPeso.peso, 1) : '—'} unidad="kg"
              pie={ultPeso ? (conPeso.length >= 2 ? <><Cambio desde={conPeso[0].peso} hasta={ultPeso.peso} unidad="kg" bueno={null} dec={2} /> <span style={{ display: 'block', marginTop: 1 }}>desde el {fechaCorta(conPeso[0].fecha)}</span></> : <span>{fechaCorta(ultPeso.fecha)}</span>) : null} />
            <Dato etiqueta="% de grasa" segundo color={GRASA} valor={ultGrasa ? fmt(ultGrasa.grasa_pct, 1) : '—'} unidad="%"
              pie={ultGrasa ? (conGrasa.length >= 2 ? <><Cambio desde={conGrasa[0].grasa_pct} hasta={ultGrasa.grasa_pct} unidad="pts" bueno="baja" dec={2} /> <span style={{ display: 'block', marginTop: 1 }}>desde el {fechaCorta(conGrasa[0].fecha)}</span></> : <span>{fechaCorta(ultGrasa.fecha)}</span>) : null} />
          </div>
          {/* Dos líneas, una por medida: tienen unidades distintas y juntas
              en un mismo eje una aplastaría a la otra. */}
          {conPeso.length >= 2 && (
            <div data-linea-peso style={GRUPO}>
              <div style={ROTULO_GRAFICA}>Peso <span style={{ fontWeight: 500, color: TEXT_MUTED }}>· desde el {fechaCorta(conPeso[0].fecha)}</span></div>
              <GraficaMedida puntos={conPeso.map(m => ({ v: m.peso, fecha: m.fecha }))} color={AMBAR} texto={(v) => `${fmt(v, 1)} kg`} />
            </div>
          )}
          {conGrasa.length >= 2 && (
            <div data-linea-grasa style={GRUPO}>
              <div style={ROTULO_GRAFICA}>% de grasa <span style={{ fontWeight: 500, color: TEXT_MUTED }}>· desde el {fechaCorta(conGrasa[0].fecha)}</span></div>
              <GraficaMedida puntos={conGrasa.map(m => ({ v: m.grasa_pct, fecha: m.fecha }))} color={GRASA} texto={(v) => `${fmt(v, 1)} %`} />
            </div>
          )}
        </>
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
        <button type="button" data-registrar-medida onClick={alMedir} style={{ border: 'none', background: 'rgba(118,118,128,0.13)', borderRadius: 999, height: 44, padding: '0 16px',
          fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: '#A8460B', cursor: 'pointer' }}>+ Registrar</button>
        {/* Sus fotos de progreso (antes y ahora): la entrada fija vive aquí, junto a su composición. */}
        <button type="button" data-ver-fotos onClick={() => { try { window.dispatchEvent(new CustomEvent('mt:irFotos')); } catch (e) {} }} style={{ border: 'none', background: 'rgba(118,118,128,0.13)', borderRadius: 999, height: 44, padding: '0 16px',
          fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: '#A8460B', cursor: 'pointer' }}>Mis fotos</button>
      </div>
    </Tarjeta>
  );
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
                  <span style={{ fontSize: 30, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>{fmt(grasa, 1)}<span style={{ fontSize: 17, fontWeight: 700 }}> %</span></span>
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
                    <span style={{ fontSize: 14, color: k === i ? TEXT : TEXT_MUTED, fontWeight: k === i ? 700 : 500, fontVariantNumeric: 'tabular-nums' }}>{f.rango}</span>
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
      <ReferenciaGrasa sexo={ent?.sexo || null} grasa={ult ? ult.grasa_pct : null} fecha={ult ? ult.fecha : null} />
      <Cuerpo medidas={medidas} cargando={cargando} alMedir={alMedir} />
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
function RecordatoriosLinea({ name, hoy, aprende, medidas, cierre = null, cargandoMedidas, coach, alMarcarCoach, alPrograma, alMedir, alAbrir,
  plan = null, coachHoy = [], pedidosCoach = [], lecturasCoach = [], pausas = [], kcalHoy = 0, alIr = null }) {
  const [todos, setTodos] = useState(false);
  // Al terminar una lectura en el centro, su pendiente se marca hecho al momento.
  const [, setVistas] = useState(0);
  useEffect(() => alVerAhora(() => setVistas(x => x + 1)), []);
  const [abierta, setAbierta] = useState(false);   // «y N más» de la tarjeta de hoy
  const hoyItems = [];
  const d = plan && Array.isArray(plan.dias) ? plan.dias.find(x => x.es_hoy || x.fecha === hoy) : null;
  // Sin la duración: ocupaba espacio. Se ve en Entreno › Hoy y al abrir la rutina.
  if (d && d.rutina) hoyItems.push({ id: 'hoy-rutina', texto: d.hecha ? `Entrenaste ${nombreCorto(d.rutina.nombre)}` : `Entrenar: ${nombreCorto(d.rutina.nombre)}`, hecho: !!d.hecha, ir: alIr ? () => alIr('entreno', 'hoy') : null, Icono: Barbell, color: AZUL });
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
    // Las fotos van por WhatsApp (en la app no se suben); peso y medidas, en su hoja.
    const ir = pc.tipo === 'fotos' ? (WHATSAPP_COACH ? () => window.open(`https://wa.me/${WHATSAPP_COACH}`, '_blank', 'noopener') : null) : alMedir;
    hoyItems.push({ id: `hoy-p-${pc.id}`, texto, hecho: false, ir, Icono: (p) => <IconoEvento tipo={pc.tipo === 'medidas' ? 'medicion' : pc.tipo} {...p} />, color: '#8E5BD8' });
  });
  const comida = Number(kcalHoy) > 0;
  hoyItems.push({ id: 'hoy-comida', texto: comida ? `Comida registrada · ${Math.round(kcalHoy).toLocaleString('es-CO')} kcal` : 'Registrar lo que comiste', hecho: comida, ir: alIr ? () => alIr('comida', 'chat') : null, Icono: ForkKnife, color: '#46965A' });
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
      <button onClick={it.ir || it.marcar || undefined} style={{ flex: 1, minWidth: 0, minHeight: 40, display: 'flex', alignItems: 'center', gap: 6, border: 0, background: 'none', padding: '6px 4px 6px 0', fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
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
  const TOPE = 3;   // lo siguiente + dos renglones: nunca más de tres cosas a la vista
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
    const cab = (
      <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.01em', color: '#2F6CC4' }}>Hoy <span style={{ color: TEXT_MUTED, fontWeight: 600, letterSpacing: 0 }}>· {hoyHechos} de {hoyItems.length} {hoyHechos === 1 ? 'hecho' : 'hechos'}</span></span>
    );
    const plegar = (texto, arriba) => (
      <button data-hoy-mas onClick={() => setAbierta(a => !a)} style={{ width: '100%', minHeight: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, border: 0, borderTop: '1px solid #F0EDE6', background: 'none', fontFamily: 'inherit', fontSize: 13.5, fontWeight: 700, color: TEXT_MUTED, cursor: 'pointer' }}>
        {texto}{arriba ? <CaretUp size={13} weight="bold" /> : <CaretDown size={13} weight="bold" />}
      </button>
    );
    const sombra = '0 2px 4px rgba(20,20,30,.04), 0 14px 32px rgba(20,30,60,.08)';
    // Todo hecho: la tarjeta se encoge a una línea (al tocarla, lo que hizo).
    if (!pendHoy.length) {
      return (
        <section data-recordatorios-dash data-prota-dash data-hoy-listo data-hoy-hechos={`${hoyHechos}/${hoyItems.length}`} style={{ marginTop: 12, background: '#FFFFFF', borderRadius: 28, padding: abierta ? '6px 16px 0' : '6px 16px', boxShadow: sombra }}>
          <button data-hoy-mas onClick={() => setAbierta(a => !a)} style={{ width: '100%', minHeight: 44, display: 'flex', alignItems: 'center', gap: 10, border: 0, background: 'none', padding: 0, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
            <CheckCircle size={22} weight="fill" color="#46965A" style={{ flex: 'none' }} />
            <span style={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: 750, color: TEXT }}>Hoy: todo listo <span style={{ fontWeight: 500, color: TEXT_MUTED }}>· {hoyHechos} de {hoyItems.length}</span></span>
            {abierta ? <CaretUp size={15} color={TEXT_LIGHT} /> : <CaretDown size={15} color={TEXT_LIGHT} />}
          </button>
          {abierta && <div style={{ borderTop: '1px solid #F0EDE6' }}>{deHoy.map((it, n) => fila(it, n, true))}</div>}
        </section>
      );
    }
    const [p0, ...resto] = pendHoy;
    const hechosHoy = hoyItems.filter(i => i.hecho);
    const aLaVista = abierta ? resto : resto.slice(0, TOPE - 1);
    const ocultos = resto.length - (TOPE - 1);
    return (
      // Lo siguiente, con el único botón; debajo, hasta dos renglones de texto
      // completo. Lo demás queda plegado en «y N más»: nunca un chorrero.
      <section data-recordatorios-dash data-prota-dash data-hoy-hechos={`${hoyHechos}/${hoyItems.length}`} style={{ marginTop: 12, background: '#FFFFFF', borderRadius: 28, padding: `12px 16px ${aLaVista.length || ocultos > 0 ? 0 : 12}px`, boxShadow: sombra }}>
        {cab}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 6 }}>
          <div data-prota-texto style={{ flex: 1, minWidth: 0, fontSize: 19, fontWeight: 800, letterSpacing: '-0.02em', color: TEXT, lineHeight: 1.18 }}>{p0.texto}</div>
          {(p0.ir || p0.marcar) && (
            <button data-prota-ir onClick={p0.ir || p0.marcar} style={{ flex: 'none', height: 46, padding: '0 18px', border: 'none', borderRadius: 999, background: TEXT, color: '#fff', fontFamily: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>{p0.id === 'hoy-rutina' ? 'Ver rutina' : /^hoy-l-/.test(p0.id) ? 'Leer' : p0.id === 'hoy-comida' ? 'Anotar' : 'Ir ahora'}</button>
          )}
        </div>
        {(aLaVista.length > 0 || ocultos > 0) && (
          <div data-hoy-renglones style={{ marginTop: 10, borderTop: '1px solid #F0EDE6' }}>
            {aLaVista.map((it, n) => fila(it, n, false))}
            {abierta && hechosHoy.map((it, n) => fila(it, aLaVista.length + n, true))}
            {ocultos > 0 && plegar(abierta ? 'Ver menos' : `y ${ocultos} más`, abierta)}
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
