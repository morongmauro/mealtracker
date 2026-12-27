import React, { useState, useEffect, useRef, useMemo, useCallback, memo, startTransition, lazy, Suspense } from 'react';
import { vibrar } from './vibrar.js';
import {
  ArrowUp, RotateCcw, Calendar, Sparkles, Loader2, Check, BarChart3, Settings, X, Mic, CreditCard,
  Star, Trash2, FileText, ChevronLeft, ChevronRight, Trophy, Info, ChevronDown, ChevronUp,
  PieChart, Utensils, Download, Droplet, CheckCircle2, Pencil, LineChart, ChefHat, BookOpen,
  GraduationCap, Megaphone, Mountain, Repeat, ShoppingBasket, Pin, Scale, CalendarCheck, LayoutGrid, Bell,
  Home, MessageCircle, Dumbbell
} from 'lucide-react';
import { canonicalizeItem, azucarAnadidaDeItem, macrosDeclarados } from './foods.js';

// Chunk aparte: el Recetario (~30KB de recetas + UI) solo se descarga la
// primera vez que el cliente lo abre, no en el arranque de la app.
const Recetario = lazy(() => import('./Recetario.jsx'));
// Chunk aparte también: el módulo de entrenamiento está en prueba y solo lo
// ve quien esté en la lista, así que el resto de clientes ni lo descarga.
const Entrenamiento = lazy(() => import('./Entrenamiento.jsx'));
// Visual nueva (en prueba, solo quien esté en src/v2.js): barra de secciones
// y Dash. El Dash va en su chunk: el resto de clientes no lo descarga.
const Dash = lazy(() => import('./Dash.jsx'));
// «Hoy» de Aprendizaje (visual nueva): lo próximo por leer, el avance y los accesos.
const AprendeHoy = lazy(() => import('./AprendeHoy.jsx'));
const AcercaPrograma = lazy(() => import('./AcercaPrograma.jsx'));
const RecorridoApp = lazy(() => import('./RecorridoApp.jsx'));
const InstalarPrimero = lazy(() => import('./InstalarPrimero.jsx'));
const RepasoRecorrido = lazy(() => import('./RepasoRecorrido.jsx'));
const EncuestaApp = lazy(() => import('./EncuestaApp.jsx'));
import BarraV2, { NOMBRE_SECCION } from './BarraV2.jsx';
import { BarraCompacta, HojaMas, gruposMas } from './VistaCompacta.jsx';
import { useVistaCompacta, useModoVista, puedeCompacta, guardarVista, adoptarVistaNube, leerVista, fondoBlanco, enPrueba, lote25 } from './vistaApp.js';
import { BlobIcono, CabezaMarcaCompacta, SinRed } from './entrenoUI.jsx';
import { ForkKnife as ForkKnifeVacio } from '@phosphor-icons/react';
import DiaComidas from './DiaComidas.jsx';
import InvitaReceta from './InvitaReceta.jsx';
import { esV2, v2Activa, WHATSAPP_COACH } from './v2.js';
import { CapaActiva } from './capaActiva.js';
import { recibirMudanza, enDireccionVieja, urlDeLlegada, enDireccionNueva } from './mudanza.js';
import { Pastilla, BotonCristal, TONO_ATAJOS, FilaCristal } from './PastillaV2.jsx';
import { Columnas, Leyenda as LeyendaV2, Tarjeta as TarjetaV2, useDesdeCero, ArcoApple, PuntaApple, rielDe } from './GraficasV2.jsx';
import CabeceraHoy, { TEMAS as TEMAS_CABECERA } from './CabeceraHoy.jsx';
import EstiloFondoBlanco, { entrarContenido } from './FondoBlanco.jsx';
import { AvisoSuma } from './Celebraciones.jsx';
const MetaComida = lazy(() => import('./MetaComida.jsx'));
const Reconocimiento = lazy(() => import('./Reconocimiento.jsx'));
const AvisoCicloFin = lazy(() => import('./AvisoCicloFin.jsx'));
import { RECORRIDO_AUTO, recorridoHecho } from './recorridoEstado.js';
import { repasoOfrecido } from './RepasoRecorrido.jsx';
import { hayNovedad, marcarVisto } from './novedades.js';
import { useAvisosCoach } from './avisosCoach.js';
import AvisosCoach from './AvisosCoach.jsx';
import { useActivar, SinPregunta } from './activarAvisos.jsx';
import { suscribir, suscrito } from './avisosTelefono.js';
import { registrarCambiosPlan } from './cambiosRutina.js';
import { vozComida } from './vozCoach.js';
import { idsFavoritas, marcarFavorita, adoptarFavoritasNube, favoritasParaNube } from './recetasFavoritas.js';
import { Bell as BellV2, WhatsappLogo as WhatsappV2, ChefHat as ChefHatV2, Repeat as RepeatV2, Star as StarV2, Basket as BasketV2, BookOpenText as BookOpenV2, PushPin as PushPinV2, ChartBar as ChartBarV2, FileText as FileTextV2, CalendarBlank as CalendarV2, Scales as ScalesV2, ArrowCounterClockwise as ReiniciarV2, SquaresFour as OpcionesV2, ChatCircle as ChatV2 } from '@phosphor-icons/react';
import { aplicarV2 } from './v2-fuentes.js';

// Paleta y tipografía: única fuente de verdad en src/theme.js.
import { BotonVentana } from './VentanaMarca.jsx';
import { C_FAT_TEXTO, C_PROTEIN_TEXTO, RADIO,
  ACCENT, ACCENT_DARK, ACCENT_PASTEL, ACCENT_LIGHT,
  C_PROTEIN, C_PROTEIN_PASTEL, C_CARBS, C_CARBS_TEXTO, C_CARBS_PASTEL, C_FAT, C_FAT_PASTEL, C_WATER,
  BG, BG_STAINS, BG_STAINS_DASH, BG_STAINS_ENTRENO, BG_STAINS_WARM, BG_STAINS_COOL, SURFACE, SURFACE_2, BORDER, BORDER_SOFT, TEXT, TEXT_MUTED, TEXT_LIGHT,
  SUCCESS, WARN, DANGER, DANGER_SOFT, FONT_UI, FONT_DISPLAY, SHADOW_RAISED,
  SECCION,
} from './theme.js';
// Los esquemas y el prompt del chat (44 KB) se cargan la primera vez que se
// habla con él, no al arrancar la app.
const cargarChatSpec = () => import('./chatSpec.js');
import { leerSesion, guardarSesion } from './sesionV2.js';
// La cuenta (correo + contraseña) se carga solo cuando se muestra.
const CuentaV2 = lazy(() => import('./CuentaV2.jsx'));
import { aroComida, progresoComida } from './aros.js';
import ExplicacionAro from './ExplicacionAro.jsx';
import { sumarDias, api as apiEntreno, pedirAbrirRutina } from './entrenoDatos.js';
import { encuestaPospuesta } from './encuestaLuego.js';
import { enVerComo as enVerComoEncuesta, enMuestra } from './verComo.js';
import { pasosInstalar } from './InstalarApp.jsx';
import { pedirInstalarPrimero } from './instalarPrimeroEstado.js';
import { leerAprendizajeConCache } from './aprendizaje.js';
import { fijarHistoriaComida } from './resumenMes.js';
import { usoSeccion, usoAvisoCiclo } from './usoApp.js';

// Lo que abre en la app, para el coach (Enganche en el CRM): una vez por día y
// sección, y solo si se queda en ella 2 s (al abrir, la app pasa un instante
// por otras secciones antes de llegar al Dash).
function ReporteUso({ seccion }) {
  useEffect(() => { const t = setTimeout(() => usoSeccion(seccion), 2000); return () => clearTimeout(t); }, [seccion]);
  return null;
}

// ── Modelos: enrutamiento HÍBRIDO ────────────────────────────────────────
// FAST (Haiku) clasifica y registra los mensajes del día a día (~85% del
// tráfico, ~3-4x más barato). SMART (Sonnet) entra cuando importa la
// calidad: dictados largos, y ESCALADO automático cuando Haiku duda
// (clarify) o cuando la respuesta requiere matemática fina (retro_advice /
// ajustar favoritos). Los generadores pesados (plan del día, proporciones,
// recetario) van SIEMPRE por SMART. El proxy /api/chat ajusta parámetros
// según modelo (Haiku: temperature 0; Sonnet 5: thinking off + effort).
// Apagar el híbrido (todo Sonnet): HYBRID_MODELS = false.
// Validación: node scripts/bateria.mjs --model=both  compara ambos modelos
// (--model=todos --repetir=3: los de hoy contra los 5.5, con constancia y costo).
const MODELOS_ACTUALES = { smart: 'claude-sonnet-5', fast: 'claude-haiku-4-5-20251001' };
// En prueba (solo la visual nueva, hoy Mauro): Sonnet 5.5 y Haiku 5.5. El
// proxy /api/chat les pone los parámetros que aceptan (ver paramsNuevos).
const MODELOS_55 = { smart: 'claude-sonnet-5-5', fast: 'claude-haiku-5-5' };
const modelos = () => (v2Activa() ? MODELOS_55 : MODELOS_ACTUALES);
// Si un 5.5 falla por lo que sea (se niega a responder, la API no lo
// reconoce o rechaza un ajuste, está saturado, se corta la conexión), la
// misma consulta se manda al de siempre: el chat nunca se queda sin
// respuesta. (Haiku 5.5 no tiene respaldo automático del lado de Anthropic.)
const RESPALDO = { 'claude-sonnet-5-5': 'claude-sonnet-5', 'claude-haiku-5-5': 'claude-haiku-4-5-20251001' };
const HYBRID_MODELS = true;

// ─── Salida estructurada (JSON garantizado por la API) ───────────────────
// Con este schema, la API OBLIGA al modelo a devolver JSON válido con esta
// forma exacta: se acaban los "JSON roto" → reintentos pagados → "tuve un
// problema procesando eso". Si la API rechazara el schema (400), callClaude
// reintenta automáticamente SIN él y todo sigue como antes (red de seguridad).
// Apagar manualmente: STRICT_JSON = false.
const STRICT_JSON = true;
// Schemas del parser: viven en src/chatSpec.js (compartidos con la batería
// de regresión scripts/bateria.mjs).
// Display helpers — kills 25.100000004 floats once and for all.
// fmt1: at most 1 decimal, no trailing zeros. fmt0: rounded to integer.
// Para LEER (no para calcular): coma en los decimales y punto en los miles.
const fmt1 = (n) => {
  const v = Number(n);
  return Number.isFinite(v) ? v.toLocaleString('es-CO', { maximumFractionDigits: 1 }) : '0';
};
const fmt0 = (n) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return '0';
  return String(Math.round(v));
};

// La lista de clientes autorizados vive en el SERVIDOR (/api/authorize).
// Antes estaba acá y viajaba con los nombres reales dentro del JS público.
// Si el endpoint no responde (sin red, deploy a medias), dejamos pasar:
// la validación es una puerta de cortesía, no un control de seguridad.
// Devuelve { ok, status }. status viene del CRM: 'activo' | 'pausa' |
// 'finalizado' | 'not_found' | 'list' (autorizado por la lista de respaldo).
const checkAccess = async (name, sesion) => {
  try {
    const r = await fetch('/api/authorize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sesion ? { name, sesion } : { name }),
    });
    if (!r.ok) return { ok: true, status: 'offline' };
    const data = await r.json();
    return { ok: data.authorized === true, status: data.status || (data.authorized ? 'activo' : 'not_found'), sesion: data.sesion };
  } catch (e) {
    return { ok: true, status: 'offline' };
  }
};

// Separa un texto de ingredientes en alimentos individuales. Los clientes
// suelen escribir la lista completa de una ("pollo, arroz y carne") en vez de
// añadir de a uno: se corta por comas, punto y coma, saltos de línea y " y ".
// Lo usan el modal de Mis ingredientes y la ruta del chat (manage_favorites),
// así "ayuda con proporciones" y "arma mi día" reciben alimentos separados.
const splitIngredients = (text) => String(text || '')
  .split(/[,;\n]+|\sy\s/i)
  .map(s => s.trim().toLowerCase())
  .filter(Boolean);

// Traga el "click fantasma" de iOS. Al cerrar un overlay con onPointerDown
// (cierre instantáneo), Safari dispara ~50-300ms después su click sintético
// en las MISMAS coordenadas — y como el overlay ya no está, aterrizaba en lo
// que quedara debajo. Caso real: la X del modal de Desempeño caía justo
// sobre la tarjeta de anillos (que abre Desempeño al tocarla) y el modal se
// REABRÍA solo. Bloquea en fase captura el primer click de los próximos
// 600ms tras un cierre por pointerdown.
const swallowGhostClick = () => {
  if (typeof document === 'undefined') return;
  const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
  document.addEventListener('click', swallow, { capture: true, once: true });
  setTimeout(() => document.removeEventListener('click', swallow, { capture: true }), 600);
};

// Qué es cada macro, en una línea. Se muestra al TOCAR un anillo de la
// tarjeta de metas: educación en contexto sin ocupar espacio permanente.
const MACRO_INFO = {
  kcal: { t: 'Calorías:', d: 'tu presupuesto total de energía del día — la suma de todo lo que comes.' },
  p:    { t: 'Proteína:', d: 'construye y protege tu músculo. Es la meta que más conviene completar cada día.' },
  c:    { t: 'Carbos:', d: 'tu combustible para entrenar y rendir. Suben o bajan según la fase de tu plan.' },
  g:    { t: 'Grasas:', d: 'hormonas y absorción de vitaminas. Ni villanas ni libres: en su justa medida.' },
};

// Static SVG background — computed ONCE at module load. Previously this
// 60-line SVG string was URL-encoded on every parent render, which on
// mobile is a real cost. Defining it here removes that work entirely.
const FOOD_SILHOUETTES_BG_URL = `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='280' height='280' viewBox='0 0 280 280'>
              <g fill='none' stroke='%237A8450' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round' stroke-opacity='0.28'>
                <g transform='translate(28,30) rotate(12)'>
                  <path d='M0,18 C0,7 8,0 16,0 C24,0 32,7 32,18 C32,32 24,42 16,42 C8,42 0,32 0,18 Z'/>
                  <ellipse cx='16' cy='22' rx='8' ry='9'/>
                </g>
                <path d='M75,38 Q92,30 105,42' stroke-opacity='0.18'/>
                <g transform='translate(108,22) rotate(-18)'>
                  <path d='M2,6 C12,0 28,2 38,12 C42,16 44,22 40,26 C36,22 28,18 20,18 C12,18 6,22 0,22 C-2,18 -2,10 2,6 Z'/>
                  <path d='M2,6 L0,2'/>
                </g>
                <g transform='translate(195,30) rotate(35)'>
                  <path d='M16,12 L24,12 L14,50 L4,50 L0,16 L4,14 Z'/>
                  <path d='M10,12 L7,2 M14,12 L15,0 M18,12 L22,3'/>
                </g>
                <path d='M40,90 Q90,75 140,95 T240,88' stroke-opacity='0.14'/>
                <g transform='translate(22,105) rotate(-8)'>
                  <path d='M0,16 C5,4 22,2 34,10 C40,14 40,22 34,26 C22,32 5,30 0,16 Z'/>
                  <path d='M34,10 L44,2 L44,26 L34,26'/>
                  <circle cx='26' cy='14' r='1.5'/>
                </g>
                <g transform='translate(105,108) rotate(8)'>
                  <path d='M6,12 C2,18 0,30 6,38 C10,44 16,46 22,42 C28,46 34,44 38,38 C44,30 42,18 38,12 C32,6 24,8 22,12 C20,8 12,6 6,12 Z'/>
                  <path d='M22,12 C22,6 26,2 30,4'/>
                  <path d='M28,2 L30,0'/>
                </g>
                <g transform='translate(195,108) rotate(22)'>
                  <circle cx='10' cy='10' r='8'/>
                  <circle cx='24' cy='8' r='8'/>
                  <circle cx='17' cy='20' r='8'/>
                  <path d='M17,28 L17,42 M14,38 L20,38'/>
                </g>
                <path d='M50,180 C70,170 80,195 100,185' stroke-opacity='0.18'/>
                <path d='M180,180 Q200,170 220,185' stroke-opacity='0.18'/>
                <g transform='translate(28,195) rotate(-12)'>
                  <path d='M0,0 L0,14 M4,0 L4,14 M8,0 L8,14 M12,0 L12,14 M0,14 L12,14 L8,42 L4,42 Z'/>
                  <path d='M24,4 C18,8 18,18 24,22 L24,42 L30,42 L30,22 C36,18 36,8 30,4 C28,2 26,2 24,4 Z'/>
                </g>
                <g transform='translate(115,200) rotate(5)'>
                  <ellipse cx='14' cy='20' rx='12' ry='18'/>
                </g>
                <g transform='translate(195,200) rotate(-25)'>
                  <path d='M10,4 C2,6 -2,16 4,22 C10,28 22,28 28,22 L40,34 L34,40 L22,28 C28,24 30,14 24,8 C20,4 14,2 10,4 Z'/>
                  <circle cx='14' cy='14' r='1' fill='%237A8450' fill-opacity='0.4' stroke='none'/>
                </g>
                <path d='M60,260 Q80,250 100,262' stroke-opacity='0.16'/>
                <path d='M170,255 C185,250 200,265 215,258' stroke-opacity='0.16'/>
              </g>
            </svg>`)}")`;

const haptic = (pattern = 10) => {
  if (typeof window !== 'undefined' && window.navigator?.vibrate) {
    window.navigator.vibrate(pattern);
  }
};

// Llave VAPID pública (base64url) → Uint8Array, formato que exige pushManager
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((ch) => ch.charCodeAt(0)));
}

// ─────────────────────────────────────────────────────────────────────────
// ANUNCIO DE ACTUALIZACIÓN DE LA APP (lo edita el coach, como _clients.js)
//
// Para avisar a los clientes que la app mejoró: cambia el `id` por uno NUEVO
// (por ejemplo la fecha) y escribe el mensaje en `text`. Commit → deploy →
// cada cliente ve el anuncio UNA sola vez en su chat al abrir la app.
// Deja text: '' para no mostrar nada.
// ─────────────────────────────────────────────────────────────────────────
const APP_UPDATE_ANNOUNCEMENT = {
  id: '2026-08-16-recetario-en-el-chat',
  // Los saltos de línea SÍ se respetan en la burbuja de aviso: escribe en
  // párrafos cortos. `cta: 'recetario'` agrega el botón que lo abre.
  cta: 'recetario',
  text: `📖 El Recetario ya no vive solo en su pestaña: ahora también lo consultas desde el chat. Dime uno o dos ingredientes que tengas a mano — "pollo y arroz", "huevos", "salmón" — y te muestro las recetas que encajan con tu meta. Tocas la que te guste y se abre completa, con su paso a paso y la porción ya ajustada para ti.

Y no son solo recetas sueltas: dentro del Recetario puedes armar tu día o tu semana entera con ellas y llevarte la lista de mercado.

Ojo con algo, para que le saques provecho: el Recetario es APARTE de tus menús favoritos y de tus ingredientes favoritos. Tus menús favoritos son los combos que tú guardas para repetirlos con un toque. Tus ingredientes favoritos son con los que te calculo proporciones y te armo el día a tu medida. Y el Recetario son platos ya resueltos, con su preparación. Las tres cosas conviven en tu app: usa la que quieras, cuando quieras — o las tres en la misma semana.`,
};

// ═════════════════════════════════════════════════════════════════════════
// NOVEDADES · la ventana que anuncia lo nuevo (la edita el coach)
// ═════════════════════════════════════════════════════════════════════════
// Una ventana por encima de todo, con UNA novedad por pantalla. El cliente
// avanza con "Siguiente" hasta terminar; no se cierra tocando fuera ni con
// Atrás — es a propósito: si se pudiera esquivar, nadie se enteraría de lo
// que se agregó.
//
// Se muestra UNA SOLA VEZ por cliente. Al terminar queda sellada la versión
// como vista, en el teléfono Y en la nube: si entra desde otro dispositivo
// tampoco le vuelve a salir.
//
// ─── EL INTERRUPTOR ─────────────────────────────────────────────────────
//        activo: false  →  NADIE la ve. La app se comporta como si no
//                          existiera.
//        activo: true   →  se publica a todos los clientes.
//
// Está en false a propósito: se enciende cuando el coach lo diga.
//
// ─── PARA ANUNCIAR ALGO NUEVO MÁS ADELANTE ──────────────────────────────
//   1. Cambia `version` por una nueva (usa la fecha: '2026-09-15').
//      Es la llave del "ya lo vi": con una versión nueva, la ventana vuelve
//      a salir una vez a todos, incluso a quien ya vio la anterior.
//   2. Reemplaza los bloques de `items` por las novedades de ESA entrega.
//   3. Pon `activo: true` cuando quieras que salga.
//
// ─── CÓMO SE VE ─────────────────────────────────────────────────────────
// Misma cara que tus cápsulas informativas: banda oscura arriba con el
// título en Bebas, y debajo tres líneas cortas con su palomita. No es
// casualidad — el cliente ya reconoce ese formato, y un párrafo largo en
// un modal no lo lee nadie.
//
// Campos de cada novedad:
//   icono  · un emoji. Va en la banda, junto al título.
//   titulo · DOS O TRES PALABRAS. Se pinta grande y en mayúsculas.
//   bajada · una frase corta en minúsculas, bajo el título. El gancho.
//   puntos · TRES como mucho, de una línea cada uno. Beneficio concreto,
//            no explicación. Si necesitas un párrafo, es que no está
//            decidido qué quieres que el cliente se lleve.
// ═════════════════════════════════════════════════════════════════════════
export const NOVEDADES = {
  activo: true,
  version: '2026-08-26-aprendizaje-y-recetas',
  items: [
    {
      icono: '📚',
      titulo: 'Cápsulas y podcast',
      bajada: 'aprende algo nuevo en un minuto',
      puntos: [
        '11 infografías de entrenamiento, nutrición y descanso',
        'Podcast escogidos uno por uno, de los de mayor respaldo científico',
        'Están en Aprende, el botón de abajo a la derecha',
      ],
    },
    {
      icono: '🍽️',
      titulo: 'Recetas y mercado',
      bajada: 'se acabó el "no sé qué cocinar"',
      puntos: [
        'Recetas nuevas, ya ajustadas a tu meta',
        'Arma tu semana completa con ellas',
        'Llévate la lista de mercado hecha',
      ],
    },
  ],
};

// ─── GANCHOS DE APRENDIZAJE (los edita el coach, como _clients.js) ───────
// UN anuncio informativo por semana (para no saturar). En vez de "lee esto
// que te falta", capta la atención con un dato útil y cierra apuntando a la
// pieza concreta que lo desarrolla.
//
// Cada anuncio APUNTA A ALGO REAL del centro de recursos y su botón abre
// esa pieza directamente — no la portada, donde el cliente tendría que
// buscarla. El campo `ir` es la dirección:
//
//     'cap:<id>'  → una infografía de capsulas/capsulas.js
//     'pod:<id>'  → un episodio de podcast/podcasts.js
//     (sin `ir`)  → abre el centro en su portada, como antes
//
// El id se copia TAL CUAL del campo id de esos dos archivos. Si te
// equivocas de id, el centro abre la pestaña correcta y ya: nadie ve un
// error, simplemente no salta a la pieza.
//
// Rotan solos en orden, uno por semana; con esta lista hay para unos cinco
// meses sin repetir. Agrega, quita o edita libremente.
//
// Ojo al escribir: el texto se mete después del nombre del cliente
// ("Mauro, diez a veinte series…"), así que NO empieces con una sigla —
// 'RIR, RPE…' quedaría como 'rIR, RPE…'.
const LEARNING_HOOKS = [
  { texto: 'Diez a veinte series por músculo a la semana: esa es la dosis que hace crecer el músculo, no la hora extra de gimnasio ni la serie suelta al fallo.',
    ir: 'cap:ent-02-crece-musculo' },

  { texto: '¿Sabías que casi nada de lo que se repite sobre perder grasa aguanta una revisión seria? Este episodio deja solo lo que sí tiene evidencia detrás.',
    ir: 'pod:hub-esencial-grasa' },

  { texto: 'Tu meta de proteína, grasa y carbohidrato no salió de un sombrero: son gramos por cada kilo de tu peso. Aquí ves de dónde sale cada número.',
    ir: 'cap:nut-07-cada-macro' },

  { texto: 'No todos necesitamos las mismas horas de sueño. Matt Walker explica cómo saber cuántas te tocan a ti y qué se rompe cuando te quedas corto.',
    ir: 'pod:hub-walker-sueno' },

  { texto: 'Si tu plan trae RIR, RPE o ROM y las pasas de largo, estás entrenando a ciegas. Son cuatro siglas y se entienden en un minuto.',
    ir: 'cap:ent-06-entiende-rutina' },

  { texto: 'El azúcar añadido no es solo calorías de más. Robert Lustig explica qué le hace de verdad a tu hígado y a tu apetito.',
    ir: 'pod:hub-lustig-azucar' },

  { texto: 'Caminar no es cardio extra: es el gasto invisible del día, y en la mayoría de la gente pesa más que la sesión de gimnasio.',
    ir: 'cap:bie-11-muevete-fuera' },

  { texto: 'Si sientes que nunca te llenas, no es falta de carácter: hay una hormona detrás. Este episodio explica cuál y qué se puede hacer.',
    ir: 'pod:hormona-hambre' },

  { texto: 'Para los días en que comes fuera y no pesas nada tienes dos métodos que funcionan: el plato y tu propia mano.',
    ir: 'cap:nut-09-comer-sin-pesar' },

  { texto: 'Layne Norton es doctor en nutrición y levanta en serio. Aquí explica cómo comer para perder grasa sin perder músculo por el camino.',
    ir: 'pod:hub-norton-comer' },

  { texto: 'Subir el peso cada semana no es progresar. Primero suben las repeticiones; el peso viene después, y hay una señal para saber cuándo.',
    ir: 'cap:ent-04-subir-peso' },

  { texto: 'Para los días en que no quieres ir a entrenar y vas igual: David Goggins hizo un método de esa incomodidad.',
    ir: 'pod:hub-goggins-fuerza' },

  { texto: 'Dormir mejor casi nunca empieza con un suplemento: empieza con la luz, la hora y la temperatura. Esas son las palancas que sí puedes mover hoy.',
    ir: 'cap:bie-10-dormir-mejor' },

  { texto: 'Lo que grita el frente del envase casi nunca es lo que dice el reverso. Aprende a leer el reverso antes de que el producto llegue al carrito.',
    ir: 'pod:etiquetas-leer-1' },

  { texto: 'El orden de los ejercicios es parte de la dosis: los compuestos van primero, cuando todavía tienes fuerza que gastar.',
    ir: 'cap:ent-05-orden-sesion' },

  { texto: '¿Sabías que una sola sesión de ejercicio ya te mejora la atención ese mismo día? Una neurocientífica lo explica sin adornos.',
    ir: 'pod:hub-suzuki-memoria' },

  { texto: 'Déficit, recomposición o superávit no son tres modas: son tres momentos distintos. Cuál te toca a ti y qué puedes esperar de cada uno.',
    ir: 'cap:nut-08-grasa-y-musculo' },

  { texto: 'Calambres, insomnio y antojo de dulce pueden estar apuntando al mismo sitio. Un episodio corto para descartarlo.',
    ir: 'pod:suple-magnesio-senales' },

  { texto: 'Fuerza, movilidad, resistencia, potencia y coordinación: casi siempre hay una que te frena. Esta te ayuda a ver cuál es la tuya.',
    ir: 'cap:ent-01-capacidades' },

  { texto: 'La música que te activa antes de entrenar no es la misma que te ayuda a concentrarte. Cuál poner y cuándo, con evidencia.',
    ir: 'pod:hub-musica-animo' },

  { texto: 'Carga, volumen, densidad y tempo son las cuatro perillas de tu entreno. Mover una sin saberlo te cambia el resultado de la semana.',
    ir: 'cap:ent-03-lenguaje-rutina' },

  { texto: 'Por qué tu rutina está armada así y no de otra forma: frecuencia, técnica y progresión, en el orden que de verdad importa.',
    ir: 'pod:hub-cavaliere-plan' },
];

// Texto del botón según a dónde lleva el aviso. El cliente sabe qué le
// espera antes de tocarlo: no es lo mismo abrir una lámina que un episodio
// de una hora.
function learnHookBoton(ir) {
  if (typeof ir === 'string' && ir.indexOf('pod:') === 0) return 'Escuchar el episodio';
  if (typeof ir === 'string' && ir.indexOf('cap:') === 0) return 'Ver la infografía';
  return 'Abrir Aprendizaje';
}

// ─── CALENDARIO DE REFUERZO DEL RETO (lo edita el coach) ─────────────────
// Durante el reto (hasta el 9 de agosto) los anuncios de Aprendizaje suben
// a DOS por semana: lunes y jueves al mediodía, arrancando con el domingo
// 12 de julio. Cada momento muestra el siguiente gancho de LEARNING_HOOKS
// en orden, UNA sola vez por cliente, en la primera apertura de la app
// después de esa hora. Si el cliente estuvo días sin abrir, solo ve el más
// reciente (no se le acumulan). Pasada la última fecha, vuelve solo el
// ritmo normal de 1 por semana.
const LEARNING_BOOST_SCHEDULE = [
  '2026-07-12T12:00:00', // domingo de arranque
  '2026-07-13T12:00:00', '2026-07-16T12:00:00', // lunes y jueves
  '2026-07-20T12:00:00', '2026-07-23T12:00:00',
  '2026-07-27T12:00:00', '2026-07-30T12:00:00',
  '2026-08-03T12:00:00', '2026-08-06T12:00:00',
];

// Returns YYYY-MM-DD in user's LOCAL timezone (not UTC)
const getLocalDate = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// Fecha ABSOLUTA en español → 'YYYY-MM-DD' pasada, o null. Red de seguridad
// determinística para "borra lo del 10 de junio" cuando la fecha queda fuera
// de la tabla de 15 días del prompt (el modelo tiene prohibido calcular
// fechas relativas, y las absolutas a veces las omite). Soporta "10 de junio
// [de 2026]" y "10/06[/2026]". Solo devuelve fechas pasadas (nunca hoy/futuro
// aquí: quien llama decide si hoy es válido).
const MESES_ES = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };
const parseAbsoluteDateEs = (text, todayStr) => {
  const t = String(text || '').toLowerCase();
  let day = null, month = null, year = null;
  let m = t.match(/\b(\d{1,2})\s+de\s+([a-záé]+)(?:\s+(?:de\s+)?(\d{4}))?/);
  if (m && MESES_ES[m[2].normalize('NFD').replace(/[̀-ͯ]/g, '')]) {
    day = Number(m[1]); month = MESES_ES[m[2].normalize('NFD').replace(/[̀-ͯ]/g, '')]; year = m[3] ? Number(m[3]) : null;
  } else {
    m = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
    if (m) { day = Number(m[1]); month = Number(m[2]); year = m[3] ? Number(m[3].length === 2 ? '20' + m[3] : m[3]) : null; }
  }
  if (!day || !month || day < 1 || day > 31 || month < 1 || month > 12) return null;
  const today = todayStr || getLocalDate();
  const yNow = Number(today.slice(0, 4));
  const mk = (y) => `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  if (year) { const d = mk(year); return d < today ? d : null; }
  // Sin año: la ocurrencia pasada más reciente (este año, o el anterior).
  // Si la fecha nombrada ES hoy ("3 de agosto" siendo hoy 3/8) NO saltar al
  // año pasado: se devuelve null y quien llama decide qué hacer con hoy.
  const thisYear = mk(yNow);
  if (thisYear === today) return null;
  return thisYear < today ? thisYear : mk(yNow - 1);
};

// Fecha en español (relativa o absoluta) → 'YYYY-MM-DD', o null. Resolución
// DETERMINÍSTICA de respuestas cortas a preguntas de la app ("¿para qué
// día?") — tanda 2: sin esto, la respuesta volvía al modelo sin contexto y
// podía re-clasificarse mal (el bucle del caso real). Acepta hoy y pasado.
const resolveDateEs = (text, todayStr) => {
  const t = String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const today = todayStr || getLocalDate();
  const shift = (n) => { const d = new Date(today + 'T12:00:00'); d.setDate(d.getDate() - n); return getLocalDate(d); };
  if (/\bhoy\b/.test(t)) return today;
  if (/\b(anteayer|antier)\b/.test(t)) return shift(2);
  if (/\b(ayer|anoche)\b/.test(t)) return shift(1);
  const mHace = t.match(/hace\s+(\d{1,2})\s+dias?/);
  if (mHace) return shift(Number(mHace[1]));
  const DOW = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
  for (const [name, dow] of Object.entries(DOW)) {
    if (new RegExp(`\\b${name}\\b`).test(t)) {
      const d = new Date(today + 'T12:00:00');
      do { d.setDate(d.getDate() - 1); } while (d.getDay() !== dow);
      return getLocalDate(d);
    }
  }
  // Absolutas: aquí HOY sí es válido ("3 de agosto" siendo hoy 3/8 → hoy).
  // Se evalúa contra MAÑANA para que la fecha de hoy cuente como pasada
  // válida sin tocar el contrato estricto de parseAbsoluteDateEs.
  const manana = (() => { const d = new Date(today + 'T12:00:00'); d.setDate(d.getDate() + 1); return getLocalDate(d); })();
  const abs = parseAbsoluteDateEs(text, manana);
  if (abs) return abs;
  // "el 15" (día del mes, sin mes): la ocurrencia pasada más reciente
  const mDia = t.match(/\bel\s+(\d{1,2})\b/);
  if (mDia) {
    const day = Number(mDia[1]);
    if (day >= 1 && day <= 31) {
      const [y, mo] = today.split('-').map(Number);
      const mk = (yy, mm) => `${yy}-${String(mm).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const thisMonth = mk(y, mo);
      if (thisMonth <= today) return thisMonth;
      return mo === 1 ? mk(y - 1, 12) : mk(y, mo - 1);
    }
  }
  return null;
};

// Monto en formato de moneda para los avisos de pago ("$ 250.000").
const fmtMonto = (monto, moneda) => {
  try {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: moneda || 'COP', maximumFractionDigits: 0 }).format(monto);
  } catch (e) { return `${monto} ${moneda || ''}`.trim(); }
};

if (typeof window !== 'undefined' && !window.storage) {
  const PREFIX = 'mt:';
  window.storage = {
    get: async (key) => { try { const v = localStorage.getItem(PREFIX + key); return v !== null ? { value: v } : null; } catch (e) { return null; } },
    set: async (key, value) => { try { localStorage.setItem(PREFIX + key, value); return { value }; } catch (e) { return null; } },
    delete: async (key) => { try { localStorage.removeItem(PREFIX + key); return { deleted: true }; } catch (e) { return null; } },
    list: async (prefix = '') => { try { const keys = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(PREFIX + prefix)) keys.push(k.slice(PREFIX.length)); } return { keys }; } catch (e) { return null; } },
  };
}

// Llegada desde la dirección vieja (?mudanza=1&n=…): antes de que la app lea
// su almacenamiento. Ver mudanza.js.
recibirMudanza();

// Preferencias que viven solo en el teléfono (kg/lb, días perfectos, ventanas
// ya vistas). Viajan a la nube para que, al cambiar de teléfono o de
// dirección, nada se note distinto. Al volver se escriben SOLO si en este
// teléfono no existen (nunca pisan lo de aquí); las listas se unen.
// El recorrido guiado NO viaja: sale cada vez que se instala la app (un
// teléfono nuevo o una instalación nueva empiezan sin la marca). Antes
// viajaba y, al entrar con la cuenta, la nube decía «ya lo hizo».
const PREF_FIJAS = ['entreno:unidades', 'entreno:cal:vista2', 'mt:perfectDays', 'mt:coachEditsApplied',
  'mt:bienvenidaComunidad', 'mt:pushIntroShown', 'mt:avisoCicloFin', 'mt:recoAprende', 'mt:avisos'];
const PREF_LISTAS = ['mt:perfectDays', 'mt:coachEditsApplied'];
// Una hoja de «día en meta» por día: la fecha de la última.
const recoComidaHoy = (hoy) => { try { return localStorage.getItem('mt:recoComida') === hoy; } catch (e) { return false; } };
const marcarRecoComida = (hoy) => { try { localStorage.setItem('mt:recoComida', hoy); } catch (e) {} };
const esPrefDispositivo = (k) => !!k && (PREF_FIJAS.includes(k) || k.startsWith('entreno:unidad:'));
const leerPrefsDispositivo = () => {
  const o = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (esPrefDispositivo(k)) { const v = localStorage.getItem(k); if (typeof v === 'string' && v.length < 20000) o[k] = v; }
    }
  } catch (e) {}
  return Object.keys(o).length ? o : undefined;
};
const aplicarPrefsDispositivo = (p) => {
  if (!p || typeof p !== 'object') return;
  try {
    for (const [k, v] of Object.entries(p)) {
      if (!esPrefDispositivo(k) || typeof v !== 'string') continue;
      const aqui = localStorage.getItem(k);
      if (aqui === null) { localStorage.setItem(k, v); continue; }
      if (PREF_LISTAS.includes(k)) {
        try {
          const a = JSON.parse(aqui), b = JSON.parse(v);
          if (Array.isArray(a) && Array.isArray(b)) {
            const u = Array.from(new Set([...a, ...b]));
            if (u.length !== a.length) localStorage.setItem(k, JSON.stringify(u.slice(-400)));
          }
        } catch (e) {}
      }
    }
  } catch (e) {}
};

// La opción de la barra de Aprendizaje que corresponde a un destino del centro.
function subAprendeDe(go) {
  if (go === 'podcast' || go === 'videos') return 'videos';
  if (go === 'guia') return 'guia';
  if (go === 'capsulas' || go === 'lecturas') return 'capsulas';
  if (go === 'onboarding' || ['programa', 'app', 'meal-tracker', 'journey', 'faq'].includes(go)) return 'onboarding';
  return 'centro';
}

// La cápsula que el coach mandó con pregunta abierta (enlace con preg=1).
const capPregDe = { id: null };
// La dirección del centro de aprendizaje con quién entra y a qué pantalla va.
function urlCentro(base, { uid, name, go, goId } = {}) {
  try {
    const u = new URL(base);
    if (uid) u.searchParams.set('mt_user', uid);
    if (name) u.searchParams.set('mt_name', name);
    if (go) u.searchParams.set('mt_go', go);
    if (goId) u.searchParams.set('mt_id', goId);
    if (goId && capPregDe.id === goId) u.searchParams.set('mt_preg', '1');
    // Visual nueva: el centro también la muestra (sin depender del nombre).
    if (v2Activa()) u.searchParams.set('mt_v2', '1');
    // Su sexo (de su ficha): el centro esconde lo que es solo para mujeres.
    try { const sx = localStorage.getItem('mt:sexo'); if (sx === 'F' || sx === 'M') u.searchParams.set('mt_sx', sx); } catch (e) {}
    return u.toString();
  } catch (e) { return base; /* URL inválida: se abre tal cual */ }
}

// Notas del coach que SÍ se muestran: lo que el CRM manda solo, con su prefijo
// (respuestas a un aviso o ausencia «resp-», pedir la medición «med-»). Las
// notas sueltas que el coach escribía a mano desde Seguimiento no se muestran.
const notaVisible = (r) => /^(resp|med)-/.test(String((r && r.id) || ''));

export default function MealTracker() {
  const [view, setView] = useState('loading');
  const [goals, setGoals] = useState(null);
  // Historial de metas [{since:'YYYY-MM-DD', kcal,p,c,g}] — lo escribe el
  // coach vía coach-data. Permite evaluar cada día del pasado contra la meta
  // que regía ESE día (trazabilidad: cambiar la meta hoy no reescribe ayer).
  const [goalsHistory, setGoalsHistory] = useState(null);
  const [entries, setEntries] = useState([]);
  const [water, setWater] = useState(0);
  const [favorites, setFavorites] = useState([]);
  // Lápidas de favoritos: ids que el cliente BORRÓ a propósito. Se persisten
  // y se sincronizan con el server para que (a) una copia vieja nunca pueda
  // "resucitar" un favorito borrado, y (b) la fusión servidor↔dispositivos
  // nunca pierda un favorito que no fue borrado explícitamente.
  const [favoritesDeleted, setFavoritesDeleted] = useState([]);
  const [history, setHistory] = useState({});
  // El cierre de la semana en el entreno cuenta los días con comida registrada.
  useEffect(() => { fijarHistoriaComida(history); }, [history]);
  const [historyDetail, setHistoryDetail] = useState({});
  // Cuenta con contraseña (visual nueva): la sesión guardada en el teléfono
  // y si la pantalla de cuenta sigue abierta (sus pasos de datos y avisos).
  const [sesionV2, setSesionV2] = useState(leerSesion);
  // El servidor rechazó el pase (contraseña cambiada en otro teléfono, o un
  // teléfono que entró solo con el nombre y la cuenta ya tiene contraseña):
  // se suelta y vuelve la pantalla de entrar. A quien ya entró con su
  // contraseña no le pasa nunca.
  useEffect(() => {
    const f = () => { guardarSesion(''); setSesionV2(''); };
    window.addEventListener('mt:sesionInvalida', f);
    return () => window.removeEventListener('mt:sesionInvalida', f);
  }, []);
  const [cuentaAbierta, setCuentaAbierta] = useState(false);
  // «Seguir en el navegador» en la ventana de instalar primero.
  const [instalarSaltado, setInstalarSaltado] = useState(false);
  // Ventanas de primera vez para quien ya tenía cuenta (ver más abajo).
  const [primeraVezVista, setPrimeraVezVista] = useState(() => { try { return !!localStorage.getItem('mt:primeraVezVista'); } catch (e) { return true; } });
  const terminarPrimeraVez = useCallback(() => {
    try { localStorage.setItem('mt:primeraVezVista', String(Date.now())); } catch (e) {}
    setPrimeraVezVista(true);
  }, []);
  const [cuentaSaltada, setCuentaSaltada] = useState(() => { try { return sessionStorage.getItem('mt:cuentaSaltada') === '1'; } catch (e) { return false; } });
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState('');
  const [name, setName] = useState('');
  useEffect(() => { try { window.__mtNombre = name || ''; } catch (e) { /* nada */ } }, [name]);
  const [activeModal, setActiveModal] = useState(null);
  const [showTutorial, setShowTutorial] = useState(false);
  const [perfectDayShown, setPerfectDayShown] = useState(false);
  // Visual nueva: el «+420 kcal» que sube al registrar comida. Solo cuando la
  // persona registra (no al cargar el día, sincronizar o mover una comida).
  const [avisoSuma, setAvisoSuma] = useState(null);
  // Visual nueva: la hoja de «meta del día cumplida» (o «día perfecto»).
  const [metaComida, setMetaComida] = useState(null);
  // Reconocimiento de aprendizaje (cada 3 cápsulas, cada 2 videos, fase
  // completa) y el aviso de última semana del ciclo.
  const [recoAprende, setRecoAprende] = useState(null);
  const [avisoCiclo, setAvisoCiclo] = useState(null);
  // La última semana del ciclo, para Recordatorios (no ocupa «Hoy te toca»).
  const [cicloUltima, setCicloUltima] = useState(null);
  const kcalVistasRef = useRef(null);
  const ultimoMsgRef = useRef('');   // el mensaje que se está procesando (para respetar lo que dicta de su etiqueta)
  const silenciarSumaRef = useRef(true);
  const [editingEntry, setEditingEntry] = useState(null);
  const [recording, setRecording] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  // Espejo en ref para listeners de touch (no re-suscriben por render)
  const keyboardOpenRef = useRef(false);
  const [actionsExpanded, setActionsExpanded] = useState(false);
  const [showRecetario, setShowRecetario] = useState(false);
  // Centro de aprendizaje DENTRO de la app (iframe): abrirlo con
  // window.open mostraba el navegador con su barra de URL negra — se sentía
  // como salir a otra página en vez de una sección más de la app.
  const [showLearning, setShowLearning] = useState(false);
  const [learningSrc, setLearningSrc] = useState('');
  const learningSrcRef = useRef('');
  useEffect(() => { learningSrcRef.current = learningSrc; }, [learningSrc]);
  // Re-tap en la pestaña activa = "llévame al inicio": señales que disparan
  // el scroll (Recetario) o la recarga del iframe (Aprendizaje).
  const [recetarioScrollSig, setRecetarioScrollSig] = useState(0);
  // Petición de apertura DIRIGIDA del Recetario desde el chat: { id, query, ts }.
  // Sin esto, tocar una receta propuesta en el chat solo abría el Recetario
  // por su portada y había que volver a buscarla a mano.
  const [recetarioAbrir, setRecetarioAbrir] = useState(null);
  const [learningKey, setLearningKey] = useState(0);
  const hoyScrollRef = useRef(null);
  const [cardCompact, setCardCompact] = useState(false);
  // ── Pestañas (rediseño v3): 'hoy' | 'chat'. Apertura FRÍA (primera del
  // día o >60 min sin usar la app) → Hoy, que te reubica; re-apertura
  // caliente (≤60 min) → Chat, que es donde estabas registrando.
  const [tab, setTab] = useState(() => {
    try {
      const last = Number(localStorage.getItem('mt:lastActiveAt') || 0);
      return (Date.now() - last) < 60 * 60 * 1000 ? 'chat' : 'hoy';
    } catch (e) { return 'hoy'; }
  });
  // Marca de actividad para la próxima apertura (escritura barata y frecuente)
  // El input de chat solo puede re-mostrarse (vía DOM directo en
  // closeActionsSheet) si estamos en chat Y el Recetario no está encima.
  useEffect(() => { showRecetarioRef.current = showRecetario; }, [showRecetario]);
  useEffect(() => { showLearningRef.current = showLearning; }, [showLearning]);
  useEffect(() => {
    tabRef.current = tab;
    const marca = () => { try { localStorage.setItem('mt:lastActiveAt', String(Date.now())); } catch (e) {} };
    marca();
    document.addEventListener('visibilitychange', marca);
    return () => document.removeEventListener('visibilitychange', marca);
  }, [tab]);
  const [frequentItems, setFrequentItems] = useState({}); // { itemName: { count, lastSeen, kcal, p, c, g, amount } }
  const [wellbeing, setWellbeing] = useState({}); // { 'YYYY-MM-DD': { energy, hunger, mood } }
  const [showWellbeingModal, setShowWellbeingModal] = useState(false);
  const [favoriteIngredients, setFavoriteIngredients] = useState([]); // ["pollo", "arroz", ...]
  const [showIngredientsModal, setShowIngredientsModal] = useState(false);
  const [showPlannerModal, setShowPlannerModal] = useState(false);
  const [plannerProposal, setPlannerProposal] = useState(null); // result from LLM
  const [plannerLoading, setPlannerLoading] = useState(false);
  const [showCapabilitiesModal, setShowCapabilitiesModal] = useState(false);
  const [showPerformanceModal, setShowPerformanceModal] = useState(false);
  // Con qué ventana abrir "Mis gráficas": quien viene del calendario espera
  // mes; quien viene del chip de progreso, la semana.
  const [perfVentana, setPerfVentana] = useState('mes');
  // Anillo tocado → línea explicando ese macro (null = sin explicación abierta)
  const [macroTip, setMacroTip] = useState(null);
  useEffect(() => {
    if (!macroTip) return;
    const t = setTimeout(() => setMacroTip(null), 8000); // se esconde sola
    return () => clearTimeout(t);
  }, [macroTip]);
  const [transcribing, setTranscribing] = useState(false);
  const [pendingFavoriteEntry, setPendingFavoriteEntry] = useState(null);
  const [renamingFavoriteId, setRenamingFavoriteId] = useState(null);
  const [cloudConsent, setCloudConsent] = useState(null); // null = no decidido, 'accepted' | 'declined'
  // Versiones de NOVEDADES que este cliente ya vio. Vive en el teléfono y
  // viaja a la nube: si entra desde otro dispositivo, tampoco le vuelve a
  // salir la misma ventana.
  const [novedadesVistas, setNovedadesVistas] = useState([]);
  const novedadesVistasRef = useRef([]);
  const [novedadesListo, setNovedadesListo] = useState(false); // ya se leyó el storage
  // Acceso suspendido desde el CRM ('pausa' | 'finalizado' | null). No borra
  // nada: solo bloquea la pantalla hasta que el coach reactive el plan.
  const [accessBlocked, setAccessBlocked] = useState(null);
  // Recordatorio de pago (viene del CRM vía /api/payment-status). null = sin
  // recordatorio; objeto { dia_corte, monto, moneda } = la fecha de corte del
  // mes ya pasó y el coach aún no marcó el pago. Se muestra como banner (fuera
  // del chat) y desaparece solo cuando el coach marca el pago en el CRM.
  const [paymentDue, setPaymentDue] = useState(null);

  // Invitación a activar recordatorios push (visible solo si el permiso del
  // navegador está en 'default' y no la descartó hace poco)
  const [pushPrompt, setPushPrompt] = useState(false);
  // Modal prominente de recordatorios: SOLO la primera apertura desde la app
  // instalada (homescreen). Después, si no activó, queda el banner de arriba.
  const [pushIntro, setPushIntro] = useState(false);
  // Link al centro de recursos DEL CLIENTE (viene de /api/resources según su
  // nombre; los links se administran en api/_clients.js). Vacío = sin botón.
  const [learningUrl, setLearningUrl] = useState(() => {
    try { return localStorage.getItem('learningUrl') || ''; } catch (e) { return ''; }
  });
  // Cuánto le falta por leer en el centro de recursos. El centro vive en
  // otro dominio, así que esta app NO puede leer su progreso: se lo cuenta
  // él por postMessage cada vez que se abre. Se guarda para que el punto de
  // novedad esté ahí desde el arranque, sin tener que entrar primero.
  const [learningPend, setLearningPend] = useState(() => {
    try { return Number(localStorage.getItem('learningPend') || 0) || 0; } catch (e) { return 0; }
  });
  // Módulo de entrenamiento (calendario de entrenos y rutina del día). Está
  // EN PRUEBA: el servidor solo devuelve el link a quien esté en la lista de
  // la prueba (TRAINING_BETA en api/_clients.js). Vacío = el botón no existe,
  // que es lo que ve el resto de clientes.
  const [trainingOn, setTrainingOn] = useState(() => {
    try { return localStorage.getItem('trainingOn') === '1'; } catch (e) { return false; }
  });
  // Si la página se recargó a mitad de un entreno, se arranca en esa rutina.
  const [showTraining, setShowTraining] = useState(() => {
    try {
      const r = JSON.parse(localStorage.getItem('mt:rutinaAbierta') || 'null');
      return !!(r && r.id && r.fecha === new Date().toLocaleDateString('en-CA') && Date.now() - (r.t || 0) < 8 * 3600 * 1000);
    } catch (e) { return false; }
  });
  useEffect(() => { showTrainingRef.current = showTraining; }, [showTraining]);
  // Visual nueva: el Dash es una capa más, como Entrenamiento y Aprendizaje.
  // Y cada sección recuerda su opción de la barra.
  const [showDash, setShowDash] = useState(false);
  useEffect(() => { showDashRef.current = showDash; }, [showDash]);
  const [entrenoSub, setEntrenoSub] = useState('hoy');
  const [aprendeSub, setAprendeSub] = useState('capsulas');
  // Visual nueva: «Acerca del programa» (en vez del Onboarding del centro) y
  // el recorrido guiado de la app.
  const [programaParte, setProgramaParte] = useState(null);
  const [recorrido, setRecorrido] = useState(false);
  // Novedades por sección (el puntito de color en la barra): la firma de lo
  // que hay en cada una. Ver novedades.js.
  const [firmas, setFirmas] = useState({});
  const [, setVistoTick] = useState(0);
  useEffect(() => {
    // Apagado hasta que el coach diga: RECORRIDO_AUTO en recorridoEstado.js.
    if (RECORRIDO_AUTO && view === 'main' && name && v2Activa() && !recorridoHecho()) setRecorrido(true);
  }, [view, name]);   // eslint-disable-line react-hooks/exhaustive-deps
  const learningFrameRef = useRef(null);
  // (Deslizar entre páginas se quitó: chocaba con el scroll de lado del
  // calendario, la galería y los videos. Se navega con la barra.)
  const v2 = esV2(name);
  // Vista compacta (vistaApp.js): abajo solo Entreno, Comida y «Más».
  const compacta = useVistaCompacta(name) && v2;
  // La vista en prueba (solo quien puede probarla): lo nuevo, junto.
  const modoVista = useModoVista(name);
  // La compacta también va con todo lo de la prueba (ver enPrueba en vistaApp.js).
  const prueba = (modoVista === 'prueba' || modoVista === 'compacta') && v2;
  const [masAbierto, setMasAbierto] = useState(false);
  // Lote 25 · un tic en los selectores (Mes/Semana, Hoy/Calendario, kg/lb,
  // vistas…): una sola escucha para toda la app, sin tocar cada botón.
  useEffect(() => {
    const SEL = '[role="tab"],[role="radio"],[data-compacta-opcion],[data-pestanas-comida] button,[data-vista-opcion],[data-segmento-opcion]';
    const alTocar = (e) => { const b = e.target && e.target.closest && e.target.closest(SEL); if (b) vibrar('tic'); };
    document.addEventListener('click', alTocar, true);
    return () => document.removeEventListener('click', alTocar, true);
  }, []);
  const seccionL25 = showDash ? 'dash' : showTraining ? 'entreno' : showLearning ? 'aprende' : 'comida';
  const seccionAntesRef = useRef(seccionL25);
  useEffect(() => {
    const antes = seccionAntesRef.current; seccionAntesRef.current = seccionL25;
    if (antes !== seccionL25 && seccionL25 === 'comida' && lote25()) entrarContenido(chatScrollRef.current);
  }, [seccionL25]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Lo que se pide al Dash desde «Más» (Configuración, Comunidad).
  const [dashPedido, setDashPedido] = useState(null);
  const irSubV2Ref = useRef(null);
  // Al entrar (o al pasar a la compacta), si estaba en el Dash, abre en lo
  // que toca hoy: el Dash vive en «Más».
  useEffect(() => {
    if (!compacta || view !== 'main' || !showDashRef.current || !irSubV2Ref.current) return;
    irSubV2Ref.current(trainingOn ? 'entreno' : 'comida', trainingOn ? 'hoy' : 'chat');
  }, [compacta, view]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Capa de navegación (visual nueva): una sección que ya se abrió NO se
  // desmonta al cambiar a otra; se queda montada y escondida (visibility),
  // con su scroll y su estado, y al volver aparece con un fundido corto en
  // vez de armarse de cero (que era el «desaparece, piensa, carga y salta»).
  const [capasVistas, setCapasVistas] = useState({ entrena: false, dash: false, aprende: false });
  useEffect(() => {
    if (!v2) return;
    setCapasVistas(c => {
      const n = { entrena: c.entrena || showTraining, dash: c.dash || showDash, aprende: c.aprende || showLearning };
      return (n.entrena === c.entrena && n.dash === c.dash && n.aprende === c.aprende) ? c : n;
    });
  }, [v2, showTraining, showDash, showLearning]);
  // Atributos de cada capa: activa (se ve y se toca) o guardada (escondida
  // e inerte: ni foco ni toques le llegan). Al guardarse, lo que estuviera
  // sonando dentro (un video de la rutina) se pausa.
  const capaProps = (activa) => ({ 'data-activa': activa ? '' : undefined, inert: activa ? undefined : '' });
  const pausarCapa = (el) => {
    if (!el) return;
    try {
      el.querySelectorAll('video').forEach(v => { try { v.pause(); } catch (e) {} });
      el.querySelectorAll('iframe').forEach(f => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: '' }), '*'); } catch (e) {} });
    } catch (e) {}
  };
  const capaEntrenaRef = useRef(null);
  // Al volver al Dash desde la barra, el Dash se abre en su inicio (ver Dash.jsx).
  const [dashReinicio, setDashReinicio] = useState(0);
  useEffect(() => { if (v2 && !showTraining) pausarCapa(capaEntrenaRef.current); }, [v2, showTraining]);
  // Scroll al volver a una sección. Las pantallas de «hoy» (Dash, Entreno ·
  // Hoy, Alimentación · Hoy) empiezan arriba: lo importante está arriba. La
  // rutina abierta, el Chat, las Recetas y la Galería se quedan donde estaban:
  // ahí se estaba en medio de algo y perder el lugar molesta.
  const seccionScroll = showDash ? 'dash' : showTraining ? 'entreno' : showLearning ? 'aprende' : 'comida';
  // La campanita («Avisos de tu coach»): cuánto falta por leer.
  const { sinLeer: avisosSinLeer } = useAvisosCoach();
  const lugarGaleria = useRef({ y: 0, t: 0 });
  useEffect(() => {
    const el = capaEntrenaRef.current;
    if (!el || !showTraining || entrenoSub !== 'galeria') return;
    const alMover = () => { lugarGaleria.current = { y: el.scrollTop, t: Date.now() }; };
    // Se empieza a anotar un momento después de entrar, para no guardar el salto de la entrada.
    const t = setTimeout(() => el.addEventListener('scroll', alMover, { passive: true }), 400);
    return () => { clearTimeout(t); el.removeEventListener('scroll', alMover); };
  }, [showTraining, entrenoSub]);
  useEffect(() => {
    if (!v2) return;
    try {
      if (seccionScroll === 'dash') { const el = document.querySelector('[data-view="dash"]'); if (el) el.scrollTo({ top: 0 }); }
      else if (seccionScroll === 'entreno') {
        const el = capaEntrenaRef.current;
        if (el && entrenoSub === 'hoy' && !el.querySelector('[data-rutina-abierta]')) el.scrollTo({ top: 0 });
        // La Galería comparte la página con Hoy y Calendario: vuelve a su lugar.
        else if (el && entrenoSub === 'galeria' && lugarGaleria.current.y > 0 && Date.now() - lugarGaleria.current.t < 15 * 60 * 1000) {
          const y = lugarGaleria.current.y;
          const poner = () => { try { if (capaEntrenaRef.current) capaEntrenaRef.current.scrollTop = y; } catch (e) {} };
          requestAnimationFrame(poner); setTimeout(poner, 250);
        }
      } else if (seccionScroll === 'comida' && tab === 'hoy' && !showRecetario) {
        if (hoyScrollRef.current) hoyScrollRef.current.scrollTo({ top: 0 });
      }
    } catch (e) {}
    // eslint-disable-next-line
  }, [seccionScroll, entrenoSub]);
  // Y se montan por adelantado, escondidas, en un rato libre después de la
  // entrada: Entrenamiento a los ~3 s y Aprendizaje (el centro, por detrás)
  // a los ~7 s. Así el PRIMER toque a cada sección también es un fundido
  // entre páginas ya armadas, no una capa vacía que se llena de golpe.
  useEffect(() => {
    if (!v2 || view !== 'main' || !name) return undefined;
    const idle = (f) => (window.requestIdleCallback ? window.requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 400));
    const t1 = setTimeout(() => idle(() => { if (trainingOn) setCapasVistas(c => (c.entrena ? c : { ...c, entrena: true })); }), 3000);
    const t2 = setTimeout(() => idle(() => {
      if (!learningUrl) return;
      setCapasVistas(c => (c.aprende ? c : { ...c, aprende: true }));
      if (!learningSrcRef.current) {
        let uid = cloudUserIdRef.current;
        if (!uid) { try { uid = localStorage.getItem('cloudUserId'); } catch (e) {} }
        setLearningSrc(urlCentro(learningUrl, { uid, name, go: 'lecturas' }));
      }
    }), 7000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [v2, view, name, trainingOn, learningUrl]);
  useEffect(() => { aplicarV2(v2); }, [v2]);
  // La píldora de arriba se ve al entrar a la sección y se desvanece en
  // cuanto se baja (no se monta sobre nada); vuelve al subir del todo, como
  // los títulos grandes del iPhone. Se escucha el scroll de cualquier capa
  // (cada sección tiene su propio contenedor), en fase de captura.
  const [pildoraChica, setPildoraChica] = useState(false);
  useEffect(() => {
    if (!v2) return;
    const onScroll = (e) => {
      const el = e.target === document ? document.scrollingElement : e.target;
      if (!el || typeof el.scrollTop !== 'number') return;
      // En Aprendizaje manda el scroll del centro (abajo), no el de las capas
      // de atrás, que pueden moverse solas al cambiar de sección.
      if (showLearningRef.current) return;
      setPildoraChica(el.scrollTop > 24);
    };
    document.addEventListener('scroll', onScroll, true);
    // Aprendizaje vive en un iframe: su scroll no llega aquí, así que el
    // centro avisa cuánto bajó (em-scroll) y la píldora hace lo mismo.
    const alCentro = (ev) => {
      const d = ev && ev.data;
      if (!d || d.tipo !== 'em-scroll' || !showLearningRef.current) return;
      setPildoraChica(Number(d.y) > 24);
    };
    window.addEventListener('message', alCentro);
    return () => { document.removeEventListener('scroll', onScroll, true); window.removeEventListener('message', alCentro); };
  }, [v2]);
  useEffect(() => { setPildoraChica(false); }, [showLearning]);
  // El aro de la cabecera de comida, tocado: qué mide.
  const [explicarAroComida, setExplicarAroComida] = useState(false);
  // Con la visual nueva, la app SIEMPRE abre en el Dash, que es el que te
  // reubica: cómo vas en todo. (Comida queda en Hoy por debajo.)
  const dashInicialRef = useRef(false);
  useEffect(() => {
    if (!v2 || view !== 'main' || dashInicialRef.current) return;
    dashInicialRef.current = true;
    setTab('hoy');
    // Salvo que se arranque en una rutina que quedó abierta (recarga a mitad
    // del entreno): ahí se vuelve a la rutina, no al Dash.
    if (showTraining) return;
    setShowDash(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v2, view]);
  // Visual nueva: al abrir la app, en un rato libre, se bajan los módulos
  // (Dash, Entrenamiento, Recetario) y los datos de entreno. Así el primer
  // toque a cada sección ya no espera la descarga ni muestra «cargando».
  useEffect(() => {
    if (!v2 || view !== 'main' || !name) return;
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
    const t = idle(() => {
      import('./Dash.jsx').catch(() => {});
      import('./Recetario.jsx').catch(() => {});
      import('./AprendeHoy.jsx').catch(() => {});
      if (trainingOn) import('./Entrenamiento.jsx').then(async m => {
        const r = m.precargar && await m.precargar(name);
        // La firma del plan, para el puntito de novedad de Entrenamiento.
        if (r && m.firmaPlan) setFirmas(f => ({ ...f, entreno: m.firmaPlan(r) }));
        // Qué cambió el coach en sus rutinas: a la campanita, con detalle.
        registrarCambiosPlan(name, r, () => { if (irSubV2Ref.current) irSubV2Ref.current('entreno', 'hoy'); });
      }).catch(() => {});
    });
    return () => { if (window.cancelIdleCallback) try { window.cancelIdleCallback(t); } catch (e) {} };
  }, [v2, view, name, trainingOn]);
  // Al entrar a una sección, lo que hay queda visto (se va su puntito).
  // Va aquí arriba, antes de cualquier return: es un hook.
  const seccionVista = showDash ? 'dash' : showTraining ? 'entreno' : showLearning ? 'aprende' : 'comida';
  const firmaMetaComida = goals ? [goals.kcal, goals.p, goals.c, goals.g].map(x => Math.round(Number(x) || 0)).join('/') : null;
  useEffect(() => {
    if (!v2 || view !== 'main') return;
    const f = seccionVista === 'comida' ? firmaMetaComida : firmas[seccionVista];
    if (f != null) { marcarVisto(seccionVista, f); setVistoTick(t => t + 1); }
  }, [v2, view, seccionVista, firmaMetaComida, firmas]);
  // Comunidad: se revisa al abrir la app (no solo al entrar al Dash), para
  // que lo nuevo se note: el punto en «Dash» de la barra y, en la compacta,
  // el número en «Más» y en Comunidad. Se repite al volver a la app, al
  // cambiar de sección (como mucho cada 30 s) y después de verla.
  const [comunidad, setComunidad] = useState({ nuevas: 0, reciente: false });
  const comunidadAt = useRef(0);
  useEffect(() => {
    if (!v2 || view !== 'main' || !name) return undefined;
    let vivo = true;
    const revisar = (forzar) => {
      if (!forzar && Date.now() - comunidadAt.current < 30000) return;
      comunidadAt.current = Date.now();
      apiEntreno.comunidad(name).then(r => {
        if (!vivo || !r || !r.ok || !Array.isArray(r.posts)) return;
        const sinVer = r.posts.filter(p => !p.visto);
        const semana = Date.now() - 7 * 86400000;
        setComunidad({ nuevas: sinVer.length, reciente: sinVer.some(p => Date.parse(p.publicado_en) >= semana) });
        const firma = r.posts.length ? r.posts.map(p => p.publicado_en).sort().slice(-1)[0] : null;
        if (firma) setFirmas(x => (x.dash === firma ? x : { ...x, dash: firma }));
      }).catch(() => {});
    };
    revisar(true);
    const alVolver = () => { if (document.visibilityState === 'visible') revisar(false); };
    const alVer = () => revisar(true);
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener('mt:comunidad-vista', alVer);
    return () => { vivo = false; document.removeEventListener('visibilitychange', alVolver); window.removeEventListener('mt:comunidad-vista', alVer); };
  }, [v2, view, name]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!v2 || view !== 'main' || !name || Date.now() - comunidadAt.current < 30000) return;
    comunidadAt.current = Date.now();
    apiEntreno.comunidad(name).then(r => {
      if (!r || !r.ok || !Array.isArray(r.posts)) return;
      const sinVer = r.posts.filter(p => !p.visto);
      setComunidad({ nuevas: sinVer.length, reciente: sinVer.some(p => Date.parse(p.publicado_en) >= Date.now() - 7 * 86400000) });
    }).catch(() => {});
  }, [seccionVista]);   // eslint-disable-line react-hooks/exhaustive-deps
  const initialLoadDone = useRef(false);
  // Copia viva de favoritesDeleted para closures async (pull del server).
  const favoritesDeletedRef = useRef([]);
  // Lápidas de historial borrado: 'YYYY-MM-DD' = día completo,
  // 'YYYY-MM-DD#<entryId>' = una comida puntual de ese día. Igual que
  // favoritesDeleted: sin esto, el pull de la nube resucitaría lo borrado
  // (la fusión toma el snapshot del server como base).
  const [historyDeleted, setHistoryDeleted] = useState([]);
  const historyDeletedRef = useRef([]);
  // Bitácora por día: última acción sobre un día pasado y CUÁNDO ocurrió —
  // { 'YYYY-MM-DD': { op: 'del'|'add', at: ISO } }. Resuelve el ciclo
  // borrar→re-registrar→se vuelve a borrar: entre lápida y re-registro GANA
  // LA ACCIÓN MÁS RECIENTE (en cada dispositivo y en el server).
  const [historyDayOps, setHistoryDayOps] = useState({});
  const historyDayOpsRef = useRef({});
  const cloudUserIdRef = useRef(null);
  const cloudSyncedFromServer = useRef(false);
  const cloudPushTimerRef = useRef(null);
  // Versión de la meta que este dispositivo ya conoce/aplicó: { at, by }.
  // Sirve para detectar cambios hechos por el coach (aviso en el chat) y para
  // que un push con metas viejas no pise una meta más nueva en el server.
  const goalsMetaRef = useRef(null);
  // Identidad estable para usar desde efectos sin re-suscribirlos (se
  // reasigna en cada render, mismo patrón que latestHandlersRef).
  const applyServerGoalsRef = useRef(() => {});
  // Recordatorios que el COACH deja visibles en la app (los escribe desde el
  // CRM vía coach-data action=reminders). Versionados con reminders_updated
  // {at, by} — mismo patrón anti-pisado que las metas.
  const [coachReminders, setCoachReminders] = useState([]);
  // Las notas sueltas que el coach escribía a mano desde Seguimiento (CRM) ya
  // no se muestran en ninguna parte de la app. Se siguen guardando y
  // sincronizando tal cual (nada se borra); solo no se pintan.
  const notasCoach = useMemo(() => coachReminders.filter(notaVisible), [coachReminders]);
  // Aprendizaje (el centro, en un iframe) tiene bajo su título los mismos
  // atajos que las otras secciones: le contamos cuántos avisos hay y abrimos
  // aquí lo que pide (la campanita o escribirle al coach).
  const avisosAprende = notasCoach.filter(r => !r.done_at).length + avisosSinLeer;
  useEffect(() => {
    const w = learningFrameRef.current && learningFrameRef.current.contentWindow;
    if (w) { try { w.postMessage({ tipo: 'em-avisos', n: avisosAprende }, '*'); } catch (e) { /* sin centro */ } }
  }, [avisosAprende, showLearning]);
  useEffect(() => {
    const alAtajo = (ev) => {
      const d = ev && ev.data;
      if (!d || d.tipo !== 'em-atajo') return;
      if (d.que === 'avisos') { haptic(8); setActiveModal('reminders'); }
      else if (d.que === 'coach' && WHATSAPP_COACH) window.open(`https://wa.me/${WHATSAPP_COACH}?text=${encodeURIComponent('Hola Mau!')}`, '_blank', 'noopener');
    };
    window.addEventListener('message', alAtajo);
    return () => window.removeEventListener('message', alAtajo);
  }, []);
  const remindersMetaRef = useRef(null);
  const applyServerRemindersRef = useRef(() => {});
  // Ediciones de comidas hechas por el COACH desde su dashboard (cola de
  // operaciones data.coach_day_edits escrita por coach-data action=day_edit).
  // Se aplican una sola vez por op (registro local de ids aplicados).
  const applyServerCoachEditsRef = useRef(() => {});
  // ACCIÓN PENDIENTE (tanda 2): cuando la app le hace una pregunta al cliente
  // ("¿para qué día muevo esa comida?"), aquí queda QUÉ se estaba haciendo.
  // La siguiente respuesta se resuelve contra esto: fechas y alimentos por
  // código (sin modelo), y el resto viaja al modelo CON el contexto de la
  // pregunta. Vive UN turno y expira a los 5 minutos — un mensaje que no
  // responde la pregunta simplemente la cancela.
  const pendingActionRef = useRef(null);
  const scrollRef = useRef(null);
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const voiceInputRef = useRef(false);
  // API imperativa de la barra de entrada (componente aislado InputBar).
  // Teclear ya NO re-renderiza este componente gigante: el texto vive en
  // InputBar y el padre solo lo lee/escribe a través de este ref.
  const inputApiRef = useRef(null);
  const actionsSheetRef = useRef(null);
  const navBarRef = useRef(null);
  const inputBarRef = useRef(null);
  // Espejos del tab activo y del Recetario para los helpers de DOM directo
  // (callbacks con deps=[] que no ven el estado fresco).
  const tabRef = useRef(null);
  const showRecetarioRef = useRef(false);
  const showLearningRef = useRef(false);
  const showTrainingRef = useRef(false);
  const showDashRef = useRef(false);
  const headerRef = useRef(null);
  const goalsCardRef = useRef(null);
  // El SCROLLER del chat: la página NO scrollea (body congelado); solo este
  // contenedor. Es la arquitectura de los chats nativos — con el body quieto,
  // el teclado de iOS ya no tiene un layout viewport que desplazar y el
  // header/tarjeta/barra dejan de vibrar al scrollear escribiendo.
  const chatScrollRef = useRef(null);
  const chatBandRef = useRef(null);
  const colocarRef = useRef(null);
  const headerHRef = useRef(0);

  // Closes the actions sheet INSTANTLY via direct DOM mutation + paint flush,
  // before letting React run its expensive re-render. On mobile the parent
  // component takes 1-2s to reconcile; without this, the user sees the menu
  // "frozen" for those seconds, AND the input/nav bars stay hidden during
  // that gap. We toggle their display directly to keep the UI in sync.
  const closeActionsSheet = useCallback(() => {
    if (actionsSheetRef.current) actionsSheetRef.current.style.display = 'none';
    // La barra de entrada solo vuelve si estamos en la pestaña CHAT — en Hoy
    // el input no existe y forzar display:block lo hacía aparecer encima de
    // la vista (el DOM directo debe respetar la pestaña activa).
    if (inputBarRef.current) inputBarRef.current.style.display = (tabRef.current === 'chat' && !showRecetarioRef.current && !showLearningRef.current && !showTrainingRef.current && !showDashRef.current) ? 'block' : 'none';
    if (navBarRef.current) navBarRef.current.style.display = '';
    // El sync de estado va en startTransition: React 18 lo marca como no
    // urgente y cede al paint, así el tap se siente instantáneo.
    startTransition(() => setActionsExpanded(false));
  }, []);

  // Identidades estables para props de componentes memoizados (ver InputBar).
  const latestHandlersRef = useRef({});
  const stableSend = useCallback((t) => latestHandlersRef.current.handleSend?.(t), []);
  const stableStartVoice = useCallback(() => latestHandlersRef.current.startVoice?.(), []);
  const stableStopVoice = useCallback(() => latestHandlersRef.current.stopVoice?.(), []);
  // Escribiendo en el chat: la barra de módulos se esconde mientras el campo
  // tiene el foco y vuelve al enviar (o al salir del campo). No depende de
  // adivinar el teclado por el alto de la pantalla, que en el iPhone con la
  // app agregada a inicio no siempre cambia.
  const escribiendoRef = useRef(false);
  const marcarEscribiendo = useCallback((si) => {
    escribiendoRef.current = si;
    if (colocarRef.current) colocarRef.current();
  }, []);
  const stableFocusInput = useCallback(() => { setActionsExpanded(false); marcarEscribiendo(true); }, [marcarEscribiendo]);
  const stableBlurInput = useCallback(() => marcarEscribiendo(false), [marcarEscribiendo]);

  // Herramientas que ACTÚAN sobre el chat (repetir ayer, resumen del día,
  // proporciones): si se abrieron desde Hoy o Recetario, primero llevan al
  // cliente al chat — si no, la acción ocurre "detrás" y parece que la app
  // no hizo nada. Actualiza también los espejos ref para que el cierre por
  // DOM directo (closeActionsSheet) ya vea el destino correcto.
  const goToChat = useCallback(() => {
    showRecetarioRef.current = false;
    showLearningRef.current = false;
    showTrainingRef.current = false;
    showDashRef.current = false;
    tabRef.current = 'chat';
    setShowRecetario(false);
    setShowLearning(false);
    setShowTraining(false);
    setShowDash(false);
    setTab('chat');
  }, []);

  const openActionsSheet = useCallback(() => {
    if (actionsSheetRef.current) actionsSheetRef.current.style.display = 'flex';
    if (inputBarRef.current) inputBarRef.current.style.display = 'none';
    if (navBarRef.current) navBarRef.current.style.display = 'none';
    startTransition(() => setActionsExpanded(true));
  }, []);

  const today = getLocalDate();

  useEffect(() => {
    (async () => {
      try {
        const [goalsRes, nameRes, lastDayRes, histRes, histDetailRes, favRes, msgsRes, perfectRes, freqRes, wellRes, favIngRes, goalsUpdRes, favDelRes, histDelRes, coachRemRes, remMetaRes, dayOpsRes, novedadesRes] = await Promise.all([
          window.storage.get('goals').catch(() => null),
          window.storage.get('name').catch(() => null),
          window.storage.get('lastDay').catch(() => null),
          window.storage.get('history').catch(() => null),
          window.storage.get('historyDetail').catch(() => null),
          window.storage.get('favorites').catch(() => null),
          window.storage.get('messages').catch(() => null),
          window.storage.get('perfectDays').catch(() => null),
          window.storage.get('frequentItems').catch(() => null),
          window.storage.get('wellbeing').catch(() => null),
          window.storage.get('favoriteIngredients').catch(() => null),
          window.storage.get('goalsUpdated').catch(() => null),
          window.storage.get('favoritesDeleted').catch(() => null),
          window.storage.get('historyDeleted').catch(() => null),
          window.storage.get('coachReminders').catch(() => null),
          window.storage.get('remindersMeta').catch(() => null),
          window.storage.get('historyDayOps').catch(() => null),
          window.storage.get('novedadesVistas').catch(() => null),
        ]);

        if (favDelRes?.value) {
          try {
            const dels = JSON.parse(favDelRes.value);
            if (Array.isArray(dels)) { favoritesDeletedRef.current = dels; setFavoritesDeleted(dels); }
          } catch (e) {}
        }

        if (histDelRes?.value) {
          try {
            const dels = JSON.parse(histDelRes.value);
            if (Array.isArray(dels)) { historyDeletedRef.current = dels; setHistoryDeleted(dels); }
          } catch (e) {}
        }

        if (novedadesRes?.value) {
          try {
            const v = JSON.parse(novedadesRes.value);
            if (Array.isArray(v)) { novedadesVistasRef.current = v; setNovedadesVistas(v); }
          } catch (e) {}
        }
        setNovedadesListo(true);

        if (dayOpsRes?.value) {
          try {
            const ops = JSON.parse(dayOpsRes.value);
            if (ops && typeof ops === 'object') { historyDayOpsRef.current = ops; setHistoryDayOps(ops); }
          } catch (e) {}
        }

        if (coachRemRes?.value) {
          try {
            const rem = JSON.parse(coachRemRes.value);
            if (Array.isArray(rem)) setCoachReminders(rem);
          } catch (e) {}
        }
        if (remMetaRes?.value) {
          try { remindersMetaRef.current = JSON.parse(remMetaRes.value); } catch (e) {}
        }

        if (goalsUpdRes?.value) {
          try { goalsMetaRef.current = JSON.parse(goalsUpdRes.value); } catch (e) {}
        }

        let storedHistory = histRes?.value ? JSON.parse(histRes.value) : {};
        let storedHistoryDetail = histDetailRes?.value ? JSON.parse(histDetailRes.value) : {};
        const storedName = nameRes?.value ? JSON.parse(nameRes.value) : '';
        const storedFav = favRes?.value ? JSON.parse(favRes.value) : [];
        let storedMsgs = msgsRes?.value ? JSON.parse(msgsRes.value) : [];
        const storedPerfect = perfectRes?.value ? JSON.parse(perfectRes.value) : [];
        const lastDay = lastDayRes?.value ? JSON.parse(lastDayRes.value) : null;

        // MIGRATION: collect all entry IDs from today + all historical days, drop orphan messages
        const todayRawRes = await window.storage.get(`day:${today}`).catch(() => null);
        const todayRawEntries = todayRawRes?.value ? JSON.parse(todayRawRes.value) : [];
        const allEntryIds = new Set(todayRawEntries.map(e => e.id));
        Object.values(storedHistoryDetail).forEach(arr => {
          (arr || []).forEach(e => allEntryIds.add(e.id));
        });
        const beforeCount = storedMsgs.length;
        storedMsgs = storedMsgs.filter(m => {
          if ((m.isLogged || m.isAppended) && m.entryId) return allEntryIds.has(m.entryId);
          return true;
        });
        if (storedMsgs.length !== beforeCount) {
          await window.storage.set('messages', JSON.stringify(storedMsgs)).catch(() => {});
        }

        if (lastDay && lastDay !== today) {
          const prevDayRes = await window.storage.get(`day:${lastDay}`).catch(() => null);
          const prevWaterRes = await window.storage.get(`water:${lastDay}`).catch(() => null);
          let yesterdayTotals = null;
          if (prevDayRes?.value) {
            const prevEntries = JSON.parse(prevDayRes.value);
            const totals = prevEntries.reduce((acc, e) => ({
              kcal: acc.kcal + (e.kcal || 0),
              p: acc.p + (e.p || 0),
              c: acc.c + (e.c || 0),
              g: acc.g + (e.g || 0),
            }), { kcal: 0, p: 0, c: 0, g: 0 });
            totals.water = prevWaterRes?.value ? JSON.parse(prevWaterRes.value) : 0;
            storedHistory[lastDay] = totals;
            storedHistoryDetail[lastDay] = prevEntries;
            yesterdayTotals = totals;
            await window.storage.set('history', JSON.stringify(storedHistory));
            await window.storage.set('historyDetail', JSON.stringify(storedHistoryDetail));
          }
          silenciarSumaRef.current = true;
          setEntries([]);
          setWater(0);

          const separator = { role: 'system', isDaySeparator: true, date: today, ts: Date.now() };
          const goalsRef = goalsRes?.value ? JSON.parse(goalsRes.value) : null;
          // Days elapsed since last use (for recovery messaging)
          let gapDays = 1;
          try {
            const [ly, lm, ld] = lastDay.split('-').map(Number);
            const [ty, tm, td] = today.split('-').map(Number);
            const diff = Math.round((new Date(ty, tm - 1, td) - new Date(ly, lm - 1, ld)) / 86400000);
            if (Number.isFinite(diff) && diff > 0) gapDays = diff;
          } catch (e) {}
          const greeting = {
            role: 'assistant',
            content: composeDayOpening(storedName, yesterdayTotals, goalsRef, { gapDays, hour: new Date().getHours() }),
            isWelcomeHints: !storedMsgs.length
          };
          setMessages([...storedMsgs, separator, greeting]);
        } else {
          const todayRes = await window.storage.get(`day:${today}`).catch(() => null);
          const todayWaterRes = await window.storage.get(`water:${today}`).catch(() => null);
          if (todayRes?.value) { silenciarSumaRef.current = true; setEntries(JSON.parse(todayRes.value)); }
          if (todayWaterRes?.value) setWater(JSON.parse(todayWaterRes.value));
          if (storedMsgs.length > 0) setMessages(storedMsgs);
        }

        await window.storage.set('lastDay', JSON.stringify(today));
        setHistory(storedHistory);
        setHistoryDetail(storedHistoryDetail);
        setFavorites(storedFav);
        if (storedName) setName(storedName);
        if (storedPerfect.includes(today)) setPerfectDayShown(true);
        if (freqRes?.value) {
          try { setFrequentItems(JSON.parse(freqRes.value)); } catch (e) {}
        }
        if (wellRes?.value) {
          try { setWellbeing(JSON.parse(wellRes.value)); } catch (e) {}
        }
        if (favIngRes?.value) {
          try { setFavoriteIngredients(JSON.parse(favIngRes.value)); } catch (e) {}
        }

        // La puerta de entrada es el NOMBRE, no las metas: el cliente ya no
        // define su meta (la carga el coach y puede tardar), así que un
        // cliente con nombre pero sin meta entra igual a la app — antes
        // rebotaba a la bienvenida en cada apertura.
        if (goalsRes?.value || storedName) {
          if (goalsRes?.value) setGoals(JSON.parse(goalsRes.value));
          setView('main');
          if (storedMsgs.length === 0 && (!lastDay || lastDay === today)) {
            setMessages([{
              role: 'assistant',
              content: storedName
                ? `${storedName.split(' ')[0]}, todo en orden. Listo cuando quieras registrar.`
                : 'Todo en orden. Listo cuando quieras registrar.',
              isWelcomeHints: true,
              ts: Date.now()
            }]);
          }
        } else {
          setView('welcome');
        }
      } catch (e) {
        setView('welcome');
      } finally {
        initialLoadDone.current = true;
      }
    })();
  }, []);

  // ───────────────────────────────────────────────────────────────────────
  // CLOUD SYNC con Supabase (vía /api/sync)
  //
  // Estrategia:
  //  1. Cargar/generar un UUID anónimo en localStorage. Sirve como user_id.
  //  2. Mostrar consentimiento la primera vez. Sin consent, no sale nada.
  //  3. Si el server tiene datos para ese UUID, los aplicamos al state local
  //     (caso: usuario perdió la caché y recupera todo).
  //  4. Si el server no tiene nada, hacemos un primer push con los datos
  //     locales (caso: migración invisible de cliente existente).
  //  5. Cada cambio en colecciones críticas (favoritos, ingredientes,
  //     historial, etc.) dispara un push debounced 3s.
  //
  // Si el endpoint falla (sin red, env vars ausentes, etc.) la app sigue
  // funcionando normal con localStorage; el sync se reintenta en el próximo
  // cambio.
  // ───────────────────────────────────────────────────────────────────────

  // Carga el consentimiento guardado al arrancar
  useEffect(() => {
    try {
      const saved = localStorage.getItem('cloudConsent');
      if (saved === 'accepted' || saved === 'declined') setCloudConsent(saved);
    } catch (e) {}
  }, []);

  // Una vez que la carga local terminó Y hay consentimiento, hace pull del server.
  // Depende también de `view` porque cuando el consentimiento ya estaba guardado,
  // cloudConsent se acepta ANTES de que la carga local async termine: con solo
  // [cloudConsent] este efecto corría una vez con initialLoadDone=false y no se
  // re-ejecutaba nunca — sin pull inicial y sin cloudUserIdRef (el sondeo de
  // metas y el push dependían de él). view cambia de 'loading' a 'main'/'welcome'
  // justo cuando la carga termina, así que re-dispara el intento en el momento
  // correcto. cloudPullStartedRef evita repetir el pull en cambios de view.
  const cloudPullStartedRef = useRef(false);
  // Cuándo terminó de traer y fusionar la cuenta de la nube. La mudanza sube
  // TODO solo después: el servidor reemplaza el historial con lo que llega, y
  // subir antes de fusionar pisaría lo que esté en la nube y no aquí.
  const pullListoRef = useRef(0);
  // Si el pull se cancela con la respuesta ya en camino (cambió la vista), se
  // vuelve a pedir: antes se soltaba el guard pero el efecto ya había corrido
  // para la vista nueva, y lo que traía el servidor (recordatorios del coach,
  // metas, ediciones) no se aplicaba hasta el siguiente cambio de vista.
  const [pullReintento, setPullReintento] = useState(0);
  useEffect(() => {
    if (!initialLoadDone.current || cloudConsent !== 'accepted') return;
    if (cloudPullStartedRef.current) return;
    cloudPullStartedRef.current = true;
    let cancelled = false;

    (async () => {
      // Cargar el UUID local; si NO existe, ANTES de inventar uno nuevo se
      // pregunta al server si ya hay una cuenta con este NOMBRE. Es la clave
      // de "Agregar a inicio" en iPhone (el almacén es SEPARADO de Safari) y
      // de los teléfonos nuevos: sin esto se generaba un uid virgen y el
      // cliente veía chat/favoritos/historial vacíos ("se me borró todo").
      let uid = null;
      try { uid = localStorage.getItem('cloudUserId'); } catch (e) {}
      if (!uid) {
        if (!name) {
          // Aún no hay nombre (onboarding a medias): no crear identidad
          // todavía. Se libera el guard y se reintenta cuando lo haya.
          cloudPullStartedRef.current = false;
          return;
        }
        try {
          const ri = await fetch(`/api/sync?identity_for=${encodeURIComponent(name)}`);
          if (ri.ok) {
            const di = await ri.json();
            if (di && di.user_id) uid = di.user_id; // cuenta existente: adoptarla
            // di.user_id === null → el server confirmó que NO hay cuenta con
            // este nombre: crear una nueva abajo es seguro.
          } else {
            // No se pudo VERIFICAR (server caído): no inventar una identidad
            // nueva a ciegas — partiría la cuenta en dos. Reintento luego.
            cloudPullStartedRef.current = false;
            return;
          }
        } catch (e) {
          cloudPullStartedRef.current = false;
          return;
        }
      }
      if (!uid) {
        uid = (typeof crypto !== 'undefined' && crypto.randomUUID)
          ? crypto.randomUUID()
          : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
              const r = Math.random() * 16 | 0;
              return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
            });
      }
      try { localStorage.setItem('cloudUserId', uid); } catch (e) {}
      cloudUserIdRef.current = uid;

      try {
        const r = await fetch(`/api/sync?user_id=${uid}`);
        if (!r.ok) { cloudPullStartedRef.current = false; return; }
        const row = await r.json();
        // Cancelado (cambio de vista con el fetch en vuelo): NO empujar el
        // estado local — el server puede tener data aún sin fusionar y el
        // push la pisaría (teléfono nuevo = pisarla con vacío). Se libera el
        // guard para que el próximo cambio de vista reintente el pull.
        if (cancelled) { cloudPullStartedRef.current = false; setPullReintento(n => n + 1); return; }
        if (!row || !row.data) {
          // Server vacío → primer push con datos locales (migración invisible)
          pullListoRef.current = Date.now();
          schedulePushToCloud(0);
          return;
        }
        // Aplicar datos del server fusionando con el estado local. La data del
        // server NO debe pisar archivos recién creados localmente (por ejemplo,
        // el día de ayer que acabamos de archivar en el efecto de carga). Para
        // cada fecha de history/historyDetail, si la tenemos local y no en el
        // server, ese día sobrevive. Además, si el server trae `today_entries`
        // con fecha distinta a la actual del dispositivo, eso es data de un día
        // anterior que nunca llegó a archivarse en history en el server — lo
        // archivamos ahora antes de aplicar.
        const d = row.data;
        cloudSyncedFromServer.current = true;
        // FUSIONAR, nunca reemplazar. Antes el server PISABA el estado local
        // (setFavorites(d.favorites) directo): si el server tenía una copia
        // vieja o vacía —p. ej. el primer push se hizo con la app recién
        // instalada—, cada apertura de la app borraba los favoritos e
        // ingredientes que el cliente había guardado en su teléfono, y el
        // siguiente push consolidaba la pérdida. Era la causa de "guardé mis
        // ingredientes y hoy aparece vacío".
        // Lápidas: unión de las locales + las del server. Un id con lápida es
        // un borrado EXPLÍCITO del cliente (en este u otro dispositivo) y se
        // respeta en ambas direcciones; todo lo demás sobrevive a la fusión.
        const serverFavDeleted = Array.isArray(d.favoritesDeleted) ? d.favoritesDeleted : [];
        if (serverFavDeleted.length > 0) {
          const mergedDels = Array.from(new Set([...favoritesDeletedRef.current, ...serverFavDeleted])).slice(-300);
          favoritesDeletedRef.current = mergedDels;
          setFavoritesDeleted(mergedDels);
        }
        if ((Array.isArray(d.favorites) && d.favorites.length > 0) || serverFavDeleted.length > 0) {
          const dead = new Set([...favoritesDeletedRef.current, ...serverFavDeleted]);
          setFavorites(local => {
            const byId = new Map((local || []).filter(f => !dead.has(f.id)).map(f => [f.id, f]));
            for (const f of (Array.isArray(d.favorites) ? d.favorites : [])) {
              if (f && f.id != null && !byId.has(f.id) && !dead.has(f.id)) byId.set(f.id, f);
            }
            return Array.from(byId.values());
          });
        }
        if (Array.isArray(d.novedades_vistas) && d.novedades_vistas.length > 0) {
          setNovedadesVistas(local => Array.from(new Set([...(local || []), ...d.novedades_vistas])));
        }
        if (Array.isArray(d.favoriteIngredients) && d.favoriteIngredients.length > 0) {
          setFavoriteIngredients(local => Array.from(new Set([...(local || []), ...d.favoriteIngredients])));
        }

        // Construir un archivo "rescatado" del today_entries server cuando ese
        // today ya quedó en el pasado (rollover ocurrido entre dispositivos o
        // sesiones).
        const cloudToday = d.today;
        const cloudEntries = Array.isArray(d.today_entries) ? d.today_entries : null;
        const cloudTotals = d.today_totals;
        const cloudWater = d.today_water || 0;
        const todayLocal = getLocalDate();
        const archiveFromCloud = (cloudToday && cloudToday !== todayLocal && cloudEntries && cloudEntries.length > 0);

        // Lápidas de historial + bitácora por día. La bitácora (op del/add
        // con fecha) manda sobre las lápidas: entre "borrado" y "re-registro"
        // GANA LA ACCIÓN MÁS RECIENTE. Sin esto, un día borrado y luego
        // re-registrado se volvía a borrar en cada sync (bug días 20/24).
        const serverHistDeleted = Array.isArray(d.historyDeleted) ? d.historyDeleted : [];
        const serverDayOps = (d.historyDayOps && typeof d.historyDayOps === 'object') ? d.historyDayOps : {};
        // Fusión de bitácoras local+server: por día, la marca más reciente
        const mergedOps = { ...historyDayOpsRef.current };
        for (const [day, op] of Object.entries(serverDayOps)) {
          if (!op || !op.at) continue;
          if (!mergedOps[day] || String(op.at) > String(mergedOps[day].at || '')) mergedOps[day] = op;
        }
        // Poda: solo interesan los últimos ~200 días con actividad de borrado
        const opDays = Object.keys(mergedOps).sort();
        if (opDays.length > 200) for (const day of opDays.slice(0, opDays.length - 200)) delete mergedOps[day];
        historyDayOpsRef.current = mergedOps;
        setHistoryDayOps(mergedOps);
        // Lápidas legadas (unión), PERO un día cuya última acción fue 'add'
        // queda vivo: su lápida DE DÍA COMPLETO se descarta. Las de comidas
        // sueltas (fecha#id) se conservan — refieren a ids ya inexistentes
        // en un día re-registrado (inofensivas) y sí protegen borrados de
        // comidas puntuales hechos después del re-registro.
        const rawDels = new Set([...historyDeletedRef.current, ...serverHistDeleted]);
        const histDead = new Set(Array.from(rawDels).filter(t => {
          if (t.includes('#')) return true;
          return !(mergedOps[t] && mergedOps[t].op === 'add');
        }));
        // Días con op 'del' explícita también cuentan como muertos
        for (const [day, op] of Object.entries(mergedOps)) {
          if (op && op.op === 'del') histDead.add(day);
        }
        const mergedHDels = Array.from(histDead).slice(-400);
        historyDeletedRef.current = mergedHDels;
        setHistoryDeleted(mergedHDels);
        const histDeadDays = new Set(Array.from(histDead).filter(t => !t.includes('#')));

        if (d.history && typeof d.history === 'object') {
          setHistory(local => {
            const merged = { ...(d.history || {}) };
            // Local wins para fechas que el server no tenga (recién archivadas)
            for (const date of Object.keys(local || {})) {
              if (!merged[date]) merged[date] = local[date];
            }
            // Rescate del today_entries server si quedó en el pasado
            if (archiveFromCloud && !merged[cloudToday]) {
              const tot = cloudTotals || cloudEntries.reduce((acc, e) => ({
                kcal: acc.kcal + (e.kcal || 0),
                p: acc.p + (e.p || 0),
                c: acc.c + (e.c || 0),
                g: acc.g + (e.g || 0),
              }), { kcal: 0, p: 0, c: 0, g: 0 });
              merged[cloudToday] = { ...tot, water: cloudWater };
            }
            for (const day of histDeadDays) delete merged[day];
            return merged;
          });
        }
        if (d.historyDetail && typeof d.historyDetail === 'object') {
          setHistoryDetail(local => {
            const merged = { ...(d.historyDetail || {}) };
            for (const date of Object.keys(local || {})) {
              if (!merged[date]) merged[date] = local[date];
            }
            if (archiveFromCloud && !merged[cloudToday]) {
              merged[cloudToday] = cloudEntries;
            }
            for (const day of Object.keys(merged)) {
              if (histDeadDays.has(day)) { delete merged[day]; continue; }
              const arr = merged[day];
              if (Array.isArray(arr) && histDead.size) {
                const filtered = arr.filter(e => !histDead.has(`${day}#${e?.id}`));
                if (filtered.length !== arr.length) merged[day] = filtered;
              }
            }
            return merged;
          });
        }
        // CHAT: en un dispositivo NUEVO (localmente solo está el saludo del
        // día) se adopta la conversación guardada en la nube — el cliente
        // reencuentra su chat tal cual. En un dispositivo con chat propio en
        // marcha NO se toca nada (regla: solo si hay menos de 4 burbujas).
        if (Array.isArray(d.messages) && d.messages.length > 0) {
          setMessages(local => (Array.isArray(local) && local.length < 4)
            ? d.messages.slice(-200)
            : local);
        }
        aplicarPrefsDispositivo(d.prefs_dispositivo);
        // La vista (completa o compacta): si el coach la cambió en el CRM.
        adoptarVistaNube(d.vista_app);
        // Menús del Recetario: si en este teléfono no hay, se traen los de la cuenta.
        if (Array.isArray(d.recetario_menus) && d.recetario_menus.length) {
          try { if (!localStorage.getItem('mt:menus_guardados')) localStorage.setItem('mt:menus_guardados', JSON.stringify(d.recetario_menus)); } catch (e) {}
        }
        // Recetas favoritas: gana la lista más nueva (de este teléfono o de la cuenta).
        adoptarFavoritasNube(d.recetas_favoritas);
        if (d.frequentItems && typeof d.frequentItems === 'object') {
          // Fusión: gana la entrada con más registros (count más alto)
          setFrequentItems(local => {
            const merged = { ...d.frequentItems };
            for (const [k, v] of Object.entries(local || {})) {
              if (!merged[k] || (v.count || 0) > (merged[k].count || 0)) merged[k] = v;
            }
            return merged;
          });
        }
        if (d.wellbeing && typeof d.wellbeing === 'object') {
          // Fusión por fecha: lo local gana en conflicto (es lo más reciente)
          setWellbeing(local => ({ ...d.wellbeing, ...(local || {}) }));
        }
        applyServerGoalsRef.current(d.goals, d.goals_updated);
        applyServerRemindersRef.current(d.coach_reminders, d.reminders_updated);
        // Ediciones del coach: se aplican DESPUÉS de que los merges de arriba
        // asienten estado (el aplicador lee historyDetail/entries del render
        // vigente; correr en el mismo tick usaría los valores pre-merge y
        // podría pisar el día fusionado). El ref siempre apunta a la versión
        // del último render, así que el timeout lee estado fresco.
        if (Array.isArray(d.coach_day_edits) && d.coach_day_edits.length > 0) {
          const ceOps = d.coach_day_edits;
          setTimeout(() => { try { applyServerCoachEditsRef.current(ceOps); } catch (e) {} }, 1200);
        }
        if (Array.isArray(d.goals_history) && d.goals_history.length > 0) setGoalsHistory(d.goals_history);
        if (typeof d.name === 'string' && d.name) setName(d.name);
        pullListoRef.current = Date.now();
        // Copia completa al abrir: ya fusionado todo, se sube el paquete entero
        // (con las preferencias del teléfono) aunque nada haya cambiado.
        setTimeout(() => { try { subirNubeRef.current && subirNubeRef.current(); } catch (e) {} }, 2500);
        // Primera vez en la dirección nueva (recién llegada, o la app ya
        // instalada en la pantalla de inicio): le cuenta lo que encontró en su
        // cuenta, para que vea que no se perdió nada. Una sola vez.
        if (enDireccionNueva() && !localStorage.getItem('mt:comprobacionVista')) {
          const diasCon = new Set([
            ...Object.keys(d.historyDetail || {}).filter(k => Array.isArray(d.historyDetail[k]) && d.historyDetail[k].length),
            ...Object.keys(d.history || {}).filter(k => d.history[k] && (d.history[k].kcal || 0) > 0),
          ]);
          if (Array.isArray(d.today_entries) && d.today_entries.length && d.today) diasCon.add(d.today);
          const dias = diasCon.size;
          setTimeout(async () => {
            let entrenos = null;
            try {
              const { api } = await import('./entrenoDatos.js');
              const r = await api.conteo(d.name || name);
              entrenos = r && Number.isFinite(r.entrenos_total) ? r.entrenos_total : null;
            } catch (e) {}
            setLlegadaCuenta({ dias, entrenos });
          }, 0);
        }
      } catch (e) {
        // Falló el pull (red): liberar el guard para poder reintentar — el
        // pull es una fusión idempotente, repetirlo es seguro.
        cloudPullStartedRef.current = false;
      }
    })();

    return () => { cancelled = true; };
  }, [cloudConsent, view, name, pullReintento]);

  // Aplica metas que llegan del server (pull inicial o sondeo periódico).
  // Van versionadas con goals_updated { at, by }: solo se aplican si son más
  // nuevas que las que este dispositivo ya conoce. Si el cambio lo hizo el
  // coach, se avisa en el chat — el cliente se entera apenas entra (o mientras
  // usa la app), sin refresh. Solo cambia la meta: historial, chat, favoritos
  // y todo lo demás quedan intactos; anillos y recetario se ajustan solos
  // porque leen `goals` del estado.
  applyServerGoalsRef.current = (serverGoals, serverMeta) => {
    if (!serverGoals || typeof serverGoals !== 'object') return;
    const knownAt = goalsMetaRef.current?.at || '';
    const serverAt = serverMeta?.at || '';
    if (serverMeta && serverAt) {
      if (serverAt <= knownAt) return; // ya la tenemos (o tenemos una más nueva)
      goalsMetaRef.current = serverMeta;
      window.storage.set('goalsUpdated', JSON.stringify(serverMeta)).catch(() => {});
      setGoals(serverGoals);
      window.storage.set('goals', JSON.stringify(serverGoals)).catch(() => {});
      // Trazabilidad local: el cambio en vivo también entra al historial de
      // metas de este dispositivo (el server ya lo guardó por su lado).
      setGoalsHistory(prev => {
        const today = getLocalDate();
        const base = Array.isArray(prev) ? prev.filter(h => h.since !== today) : [];
        return [...base, { since: today, ...serverGoals }].sort((a, b) => (a.since < b.since ? -1 : 1));
      });
      if (serverMeta.by === 'coach') {
        const firstName = name ? name.split(' ')[0] : '';
        setMessages(m => [...m, {
          role: 'assistant',
          isAnnouncement: true,
          tag: 'Aviso de tu coach',
          content: `${firstName ? firstName + ', ' : ''}tu coach actualizó tu meta nutricional diaria: ${serverGoals.kcal} kcal · P ${serverGoals.p}g · C ${serverGoals.c}g · G ${serverGoals.g}g. Los anillos y el recetario ya quedaron ajustados a la nueva meta — tu historial y todos tus datos siguen intactos.`,
          ts: Date.now(),
        }]);
        haptic([20, 40, 20]);
      }
    } else if (!knownAt) {
      // Metas sin versión (datos de antes de este cambio): comportamiento
      // anterior — el server manda y se aplican directo, sin aviso.
      setGoals(serverGoals);
    }
  };

  // Aplica recordatorios del coach que llegan del server (pull inicial o el
  // mismo sondeo de metas). Solo se aplican si la versión del server es más
  // nueva que la local. NO se anuncian al abrir (ni en el chat ni en un
  // aviso): viven en «Recordatorios», con su contador. Lo que sí sale apenas
  // abre la app es lo que toca registrar hoy (peso, fotos, medidas: ver
  // AvisoRegistro.jsx) y el aviso de pago. El sello «visto» (seen_at) lo
  // pone abrir «Recordatorios».
  applyServerRemindersRef.current = (serverRem, serverMeta) => {
    if (!Array.isArray(serverRem)) return;
    const knownAt = remindersMetaRef.current?.at || '';
    const serverAt = serverMeta?.at || '';
    if (serverAt && serverAt <= knownAt) return; // ya tenemos esta versión (o una más nueva)
    remindersMetaRef.current = serverMeta || { at: new Date().toISOString(), by: 'coach' };
    window.storage.set('remindersMeta', JSON.stringify(remindersMetaRef.current)).catch(() => {});
    setCoachReminders(serverRem);
  };

  // Aplica las ediciones de comidas que el COACH hizo desde su dashboard
  // (agregar/quitar comidas en un día del cliente). Cada op se aplica UNA
  // sola vez (registro de ids aplicados en localStorage) y es idempotente
  // por id de comida: si el server ya la trajo aplicada en el pull, aquí
  // solo se marca como vista. Las ops de días distintos a hoy van al
  // historial; las de hoy tocan las comidas vivas del día.
  applyServerCoachEditsRef.current = (ops) => {
    if (!Array.isArray(ops) || ops.length === 0) return;
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem('mt:coachEditsApplied') || '[]'); } catch (e) {}
    const done = new Set(Array.isArray(seen) ? seen : []);
    const pending = ops
      .filter(o => o && o.id && typeof o.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.date) && !done.has(o.id))
      .sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')));
    if (pending.length === 0) return;
    const todayNow = getLocalDate();
    // Agrupar por día y aplicar CADA día en una sola pasada — llamar
    // removeEntryFromDate/addEntriesToDate varias veces sobre el mismo día
    // en el mismo tick pisaría los cambios (leen el estado del closure).
    const byDate = {};
    for (const op of pending) {
      (byDate[op.date] = byDate[op.date] || { adds: [], removeIds: [] });
      if (op.op === 'add' && op.entry && op.entry.id != null) byDate[op.date].adds.push(op.entry);
      else if (op.op === 'del' && op.entry_id != null) byDate[op.date].removeIds.push(op.entry_id);
      done.add(op.id);
    }
    const r1 = (n) => Math.round(n * 10) / 10;
    const noteLines = [];
    for (const [dateStr, { adds, removeIds }] of Object.entries(byDate)) {
      const removeSet = new Set(removeIds);
      if (dateStr === todayNow) {
        silenciarSumaRef.current = true;
        setEntries(es => {
          let next = es.filter(en => !removeSet.has(en.id));
          for (const en of adds) if (!next.some(x => x.id === en.id)) next = [...next, { ...en }];
          return next;
        });
        if (removeIds.length) setMessages(m => m.filter(msg => !removeSet.has(msg.entryId)));
      } else {
        const prev = Array.isArray(historyDetail[dateStr]) ? historyDetail[dateStr] : [];
        let next = prev.filter(en => !removeSet.has(en.id));
        for (const en of adds) if (!next.some(x => x.id === en.id)) next = [...next, { ...en }];
        if (next.length === 0) {
          removeDayFromHistory(dateStr);
        } else {
          const t = next.reduce((a, e) => ({ kcal: a.kcal + (e.kcal || 0), p: a.p + (e.p || 0), c: a.c + (e.c || 0), g: a.g + (e.g || 0) }), { kcal: 0, p: 0, c: 0, g: 0 });
          setHistoryDetail(hd => ({ ...hd, [dateStr]: next }));
          setHistory(h => ({ ...h, [dateStr]: { kcal: Math.round(t.kcal), p: r1(t.p), c: r1(t.c), g: r1(t.g), water: h[dateStr]?.water || 0 } }));
          // Lápidas: las comidas quitadas no deben resucitar desde otro
          // dispositivo; las agregadas levantan lápidas viejas de ese día.
          setHistoryDeleted(dels => {
            const addIds = new Set(adds.map(e => `${dateStr}#${e.id}`));
            const merged = new Set(dels.filter(t2 => t2 !== dateStr && !addIds.has(t2)));
            for (const id of removeIds) merged.add(`${dateStr}#${id}`);
            return Array.from(merged).slice(-400);
          });
          if (adds.length) setHistoryDayOps(o => ({ ...o, [dateStr]: { op: 'add', at: new Date().toISOString() } }));
        }
      }
      const dayLabel = dateStr === todayNow ? 'hoy' : new Date(dateStr + 'T12:00:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
      const parts = [];
      if (adds.length) parts.push(`agregó ${adds.map(e => `${e.meal || 'comida'} (${Math.round(e.kcal || 0)} kcal)`).join(', ')}`);
      if (removeIds.length) parts.push(`quitó ${removeIds.length === 1 ? 'una comida' : removeIds.length + ' comidas'}`);
      if (parts.length) noteLines.push(`• ${dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1)}: ${parts.join(' y ')}`);
    }
    try { localStorage.setItem('mt:coachEditsApplied', JSON.stringify(Array.from(done).slice(-200))); } catch (e) {}
    if (noteLines.length) {
      const firstName = name ? name.split(' ')[0] : '';
      setMessages(m => [...m, {
        role: 'assistant',
        isAnnouncement: true,
        tag: 'Ajuste de tu coach',
        content: `${firstName ? firstName + ', ' : ''}tu coach ajustó tu registro:\n${noteLines.join('\n')}\nLos totales de ${noteLines.length === 1 ? 'ese día' : 'esos días'} ya quedaron actualizados.`,
        ts: Date.now(),
      }]);
      haptic([20, 40, 20]);
    }
  };

  // Persistir recordatorios + marcar cumplido desde la app. El sello
  // {by:'cliente'} hace que el próximo push gane sobre la copia del server
  // y el coach vea el ✓ en su CRM en el próximo refresco.
  useEffect(() => {
    if (!initialLoadDone.current) return;
    window.storage.set('coachReminders', JSON.stringify(coachReminders)).catch(() => {});
  }, [coachReminders]);

  const toggleCoachReminder = useCallback((id) => {
    haptic(8);
    setCoachReminders(rs => rs.map(r => r.id === id
      ? (r.done_at
          ? { ...r, done_at: null, done_by: null }
          : { ...r, done_at: new Date().toISOString(), done_by: 'cliente', seen_at: r.seen_at || new Date().toISOString() })
      : r));
    remindersMetaRef.current = { at: new Date().toISOString(), by: 'cliente' };
    window.storage.set('remindersMeta', JSON.stringify(remindersMetaRef.current)).catch(() => {});
  }, []);

  // Al abrir "Mis recordatorios" cualquier pendiente sin sello queda VISTO
  // (cubre el caso de un anuncio mostrado en otro dispositivo).
  useEffect(() => {
    if (activeModal !== 'reminders') return;
    setCoachReminders(rs => {
      if (!rs.some(r => notaVisible(r) && !r.done_at && !r.seen_at)) return rs;
      const ahora = new Date().toISOString();
      remindersMetaRef.current = { at: ahora, by: 'cliente' };
      window.storage.set('remindersMeta', JSON.stringify(remindersMetaRef.current)).catch(() => {});
      return rs.map(r => (notaVisible(r) && !r.done_at && !r.seen_at) ? { ...r, seen_at: ahora } : r);
    });
  }, [activeModal]);

  // Sondeo de metas: mientras la app está abierta chequea cada 60s (y al
  // volver a primer plano) si el coach cambió la meta. Payload mínimo
  // (goals_only=1), así el cliente NO tiene que recargar para enterarse.
  useEffect(() => {
    if (view !== 'main' || cloudConsent !== 'accepted') return;
    let stopped = false;
    const check = async () => {
      // El pull inicial fija cloudUserIdRef; si aún no corrió, caemos al
      // localStorage directamente para no depender de ese orden.
      let uid = cloudUserIdRef.current;
      if (!uid) { try { uid = localStorage.getItem('cloudUserId'); } catch (e) {} }
      if (!uid || stopped) return;
      try {
        const r = await fetch(`/api/sync?user_id=${uid}&goals_only=1`);
        if (!r.ok) return;
        const row = await r.json();
        if (!stopped && row) {
          applyServerGoalsRef.current(row.goals, row.goals_updated);
          applyServerRemindersRef.current(row.coach_reminders, row.reminders_updated);
          applyServerCoachEditsRef.current(row.coach_day_edits);
        }
      } catch (e) {}
    };
    const interval = setInterval(check, 60000);
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { stopped = true; clearInterval(interval); document.removeEventListener('visibilitychange', onVisible); };
  }, [view, cloudConsent]);

  // Helper: empuja el snapshot completo al server, con debounce.
  // CRÍTICO: incluye también `entries` (comidas de HOY, antes de cerrar el día)
  // y `water` para que el coach lo vea EN TIEMPO REAL en su dashboard.
  // El backend reconstruye el history[today] cuando llega esto, así no
  // necesitamos esperar a que el cliente cambie de día.
  // Lo que se sube a la nube. Lo usan el guardado automático y la mudanza.
  const paqueteNube = () => {
    const todayTotals = entries.reduce((acc, e) => ({
      kcal: acc.kcal + (e.kcal || 0),
      p: acc.p + (e.p || 0),
      c: acc.c + (e.c || 0),
      g: acc.g + (e.g || 0),
    }), { kcal: 0, p: 0, c: 0, g: 0 });
    return {
      favorites, favoritesDeleted, favoriteIngredients, history, historyDetail, historyDeleted,
      historyDayOps,
      frequentItems, wellbeing, goals, name,
      coach_reminders: coachReminders,
      reminders_updated: remindersMetaRef.current || undefined,
      // Señales de dispositivo para el CRM: app instalada en
      // homescreen y push activado. `undefined` no viaja en el JSON,
      // y el server conserva el valor existente si no llega (así un
      // segundo dispositivo sin la marca no la borra).
      pwa_installed_at: (() => { try { return localStorage.getItem('mt:pwaInstalledAt') || undefined; } catch (e) { return undefined; } })(),
      push_enabled_at: (() => { try { return localStorage.getItem('mt:pushEnabledAt') || undefined; } catch (e) { return undefined; } })(),
      // Recorrido de la app visto (fecha; '1' si fue antes de guardar fecha).
      recorrido_at: (() => { try { return localStorage.getItem('mt:recorridoHecho') || undefined; } catch (e) { return undefined; } })(),
      // Menús armados en el Recetario. Viven en localStorage (no
      // necesitan cuenta), pero el coach no podía verlos desde el CRM.
      // Se mandan tal cual (son IDs de receta, pesan nada) y el
      // servidor conserva los del server si un dispositivo sincroniza
      // sin ellos — mismo patrón que las señales de dispositivo.
      // Versiones de novedades ya vistas: así la ventana no reaparece
      // al entrar desde otro teléfono.
      novedades_vistas: novedadesVistasRef.current.length ? novedadesVistasRef.current : undefined,
      // Recetas favoritas (la estrella): en la cuenta, para no perderlas al cambiar de celular.
      recetas_favoritas: favoritasParaNube(),
      recetario_menus: (() => {
        try {
          const raw = localStorage.getItem('mt:menus_guardados');
          if (!raw) return undefined;
          const arr = JSON.parse(raw);
          return Array.isArray(arr) && arr.length ? arr.slice(0, 60) : undefined;
        } catch (e) { return undefined; }
      })(),
      // Versión de la meta que este dispositivo conoce; el server la
      // compara y NO deja que un push viejo pise una meta más nueva
      // (p.ej. recién cambiada por el coach).
      goals_updated: goalsMetaRef.current || undefined,
      // CHAT: las últimas ~200 burbujas (las mismas que guarda el teléfono) también viajan a la nube. Sin
      // esto, un teléfono nuevo o la app instalada (Agregar a inicio)
      // recuperaba los DATOS pero el chat aparecía casi vacío — y la
      // conversación es parte de la memoria del asistente.
      messages: messages.slice(-200),
      // Preferencias que vivían solo en el teléfono (ver leerPrefsDispositivo).
      prefs_dispositivo: leerPrefsDispositivo(),
      // Ya abrió en la dirección nueva: el CRM lo muestra como «app nueva».
      app_nueva_at: (() => { try { return localStorage.getItem('mt:appNuevaAt') || undefined; } catch (e) { return undefined; } })(),
      // …y la tiene INSTALADA en la pantalla de inicio desde la dirección
      // nueva (la vieja instalada no cuenta): el CRM lleva esa cuenta.
      pwa_nueva_at: (() => { try { return localStorage.getItem('mt:pwaNuevaAt') || undefined; } catch (e) { return undefined; } })(),
      // Cómo la abrió esta vez: desde su ícono (instalada) o en una pestaña
      // del navegador. El CRM avisa a quién recordarle instalarla.
      abre_en: esAppInstalada() ? 'instalada' : 'navegador',
      // La vista que eligió (completa o compacta), con cuándo: el CRM la muestra.
      vista_app: leerVista() || undefined,
      abre_en_at: new Date().toISOString(),
      // En vivo: comidas y agua de HOY
      today,
      today_entries: entries,
      today_water: water,
      today_totals: todayTotals,
    };
  };
  // ── Mudanza a la dirección nueva ──────────────────────────────────────
  // 'aviso' (en la vieja) → 'guardando' → se abre la nueva, o 'error'.
  // 'llegada': ya en la nueva, recién llegada; explica cómo instalarla.
  const [mudanza, setMudanza] = useState(() => {
    try {
      if (enDireccionVieja()) return sessionStorage.getItem('mt:mudanzaLuego') ? null : 'aviso';
      const enPantallaDeInicio = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
      if (localStorage.getItem('mt:llegoDeMudanza') && !enPantallaDeInicio) return 'llegada';
    } catch (e) {}
    return null;
  });
  const primeraVez = view === 'main' && v2 && !!name && !!sesionV2 && !cuentaAbierta && !primeraVezVista && !mudanza && !recorrido;
  // Lote 28 (solo Mauro): quien ya está activo y nunca vio el recorrido
  // guiado: una vez, «¿Quieres repasar cómo usar la app?» (no en la compacta).
  const [repasoVisto, setRepasoVisto] = useState(repasoOfrecido);
  const repaso = lote25() && view === 'main' && v2 && !!name && !!sesionV2 && !cuentaAbierta && primeraVezVista && !mudanza && !recorrido && !compacta && !recorridoHecho() && !repasoVisto;
  // La encuesta de la app: una vez, desde su segunda semana (lo decide el
  // servidor). Después de la entrada y de cualquier otra ventana.
  const [encuesta, setEncuesta] = useState(false);
  useEffect(() => {
    if (view !== 'main' || !v2 || !name || encuestaPospuesta() || enVerComoEncuesta()) return;
    let vivo = true, t = null;
    apiEntreno.encuesta(name).then(r => {
      if (!vivo || !r || !r.toca) return;
      const mostrar = () => {
        if (!vivo) return;
        if (document.body.classList.contains('app-ready')) { t = setTimeout(() => vivo && setEncuesta(true), 900); return; }
        t = setTimeout(mostrar, 400);
      };
      mostrar();
    }).catch(() => {});
    return () => { vivo = false; clearTimeout(t); };
  }, [view, v2, name]);
  // Desde «Ver todo» del Dash («Cuéntame cómo te va con la app»).
  useEffect(() => {
    const abrir = () => setEncuesta(true);
    window.addEventListener('mt:abrirEncuesta', abrir);
    return () => window.removeEventListener('mt:abrirEncuesta', abrir);
  }, []);
  const verEncuesta = encuesta && view === 'main' && !cuentaAbierta && !primeraVez && !repaso && !mudanza && !recorrido;
  // Lo que encontró en la cuenta al llegar a la dirección nueva.
  const [llegadaCuenta, setLlegadaCuenta] = useState(null);
  useEffect(() => {
    if (!llegadaCuenta || mudanza) return;
    if (!(llegadaCuenta.dias > 0 || llegadaCuenta.entrenos > 0)) {
      try { localStorage.setItem('mt:comprobacionVista', String(Date.now())); } catch (e) {}
      return;
    }
    // Después de la pantalla de entrada (si no, sale tapada por ella).
    let t = null;
    const mostrar = () => {
      if (document.body.classList.contains('app-ready')) { t = setTimeout(() => setMudanza(m => m || 'comprobacion'), 450); return; }
      t = setTimeout(mostrar, 300);
    };
    mostrar();
    return () => clearTimeout(t);
  }, [llegadaCuenta, mudanza]);
  // Marca de «ya abrió en la dirección nueva» (la ve el coach en el CRM).
  useEffect(() => {
    try { if (enDireccionNueva() && !localStorage.getItem('mt:appNuevaAt')) localStorage.setItem('mt:appNuevaAt', new Date().toISOString()); } catch (e) {}
  }, []);
  const subirNubeRef = useRef(null);
  subirNubeRef.current = async () => {
    if (!cloudUserIdRef.current) return false;
    const r = await fetch('/api/sync', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: cloudUserIdRef.current, name, data: paqueteNube() }),
    });
    return r.ok;
  };
  // Sube TODO a la cuenta y solo entonces abre la dirección nueva. Si quien
  // se muda había dicho que no a la nube, este botón es su sí: el aviso lo
  // explica. Antes de subir se espera a que la cuenta de la nube se haya
  // traído y fusionado (ver pullListoRef).
  const mudarse = async () => {
    setMudanza('guardando');
    acceptCloudConsent();
    const esperar = (ms) => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 80 && !(cloudUserIdRef.current && pullListoRef.current); i++) await esperar(250);
    if (!cloudUserIdRef.current || !pullListoRef.current) { setMudanza('error'); return; }
    await esperar(1600);   // que asienten los merges y las ediciones del coach
    let ok = false;
    try { ok = await subirNubeRef.current(); } catch (e) {}
    // Series de entreno marcadas sin señal: que no se queden en este teléfono.
    try { const m = await import('./Entrenamiento.jsx'); if (m.vaciarCola) await m.vaciarCola(); } catch (e) {}
    if (!ok) { setMudanza('error'); return; }
    try { localStorage.setItem('mt:mudanzaHecha', String(Date.now())); } catch (e) {}
    window.location.href = urlDeLlegada(name);
  };

  const schedulePushToCloud = useCallback((delayMs = 3000) => {
    if (cloudConsent !== 'accepted' || !cloudUserIdRef.current) return;
    if (cloudPushTimerRef.current) clearTimeout(cloudPushTimerRef.current);
    cloudPushTimerRef.current = setTimeout(async () => {
      try {
        await fetch('/api/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: cloudUserIdRef.current,
            name,
            data: paqueteNube(),
          }),
        });
      } catch (e) {}
    }, delayMs);
  }, [cloudConsent, name, favorites, favoritesDeleted, favoriteIngredients, history, historyDetail, historyDeleted, historyDayOps, coachReminders, frequentItems, wellbeing, goals, entries, water, today, messages]);

  // Watch: cualquier cambio en colecciones críticas dispara un push debounced.
  // Incluimos `entries` y `water` para que se sincronicen en vivo, NO solo al cambiar de día.
  useEffect(() => {
    if (!initialLoadDone.current || cloudConsent !== 'accepted') return;
    schedulePushToCloud();
  }, [favorites, favoritesDeleted, favoriteIngredients, history, historyDetail, historyDeleted, historyDayOps, coachReminders, frequentItems, wellbeing, goals, name, entries, water, messages, cloudConsent, schedulePushToCloud]);

  // ── ¿Se muestra la ventana de novedades? ──────────────────────────────
  // Todas las condiciones tienen que darse. La primera es el interruptor:
  // con NOVEDADES.activo en false esto es siempre false y la app se
  // comporta como si la ventana no existiera.
  const mostrarNovedades = (
    NOVEDADES.activo === true &&
    !v2 &&                                   // la visual nueva no muestra este aviso viejo (estilo viejo y ya vencido)
    Array.isArray(NOVEDADES.items) && NOVEDADES.items.length > 0 &&
    view === 'main' &&                       // ya está dentro de la app
    cloudConsent !== null &&                 // no se apila sobre el consentimiento
    novedadesListo &&                        // ya se leyó lo que tenía guardado
    novedadesVistas.indexOf(NOVEDADES.version) === -1
  );

  // Al terminar de pasar las novedades se sella la versión. A partir de
  // aquí no vuelve a salir, ni en este teléfono ni en otro.
  const marcarNovedadesVistas = useCallback(() => {
    setNovedadesVistas(prev => (prev.indexOf(NOVEDADES.version) !== -1 ? prev : [...prev, NOVEDADES.version]));
  }, []);

  const acceptCloudConsent = useCallback(() => {
    try { localStorage.setItem('cloudConsent', 'accepted'); } catch (e) {}
    setCloudConsent('accepted');
  }, []);
  const declineCloudConsent = useCallback(() => {
    try { localStorage.setItem('cloudConsent', 'declined'); } catch (e) {}
    setCloudConsent('declined');
  }, []);

  // Instalación nueva (la dirección nueva, el iPhone tras «Agregar a inicio»,
  // un teléfono nuevo): si este nombre YA tiene cuenta en la nube es porque
  // antes dijo que sí a guardarla. Se recupera sola, sin volver a preguntar:
  // un «No» por despiste aquí le mostraba la app vacía («se me borró todo»).
  // Solo cuando aquí aún no ha decidido; un «No» dado en este teléfono se
  // respeta. El aviso de la nube espera a esta revisión.
  const [cuentaRevisada, setCuentaRevisada] = useState(false);
  useEffect(() => {
    if (view !== 'main' || cuentaRevisada) return;
    if (cloudConsent !== null || !name) { setCuentaRevisada(true); return; }
    let vivo = true;
    fetch(`/api/sync?identity_for=${encodeURIComponent(name)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (!vivo) return; if (d && d.user_id) acceptCloudConsent(); setCuentaRevisada(true); })
      .catch(() => { if (vivo) setCuentaRevisada(true); });
    return () => { vivo = false; };
  }, [view, cloudConsent, name, cuentaRevisada, acceptCloudConsent]);

  // Proactive favorites suggestion: if user has 3+ days with registrations and no favoriteIngredients, suggest once (dismissible)
  useEffect(() => {
    if (view !== 'main') return;
    if (favoriteIngredients.length > 0) return;
    if (Object.keys(history).length < 3) return;
    const check = async () => {
      const dismissedRes = await window.storage.get('favSuggestionDismissed').catch(() => null);
      if (dismissedRes?.value) return;
      const shownRes = await window.storage.get('favSuggestionShown').catch(() => null);
      if (shownRes?.value) return;
      await window.storage.set('favSuggestionShown', JSON.stringify(Date.now())).catch(() => {});
      const firstName = name ? name.split(' ')[0] : '';
      setMessages(m => [...m, {
        role: 'assistant',
        isFavSuggestion: true,
        content: `${firstName ? firstName + ', ' : ''}veo que ya llevas varios días registrando. Si me dices qué ingredientes sueles comprar, te puedo armar el día con eso cuando quieras y no pierdes tiempo decidiendo. ¿Te interesa?`,
        ts: Date.now()
      }]);
    };
    const t = setTimeout(check, 8000);
    return () => clearTimeout(t);
  }, [view, name, favoriteIngredients.length, history]);

  // Closing narrative: at 21:30+ (or on open after that), drop a coach-style end-of-day message once per day
  useEffect(() => {
    if (view !== 'main' || !goals) return;
    const check = async () => {
      const now = new Date();
      const isEvening = now.getHours() > 21 || (now.getHours() === 21 && now.getMinutes() >= 30);
      if (!isEvening) return;
      const key = `closingSent:${today}`;
      const sentRes = await window.storage.get(key).catch(() => null);
      if (sentRes?.value) return; // already sent today
      if (entries.length === 0) return; // no data to summarize
      // Recompute totals locally to avoid TDZ on outer `totals`
      const t = entries.reduce((acc, e) => ({
        kcal: acc.kcal + (e.kcal || 0),
        p: acc.p + (e.p || 0),
        c: acc.c + (e.c || 0),
        g: acc.g + (e.g || 0),
      }), { kcal: 0, p: 0, c: 0, g: 0 });
      const firstName = name ? name.split(' ')[0] : '';
      const intro = firstName ? `${firstName}, ` : '';
      const diff = (v, g) => v - g;
      const pDiff = diff(t.p, goals.p);
      const cDiff = diff(t.c, goals.c);
      const gDiff = diff(t.g, goals.g);
      const kDiff = diff(t.kcal, goals.kcal);
      const inRange = (v, g, tol = 0.07) => Math.abs(v - g) <= g * tol;
      const allInRange = inRange(t.kcal, goals.kcal) && inRange(t.p, goals.p) && inRange(t.c, goals.c) && inRange(t.g, goals.g);
      let narrative;
      if (allInRange) {
        narrative = `${intro}cerraste el día en línea con las cuatro metas. Día sólido. Mañana seguimos con el mismo ritmo.`;
      } else {
        const offs = [
          { name: 'proteína', diff: pDiff, unit: 'g' },
          { name: 'carbos', diff: cDiff, unit: 'g' },
          { name: 'grasas', diff: gDiff, unit: 'g' },
        ].sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
        const main = offs[0];
        const dir = main.diff > 0 ? 'por encima' : 'por debajo';
        const ajuste = main.diff > 0
          ? `mañana moderamos ${main.name} desde el desayuno`
          : `mañana sumamos ${main.name} desde el desayuno`;
        narrative = `${intro}cerraste con ${t.kcal} kcal (meta ${goals.kcal}, ${kDiff >= 0 ? '+' : ''}${kDiff}). ${main.name.charAt(0).toUpperCase() + main.name.slice(1)} quedó ${Math.abs(main.diff)}${main.unit} ${dir}. Plan: ${ajuste}.`;
      }
      setMessages(m => [...m, { role: 'assistant', content: narrative, ts: Date.now() }]);
      await window.storage.set(key, JSON.stringify(Date.now())).catch(() => {});
      // Also append gap suggestion if any macro is in deficit ≥25%
      maybeAppendGapSuggestion();
    };
    const timer = setTimeout(check, 6000);
    const interval = setInterval(check, 5 * 60 * 1000); // re-check every 5 min in case user is on app
    return () => { clearTimeout(timer); clearInterval(interval); };
  }, [view, name, today, goals, entries]);

  // Midnight watcher: detects day change while app is open, archives entries, resets rings
  useEffect(() => {
    if (view !== 'main') return;
    const checkDayChange = () => {
      const now = getLocalDate();
      if (now !== today) {
        // Archive current day's entries to history
        if (entries.length > 0) {
          const dayTotals = entries.reduce((acc, e) => ({
            kcal: acc.kcal + (e.kcal || 0),
            p: acc.p + (e.p || 0),
            c: acc.c + (e.c || 0),
            g: acc.g + (e.g || 0),
          }), { kcal: 0, p: 0, c: 0, g: 0 });
          setHistory(h => ({ ...h, [today]: { ...dayTotals, water } }));
          setHistoryDetail(hd => ({ ...hd, [today]: entries }));
        }
        // Reset for new day
        silenciarSumaRef.current = true;
        setEntries([]);
        setWater(0);
        setPerfectDayShown(false);
        setMessages(m => [
          ...m,
          { role: 'system', isDaySeparator: true, date: now, ts: Date.now() }
        ]);
        window.storage.set('lastDay', JSON.stringify(now)).catch(() => {});
        // Force re-render with new `today` by reloading; simpler: just leave anillos at 0 (totals recompute from entries)
      }
    };
    const interval = setInterval(checkDayChange, 30000); // every 30s
    return () => clearInterval(interval);
  }, [view, today, entries, water]);

  // Altura REAL del header. El header crece cuando el título o "Entrena con
  // Método" se parten en varias líneas (pantallas angostas, fuente grande del
  // sistema): con un top fijo de 40px la tarjeta de anillos quedaba METIDA
  // debajo del header. Se mide con ResizeObserver y la tarjeta y el padding
  // del contenido se calculan a partir de esta medida.
  const [headerH, setHeaderH] = useState(40);
  useEffect(() => {
    if (view !== 'main' || !headerRef.current) return;
    const el = headerRef.current;
    const measure = () => setHeaderH(el.offsetHeight || 40);
    measure();
    // En el iPhone, abriendo desde la pantalla de inicio, la zona de la
    // muesca (safe-area) a veces llega DESPUÉS del primer pintado. Eso solo
    // cambia el padding del header, y un ResizeObserver normal (content-box)
    // no se entera: la tarjeta de macros se quedaba DETRÁS de la píldora.
    // Por eso se observa la caja completa (border-box) y, por si acaso, se
    // vuelve a medir un par de veces al arrancar y al volver a la app.
    const tiempos = [250, 1000, 2500, 4000].map(ms => setTimeout(measure, ms));
    const alVolver = () => { if (document.visibilityState === 'visible') measure(); };
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener('pageshow', measure);
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      try { ro.observe(el, { box: 'border-box' }); } catch (e) { ro.observe(el); }
    }
    return () => {
      tiempos.forEach(clearTimeout);
      document.removeEventListener('visibilitychange', alVolver);
      window.removeEventListener('pageshow', measure);
      if (ro) ro.disconnect();
    };
  }, [view]);

  // Altura REAL de la zona fija de anuncios (tarjeta de anillos + banner de
  // pago + banner de push). Antes el padding del chat usaba constantes
  // (62px pago, 58px push) que se quedaban cortas cuando el texto se partía
  // en varias líneas o había más de un banner: la zona fija (z-30) pintaba
  // ENCIMA de los primeros mensajes del chat (z-1) y se veía "superpuesto".
  // Midiendo la altura real, el chat siempre arranca justo debajo.
  const [zoneH, setZoneH] = useState(null);
  useEffect(() => {
    if (view !== 'main' || !goalsCardRef.current) return;
    const el = goalsCardRef.current;
    const measure = () => setZoneH(el.offsetHeight || null);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [view]);

  // ═══════════════════════════════════════════════════════════════════
  // ANCLAJE AL VIEWPORT VISIBLE — una sola fuente de coordenadas
  // ═══════════════════════════════════════════════════════════════════
  // El problema de raíz: en iOS el teclado NO encoge el "layout viewport",
  // solo el "visual". Los elementos position:fixed siguen anclados al
  // layout, así que se van detrás del teclado o quedan fuera de la parte
  // visible. La versión anterior lo compensaba moviendo CADA pieza por su
  // cuenta — la píldora y la tarjeta con translateY(+offsetTop), la barra de
  // escribir con translateY(-fromBottom) — y ahí estaba el desastre: dos
  // fórmulas distintas, aplicadas en momentos distintos, con el navegador
  // reposicionando por su cuenta en medio. Cualquier desfase entre ellas y
  // las piezas salían volando cada una para su lado.
  //
  // Ahora TODAS se colocan con los MISMOS dos números, calculados una vez
  // por frame: `arriba` (borde superior de lo visible) y `abajo` (cuánto
  // tapa el teclado). Se escriben como top/bottom, no como transform: un
  // transform crea un contexto de apilamiento que cambia a qué se anclan los
  // hijos fixed, y eso era otra fuente de saltos.
  //
  // La garantía no es que el navegador nunca llegue tarde — es que cuando
  // llegue tarde, TODAS las piezas lleguen tarde JUNTAS. La pantalla podrá
  // moverse un frame, pero nunca se despedaza.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const vv = window.visualViewport;

    const colocar = () => {
      const arriba = vv ? (vv.offsetTop || 0) : 0;
      const alto = vv ? vv.height : window.innerHeight;
      const abajo = Math.max(0, Math.round(window.innerHeight - (arriba + alto)));
      const arribaPx = Math.round(arriba);
      // Teclado abierto = la vista se encogió Y hay un campo con el foco. Solo
      // con la altura, en algunos teléfonos quedaba «abierto» para siempre y
      // el chat ya no dejaba subir; sin un campo enfocado no hay teclado.
      const foco = document.activeElement;
      const editable = !!foco && (foco.tagName === 'INPUT' || foco.tagName === 'TEXTAREA' || foco.isContentEditable);
      const kbOpen = editable && (window.innerHeight - alto) > 100;
      keyboardOpenRef.current = kbOpen;
      setKeyboardOpen(kbOpen);

      // ── Pegadas al borde SUPERIOR de lo visible ──
      for (const r of [headerRef, chatBandRef]) {
        if (r.current) { r.current.style.transform = ''; r.current.style.top = `${arribaPx}px`; }
      }
      // Lote 28 (solo Mauro): la portada del chat termina 56 px por debajo de
      // la tarjeta de macros, medida en vivo (no con un alto fijo).
      if (chatBandRef.current) {
        const t = document.querySelector('[data-tarjeta-macros]');
        if (t) chatBandRef.current.style.setProperty('--tarjeta-fondo', `${Math.round(t.getBoundingClientRect().bottom - arribaPx)}px`);
      }
      if (goalsCardRef.current) {
        // La altura del header se lee EN VIVO (no la guardada): si la zona
        // de la muesca cambió y aún no se volvió a medir, la tarjeta igual
        // queda debajo de la píldora.
        const hh = (headerRef.current && headerRef.current.offsetHeight) || headerHRef.current;
        goalsCardRef.current.style.transform = '';
        goalsCardRef.current.style.top = `${arribaPx + hh + 6}px`;
      }

      // ── Pegadas al borde INFERIOR de lo visible ──
      if (inputBarRef.current) {
        inputBarRef.current.style.transform = '';
        inputBarRef.current.style.bottom = `${abajo}px`;
        // Colchón bajo el campo: iOS dibuja su pastilla de AutoFill y el
        // botón de teclado flotando pegados al borde visible, y sin este
        // hueco tapan el texto. Con el teclado cerrado el colchón es el de
        // la barra de navegación.
        // Escribiendo: el campo va justo encima del teclado (12 px de aire).
        inputBarRef.current.style.paddingBottom = (kbOpen || escribiendoRef.current)
          ? '12px'
          : (enPrueba() ? 'calc(106px + env(safe-area-inset-bottom, 0px))' : 'calc(90px + env(safe-area-inset-bottom, 0px))');
        inputBarRef.current.style.paddingTop = (kbOpen || escribiendoRef.current) ? '10px' : '';
      }
      if (navBarRef.current) {
        navBarRef.current.style.transform = '';
        navBarRef.current.style.bottom = `${abajo}px`;
        // Con el teclado abierto la barra de navegación estorba: el input
        // baja a pegarse al teclado y se solaparían.
        navBarRef.current.style.visibility = (kbOpen || escribiendoRef.current) ? 'hidden' : '';
      }

      // ── El scroller ocupa exactamente lo que queda visible ──
      if (chatScrollRef.current) {
        const sc = chatScrollRef.current;
        sc.style.top = `${arribaPx}px`;
        sc.style.bottom = `${abajo}px`;
        if (kbOpen && !keyboardOpenRef.current_prev) {
          requestAnimationFrame(() => sc.scrollTo({ top: sc.scrollHeight, behavior: 'auto' }));
        }
      }
      keyboardOpenRef.current_prev = kbOpen;
    };

    // Un reposicionamiento por frame como mucho: los eventos del visual
    // viewport llegan en ráfaga y aplicarlos todos producía vibración.
    let raf = 0;
    const pedir = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; colocar(); });
    };
    colocarRef.current = colocar;
    if (vv) {
      vv.addEventListener('resize', pedir);
      vv.addEventListener('scroll', pedir);
    }
    window.addEventListener('resize', pedir);
    window.addEventListener('orientationchange', pedir);
    // Al perder el foco el campo (teclado cerrado) se vuelve a medir.
    document.addEventListener('focusin', pedir);
    document.addEventListener('focusout', pedir);
    colocar();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (vv) {
        vv.removeEventListener('resize', pedir);
        vv.removeEventListener('scroll', pedir);
      }
      window.removeEventListener('resize', pedir);
      window.removeEventListener('orientationchange', pedir);
      document.removeEventListener('focusin', pedir);
      document.removeEventListener('focusout', pedir);
    };
  }, []);

  // La altura del header cambia (safe-area, píldora): al cambiar hay que
  // recolocar, porque la tarjeta de metas cuelga de ella.
  useEffect(() => { headerHRef.current = headerH; colocarRef.current?.(); }, [headerH]);
  // La tarjeta de macros cambia de alto al compactarse: se vuelve a medir (tras su transición).
  useEffect(() => { colocarRef.current?.(); const t = setTimeout(() => colocarRef.current?.(), 320); return () => clearTimeout(t); }, [cardCompact, view]);

  // TECLADO ABIERTO = PANTALLA CONGELADA.
  // En iOS, con el teclado arriba, arrastrar mueve el "visual viewport"
  // completo aunque el scroller esté bloqueado por CSS. Ese desplazamiento
  // es justo lo que corría la tarjeta de metas y descuadraba la barra de
  // escribir: los elementos fijos persiguen al viewport y llegan tarde.
  //
  // No hay forma de pintarlo estable, así que se corta de raíz: mientras el
  // teclado está abierto se CANCELA el gesto de arrastre (preventDefault en
  // un listener no pasivo — con passive:true el navegador lo ignora, que es
  // por lo que el intento anterior no sirvió). Nada se mueve.
  //
  // Para salir se toca cualquier punto de la conversación: eso cierra el
  // teclado y devuelve el scroll. Antes se salía arrastrando, pero el
  // arrastre es justo el gesto que hay que anular.
  useEffect(() => {
    const dentroDelInput = (target) =>
      inputBarRef.current && target && inputBarRef.current.contains(target);

    const enElChat = () => tabRef.current === 'chat' && !showRecetarioRef.current && !showLearningRef.current && !showTrainingRef.current && !showDashRef.current;
    const onTouchMove = (e) => {
      // Solo en el chat: es la única pantalla con la barra de escribir. En
      // Recetario, Hoy o Aprendizaje el scroll no se toca jamás.
      if (!keyboardOpenRef.current || !enElChat()) return;
      // Dentro de la barra sí se permite (seleccionar texto, mover cursor).
      if (dentroDelInput(e.target)) return;
      if (e.cancelable) e.preventDefault();
    };
    // Un TAP en la conversación cierra el teclado. Se distingue del arrastre
    // por distancia: si el dedo se movió, no era un tap.
    let ini = null;
    const onTouchStart = (e) => {
      const t = e.touches && e.touches[0];
      ini = t ? { x: t.clientX, y: t.clientY } : null;
    };
    const onTouchEnd = (e) => {
      const p0 = ini; ini = null;
      if (!keyboardOpenRef.current || !p0 || !enElChat()) return;
      if (dentroDelInput(e.target)) return;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      if (Math.abs(t.clientX - p0.x) > 12 || Math.abs(t.clientY - p0.y) > 12) return;
      const ae = document.activeElement;
      if (ae && typeof ae.blur === 'function') ae.blur();
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, []);

  useEffect(() => {
    // Scroll al fondo del SCROLLER del chat (la página ya no scrollea)
    requestAnimationFrame(() => {
      const sc = chatScrollRef.current;
      if (sc) sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' });
    });
  }, [messages, loading]);

  // On mount/load: jump (no animation) to the last message so users open at the most recent
  useEffect(() => {
    if (view === 'main' && messages.length > 0) {
      // Use a small delay so layout settles first
      const t = setTimeout(() => {
        const sc = chatScrollRef.current;
        if (sc) sc.scrollTo({ top: sc.scrollHeight, behavior: 'auto' });
      }, 80);
      return () => clearTimeout(t);
    }
  }, [view]);

  // Con el scroller interno, el body NO debe scrollear nunca en la vista
  // principal (Safari le encantaría hacer rubber-band igual).
  useEffect(() => {
    if (view !== 'main') return;
    const prevHtml = document.documentElement.style.overflow;
    const prevBody = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtml;
      document.body.style.overflow = prevBody;
    };
  }, [view]);

  // Track if user is scrolled away from bottom (to show "go to latest" button)
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);
  useEffect(() => {
    const sc = chatScrollRef.current;
    if (!sc) return;
    const onScroll = () => {
      const distFromBottom = sc.scrollHeight - sc.clientHeight - sc.scrollTop;
      setShowJumpToLatest(distFromBottom > 220);
    };
    sc.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => sc.removeEventListener('scroll', onScroll);
  }, [messages.length, view]);

  useEffect(() => {
    if (view === 'main') {
      window.storage.set(`day:${today}`, JSON.stringify(entries)).catch(() => {});
    }
  }, [entries, today, view]);

  useEffect(() => {
    if (view === 'main') {
      window.storage.set(`water:${today}`, JSON.stringify(water)).catch(() => {});
    }
  }, [water, today, view]);

  useEffect(() => {
    if (!initialLoadDone.current) return;
    window.storage.set('favorites', JSON.stringify(favorites)).catch(() => {});
  }, [favorites]);
  useEffect(() => {
    favoritesDeletedRef.current = favoritesDeleted;
    if (!initialLoadDone.current) return;
    window.storage.set('favoritesDeleted', JSON.stringify(favoritesDeleted)).catch(() => {});
  }, [favoritesDeleted]);

  // Persistir historial (incluye registros retroactivos a días pasados).
  useEffect(() => {
    if (!initialLoadDone.current) return;
    window.storage.set('history', JSON.stringify(history)).catch(() => {});
  }, [history]);
  useEffect(() => {
    if (!initialLoadDone.current) return;
    window.storage.set('historyDetail', JSON.stringify(historyDetail)).catch(() => {});
  }, [historyDetail]);
  useEffect(() => {
    historyDeletedRef.current = historyDeleted;
    if (!initialLoadDone.current) return;
    window.storage.set('historyDeleted', JSON.stringify(historyDeleted)).catch(() => {});
  }, [historyDeleted]);
  useEffect(() => {
    novedadesVistasRef.current = novedadesVistas;
    if (!novedadesListo) return;   // no pisar el storage antes de leerlo
    window.storage.set('novedadesVistas', JSON.stringify(novedadesVistas)).catch(() => {});
  }, [novedadesVistas, novedadesListo]);
  useEffect(() => {
    historyDayOpsRef.current = historyDayOps;
    if (!initialLoadDone.current) return;
    window.storage.set('historyDayOps', JSON.stringify(historyDayOps)).catch(() => {});
  }, [historyDayOps]);

  useEffect(() => {
    if (view === 'main') {
      const toStore = messages.slice(-200);
      window.storage.set('messages', JSON.stringify(toStore)).catch(() => {});
    }
  }, [messages, view]);

  const totals = useMemo(() => entries.reduce((acc, e) => ({
    kcal: acc.kcal + (e.kcal || 0),
    p: acc.p + (e.p || 0),
    c: acc.c + (e.c || 0),
    g: acc.g + (e.g || 0),
  }), { kcal: 0, p: 0, c: 0, g: 0 }), [entries]);

  useEffect(() => {
    // Lo que sumó este cambio se mide por la diferencia de calorías del día
    // (no por comidas nuevas): lo que se agrega a una comida que ya estaba
    // también cuenta. Cargas y sincronizaciones no avisan (silenciarSumaRef).
    const prev = kcalVistasRef.current;
    kcalVistasRef.current = totals.kcal;
    if (prev == null || silenciarSumaRef.current) { silenciarSumaRef.current = false; return; }
    if (!v2Activa()) return;
    const suma = Math.round(totals.kcal - prev);
    if (suma <= 0) return;
    const ahora = totals.kcal, antes = prev, meta = goals && goals.kcal ? goals.kcal : 0;
    // El día entra en meta: calorías entre el 90 y el 110 % de la meta y la
    // proteína al 90 % o más. UNA vez al día: ya en meta, lo que siga
    // registrando no vuelve a abrir la hoja (solo el aviso chico).
    const metaP = goals && goals.p ? Number(goals.p) : 0;
    const enMeta = !!meta && ahora >= meta * 0.9 && ahora <= meta * 1.1 && (!metaP || totals.p >= metaP * 0.9);
    if (enMeta && !recoComidaHoy(today)) { marcarRecoComida(today); setAvisoSuma(null); setMetaComida({ perfecto: false, k: Date.now() }); return; }
    // Lo que falta: primero la proteína (es lo que más cuesta); si ya está, las calorías.
    const fp = metaP ? Math.round(metaP - totals.p) : 0, fk = meta ? Math.round(meta - ahora) : 0;
    const falta = metaP && fp >= 5 ? `Te faltan ${fp} g de proteína` : metaP && meta && fk > 100 ? `Proteína lista. Te quedan ${fk.toLocaleString('es-CO')} kcal` : meta && fk > 0 ? `Te quedan ${fk.toLocaleString('es-CO')} kcal` : '';
    setAvisoSuma({ suma, antes, ahora, meta, enMeta: false, falta, k: Date.now() });
  }, [entries]);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!goals || perfectDayShown || entries.length === 0) return;
    const tolerance = 0.05;
    const isInRange = (val, goal) => val >= goal * (1 - tolerance) && val <= goal * (1 + tolerance);
    if (isInRange(totals.kcal, goals.kcal) && isInRange(totals.p, goals.p) &&
        isInRange(totals.c, goals.c) && isInRange(totals.g, goals.g)) {
      setPerfectDayShown(true);
      if (v2Activa()) { if (!recoComidaHoy(today)) { marcarRecoComida(today); setAvisoSuma(null); setMetaComida({ perfecto: true, k: Date.now() }); } }
      else { haptic([30, 50, 30, 50, 60]); setActiveModal('perfect'); }
      window.storage.get('perfectDays').then(res => {
        const arr = res?.value ? JSON.parse(res.value) : [];
        if (!arr.includes(today)) {
          arr.push(today);
          window.storage.set('perfectDays', JSON.stringify(arr));
        }
      }).catch(() => {});
    }
  }, [totals, goals, entries.length, perfectDayShown, today]);

  // Serialize the recent chat into plain text so the model has conversation memory.
  // We embed it in the prompt (instead of a multi-turn array) to avoid API alternating constraints.
  // 10 turnos (antes 16): suficiente memoria para "esos ponquecitos que te
  // dije" sin pagar tokens de conversación vieja en cada mensaje.
  const buildHistoryText = (maxTurns = 10) => {
    const recent = messages.slice(-maxTurns);
    const lines = [];
    // Cada línea del historial se recorta a ~240 chars: un dictado largo de
    // ayer no necesita repetirse completo en cada mensaje nuevo (se paga en
    // CADA llamada de los siguientes 10 turnos). 240 conserva de sobra la
    // referencia ("esos ponquecitos…") sin arrastrar la receta entera.
    const cap = (t) => { const s = String(t); return s.length > 240 ? s.slice(0, 240) + '…' : s; };
    for (const m of recent) {
      if (m.isDaySeparator) continue;
      if (m.role === 'user') {
        lines.push(`Cliente: ${cap(m.content)}`);
        continue;
      }
      // assistant / system messages — serialize the meaningful action
      if (m.isLogged && m.entryId) {
        const e = entries.find(x => x.id === m.entryId);
        if (e) lines.push(`Asistente: (registré ${e.meal || 'comida'}: ${e.items.map(i => `${i.name}${i.amount ? ' ' + i.amount : ''}`).join(', ')} — total ${Math.round(e.kcal)} kcal)`);
      } else if (m.isAppended && m.entryId) {
        const e = entries.find(x => x.id === m.entryId);
        const added = (m.addedItems || []).map(i => `${i.name}${i.amount ? ' ' + i.amount : ''}`).join(', ');
        if (e) lines.push(`Asistente: (sumé a ${e.meal || 'comida'}: ${added} — nuevo total ${Math.round(e.kcal)} kcal)`);
      } else if (m.isMacroQuery && m.data) {
        lines.push(`Asistente: (consulta sin registrar — ${m.data.food}: ${Math.round(m.data.kcal)} kcal)`);
      } else if (m.isWater) {
        lines.push(`Asistente: (registré ${m.ml} ml de agua)`);
      } else if (m.isSummaryDetailed) {
        lines.push(`Asistente: (mostré el resumen del día)`);
      } else if (m.isMealSuggestion || m.isGapSuggestions) {
        lines.push(`Asistente: (di opciones de alimentos)`);
      } else if (m.isRecipeIdeas) {
        const rs = (m.data?.recetas || []).map(r => r.name).join(', ');
        lines.push(rs
          ? `Asistente: (propuse recetas del recetario con "${m.data?.entrada || ''}": ${rs})`
          : `Asistente: (le pedí ingredientes para buscarle recetas en el recetario)`);
      } else if (typeof m.content === 'string' && m.content && !['logged', 'appended', 'water', 'macro_query', 'summary', 'summary_detailed', 'proportion'].includes(m.content)) {
        lines.push(`Asistente: ${cap(m.content)}`);
      }
    }
    return lines.join('\n');
  };

  // Lee la respuesta SSE (streaming) de /api/chat acumulando los pedazos de
  // texto a medida que llegan. onDelta recibe el texto acumulado en cada
  // avance — sirve para mostrar progreso en vivo sin esperar el final.
  const readClaudeStream = async (response, onDelta) => {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let text = '';
    let done = false;
    while (!done) {
      const { value, done: rDone } = await reader.read();
      done = rDone;
      buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
      // Los eventos SSE vienen separados por líneas; puede llegar media línea
      // en un chunk, así que guardamos el resto en buffer hasta completarla.
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        let ev;
        try { ev = JSON.parse(line.slice(5).trim()); } catch (e) { continue; }
        if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') {
          text += ev.delta.text || '';
          if (onDelta) { try { onDelta(text); } catch (e) {} }
        } else if (ev.type === 'message_delta' && ev.delta?.stop_reason === 'refusal') {
          throw new Error('refusal');
        } else if (ev.type === 'error') {
          throw new Error(`stream:${ev.error?.message || 'error'}`);
        }
      }
    }
    if (!text) throw new Error('stream:empty');
    return text;
  };

  const callClaude = async (prompt, systemPrompt, opts = {}) => {
    // clientText: el texto TAL CUAL lo escribió/dictó el cliente, para el
    // registro de mensajes del CRM. El prompt completo no sirve para eso:
    // lleva delante el bloque de CONTEXTO interno (igual para todos).
    const { retries = 2, onDelta = null, accion = 'chat', schema = null, clientText = null, model: modelOpt = null } = opts;
    let lastError = null;
    // System prompt cacheable con TTL de 1 HORA. El prompt es byte-idéntico
    // para TODOS los clientes (nombre y zona horaria van en el mensaje, no
    // aquí), así que el caché se comparte entre clientes: cuando cualquiera
    // escribe dentro de la hora, el prompt del siguiente cuesta ~10%. La
    // escritura a caché de 1h cuesta 2x (vs 1.25x del de 5min) pero con
    // comidas espaciadas horas, el de 5min nunca pegaba y este sí.
    const systemBlocks = [{ type: 'text', text: systemPrompt, cache_control: { type: 'ephemeral', ttl: '1h' } }];
    let modeloActual = modelOpt || modelos().smart;
    // Intentos: los de siempre y, si un 5.5 falla, uno más con el respaldo.
    let intentos = retries;
    for (let i = 0; i <= intentos; i++) {
      // Se evalúa DENTRO del loop: si la API rechaza el schema (400), el flag
      // se apaga y el siguiente intento sale sin él — la app nunca se cae por
      // el formato estricto.
      const useSchema = STRICT_JSON && schema && !window.__schemaOff;
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: modeloActual,
            // 8000 (antes 5000): tope de salida generoso para que un dictado
            // MUY largo (la comida de toda la semana, recetas de 15+ items)
            // no corte el JSON a la mitad. Es un TECHO, no un objetivo: las
            // respuestas normales terminan mucho antes, así que no encarece.
            max_tokens: 8000,
            system: systemBlocks,
            messages: [{ role: "user", content: prompt }],
            // Para el tablero de consumo del CRM: quién llamó, qué tipo de
            // acción fue y qué escribió (texto limpio del cliente). El server
            // los registra pero NO los manda a Anthropic.
            name,
            accion,
            ...(clientText ? { mensaje_cliente: String(clientText).slice(0, 500) } : {}),
            // Salida estructurada: la API garantiza JSON válido con esta forma.
            ...(useSchema ? { output_config: { format: { type: 'json_schema', schema } } } : {}),
            ...(onDelta ? { stream: true } : {}),
          })
        });
        if (!response.ok) {
          // Un 5.5 que falla: se pasa al de siempre (abajo) sin tocar el
          // schema, que con el modelo de siempre sí funciona.
          if (RESPALDO[modeloActual]) throw new Error(`nuevo-fallo:${response.status}`);
          // Red de seguridad: si el 400 vino con schema puesto, se desactiva
          // el schema para toda la sesión y se reintenta al modo clásico.
          if (response.status === 400 && useSchema) {
            window.__schemaOff = true;
            throw new Error('schema-rejected:400');
          }
          if (response.status === 429 || response.status === 529 || response.status >= 500) {
            throw new Error(`overloaded:${response.status}`);
          }
          throw new Error(`http:${response.status}`);
        }
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('text/event-stream')) {
          return await readClaudeStream(response, onDelta);
        }
        // Respuesta clásica (sin streaming, o servidor aún sin la versión nueva).
        const data = await response.json();
        if (data.stop_reason === 'refusal') throw new Error('refusal');
        return (data.content || []).map(c => c.text || '').join('');
      } catch (e) {
        lastError = e;
        if (RESPALDO[modeloActual]) {
          // Directo al de siempre, sin esperar, y con al menos un intento.
          modeloActual = RESPALDO[modeloActual];
          if (i >= intentos) intentos = i + 1;
          continue;
        }
        if (i < intentos) {
          // 429 = límite por minuto del guard (caso F26): esperar de verdad
          // antes de reintentar — con 300ms el reintento caía en el mismo
          // minuto y volvía a fallar, y el cliente entraba en bucle de
          // reenvíos. Los demás errores mantienen el backoff corto.
          const es429 = String(e?.message || '').includes(':429');
          const wait = es429 ? 4000 * (i + 1) : 300 * Math.pow(2, i);
          await new Promise(r => setTimeout(r, wait));
        }
      }
    }
    throw lastError;
  };

  // Siempre por hora del día. Antes la PRIMERA comida del día se etiquetaba
  // "desayuno" sin importar la hora: si el cliente empezaba a registrar a las
  // 9pm, su cena quedaba como desayuno.
  const predictMealType = () => {
    const hour = new Date().getHours();
    if (hour < 11) return 'desayuno';
    if (hour < 16) return 'almuerzo';
    if (hour < 21) return 'cena';
    return 'snack';
  };

  // ─── Streak: consecutive days with any registration (today counts if entries>0) ───
  const streak = useMemo(() => {
    let count = 0;
    const d = new Date();
    // include today only if it has entries already
    if (entries.length === 0) d.setDate(d.getDate() - 1);
    for (let i = 0; i < 365; i++) {
      const key = getLocalDate(d);
      const dayTotals = key === today
        ? entries.reduce((s, e) => s + (e.kcal || 0), 0)
        : (history[key]?.kcal || 0);
      if (dayTotals > 0) {
        count++;
        d.setDate(d.getDate() - 1);
      } else break;
    }
    return count;
  }, [entries, history, today]);

  // ─── Top frequent items (by count, recency tiebreaker) for quick-add bar ───
  const topFrequent = useMemo(() => Object.entries(frequentItems)
    .map(([name, info]) => ({ name, ...info }))
    .sort((a, b) => (b.count - a.count) || ((b.lastSeen || 0) - (a.lastSeen || 0)))
    .slice(0, 6), [frequentItems]);

  // Scroll listener: shrink card when scrolled down. Con HISTÉRESIS: se
  // compacta al pasar 90px y se expande recién al volver bajo 25px. Antes el
  // umbral único (60px) hacía que la tarjeta rebotara al scrollear cerca del
  // límite, porque el cambio de padding movía el scroll y re-cruzaba el umbral.
  useEffect(() => {
    const sc = chatScrollRef.current;
    if (!sc) return;
    const onScroll = () => {
      const y = sc.scrollTop || 0;
      setCardCompact(prev => prev ? y > 25 : y > 90);
    };
    sc.addEventListener('scroll', onScroll, { passive: true });
    return () => sc.removeEventListener('scroll', onScroll);
  }, [view]);

  // Listen for "open capabilities" custom event dispatched from welcome card
  useEffect(() => {
    const handler = () => setShowCapabilitiesModal(true);
    window.addEventListener('openCapabilities', handler);
    return () => window.removeEventListener('openCapabilities', handler);
  }, []);

  // Centro de recursos del cliente: consulta el link según su nombre y lo
  // cachea para que el botón aparezca al instante en próximas aperturas.
  // Además de al abrir, se re-consulta al volver a primer plano y cada 5
  // minutos: así, si el coach configura o cambia el link, el botón
  // "Aprendizaje" aparece SOLO incluso en una pestaña que lleva rato
  // abierta — nunca hay que pedirle refresh al cliente.
  useEffect(() => {
    if (!name || view !== 'main') return;
    const fetchResources = async () => {
      try {
        const r = await fetch('/api/resources', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name }),
        });
        if (!r.ok) return;
        const data = await r.json();
        const url = typeof data.url === 'string' ? data.url : '';
        setLearningUrl(url);
        try { localStorage.setItem('learningUrl', url); } catch (e) {}
        const tOn = data.training === true;
        setTrainingOn(tOn);
        try { localStorage.setItem('trainingOn', tOn ? '1' : '0'); } catch (e) {}
        // Si te sacan de la prueba con el módulo abierto, se cierra solo.
        if (!tOn) setShowTraining(false);
      } catch (e) { /* sin red: se usa el cache local */ }
    };
    fetchResources();
    const onVisible = () => { if (document.visibilityState === 'visible') fetchResources(); };
    const interval = setInterval(fetchResources, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', onVisible); };
  }, [name, view]);

  // Verificación de acceso al abrir la app — el CRM manda: si el coach puso
  // el plan en 'pausa' o 'finalizado', se bloquea la pantalla SIN borrar
  // nada (historial, chat y datos quedan intactos esperando la
  // reactivación). Si no hay red, se deja pasar: es una puerta de cortesía.
  useEffect(() => {
    if (view !== 'main' || !name) return;
    let cancelled = false;
    (async () => {
      const conCuenta = esV2(name) ? leerSesion() : '';
      const a = await checkAccess(name, conCuenta || undefined);
      if (cancelled) return;
      // Con cuenta (visual nueva): si cambió la contraseña, la sesión vieja
      // ya no vale y se pide entrar de nuevo. Sin red o sin respuesta, nada.
      if (conCuenta && a.sesion === 'invalida') { guardarSesion(''); setSesionV2(''); }
      // Solo los estados EXPLÍCITOS del CRM bloquean a un usuario que ya
      // está dentro. 'not_found' (nombre que no aparece en CRM ni lista,
      // p.ej. por un desfase de ortografía o una migración a medias) NUNCA
      // debe dejar por fuera a un cliente con su app funcionando — la
      // puerta de entrada para nombres desconocidos es el onboarding.
      setAccessBlocked(!a.ok && ['pausa', 'finalizado'].includes(a.status) ? a.status : null);
    })();
    return () => { cancelled = true; };
  }, [view, name]);

  // Recordatorio de pago: consulta al CRM (vía /api/payment-status) si la fecha
  // de corte del mes ya pasó y el pago aún no está marcado. Se revisa al abrir
  // la app y cada vez que vuelve a primer plano, de modo que en cuanto el coach
  // marca el pago en el CRM, el banner desaparece la próxima vez que el cliente
  // ve la app. No toca el chat ni bloquea nada.
  const revisarPagoRef = useRef(null);
  useEffect(() => {
    if (view !== 'main' || !name) return;
    let cancelled = false;
    const check = async () => {
      try {
        let uid = '';
        try { uid = localStorage.getItem('cloudUserId') || ''; } catch (e) {}
        const r = await fetch(`/api/payment-status?name=${encodeURIComponent(name)}${uid ? `&uid=${encodeURIComponent(uid)}` : ''}`, { cache: 'no-store' });
        if (!r.ok) return;
        const d = await r.json();
        if (cancelled) return;
        // Si le vamos a mostrar el aviso, se le avisa al CRM. Así el coach
        // sabe si el recordatorio llegó a los ojos del cliente — o si está
        // reclamando por algo que nunca vio. Solo se manda la hora; si falla,
        // el cliente ni se entera.
        // «Lo vio» ya no se marca aquí (consultar no es ver): lo marca el
        // aviso o el bloqueo cuando de verdad se pinta (marcarVistoPago).
        // Día de gracia: con la app bloqueada por mora, el día en que la
        // instala en la pantalla de inicio la puede usar (para pasar sus datos
        // y conocerla). Lo decide el servidor con la primera instalación que
        // tiene guardada; si todavía no le llegó (se instaló hace un minuto),
        // vale la marca de este teléfono, pero solo si es de HOY.
        let gracia = !!(d && d.gracia);
        if (d && d.bloqueo && d.instalada === 'nunca' && d.hoy) {
          try {
            const at = localStorage.getItem('mt:pwaNuevaAt');
            const dia = at ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date(at)) : null;
            if (dia === d.hoy && esAppInstalada()) gracia = true;
          } catch (e) {}
        }
        setPaymentDue(d && d.due ? {
          dia_corte: d.dia_corte, dias_vencido: d.dias_vencido || 0, monto: d.monto, moneda: d.moneda,
          // Más de 8 días de mora (o pasada la prórroga): la app se bloquea hasta que el coach marque
          // el pago (la regla vive en api/_pagos.js, no aquí). El día de
          // gracia no bloquea: sale el recordatorio de siempre.
          bloqueo: !!d.bloqueo && !gracia,
          gracia,
          // Deuda TOTAL cuando arrastra varios meses (el aviso debe decir la
          // suma completa, no solo la mensualidad del último mes).
          meses_deuda: d.meses_deuda || 1, monto_total: d.monto_total || null,
          // De QUÉ meses habla el aviso. Sin esto el texto tenía que adivinar
          // el mes y se inventaba fechas que no existen (ver PaymentNotice).
          meses: Array.isArray(d.meses) ? d.meses : [],
        } : null);
      } catch (e) { /* sin red: no mostramos recordatorio */ }
    };
    check();
    revisarPagoRef.current = check;
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { cancelled = true; document.removeEventListener('visibilitychange', onVisible); };
  }, [view, name]);

  // ─── Recordatorios push ────────────────────────────────────────────────
  // Suscribe este dispositivo al push (idempotente) y registra en el server
  // la zona horaria del teléfono — así el cierre del día (8pm) y la medición
  // de la mañana llegan a la HORA LOCAL de cada cliente, esté donde esté.
  const ensurePushSubscription = useCallback(async () => {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return false;
      // Con tope en cada paso: nunca se queda esperando (avisosTelefono.js).
      const sub = await suscribir(async () => {
        const { publicKey } = await (await fetch('/api/push-subscribe')).json();
        return publicKey ? urlBase64ToUint8Array(publicKey) : null;
      });
      if (!sub) return false;
      let uid = cloudUserIdRef.current;
      if (!uid) { try { uid = localStorage.getItem('cloudUserId'); } catch (e) {} }
      const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone) || 'America/Bogota';
      const guardado = await fetch('/api/push-subscribe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: uid, name, tz, sub: sub.toJSON() }),
      });
      // Sin guardarse en el servidor no le llega nada: no se marca como activo.
      if (!guardado.ok) return false;
      // Marca para el CRM ("🔔 Push activo") — viaja en el próximo sync
      try {
        if (!localStorage.getItem('mt:pushEnabledAt')) {
          localStorage.setItem('mt:pushEnabledAt', new Date().toISOString());
        }
      } catch (e) {}
      return true;
    } catch (e) { return false; }
  }, [name]);

  // ¿Corre como app instalada (homescreen)? Señal para el CRM y para el
  // anuncio prominente de la primera apertura.
  const esAppInstalada = () => {
    try {
      return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    } catch (e) { return false; }
  };

  // Marca UNA vez que este cliente ya tiene la app en homescreen; viaja al
  // server en el próximo sync y el CRM la muestra como "📲 App instalada".
  useEffect(() => {
    if (view !== 'main' || !name) return;
    try {
      if (esAppInstalada() && !localStorage.getItem('mt:pwaInstalledAt')) {
        localStorage.setItem('mt:pwaInstalledAt', new Date().toISOString());
      }
      // Instalada desde la dirección nueva (entrenaconmetodoapp).
      if (esAppInstalada() && enDireccionNueva() && !localStorage.getItem('mt:pwaNuevaAt')) {
        localStorage.setItem('mt:pwaNuevaAt', new Date().toISOString());
      }
    } catch (e) {}
  }, [view, name]);

  useEffect(() => {
    if (view !== 'main' || !name) return;
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') return;
    if (Notification.permission === 'granted') {
      // Si no quedó, lo intenta otra vez solo a los 20 segundos y a los 2 minutos.
      let vivo = true; const t = [];
      const intentar = (esperas) => ensurePushSubscription().then(ok => { if (!ok && vivo && esperas.length) t.push(setTimeout(() => { if (vivo) intentar(esperas.slice(1)); }, esperas[0])); });
      intentar([20000, 120000]);
      return () => { vivo = false; t.forEach(clearTimeout); };
    }
    if (Notification.permission === 'default') {
      // Primera apertura desde la app instalada → anuncio PROMINENTE (modal),
      // una sola vez. Las siguientes veces, el banner de la zona de arriba.
      try {
        if (esAppInstalada() && !localStorage.getItem('mt:pushIntroShown')) {
          setPushIntro(true);
          return;
        }
      } catch (e) {}
      // No insistir: si la descartó, se re-ofrece a la semana
      try {
        const dismissed = Number(localStorage.getItem('pushPromptDismissedAt') || 0);
        if (Date.now() - dismissed > 7 * 86400000) setPushPrompt(true);
      } catch (e) { setPushPrompt(true); }
    }
  }, [view, name, ensurePushSubscription]);

  // El permiso DEBE pedirse desde un toque del usuario (regla de iOS/Safari)
  const activarPush = useCallback(async (tope) => {
    haptic(8);
    setPushPrompt(false);
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        // Con el permiso dado, el registro sigue solo: si el teléfono o la red
        // se demoran, no se deja a nadie esperando (se reintenta al abrir).
        const ok = await Promise.race([ensurePushSubscription(), new Promise(r => setTimeout(() => r(false), typeof tope === 'number' ? tope : 5000))]);
        setMessages(m => [...m, {
          role: 'assistant', isAnnouncement: true, tag: 'Recordatorios',
          content: ok
            ? '🔔 Listo — te acompaño con recordatorios durante el día para que ningún registro se te pase. Los puedes apagar cuando quieras desde los ajustes del teléfono.'
            : 'El permiso quedó activo, pero no pude completar la suscripción en este momento. Lo reintento automáticamente la próxima vez que abras la app; si en unos días sigues sin recibir recordatorios, avísale a tu coach.',
          ts: Date.now(),
        }]);
        return ok;
      } else {
        try { localStorage.setItem('pushPromptDismissedAt', String(Date.now())); } catch (e) {}
        return false;
      }
    } catch (e) { return false; }
  }, [ensurePushSubscription]);

  const posponerPush = useCallback(() => {
    haptic(6);
    setPushPrompt(false);
    try { localStorage.setItem('pushPromptDismissedAt', String(Date.now())); } catch (e) {}
  }, []);

  // Abre el centro de recursos (Aprendizaje) pasando la identidad del cliente
  // en la URL (mt_user = UUID del tracker, mt_name = nombre). Así el centro,
  // si es una webapp propia, reconoce al usuario automáticamente — misma
  // persona en ambos lados, sin segundo login — y conserva su avance de
  // lectura. Si el link es Notion/Drive, los parámetros simplemente se
  // ignoran y no molestan.
  //
  // `destino` es opcional y dice DÓNDE abrirlo, no solo que se abra:
  //   'cap:<id>'  → la infografía con ese id, ya desplegada
  //   'pod:<id>'  → el episodio con ese id, en su pestaña
  //   'capsulas' / 'podcast' → la pestaña, sin abrir nada
  // El centro lo lee de ?mt_go y ?mt_id. Si el id no existe allá, abre la
  // pestaña y no pasa nada más: el cliente nunca ve un error.
  // El centro de recursos avisa cuánto queda pendiente. Llega cuando se
  // abre el centro y cada vez que el cliente lee algo estando dentro, así
  // que el punto de novedad se apaga en el momento en que termina de leer
  // lo último, sin esperar a que cierre y vuelva a entrar.
  useEffect(() => {
    const alLlegar = (ev) => {
      const d = ev && ev.data;
      if (!d || d.tipo !== 'em-centro-pendientes') return;
      const n = Number(d.pendientes);
      if (!Number.isFinite(n) || n < 0) return;
      setLearningPend(n);
      try { localStorage.setItem('learningPend', String(n)); } catch (e) {}
    };
    window.addEventListener('message', alLlegar);
    return () => window.removeEventListener('message', alLlegar);
  }, []);

  // VIDEO A PANTALLA COMPLETA EN EL CENTRO. Al girar el teléfono (o tocar
  // el botón) el centro pone el video a pantalla entera y avisa: el centro
  // pasa a ocupar toda la pantalla, por encima de la barra de la app. Por
  // DOM directo (una clase en <html>), sin re-render del árbol.
  useEffect(() => {
    const alPedir = (ev) => {
      const d = ev && ev.data;
      if (!d || d.tipo !== 'em-pantalla-completa') return;
      document.documentElement.classList.toggle('em-video-completo', !!d.on);
    };
    window.addEventListener('message', alPedir);
    return () => { window.removeEventListener('message', alPedir); document.documentElement.classList.remove('em-video-completo'); };
  }, []);
  useEffect(() => { if (!showLearning) document.documentElement.classList.remove('em-video-completo'); }, [showLearning]);
  // Mientras suena un podcast del centro, la pantalla no se apaga (si el
  // teléfono se bloquea, YouTube pausa el video). El centro avisa con
  // 'em-sonando'; si la app vuelve al frente con el podcast sonando, se pide
  // de nuevo (el teléfono la suelta al salir).
  useEffect(() => {
    let lock = null, sonando = false;
    const pedir = async () => { try { if (navigator.wakeLock && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) { lock = null; } };
    const soltar = () => { try { lock && lock.release(); } catch (e) {} lock = null; };
    const alMensaje = (ev) => { const d = ev && ev.data; if (!d || d.tipo !== 'em-sonando') return; sonando = !!d.on; if (sonando) pedir(); else soltar(); };
    const alVolver = () => { if (sonando && document.visibilityState === 'visible') pedir(); };
    window.addEventListener('message', alMensaje);
    document.addEventListener('visibilitychange', alVolver);
    return () => { window.removeEventListener('message', alMensaje); document.removeEventListener('visibilitychange', alVolver); soltar(); };
  }, []);
  useEffect(() => { if (!showLearning) { try { window.postMessage({ tipo: 'em-sonando', on: false }, '*'); } catch (e) {} } }, [showLearning]);

  // El centro se carga por adelantado (escondido). Si se armó antes de saber
  // su sexo, en cuanto se sabe se vuelve a cargar con él (?mt_sx): así, al
  // abrirlo, las portadas salen de una vez con las de su sexo.
  useEffect(() => {
    const alSaber = (ev) => {
      const sx = ev && ev.detail;
      const src = learningSrcRef.current;
      if (!src || showLearning || (sx !== 'F' && sx !== 'M')) return;
      try { const u = new URL(src); if (u.searchParams.get('mt_sx') === sx) return; u.searchParams.set('mt_sx', sx); setLearningSrc(u.toString()); } catch (e) {}
    };
    window.addEventListener('mt-sexo', alSaber);
    return () => window.removeEventListener('mt-sexo', alSaber);
  }, [showLearning]);

  // «TU CASO» EN LAS CÁPSULAS. El centro pide (em-pide-datos) lo que la
  // cápsula necesita para mostrar el caso del cliente: su peso, sus pesajes y
  // sus últimas series del ejercicio que más repite. Solo se responde al
  // centro configurado (mismo origen que learningUrl). 10 min de caché.
  const datosAprendeRef = useRef(null);
  // Su comida de los últimos 7 días (sin hoy): para «Para ti esta semana» y
  // «Tu paso» de las cápsulas de nutrición. Se calcula aquí (la app ya tiene
  // su historial); al centro solo viajan los números.
  const nutriAprendeRef = useRef(null);
  useEffect(() => {
    try {
      const dias = [];
      for (let i = 1; i <= 7; i++) { const d = new Date(); d.setDate(d.getDate() - i); dias.push(history[getLocalDate(d)] || null); }
      const con = dias.filter(t => t && (t.kcal || 0) > 0);
      const prom = (k) => (con.length ? con.reduce((a, t) => a + (Number(t[k]) || 0), 0) / con.length : null);
      const metaP = goals && Number(goals.p) > 0 ? Number(goals.p) : null, metaK = goals && Number(goals.kcal) > 0 ? Number(goals.kcal) : null;
      const pP = prom('p'), pK = prom('kcal');
      nutriAprendeRef.current = { dias: con.length, de: 7, proteina: pP != null ? Math.round(pP) : null, metaP,
        pctP: pP != null && metaP ? Math.round(pP / metaP * 100) : null, pctK: pK != null && metaK ? Math.round(pK / metaK * 100) : null };
    } catch (e) { nutriAprendeRef.current = null; }
  }, [history, goals]);
  useEffect(() => {
    const alPedir = async (ev) => {
      const d = ev && ev.data;
      if (!d || d.tipo !== 'em-pide-datos' || !name || !learningUrl || !ev.source) return;
      let origen = '';
      try { origen = new URL(learningUrl, window.location.href).origin; } catch (e) { return; }
      if (ev.origin !== origen) return;
      const c = datosAprendeRef.current;
      let datos = c && c.name === name && Date.now() - c.t < 600000 ? c.datos : null;
      if (!datos) {
        try { datos = await apiEntreno.aprendeDatos(name); } catch (e) { datos = null; }
        if (!datos || !datos.ok) return;
        datosAprendeRef.current = { name, t: Date.now(), datos };
        try { if (datos.sexo === 'F' || datos.sexo === 'M') localStorage.setItem('mt:sexo', datos.sexo); } catch (e) {}
      }
      try { ev.source.postMessage({ tipo: 'em-datos', peso: datos.peso, pesos: datos.pesos, ejercicio: datos.ejercicio, sexo: datos.sexo || null,
        pedidas: datos.pedidas || [], subir: datos.subir || [], nutri: nutriAprendeRef.current }, origen); } catch (e) {}
    };
    window.addEventListener('message', alPedir);
    return () => window.removeEventListener('message', alPedir);
  }, [name, learningUrl]);

  // RECONOCIMIENTO DE APRENDIZAJE. El centro avisa cada pieza vista
  // (em-visto). Cada 3 cápsulas, cada 2 videos, o al completar las cápsulas
  // de la fase, sube la hoja. Lo visto se cuenta aquí (clave por pieza, así
  // repetir una no suma) y se cruza con el avance del centro; la primera vez
  // arranca desde lo que ya llevaba, para no celebrar lo viejo.
  useEffect(() => {
    const alVer = async (ev) => {
      const d = ev && ev.data;
      if (!d || d.tipo !== 'em-visto' || !d.source || !d.key || !name || !v2Activa()) return;
      const tipo = d.source === 'capsula' ? 'cap' : d.source === 'podcast' ? 'pod' : null;
      if (!tipo) return;
      const id = String(d.key).replace(/^(cap|pod):/, '');
      let est = {};
      try { est = JSON.parse(localStorage.getItem('mt:recoAprende') || '{}') || {}; } catch (e) { est = {}; }
      const vistas = new Set(Array.isArray(est[tipo]) ? est[tipo] : []);
      if (vistas.has(id)) return;
      vistas.add(id); est[tipo] = [...vistas];
      let avance = null;
      try { avance = await leerAprendizajeConCache(name); } catch (e) { avance = null; }
      const bloqueDe = (k) => (avance && avance.bloques || []).find(b => b.k === k) || null;
      const bloque = bloqueDe(tipo === 'cap' ? 'capsula' : 'podcast');
      const piezas = bloque ? bloque.piezas || [] : [];
      // Lo visto: lo que el centro ya devuelve más lo visto aquí.
      const ids = new Set(piezas.filter(p => p.vista).map(p => String(p.id)));
      vistas.forEach(x => ids.add(x));
      const n = ids.size, total = bloque ? bloque.total : 0;
      const paso = tipo === 'cap' ? 3 : 2;
      const celKey = `${tipo}Cel`;
      if (est[celKey] == null) est[celKey] = Math.max(0, n - 1);   // la primera vez: desde lo que ya llevaba
      const completa = tipo === 'cap' && total > 0 && n >= total && !est.capCompleta;
      const toca = n - est[celKey] >= paso || completa;
      if (toca) { est[celKey] = n; if (completa) est.capCompleta = true; }
      try { localStorage.setItem('mt:recoAprende', JSON.stringify(est)); } catch (e) {}
      if (!toca) return;
      const siguiente = piezas.find(p => !p.vista && !ids.has(String(p.id)));
      const pods = bloqueDe('podcast');
      setRecoAprende({
        k: Date.now(), tipo, n, total, completa, pct: avance ? avance.pct : null,
        caps: tipo === 'cap' ? n : (bloqueDe('capsula') ? bloqueDe('capsula').vistas : 0),
        pods: tipo === 'pod' ? n : (pods ? pods.vistas : 0),
        siguiente: siguiente ? siguiente.title : null,
      });
    };
    window.addEventListener('message', alVer);
    return () => window.removeEventListener('message', alVer);
  }, [name]);

  // ÚLTIMA SEMANA DEL CICLO. Una vez por ciclo, el primer día que abra la
  // app dentro de la última semana: la ventana. Vista = guardada por ciclo
  // (viaja a la nube con las preferencias). Espera a que no haya otra cosa
  // encima.
  const avisosListos = view === 'main' && !!name && !(paymentDue && paymentDue.bloqueo) && cloudConsent !== null && !mudanza && !activeModal;
  useEffect(() => {
    if (!v2 || !avisosListos || !trainingOn || avisoCiclo) return undefined;
    let vivo = true;
    const t = setTimeout(async () => {
      try {
        const m = await import('./Entrenamiento.jsx');
        const plan = m.precargar && await m.precargar(name);
        if (!vivo || !plan || !plan.fase) return;
        const f = plan.fase;
        if (!f.semanas || !f.semana_actual || f.semana_actual !== f.semanas) return;
        const clave = f.id || `${f.nombre || ''}|${f.fecha_inicio || ''}`;
        const hoy = plan.hoy || today;
        const dias = Array.isArray(plan.dias) ? plan.dias : [];
        const pendientes = dias.filter(d => d.rutina && !d.hecha && d.fecha >= hoy).length;
        const deHoy = dias.find(d => d.fecha === hoy);
        const hoyToca = deHoy && deHoy.rutina ? deHoy.rutina.nombre : null;
        const fin = f.fecha_inicio ? sumarDias(f.fecha_inicio, f.semanas * 7 - 1) : null;
        // En Recordatorios toda la semana; la ventana, una sola vez por ciclo.
        setCicloUltima({ num: f.semanas, pendientes, fin });
        let visto = '';
        try { visto = localStorage.getItem('mt:avisoCicloFin') || ''; } catch (e) {}
        if (visto === clave) { usoAvisoCiclo(clave); return; }
        setAvisoCiclo({ fase: f, pendientes, hoyToca, fin, clave });
        usoAvisoCiclo(clave);
      } catch (e) { /* sin plan: sin aviso */ }
    }, 1500);
    return () => { vivo = false; clearTimeout(t); };
  }, [v2, avisosListos, trainingOn, name]);   // eslint-disable-line react-hooks/exhaustive-deps
  const cerrarAvisoCiclo = useCallback(() => {
    setAvisoCiclo(a => { if (a) { try { localStorage.setItem('mt:avisoCicloFin', a.clave); } catch (e) {} } return null; });
  }, []);

  // Consulta silenciosa: si Mauro publicó una cápsula nueva, el punto tiene
  // que encenderse sin que el cliente entre primero al centro. Se monta un
  // iframe invisible que carga el centro, contesta cuánto falta y se
  // desmonta. Cuesta una carga de página, así que va como mucho una vez
  // cada 12 horas, 8 segundos después de abrir la app (para no competir con
  // lo que el cliente vino a hacer) y solo si ya usó el centro alguna vez.
  const [learningPing, setLearningPing] = useState('');
  useEffect(() => {
    if (view !== 'main' || !learningUrl) return;
    let ultima = 0;
    try { ultima = Number(localStorage.getItem('learningPendAt') || 0) || 0; } catch (e) {}
    let visto = false;
    try { visto = localStorage.getItem('learningPend') !== null; } catch (e) {}
    if (!visto) return;
    if (Date.now() - ultima < 12 * 3600 * 1000) return;
    const t = setTimeout(() => {
      let uid = cloudUserIdRef.current;
      if (!uid) { try { uid = localStorage.getItem('cloudUserId'); } catch (e) {} }
      let url = learningUrl;
      try {
        const u = new URL(learningUrl);
        if (uid) u.searchParams.set('mt_user', uid);
        if (name) u.searchParams.set('mt_name', name);
        u.searchParams.set('mt_solo_conteo', '1');
        url = u.toString();
      } catch (e) {}
      try { localStorage.setItem('learningPendAt', String(Date.now())); } catch (e) {}
      setLearningPing(url);
      // Se quita pase lo que pase: si el centro no contesta, no se queda
      // un iframe colgado consumiendo memoria.
      setTimeout(() => setLearningPing(''), 20000);
    }, 8000);
    return () => clearTimeout(t);
  }, [view, learningUrl, name]);

  // Abre el módulo de entrenamiento. Mismo contrato de identidad que el
  // centro de recursos —?mt_user=&mt_name=—, que es exactamente lo que ese
  // módulo espera (ver src/identity.js allá): no hay segundo login.
  const openTraining = useCallback(() => {
    if (!trainingOn) return;
    haptic(8);
    setShowRecetario(false);
    setShowLearning(false);
    setShowDash(false);
    setShowTraining(true);
  }, [trainingOn]);

  // A dónde abre un aviso del teléfono: «?ir=entreno» en el enlace (app
  // cerrada) o el mensaje del service worker (app abierta): el comentario del
  // coach y el ciclo nuevo llevan a Entrenamiento.
  const irPedido = useRef(null);
  useEffect(() => {
    try {
      const u = new URL(window.location.href);
      const ir = u.searchParams.get('ir');
      // Con «preg=1» la cápsula termina con la pregunta abierta del coach.
      if (ir && ir.indexOf('cap:') === 0 && u.searchParams.get('preg') === '1') capPregDe.id = ir.slice(4);
      u.searchParams.delete('preg'); u.searchParams.delete('n');
      if (ir) { irPedido.current = ir; u.searchParams.delete('ir'); window.history.replaceState({}, '', u.pathname + (u.search || '') + u.hash); }
    } catch (e) {}
    const alMensaje = (e) => { if (e && e.data && e.data.ir) irPedido.current = String(e.data.ir); };
    try { navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', alMensaje); } catch (e) {}
    return () => { try { navigator.serviceWorker && navigator.serviceWorker.removeEventListener('message', alMensaje); } catch (e) {} };
  }, []);
  useEffect(() => {
    if (view !== 'main' || !trainingOn) return;
    const ir = irPedido.current;
    if (ir === 'entreno') { irPedido.current = null; openTraining(); }
    // «Tu Lower quedó abierta»: Entrenamiento con esa rutina, para terminarla.
    else if (ir && ir.startsWith('rutina:')) {
      irPedido.current = null;
      if (v2 && irSubV2Ref.current) irSubV2Ref.current('entreno', 'hoy'); else openTraining();
      setTimeout(() => pedirAbrirRutina(ir.slice(7)), 300);
    }
  });
  // El aviso de una publicación en la Comunidad abre la Comunidad; el de una
  // respuesta del coach a una nota, el Dash (ahí está la tarjeta).
  useEffect(() => {
    if (view !== 'main' || !v2) return;
    const ir = irPedido.current;
    if (ir === 'comunidad') { irPedido.current = null; irMasCompacta('comunidad'); }
    else if (ir === 'dash') { irPedido.current = null; irSubV2('dash'); }
  });
  // El enlace de una cápsula que manda el coach por WhatsApp («?ir=cap:<id>»):
  // abre esa cápsula en Aprendizaje (en Android, dentro de la app instalada).
  useEffect(() => {
    if (view !== 'main' || !learningUrl) return;
    const ir = irPedido.current;
    if (ir && (ir.indexOf('cap:') === 0 || ir.indexOf('guia:') === 0)) { irPedido.current = null; setTimeout(() => openLearning(ir), 250); }
  });
  // «Tomar foto de hoy» en el recordatorio de fotos (Hoy, calendario o el
  // aviso al abrir): lleva a Fotos de progreso dentro de Entrenamiento.
  useEffect(() => {
    const f = () => { if (trainingOn && irSubV2Ref.current) irSubV2Ref.current('entreno', 'fotos'); };
    window.addEventListener('mt:irFotos', f);
    return () => window.removeEventListener('mt:irFotos', f);
  });

  const openLearning = useCallback((destino) => {
    if (!learningUrl) return;
    haptic(8);
    let uid = cloudUserIdRef.current;
    if (!uid) { try { uid = localStorage.getItem('cloudUserId'); } catch (e) {} }
    let url;
    // Los botones pasan su onClick directo, así que aquí puede llegar un
    // evento de clic en vez de un destino. Solo se acepta texto.
    const ir = typeof destino === 'string' ? destino : '';
    // Visual nueva: el onboarding ya no está en el centro: es «Acerca del
    // programa», aquí en la app (y cada pieza abre su parte).
    if (v2Activa() && (ir === 'onboarding' || ir.indexOf('hub:') === 0)) {
      setShowRecetario(false); setShowDash(false); setShowTraining(false);
      setProgramaParte(ir.indexOf('hub:') === 0 ? ir.slice(4) : null);
      setAprendeSub('programa'); setShowLearning(true);
      return;
    }
    let go = '', goId = '';
    if (ir.indexOf('pod:') === 0) { go = 'podcast'; goId = ir.slice(4); }
    else if (ir.indexOf('cap:') === 0) { go = 'capsulas'; goId = ir.slice(4); }
    // Un capítulo de la guía (el coach lo manda desde Toques).
    else if (ir.indexOf('guia:') === 0) { go = 'guia'; goId = ir.slice(5); }
    else if (['podcast', 'capsulas', 'onboarding', 'guia', 'lecturas', 'videos'].includes(ir)) { go = ir; }
    // Una pieza del onboarding (Hoy de Aprendizaje): el centro abre esa pantalla.
    else if (ir.indexOf('hub:') === 0) { go = ir.slice(4); }
    url = urlCentro(learningUrl, { uid, name, go, goId });
    // Overlay interno (iframe), no window.open: así no aparece la barra de
    // URL del navegador y el centro se siente una sección más de la app.
    // Visual nueva: si el centro ya está cargado (la capa queda montada
    // aunque se esté en otra sección), se le pide la pantalla por mensaje
    // en vez de recargarlo; solo con una pieza concreta (id) se recarga.
    const marco = learningFrameRef.current && learningFrameRef.current.contentWindow;
    if (v2Activa() && learningSrcRef.current && marco && !goId) {
      try { marco.postMessage({ tipo: 'em-ir', a: go || 'home' }, '*'); } catch (e) { setLearningSrc(url); }
    } else setLearningSrc(url);
    setShowRecetario(false);
    setShowDash(false);
    setShowTraining(false);
    // Qué opción de la barra queda marcada: cápsulas y guía bajo «Lecturas»,
    // el podcast bajo «Videos», las piezas del onboarding bajo «Onboarding».
    setAprendeSub(subAprendeDe(go));
    setShowLearning(true);
  }, [learningUrl, name]);

  // Anuncio de actualización de la app: se muestra UNA vez por id (ver
  // APP_UPDATE_ANNOUNCEMENT arriba). Con un pequeño delay para no pisar el
  // saludo del día.
  useEffect(() => {
    if (view !== 'main') return;
    const { id, text, cta } = APP_UPDATE_ANNOUNCEMENT || {};
    if (!id || !text || enMuestra()) return;
    let acked = null;
    try { acked = localStorage.getItem('updateAnnouncementAck'); } catch (e) {}
    if (acked === id) return;
    const t = setTimeout(() => {
      try { localStorage.setItem('updateAnnouncementAck', id); } catch (e) {}
      setMessages(m => [...m, {
        role: 'assistant', isAnnouncement: true, tag: 'La app mejoró',
        showRecetarioButton: cta === 'recetario',
        content: text, ts: Date.now(),
      }]);
    }, 4000);
    return () => clearTimeout(t);
  }, [view]);

  // Anuncio informativo de Aprendizaje — solo si el cliente tiene centro de
  // recursos configurado. Dos modos:
  //  · RETO (hasta la última fecha de LEARNING_BOOST_SCHEDULE): dos por
  //    semana según el calendario, en la primera apertura después de cada
  //    momento. Solo se muestra el más reciente pendiente — quien estuvo
  //    fuera una semana no recibe tres seguidos.
  //  · NORMAL (después del reto): uno por semana, en la primera apertura de
  //    la semana, como siempre.
  useEffect(() => {
    if (view !== 'main' || !learningUrl || enMuestra()) return;
    const t = setTimeout(() => {
      const now = new Date();
      const firstName = name ? name.split(' ')[0] : '';
      const emit = (hook) => {
        // Los avisos viejos eran un string suelto; los de ahora traen a
        // dónde llevan. Se aceptan los dos para no perder nada escrito antes.
        const texto = typeof hook === 'string' ? hook : (hook && hook.texto) || '';
        const ir = typeof hook === 'string' ? null : (hook && hook.ir) || null;
        if (!texto) return;
        // Minúscula en la primera LETRA (saltando ¿ o ¡) al anteponer el nombre
        const hookLower = texto.replace(/^([¿¡]?)(\p{L})/u, (m, signo, letra) => signo + letra.toLowerCase());
        const text = firstName ? `${firstName}, ${hookLower}` : texto;
        setMessages(m => [...m, {
          role: 'assistant', isAnnouncement: true, tag: 'Aprendizaje',
          content: text, showLearnButton: true, learnTarget: ir,
          learnLabel: learnHookBoton(ir), ts: Date.now(),
        }]);
      };

      // REGLA ESTRICTA: los anuncios de Aprendizaje salen SOLO lunes y
      // jueves, EL MISMO DÍA. Sin "recuperación": antes, quien no abría el
      // lunes recibía el anuncio pendiente el martes o miércoles, y el del
      // jueves salía viernes o sábado — a cada cliente le caían en días
      // distintos y se sentía como anuncio diario.
      const todayKey = getLocalDate(now);
      const boostEnd = new Date(LEARNING_BOOST_SCHEDULE[LEARNING_BOOST_SCHEDULE.length - 1]);
      if (now <= boostEnd) {
        // MODO RETO — solo si HOY es exactamente un momento del calendario
        const momento = LEARNING_BOOST_SCHEDULE.find(s => s.slice(0, 10) === todayKey && new Date(s) <= now);
        if (!momento) return;
        const key = `learnNudge:boost:${momento}`;
        try { if (localStorage.getItem(key)) return; } catch (e) {}
        try { localStorage.setItem(key, '1'); } catch (e) {}
        // Marca también la semana normal en curso: sin esto, al terminar el
        // reto el modo semanal veía la última semana como "sin anuncio" y
        // soltaba un tercero en la misma semana.
        try {
          const dowB = (now.getDay() + 6) % 7;
          const mondayB = new Date(now);
          mondayB.setDate(now.getDate() - dowB);
          localStorage.setItem(`learnNudge:${getLocalDate(mondayB)}`, '1');
        } catch (e) {}
        emit(LEARNING_HOOKS[LEARNING_BOOST_SCHEDULE.indexOf(momento) % LEARNING_HOOKS.length]);
        return;
      }

      // MODO NORMAL — uno por semana, SOLO el lunes
      const dow = (now.getDay() + 6) % 7; // 0 = lunes … 6 = domingo
      if (dow !== 0) return;
      const monday = new Date(now);
      const weekId = getLocalDate(monday);
      const key = `learnNudge:${weekId}`;
      try { if (localStorage.getItem(key)) return; } catch (e) {}
      try { localStorage.setItem(key, '1'); } catch (e) {}
      // Gancho educativo rotativo: uno por semana, en orden — todos los
      // clientes ven el mismo tema esa semana.
      const weekNum = Math.floor(monday.getTime() / (7 * 86400000));
      emit(LEARNING_HOOKS[((weekNum % LEARNING_HOOKS.length) + LEARNING_HOOKS.length) % LEARNING_HOOKS.length]);
    }, 9000);
    return () => clearTimeout(t);
  }, [view, learningUrl, name]);

  // Persist frequentItems & wellbeing when they change
  useEffect(() => {
    if (Object.keys(frequentItems).length > 0) {
      window.storage.set('frequentItems', JSON.stringify(frequentItems)).catch(() => {});
    }
  }, [frequentItems]);
  useEffect(() => {
    if (Object.keys(wellbeing).length > 0) {
      window.storage.set('wellbeing', JSON.stringify(wellbeing)).catch(() => {});
    }
  }, [wellbeing]);
  useEffect(() => {
    if (!initialLoadDone.current) return;
    window.storage.set('favoriteIngredients', JSON.stringify(favoriteIngredients)).catch(() => {});
  }, [favoriteIngredients]);

  // Aviso estándar cuando una función necesita la meta y el coach aún no la
  // ha cargado (cliente nuevo): el cliente puede seguir registrando comida.
  const avisarMetaPendiente = () => {
    setMessages(m => [...m, {
      role: 'assistant',
      content: 'Para eso necesito tu meta nutricional, y tu coach aún la está preparando — te avisaré aquí en cuanto la cargue. Mientras tanto puedo registrar todo lo que comas y llevar tus totales.',
      ts: Date.now(),
    }]);
  };

  // Generate a daily meal plan from favorite ingredients
  // Compute deficit % for each macro. Returns the macro with the biggest gap, or null.
  const computeBiggestGap = () => {
    if (!goals) return null;
    const gaps = [
      { key: 'kcal', label: 'calorías', remaining: Math.max(0, goals.kcal - totals.kcal), goal: goals.kcal, unit: ' kcal' },
      { key: 'p', label: 'proteína', remaining: Math.max(0, goals.p - totals.p), goal: goals.p, unit: 'g' },
      { key: 'c', label: 'carbohidratos', remaining: Math.max(0, goals.c - totals.c), goal: goals.c, unit: 'g' },
      { key: 'g', label: 'grasas', remaining: Math.max(0, goals.g - totals.g), goal: goals.g, unit: 'g' },
    ];
    const withPct = gaps.map(g => ({ ...g, pct: g.goal > 0 ? g.remaining / g.goal : 0 }));
    return withPct.sort((a, b) => b.pct - a.pct)[0];
  };

  // If a macro has >=25% deficit, ask the LLM for equivalences using ONLY favoriteIngredients.
  // Append a gap_suggestions message. Safe: no prescription, no "you should X", no value judgment.
  const maybeAppendGapSuggestion = async () => {
    const biggest = computeBiggestGap();
    if (!biggest || biggest.pct < 0.25) return;
    const allGaps = [
      { key: 'kcal', label: 'calorías', remaining: Math.max(0, goals.kcal - totals.kcal), goal: goals.kcal, unit: ' kcal' },
      { key: 'p', label: 'proteína', remaining: Math.max(0, goals.p - totals.p), goal: goals.p, unit: 'g' },
      { key: 'c', label: 'carbohidratos', remaining: Math.max(0, goals.c - totals.c), goal: goals.c, unit: 'g' },
      { key: 'g', label: 'grasas', remaining: Math.max(0, goals.g - totals.g), goal: goals.g, unit: 'g' },
    ];

    // Not enough ingredients in client's list — nudge to add more
    if (favoriteIngredients.length < 3) {
      setMessages(m => [...m, {
        role: 'assistant',
        isGapSuggestions: true,
        data: {
          gaps: allGaps,
          missingFavorites: true,
        },
        ts: Date.now()
      }]);
      return;
    }

    const sys = `Eres una calculadora de equivalencias nutricionales. Devuelves SOLO JSON válido, sin markdown.

IDIOMA: español neutro latinoamericano. PROHIBIDO voseo argentino.

LISTA DE INGREDIENTES DEL CLIENTE: ${favoriteIngredients.join(', ')}
DÉFICITS PENDIENTES:
- kcal: faltan ${allGaps[0].remaining} de meta ${allGaps[0].goal}
- proteína: faltan ${allGaps[1].remaining}g de meta ${allGaps[1].goal}g
- carbohidratos: faltan ${allGaps[2].remaining}g de meta ${allGaps[2].goal}g
- grasas: faltan ${allGaps[3].remaining}g de meta ${allGaps[3].goal}g

REGLAS DURAS:
- Genera 2 a 3 "opciones" de combinaciones de alimentos que aproximadamente cubran lo que falta.
- USA EXCLUSIVAMENTE los ingredientes de la lista del cliente. Está PROHIBIDO inventar o sugerir alimentos que no estén en la lista.
- Cada opción es una COMBINACIÓN de 2 a 4 alimentos con cantidades en gramos o unidades.
- Los valores nutricionales son REALES (USDA, alimentos cocidos por defecto).
- PROHIBIDO dar juicios de valor sobre alimentos ("X es mejor", "X es bueno para Y", "evita Z"). PROHIBIDO recomendar prescriptivamente ("deberías", "te recomiendo"). Solo enumeras equivalencias matemáticas.
- Si los déficits son muy pequeños y no merece la pena sugerir, devuelve "options": [].

SCHEMA:
{
  "options": [
    {
      "items": [{"name": "...", "amount": "Xg" o "X unidades", "kcal": N, "p": N, "c": N, "g": N}],
      "subtotal": {"kcal": N, "p": N, "c": N, "g": N}
    }
  ]
}`;
    try {
      const result = await callClaude('Genera 2 a 3 opciones para cubrir lo que falta usando solo los ingredientes del cliente.', sys, { accion: 'plan' });
      const clean = result.replace(/```json|```/g, '').trim();
      const match = clean.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(match ? match[0] : clean);
      if (!parsed.options || parsed.options.length === 0) return;
      setMessages(m => [...m, {
        role: 'assistant',
        isGapSuggestions: true,
        data: {
          gaps: allGaps,
          options: parsed.options,
        },
        ts: Date.now()
      }]);
    } catch (e) {
      // silent fail — gap suggestion is a nice-to-have
    }
  };

  // Suggest 2-3 meal combos based on the client's favorite ingredients
  const handleMealSuggestion = async (mealType) => {
    if (!goals) { avisarMetaPendiente(); return; }
    const remaining = {
      kcal: Math.max(0, goals.kcal - totals.kcal),
      p: Math.max(0, goals.p - totals.p),
      c: Math.max(0, goals.c - totals.c),
      g: Math.max(0, goals.g - totals.g),
    };

    if (favoriteIngredients.length < 3) {
      setMessages(m => [...m, {
        role: 'assistant',
        isMealSuggestion: true,
        data: { missingFavorites: true, mealType, remaining },
        ts: Date.now()
      }]);
      return;
    }

    const sys = `Eres una calculadora de combinaciones de alimentos. Devuelves SOLO JSON válido, sin markdown.

IDIOMA: español neutro latinoamericano. PROHIBIDO voseo argentino.

LISTA DE INGREDIENTES DEL CLIENTE: ${favoriteIngredients.join(', ')}
COMIDA SOLICITADA: ${mealType || 'cualquiera (elige tú)'}
MACROS RESTANTES DEL DÍA: ${remaining.kcal} kcal · ${remaining.p}g P · ${remaining.c}g C · ${remaining.g}g G

REGLAS DURAS:
- Genera 2 o 3 "opciones" de combinaciones para esa comida.
- USA EXCLUSIVAMENTE los ingredientes de la lista del cliente. PROHIBIDO inventar o sugerir alimentos fuera de la lista.
- Cada opción es una COMBINACIÓN de 2 a 4 alimentos con cantidades en gramos o unidades.
- Valores nutricionales REALES (USDA, alimentos cocidos).
- Los subtotales de cada opción deberían encajar en lo que falta del día (sin pasarse mucho), pero no obsesionarte: el cliente decide.
- PROHIBIDO juicios de valor sobre alimentos ("X es mejor", "X es bueno para Y", "evita Z").
- PROHIBIDO prescribir ("deberías", "te recomiendo"). Solo enumeras opciones matemáticas.
- Si la lista no es suficiente para esa comida, devuelve "options": [].

SCHEMA:
{
  "options": [
    {
      "items": [{"name": "...", "amount": "Xg" o "X unidades", "kcal": N, "p": N, "c": N, "g": N}],
      "subtotal": {"kcal": N, "p": N, "c": N, "g": N}
    }
  ]
}`;
    try {
      const result = await callClaude(`Genera 2 o 3 opciones para ${mealType || 'una comida'} usando solo los ingredientes del cliente.`, sys, { accion: 'plan' });
      const clean = result.replace(/```json|```/g, '').trim();
      const match = clean.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(match ? match[0] : clean);
      setMessages(m => [...m, {
        role: 'assistant',
        isMealSuggestion: true,
        data: { options: parsed.options || [], mealType, remaining },
        ts: Date.now()
      }]);
    } catch (e) {
      setMessages(m => [...m, {
        role: 'assistant',
        content: 'No pude armar opciones ahora, intenta de nuevo en un momento.',
        ts: Date.now()
      }]);
    }
  };

  // Preferencias del plan en curso: lo que el cliente PIDIÓ en su mensaje
  // ("al desayuno suelo comer huevos y arepa, de almuerzo pechuga y arroz…").
  // Viven en un ref para que "regenerar" desde el modal las conserve.
  const plannerPrefsRef = useRef({ text: '', extra: [] });

  const generatePlan = async () => {
    if (!goals) { setShowPlannerModal(false); avisarMetaPendiente(); return; }
    const prefs = plannerPrefsRef.current || { text: '', extra: [] };
    // Ingredientes efectivos = lista guardada + los mencionados en el pedido
    const ingredientes = [...favoriteIngredients];
    for (const x of (prefs.extra || [])) {
      if (!ingredientes.some(y => String(y).toLowerCase().trim() === String(x).toLowerCase().trim())) ingredientes.push(x);
    }
    // Allow planning if has either ingredients or saved meal menus
    if (ingredientes.length === 0 && favorites.length === 0) {
      setShowIngredientsModal(true);
      return;
    }
    setPlannerLoading(true);
    setPlannerProposal(null);

    // Build favorite menus block (combos the client already validated as "this works for me")
    const favoriteMenusBlock = favorites.length > 0
      ? `\nMENÚS FAVORITOS DEL CLIENTE (combos completos que ya validó, puedes reutilizarlos enteros para una comida):\n${favorites.slice(0, 20).map((f, i) => `[Menú ${i + 1}] "${f.name}" — ${f.kcal} kcal · P${f.p}g C${f.c}g G${f.g}g — items: ${f.items.map(it => `${it.name}${it.amount ? ' ' + it.amount : ''}`).join(', ')}`).join('\n')}\n`
      : '';

    const sys = `Eres un organizador de macros. Devuelves SOLO JSON válido, sin markdown.

CLIENTE: ${name || 'Cliente'}
META DIARIA: ${goals.kcal} kcal · P ${goals.p}g · C ${goals.c}g · G ${goals.g}g
INGREDIENTES QUE LE GUSTAN Y COMPRA: ${ingredientes.join(', ') || '(ninguno)'}
${favoriteMenusBlock}${prefs.text ? `
LO QUE EL CLIENTE PIDIÓ PARA ESTE PLAN (mandato — respétalo):
"${prefs.text}"
- Si dice qué suele comer en CADA comida (desayuno/almuerzo/cena/snack), asigna ESOS alimentos a ESA comida; tu trabajo es solo calcular las CANTIDADES para cuadrar la meta del día.
- Los alimentos que menciona son válidos aunque no estuvieran en su lista de ingredientes.
- Si para cuadrar macros necesitas complementar una comida, hazlo con ingredientes de su lista y márcalo natural (sin justificar de más).
` : ''}
REGLAS DURAS:
- Puedes elegir LIBREMENTE entre: (a) combinar ingredientes sueltos para armar una comida, o (b) reutilizar un MENÚ FAVORITO completo como una comida del día. Mezcla ambos según convenga para cuadrar macros.
- Si reutilizas un menú favorito, copia sus items tal cual (mismo nombre, amount, kcal, macros) y opcionalmente indícalo en el campo "from_favorite" del meal con el nombre del menú.
- NO es recetario. NO indiques modo de preparación, recetas, salsas ni guarniciones.
- Devuelve SOLO los ingredientes de la lista o los items de los menús favoritos (cocidos por defecto) con kcal y macros REALES (USDA).
- NO inventes alimentos fuera de la lista ni de los menús favoritos.
- OBLIGATORIO: la suma total del día debe quedar dentro del ±5% de CADA meta (kcal, P, C, G). Ajusta gramos de cada item hasta cuadrar. Si una cantidad típica no encaja, modifica los gramos hacia arriba o abajo libremente — no estás limitado a porciones estándar.
- Reparte proteína entre comidas. Carbos más altos en desayuno/almuerzo. Grasas moderadas en todo.
- "warning" SOLO debe llenarse en estos dos casos:
  1) La lista tiene menos de 4 ingredientes: warning="La lista es muy corta para armar un día completo. Agrega más alimentos para una distribución mejor."
  2) Es matemáticamente imposible cuadrar la meta con esos ingredientes (ej: solo dan grasas y la meta es alta en carbos): warning describe brevemente qué macro no se puede alcanzar.
- En cualquier otro caso, "warning" debe ser null. NUNCA llenes warning con frases tipo "considera aumentar X o reducir Y" — esos ajustes los haces TÚ directamente en los gramos antes de devolver el JSON.
- Antes de responder, VERIFICA que tu total esté en ±5% de cada meta. Si no lo está, vuelve a ajustar los gramos.
- Frase de introducción FIJA: "Bueno, entendiendo que estos son los ingredientes que te gustan y compras, la distribución podría ser esta."

SCHEMA:
{
  "intro": "Bueno, entendiendo que estos son los ingredientes que te gustan y compras, la distribución podría ser esta.",
  "meals": [
    {
      "meal": "desayuno | almuerzo | snack | cena",
      "from_favorite": "nombre del menú favorito si reutilizaste uno entero | null",
      "items": [{"name": "...", "amount": "Xg" o "X unidades", "kcal": N, "p": N, "c": N, "g": N}],
      "subtotal": {"kcal": N, "p": N, "c": N, "g": N}
    }
  ],
  "total": {"kcal": N, "p": N, "c": N, "g": N},
  "warning": "string | null"
}`;
    try {
      const result = await callClaude('Arma la distribución del día con los ingredientes que te di.', sys, { accion: 'plan' });
      const clean = result.replace(/```json|```/g, '').trim();
      const match = clean.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(match ? match[0] : clean);
      setPlannerProposal(parsed);
    } catch (e) {
      setPlannerProposal({ error: 'No pude armar la propuesta ahora. Prueba de nuevo en un momento.' });
    }
    setPlannerLoading(false);
  };

  // Register all proposed meals as today's entries
  const registerPlan = () => {
    if (!plannerProposal?.meals) return;
    haptic(15);
    const newEntries = plannerProposal.meals.map((m, idx) => ({
      id: Date.now() + idx,
      meal: m.meal,
      items: m.items.map(it => ({ ...it, needs_quantity: false })),
      kcal: m.subtotal?.kcal || m.items.reduce((s, i) => s + (i.kcal || 0), 0),
      p: m.subtotal?.p || m.items.reduce((s, i) => s + (i.p || 0), 0),
      c: m.subtotal?.c || m.items.reduce((s, i) => s + (i.c || 0), 0),
      g: m.subtotal?.g || m.items.reduce((s, i) => s + (i.g || 0), 0),
      time: new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }),
      rawInput: 'plan del día',
      hasMissingQuantity: false,
    }));
    setEntries(e => [...e, ...newEntries]);
    setPlannerProposal(null);
    setShowPlannerModal(false);
    setMessages(m => [...m, { role: 'assistant', content: 'Plan del día registrado. Suerte con esa distribución.', ts: Date.now() }]);
  };

  // Save proposed meals as a favorite menu
  const savePlanAsFavorite = () => {
    if (!plannerProposal?.meals) return;
    haptic(12);
    const newFavorites = plannerProposal.meals.map((m, idx) => ({
      id: Date.now() + idx,
      name: `${m.meal}: ${m.items.map(i => i.name).join(', ').slice(0, 50)}`,
      items: m.items.map(it => ({ ...it, needs_quantity: false })),
      kcal: m.subtotal?.kcal || 0,
      p: m.subtotal?.p || 0,
      c: m.subtotal?.c || 0,
      g: m.subtotal?.g || 0,
      meal: m.meal,
    }));
    setFavorites(f => [...f, ...newFavorites]);
    setPlannerProposal(null);
    setShowPlannerModal(false);
    setMessages(m => [...m, { role: 'assistant', content: 'Guardé esa propuesta en tus menús favoritos. Los puedes usar cuando quieras.', ts: Date.now() }]);
  };

  const trackFrequency = (items) => {
    const newlyHotKeys = []; // items that just crossed the favorite-suggestion threshold
    setFrequentItems(prev => {
      const next = { ...prev };
      const now = Date.now();
      for (const it of items) {
        const key = (it.name || '').trim().toLowerCase();
        if (!key) continue;
        const existing = next[key] || { count: 0, kcal: it.kcal, p: it.p, c: it.c, g: it.g, amount: it.amount, displayName: it.name, suggested: false };
        const newCount = existing.count + 1;
        next[key] = {
          ...existing,
          count: newCount,
          lastSeen: now,
          kcal: it.kcal || existing.kcal,
          p: it.p || existing.p,
          c: it.c || existing.c,
          g: it.g || existing.g,
          amount: it.amount || existing.amount,
          displayName: it.name || existing.displayName,
        };
        // Crossed threshold: 3+ times AND not yet suggested AND not already in favoriteIngredients
        if (newCount >= 3 && !existing.suggested && !favoriteIngredients.includes(key)) {
          newlyHotKeys.push({ key, displayName: it.name || key });
          next[key].suggested = true;
        }
      }
      return next;
    });
    // After state updates, push a suggestion bubble for each newly-hot item (max 1 at a time to avoid spam)
    if (newlyHotKeys.length > 0) {
      const { key, displayName } = newlyHotKeys[0];
      setTimeout(() => {
        setMessages(m => [...m, {
          role: 'assistant',
          isAutoFavoriteSuggestion: true,
          suggestedKey: key,
          suggestedName: displayName,
          ts: Date.now()
        }]);
      }, 600);
    }
  };

  const acceptAutoFavorite = useCallback((key) => {
    haptic(10);
    setFavoriteIngredients(prev => prev.includes(key) ? prev : [...prev, key]);
  }, []);
  const dismissAutoFavorite = useCallback((key) => {
    // Already marked as suggested in frequentItems; nothing else needed
  }, []);

  // Repeat last meal from yesterday matching predicted meal type
  // ── IDEAS DE RECETAS ────────────────────────────────────────────────
  // Las propuestas salen SIEMPRE del recetario, nunca del modelo: se buscan
  // por código en el catálogo real y las tarjetas se arman aquí. Así es
  // imposible que el chat invente un plato que no existe o unos macros que
  // no son. El recetario se importa en el momento (ya viene en su propio
  // chunk), así que no engorda el arranque de la app.
  //
  // Abre el Recetario en un punto CONCRETO: una receta (id) o la lista ya
  // filtrada por unos ingredientes (query). Es lo que convierte las tarjetas
  // del chat en algo explorable — se toca y se cae en la receta completa, con
  // sus pasos y su botón de registrar, que es donde se gestiona todo.
  const abrirRecetarioEn = useCallback(({ id = null, query = '', slot = null, favoritas = false } = {}) => {
    haptic(10);
    if (!goals) { avisarMetaPendiente(); return; }
    setRecetarioAbrir({ id, query, slot, favoritas, ts: Date.now() });
    setShowLearning(false);
    setShowDash(false);
    // Si veníamos de la hoja de Herramientas hay que cerrarla por el camino
    // bueno (mutación directa + sync de la barra de entrada), no solo apagar
    // el estado: si no, el input del chat queda visible sobre el Recetario.
    closeActionsSheet();
    setShowRecetario(true);
  }, [goals, closeActionsSheet]);

  const pedirIdeasRecetas = async () => {
    haptic(8);
    goToChat();
    closeActionsSheet();
    // El chunk del Recetario se carga YA (no al responder): así el número de
    // recetas de la tarjeta es el real y, si el cliente toca "verlas todas",
    // el Recetario abre al instante.
    let totalRecetario = null;
    try { totalRecetario = (await import('./Recetario.jsx')).TOTAL_RECETAS; } catch (e) { /* sin número */ }
    setMessages(m => [...m, {
      role: 'assistant',
      isRecipeIdeas: true,
      data: { ask: true, totalRecetario },
      ts: Date.now(),
    }]);
    pendingActionRef.current = {
      type: 'recipe_ideas',
      asked: '¿qué ingredientes tienes a mano?',
      expiresAt: Date.now() + 5 * 60 * 1000,
    };
  };

  // ── Recetas del recetario por su NOMBRE, desde el chat ───────────────────
  // «Almorcé el bowl mexicano» → se registra la receta REAL, con la porción
  // ajustada a su meta (no lo que la IA estime). «Guarda el wrap de carne como
  // favorita» → le pone la estrella. El nombre no tiene que ser exacto; si
  // hay varias parecidas, se le muestran para que elija.
  // modo: 'comer' | 'favorita'. Devuelve false si no hay receta que encaje
  // (el chat sigue con su registro normal).
  const COMIDAS_DIA = ['desayuno', 'almuerzo', 'cena', 'snack'];
  const registrarRecetaPorId = (mod, id, slot, fecha) => {
    const entry = mod.entradaRecetaPorId(id, goals, slot);
    if (!entry) return false;
    const nombre = mod.nombreRecetaPorId(id);
    haptic(12);
    if (fecha) {
      addEntriesToDate(fecha, [{ ...entry, time: '' }]);
      const dia = new Date(fecha + 'T12:00:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
      setMessages(m => [...m, { role: 'assistant', content: `Listo: registré «${nombre}» del recetario en tu ${entry.meal} del ${dia}, con tu porción (${entry.kcal} kcal · P${entry.p} C${entry.c} G${entry.g}). Tu día de hoy queda intacto.`, ts: Date.now() }]);
      return true;
    }
    setEntries(e => [...e, entry]);
    setMessages(m => [...m,
      { role: 'assistant', content: `Lo registré con la receta «${nombre}» del recetario, en tu porción de ${entry.meal}.`, ts: Date.now() },
      { role: 'assistant', content: 'logged', isLogged: true, entryId: entry.id, ts: Date.now() + 1 }]);
    armUndo([entry.id]);
    return true;
  };
  const tarjetasRecetaChat = (mod, ids, data) => {
    setMessages(m => [...m, { role: 'assistant', isRecipeIdeas: true, data: { ...data, recetas: mod.tarjetasRecetas(ids, goals) }, ts: Date.now() }]);
  };
  const manejarRecetaChat = async (modo, ref, opts = {}) => {
    let mod;
    try { mod = await import('./Recetario.jsx'); } catch (e) { return false; }
    const favs = idsFavoritas();
    // «¿Cuáles son mis recetas favoritas?»
    if (modo === 'favorita' && !String(ref || '').trim()) {
      if (!favs.length) {
        setMessages(m => [...m, { role: 'assistant', content: 'Aún no tienes recetas favoritas. Abre una receta del recetario y toca «Guardar como favorita», o dime por aquí: «guarda el bowl mexicano como favorita».', ts: Date.now() }]);
      } else {
        tarjetasRecetaChat(mod, favs.slice(0, 6), { modo: 'favoritas', titulo: `Tus recetas favoritas (${favs.length}). Toca una y la abro completa.` });
      }
      return true;
    }
    const { receta, candidatas, seguro } = mod.buscarRecetaPorNombre(ref, favs);
    const dijoRecetario = /receta|recetario|favorit/i.test(opts.texto || '');
    if (modo === 'comer') {
      const slot = COMIDAS_DIA.includes(opts.meal) ? opts.meal : null;
      // Solo cuando está clara: dijo casi todo el nombre, o habló del recetario.
      if (receta && (seguro || dijoRecetario)) return registrarRecetaPorId(mod, receta.id, slot, opts.fecha);
      // Habló del recetario pero hay varias parecidas: que elija.
      if (dijoRecetario && candidatas.length) {
        tarjetasRecetaChat(mod, candidatas, { modo: 'comer', slotComida: slot, fecha: opts.fecha || null, titulo: `¿Cuál de estas ${slot ? `fue tu ${slot}` : 'fue'}? Tócala y la registro con tu porción.` });
        return true;
      }
      return false;
    }
    // modo 'favorita'
    if (receta) {
      marcarFavorita(receta.id, true);
      haptic(12);
      tarjetasRecetaChat(mod, [receta.id], { modo: 'hecha', titulo: favs.includes(receta.id) ? `«${receta.name}» ya estaba en tus favoritas.` : `Listo: «${receta.name}» quedó en tus recetas favoritas. La encuentras en el recetario, en «Favoritas».` });
      return true;
    }
    if (candidatas.length) {
      tarjetasRecetaChat(mod, candidatas, { modo: 'favorita', titulo: '¿Cuál quieres guardar como favorita? Toca la estrella de la que es.' });
      return true;
    }
    setMessages(m => [...m, { role: 'assistant', content: `No encontré «${ref}» en el recetario. Ábrelo y búscala: dentro de cada receta está el botón «Guardar como favorita».`, showRecetarioButton: true, ts: Date.now() }]);
    return true;
  };
  // Lo que toca el cliente en las tarjetas «¿cuál fue?» del chat.
  const elegirRecetaRef = useRef(null);
  elegirRecetaRef.current = async ({ id, modo, slot, fecha }) => {
    let mod;
    try { mod = await import('./Recetario.jsx'); } catch (e) { return; }
    if (modo === 'comer') { registrarRecetaPorId(mod, id, slot, fecha); return; }
    if (modo === 'favorita') {
      marcarFavorita(id, true);
      haptic(12);
      tarjetasRecetaChat(mod, [id], { modo: 'hecha', titulo: `Listo: «${mod.nombreRecetaPorId(id)}» quedó en tus recetas favoritas. La encuentras en el recetario, en «Favoritas».` });
    }
  };
  useEffect(() => {
    const h = (e) => elegirRecetaRef.current && elegirRecetaRef.current(e.detail || {});
    window.addEventListener('mt:elegirReceta', h);
    return () => window.removeEventListener('mt:elegirReceta', h);
  }, []);

  const responderIdeasRecetas = async (texto) => {
    try {
      const mod = await import('./Recetario.jsx');
      // "Recetas para la cena" no nombra ingredientes pero sí dice cuáles
      // mostrar: el momento del día entra como filtro.
      const slot = mod.detectarSlot(texto);
      const { recetas, total, totalRecetario, sinTerminos, porSlot, consulta } = mod.resumenRecetasPorIngredientes(texto, { goals, max: 4, slot });
      // "Dame ideas de recetas" sin decir ingredientes: no es que no haya —
      // es que no dijo con qué. Se le vuelve a preguntar (y mientras tanto
      // puede abrir el recetario completo).
      if (sinTerminos) {
        setMessages(m => [...m, {
          role: 'assistant',
          isRecipeIdeas: true,
          data: { ask: true, totalRecetario },
          ts: Date.now(),
        }]);
        pendingActionRef.current = {
          type: 'recipe_ideas',
          asked: '¿qué ingredientes tienes a mano?',
          expiresAt: Date.now() + 5 * 60 * 1000,
        };
        return;
      }
      setMessages(m => [...m, {
        role: 'assistant',
        isRecipeIdeas: true,
        data: {
          // Con ingredientes, la "entrada" es lo que el cliente dijo; por
          // momento del día, la etiqueta de esa comida (y la búsqueda que
          // se abrirá en el Recetario va vacía: allá se filtra por pestaña).
          entrada: porSlot ? '' : texto.trim(),
          slotLabel: porSlot ? mod.ETIQUETA_SLOT(slot) : '',
          slotKey: porSlot ? slot : null,
          consulta,
          recetas, total, totalRecetario,
        },
        ts: Date.now(),
      }]);
    } catch (e) {
      setMessages(m => [...m, {
        role: 'assistant',
        content: 'No pude abrir el recetario ahora mismo. Inténtalo de nuevo en un momento.',
        ts: Date.now(),
      }]);
    }
  };

  // ¿El mensaje pide ideas de recetas? Se resuelve por código, sin modelo.
  const pideIdeasRecetas = (t) => {
    const x = (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (!/receta|que cocino|que puedo cocinar|que hago de (comer|almuerzo|cena|desayuno)|ideas? de comida|que preparo/.test(x)) return false;
    // "registra la receta que comí" NO es pedir ideas. Tampoco guardar una
    // receta como favorita ni ver las favoritas (eso va por manejarRecetaChat).
    return !/registra|anota|apunta|me comi|comi |desayune|almorce|cene|hice|prepare|cocine|favorit|guarda|marca|estrella/.test(x);
  };
  // «¿Cuáles son mis recetas favoritas?»: se responde aquí, sin el modelo.
  const pideVerFavoritas = (t) => {
    const x = (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return /recetas? favoritas?/.test(x) && !/guarda|marca|agrega|anade|pon(le|me)?\b|quita|saca|estrella/.test(x);
  };

  const repeatYesterday = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yKey = getLocalDate(yesterday);
    const yEntries = historyDetail[yKey];
    if (!yEntries || yEntries.length === 0) {
      setMessages(m => [...m, { role: 'assistant', content: 'No tengo registro de ayer. Cuando me cuentes qué comiste hoy, lo guardo.', ts: Date.now() }]);
      return;
    }
    const targetMeal = predictMealType();
    const match = yEntries.find(e => e.meal === targetMeal) || yEntries[yEntries.length - 1];
    haptic(12);
    const newEntry = {
      ...match,
      id: Date.now(),
      time: new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }),
      rawInput: 'repetido de ayer',
    };
    setEntries(e => [...e, newEntry]);
    setMessages(m => [...m, {
      role: 'assistant', content: 'logged', isLogged: true,
      entryId: newEntry.id, quantityWarning: null, ts: Date.now()
    }]);
  };

  // Quick-add a single frequent item (1 unit)
  const quickAddItem = (item) => {
    haptic(10);
    const newEntry = {
      id: Date.now(),
      meal: predictMealType(),
      items: [{ name: item.displayName || item.name, amount: item.amount || '', kcal: item.kcal, p: item.p, c: item.c, g: item.g, needs_quantity: false }],
      kcal: item.kcal || 0,
      p: item.p || 0,
      c: item.c || 0,
      g: item.g || 0,
      time: new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }),
      rawInput: `quick: ${item.displayName || item.name}`,
      hasMissingQuantity: false,
    };
    setEntries(e => [...e, newEntry]);
    setMessages(m => [...m, {
      role: 'assistant', content: 'logged', isLogged: true,
      entryId: newEntry.id, quantityWarning: null, ts: Date.now()
    }]);
    trackFrequency([{ name: item.displayName || item.name, kcal: item.kcal, p: item.p, c: item.c, g: item.g, amount: item.amount }]);
  };

  // Save wellbeing for today
  const saveWellbeing = (energy, hunger, mood) => {
    setWellbeing(prev => ({ ...prev, [today]: { energy, hunger, mood, ts: Date.now() } }));
    setShowWellbeingModal(false);
    haptic(15);
    const firstName = name ? name.split(' ')[0] : '';
    setMessages(m => [...m, {
      role: 'assistant',
      content: `${firstName ? firstName + ', ' : ''}guardé tu check-in. Esto le sirve mucho a Mauro para afinar la estrategia.`,
      ts: Date.now()
    }]);
  };

  const parseFoodEntry = async (text, opts = {}) => {
    const { voiceInput = false, lastEntry = null, hasExplicitAppendIntent = false } = opts;
    let lastEntrySnippet;
    let minutesAgo = 0;
    if (lastEntry) {
      // Calculate minutes since last entry (rough — using time field "HH:MM")
      const [lh, lm] = (lastEntry.time || '00:00').split(':').map(Number);
      const lastDate = new Date();
      lastDate.setHours(lh || 0, lm || 0, 0, 0);
      minutesAgo = Math.max(0, Math.round((Date.now() - lastDate.getTime()) / 60000));
      const hoursAgo = (minutesAgo / 60).toFixed(1);
      lastEntrySnippet = `\nÚLTIMA COMIDA REGISTRADA HOY (id=${lastEntry.id}, meal=${lastEntry.meal}, time=${lastEntry.time}, hace ${hoursAgo} horas / ${minutesAgo} minutos):\n${JSON.stringify(lastEntry.items.map(i => ({ name: i.name, amount: i.amount, kcal: i.kcal, p: i.p, c: i.c, g: i.g })))}\n`;
    } else {
      lastEntrySnippet = '\nÚLTIMA COMIDA REGISTRADA HOY: ninguna aún.\n';
    }
    const appendHint = lastEntry
      ? `\nSEÑAL DETERMINÍSTICA DEL FRONTEND sobre intención de adición: ${hasExplicitAppendIntent ? 'TRUE — el cliente usó palabras explícitas de "agregar a la anterior" ("me faltó", "olvidé", "agrégale", "súmale", etc.). Considera APPEND.' : 'FALSE — el cliente NO usó palabras explícitas de adición. Considera log_meal NUEVO por default a menos que el contexto sea inequívoco.'}\n`
      : '';
    const voiceHint = voiceInput
      ? '\nIMPORTANTE: este texto vino por DICTADO DE VOZ. Puede haber errores de transcripción y faltar puntuación. Corrige palabras mal transcritas por contexto (ej: si dictado dice "quesito" pero hablaban de un postre, probablemente es "ponquecito/ponqué"; "faena" probablemente es "fainá"). Separa los items por contexto (ej: "3 arepas 2 huevos un café con leche" → 3 items distintos).\n'
      : '';
    const historyText = buildHistoryText();
    const historyBlock = historyText
      ? `\n═══ HISTORIAL RECIENTE DE LA CONVERSACIÓN (úsalo para mantener coherencia; si el cliente se refiere a algo dicho antes, recuérdalo) ═══\n${historyText}\n`
      : '';
    // Detalle de las comidas de hoy (necesario para retro_advice y para mejor contexto en general).
    // Sin esto el LLM solo ve los totales y no puede dar consejos basados en qué item específico
    // está empujando los macros fuera de meta.
    const todayMealsDetail = entries.length > 0
      ? `\nDETALLE COMIDAS DE HOY (para consultas retrospectivas):\n${entries.map((e, i) => `  [#${i+1} ${e.meal || 'comida'} ${e.time || ''}] items: ${(e.items || []).map(it => `${it.name}${it.amount ? ' ' + it.amount : ''} (${it.kcal||0}kcal P${it.p||0} C${it.c||0} G${it.g||0})`).join(', ')}`).join('\n')}\n`
      : '';
    const macroDeltas = goals
      ? `\nBRECHAS vs META: kcal ${totals.kcal - (goals.kcal||0)} (${totals.kcal > (goals.kcal||0) ? 'excedido' : 'faltante'}), P ${totals.p - (goals.p||0)}g, C ${totals.c - (goals.c||0)}g, G ${totals.g - (goals.g||0)}g.\n`
      : '';
    // Bloque de favoritos del cliente — menús individuales y días completos.
    // Se inyecta SIEMPRE en el chat general para que el modelo pueda razonar
    // sobre ellos cuando el cliente pida ajustes ("ajusta mis favoritos para
    // llegar a la meta", "qué cambio en mis menús"...). Sin esto, Claude no
    // conoce las cantidades y termina preguntándole al cliente.
    const favoritesBlock = favorites.length > 0
      ? `\nMENÚS Y DÍAS FAVORITOS DEL CLIENTE (cantidades y macros ya guardados — NUNCA preguntes por ellos, ya los tienes acá):
${favorites.slice(0, 12).map((f, i) => {
  if (f.type === 'day' && Array.isArray(f.days) && f.days.length > 0) {
    return `[Día Fav #${f.id}] "${f.name}" — Total: ${Math.round(f.kcal||0)} kcal · P${Math.round(f.p||0)}g C${Math.round(f.c||0)}g G${Math.round(f.g||0)}g
${f.days.map(d => `  · ${d.meal || 'comida'}: ${(d.items||[]).map(it => `${it.name}${it.amount ? ' ' + it.amount : ''}`).join(', ')} (${Math.round(d.kcal||0)} kcal)`).join('\n')}`;
  }
  return `[Menú Fav #${f.id}] "${f.name}" — ${Math.round(f.kcal||0)} kcal · P${Math.round(f.p||0)}g C${Math.round(f.c||0)}g G${Math.round(f.g||0)}g
  items: ${(f.items || []).map(it => `${it.name}${it.amount ? ' ' + it.amount : ''} (${Math.round(it.kcal||0)} kcal)`).join(', ')}`;
}).join('\n')}
`
      : '';
    // Tabla de los últimos 14 días con su fecha exacta ya resuelta. El LLM es
    // poco confiable haciendo aritmética de calendario ("el lunes pasado" =
    // ¿qué YYYY-MM-DD?): cuando la calculaba mal, la comida quedaba registrada
    // en el día equivocado. Con la tabla solo tiene que COPIAR la fecha.
    // 15 días (antes 31) en formato compacto: cubre "ayer", "el lunes pasado"
    // y "hace dos semanas" — los casos reales — a la mitad de tokens. Cada
    // mensaje del chat paga esta tabla, así que su tamaño importa.
    const dateTable = Array.from({ length: 15 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const rel = i === 0 ? 'HOY' : i === 1 ? 'ayer' : i === 2 ? 'antier/anteayer' : `hace ${i} días`;
      return `  · ${rel} (${d.toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' })}) = ${getLocalDate(d)}`;
    }).join('\n');
    // Días pasados que SÍ tienen registro (últimos 21): le da al modelo
    // visibilidad del historial para borrar/consultar días anteriores. Sin
    // esto, ante "borra lo del 20 de julio" el modelo no sabía ni si ese día
    // existía, y el borrado por fecha era imposible.
    const pastDaysBlock = (() => {
      const lines = [];
      for (let i = 1; i <= 14; i++) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const key = getLocalDate(d);
        const det = historyDetail[key];
        if (!Array.isArray(det) || det.length === 0) continue;
        const tot = history[key];
        const meals = det.map(e => e.meal || 'comida').join(', ');
        lines.push(`  · ${key}: ${det.length} comida(s) [${meals}]${tot ? ` · ${Math.round(tot.kcal || 0)} kcal` : ''}`);
      }
      return lines.length
        ? `\nDÍAS PASADOS CON REGISTRO (para borrar/consultar días anteriores; si una fecha NO está aquí, ese día no tiene nada):\n${lines.join('\n')}\n`
        : '\nDÍAS PASADOS CON REGISTRO: ninguno en los últimos 14 días.\n';
    })();
    // PESADO EN CRUDO (visual nueva, por ahora solo Mauro): «200 g de pollo
    // crudo» se registra con los valores del CRUDO y se muestra también lo
    // que equivale cocido. Solo viaja cuando el mensaje habla de crudo.
    const crudoHint = (v2Activa() && /\bcrud[oa]s?\b|sin cocinar|antes de cocinar/i.test(String(text))) ? `

PESADO EN CRUDO: el cliente pesó el alimento CRUDO (antes de cocinarlo). Para ese alimento:
- kcal y macros con los valores del alimento CRUDO por esos gramos (USDA raw), NUNCA con los del cocido.
- "name": el nombre estándar del alimento como lo come (ej. "pechuga de pollo", "arroz blanco cocido").
- "amount": los gramos crudos Y su equivalente cocido, exactamente así: "200 g crudo (≈150 g cocido)".
- Equivalencias crudo → cocido: pollo, res, cerdo ×0,75 · pescado ×0,8 · arroz ×2,8 · pasta ×2,3 · quinoa ×2,7 · lentejas, frijoles y garbanzos secos ×2,5 · papa y yuca ×1.
- Referencias por 100 g CRUDO: pechuga de pollo 120 kcal · P 22,5 · G 2,6 | carne de res magra 150 kcal · P 21 · G 7 | salmón 208 kcal · P 20 · G 13 | arroz blanco 360 kcal · C 80 · P 6,6 | pasta 370 kcal · C 75 · P 13 | lentejas 350 kcal · C 60 · P 25.
- En "message" (si escribes uno) dile en una frase corta que lo registraste en crudo, con su equivalente cocido.` : '';
    const contextSnippet = `
CONTEXTO DEL CLIENTE:
- Nombre: ${name || 'desconocido'}
- Zona horaria del teléfono: ${(Intl.DateTimeFormat().resolvedOptions().timeZone) || 'America/Bogota'}
- Comidas registradas hoy: ${entries.length}
- Totales hoy: ${totals.kcal} kcal · P ${totals.p}g · C ${totals.c}g · G ${totals.g}g
- Meta diaria: ${goals ? `${goals.kcal} kcal · P ${goals.p}g · C ${goals.c}g · G ${goals.g}g` : 'AÚN SIN ASIGNAR — la define su coach Mauro y le llegará con un aviso aquí; si el cliente pregunta por su meta, explícale eso con calma'}
- Hora actual: ${new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}
- Fecha de hoy: ${today} (${new Date().toLocaleDateString('es', { weekday: 'long' })})
- TABLA DE FECHAS (para "log_date" COPIA la fecha exacta de esta tabla, NO la calcules tú):
${dateTable}${pastDaysBlock}${lastEntrySnippet}${todayMealsDetail}${macroDeltas}${favoritesBlock}${appendHint}${voiceHint}${historyBlock}${crudoHint}`;

    const { CHAT_SYSTEM_PROMPT, PARSE_SCHEMA } = await cargarChatSpec();
    const sys = CHAT_SYSTEM_PROMPT;

    // Dynamic context goes in the USER message (not the system prompt) so the system
    // prompt stays identical across calls and the cache hits.
    const userMessage = `${contextSnippet}\n\n═══ MENSAJE ACTUAL DEL CLIENTE ═══\n${text}`;

    // Progreso en vivo: mientras Claude va generando el JSON, extraemos los
    // nombres de alimentos que ya aparecieron y los mostramos en el indicador
    // ("Calculando: huevos, arepa…"). Es solo visual — el JSON se interpreta
    // completo al final, igual que siempre.
    let lastShown = '';
    const onDelta = (partial) => {
      const names = [];
      const rx = /"name"\s*:\s*"([^"]+)"/g;
      let m;
      while ((m = rx.exec(partial)) && names.length < 6) {
        if (!names.includes(m[1])) names.push(m[1]);
      }
      const label = names.length > 0 ? `Calculando: ${names.join(', ')}…` : '';
      if (label && label !== lastShown) {
        lastShown = label;
        setLoadingPreview(label);
      }
    };

    // Para el registro de mensajes del CRM: el texto tal cual del cliente,
    // sin la nota automática de verificación del guard de propuestas.
    const logText = String(text).split('[NOTA AUTOMÁTICA DE VERIFICACIÓN')[0].split('[NOTA DEL SISTEMA')[0].trim();

    // Enrutamiento híbrido: Haiku clasifica lo cotidiano; los dictados
    // largos (recetas, día completo) van directo a Sonnet.
    const { smart: MODEL_SMART, fast: MODEL_FAST } = modelos();
    const modeloParse = (!HYBRID_MODELS || text.length > 220) ? MODEL_SMART : MODEL_FAST;
    const aJson = (raw) => {
      const clean = raw.replace(/```json|```/g, '').trim();
      const jsonMatch = clean.match(/\{[\s\S]*\}/);
      return JSON.parse(jsonMatch ? jsonMatch[0] : clean);
    };
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await callClaude(userMessage, sys, { onDelta, schema: PARSE_SCHEMA, clientText: logText, model: modeloParse });
        const p = aJson(result);
        // ESCALADO: si Haiku dudó (clarify) o la respuesta exige matemática
        // fina (retro/ajuste de favoritos), el MISMO mensaje se reintenta
        // con Sonnet. Haiku pone el precio; Sonnet pone la red de seguridad.
        if (modeloParse === MODEL_FAST && p && (p.intent === 'clarify' || p.intent === 'retro_advice' || p.intent === 'adjust_favorites_to_goal')) {
          try {
            const r2 = await callClaude(userMessage, sys, { onDelta, schema: PARSE_SCHEMA, clientText: logText, model: MODEL_SMART, accion: 'escalado' });
            const p2 = aJson(r2);
            if (p2 && p2.intent) return p2;
          } catch (e) { /* si el escalado falla, vale lo de Haiku */ }
        }
        return p;
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr;
  };

  // Auto-correct items instead of rejecting. Returns sanitized items, never rejects valid inputs.
  const sanitizeItems = (items) => {
    // Red de seguridad: si el mensaje trae calorías o macros con número y es
    // UN solo alimento, son de su etiqueta aunque el modelo no lo marque.
    const delMensaje = items.length === 1 ? macrosDeclarados(ultimoMsgRef.current) : [];
    return items.map(raw0 => {
      const raw = (!Array.isArray(raw0.declarado) || !raw0.declarado.length) && delMensaje.length ? { ...raw0, declarado: delMensaje } : raw0;
      // Capa determinística: si el alimento está en la tabla canónica
      // (src/foods.js) y su cantidad es determinable, los macros se
      // recalculan desde la tabla — el mismo número para todos los
      // clientes, todos los días. Si no, se respeta la estimación de la IA.
      const it = canonicalizeItem(raw, { crudo: v2Activa() });
      const p = Math.max(0, it.p || 0);
      const c = Math.max(0, it.c || 0);
      const g = Math.max(0, it.g || 0);
      const macroKcal = p * 4 + c * 4 + g * 9;
      // If declared kcal is wildly off from macros, trust macros
      let kcal = it.kcal || 0;
      const kcalDeEtiqueta = Array.isArray(it.declarado) && it.declarado.includes('kcal');
      if (!kcalDeEtiqueta && kcal > 0 && macroKcal > 0 && (kcal < macroKcal * 0.6 || kcal > macroKcal * 1.6)) {
        kcal = Math.round(macroKcal);
      }
      // Round every macro to 1 decimal to avoid floating-point noise like 17.400000000000002
      const round1 = (n) => Math.round(n * 10) / 10;
      // Coerce to a finite non-negative number, then clamp to a sane ceiling.
      const safe = (n, max) => {
        const v = Number(n);
        if (!Number.isFinite(v) || v < 0) return 0;
        return Math.min(v, max);
      };
      const azucarDeterminista = azucarAnadidaDeItem(it);
      return {
        ...it,
        kcal: Math.round(safe(kcal, 5000)),
        p: round1(safe(p, 400)),
        c: round1(safe(c, 700)),
        g: round1(safe(g, 300)),
        // Micros del LLM (fibra / omega-3 / azúcar añadida). Solo se incluyen
        // si vinieron en la respuesta: su PRESENCIA le dice a estimateMicros
        // que este item ya trae estimación buena y no necesita el fallback
        // por palabra clave.
        ...(it.fiber != null ? { fiber: round1(safe(it.fiber, 150)) } : {}),
        ...(it.omega3 != null ? { omega3: round1(safe(it.omega3, 50)) } : {}),
        // El azúcar AÑADIDA no se guarda tal cual viene del modelo: pasa por
        // la capa determinística de foods.js. Si el alimento es comida
        // entera (fruta, verdura, lácteo natural…), su azúcar añadida es 0
        // aunque el modelo haya contado la fructosa del banano. Sin esto,
        // la fruta terminaba encabezando "de aquí viene tu azúcar".
        // (se mantiene la regla de solo incluir el campo si el modelo lo mandó:
        //  su presencia es lo que marca el registro como "ya estimado").
        ...(it.sugar != null ? { sugar: round1(safe(azucarDeterminista, 500)) } : {}),
        needs_quantity: false,
      };
    });
  };

  const calculateProportions = async (text) => {
    if (!goals) { avisarMetaPendiente(); return; }
    const remaining = {
      kcal: Math.max(0, goals.kcal - totals.kcal),
      p: Math.max(0, goals.p - totals.p),
      c: Math.max(0, goals.c - totals.c),
      g: Math.max(0, goals.g - totals.g),
    };
    const sys = `Calculadora matemática de proporciones nutricionales. Devuelves SOLO JSON válido.

Macros faltantes: ${remaining.kcal} kcal, ${remaining.p}g P, ${remaining.c}g C, ${remaining.g}g G.

Dada una lista de alimentos, calcula cantidades exactas. Usa valores REALES (USDA). NO sugieras alimentos adicionales. NO recetas.

{
  "proportions": [{"name": "...", "amount": "Xg" o "X unidades", "kcal": N, "p": N, "c": N, "g": N}],
  "totals": {"kcal": N, "p": N, "c": N, "g": N},
  "note": "nota técnica breve, máximo 12 palabras"
}`;
    const result = await callClaude(text, sys, { clientText: text });
    const clean = result.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  };

  // Agrega comidas a un DÍA PASADO (historial), no al día de hoy. Actualiza
  // tanto el detalle (historyDetail) como los totales (history) de esa fecha.
  const addEntriesToDate = (dateStr, newEntries) => {
    const r1 = (n) => Math.round(n * 10) / 10;
    const prevDetail = Array.isArray(historyDetail[dateStr]) ? historyDetail[dateStr] : [];
    const all = [...prevDetail, ...newEntries];
    const t = all.reduce((a, e) => ({ kcal: a.kcal + (e.kcal || 0), p: a.p + (e.p || 0), c: a.c + (e.c || 0), g: a.g + (e.g || 0) }), { kcal: 0, p: 0, c: 0, g: 0 });
    setHistoryDetail(hd => ({ ...hd, [dateStr]: all }));
    setHistory(h => ({ ...h, [dateStr]: { kcal: Math.round(t.kcal), p: r1(t.p), c: r1(t.c), g: r1(t.g), water: h[dateStr]?.water || 0 } }));
    // Si ese día o esas comidas tenían lápida (se borraron antes y se están
    // re-registrando), se levanta la lápida para que no se filtren en el pull.
    setHistoryDeleted(dels => {
      const ids = new Set(newEntries.map(e => `${dateStr}#${e.id}`));
      const next = dels.filter(t2 => t2 !== dateStr && !ids.has(t2));
      return next.length === dels.length ? dels : next;
    });
    // Bitácora: este día fue RE-REGISTRADO ahora. Con esta marca, una lápida
    // más vieja (local, de otro dispositivo o del server) ya no puede volver
    // a matar el registro — gana la acción más reciente.
    setHistoryDayOps(ops => ({ ...ops, [dateStr]: { op: 'add', at: new Date().toISOString() } }));
  };

  // Borra TODO un día pasado del historial (detalle + totales) y deja
  // lápida para que la sincronización con la nube no lo resucite.
  const removeDayFromHistory = (dateStr) => {
    setHistoryDetail(hd => {
      if (!(dateStr in hd)) return hd;
      const next = { ...hd }; delete next[dateStr]; return next;
    });
    setHistory(h => {
      if (!(dateStr in h)) return h;
      const next = { ...h }; delete next[dateStr]; return next;
    });
    setHistoryDeleted(dels => Array.from(new Set([
      // una lápida de día completo reemplaza las de comidas sueltas de ese día
      ...dels.filter(t => !t.startsWith(`${dateStr}#`)),
      dateStr,
    ])).slice(-400));
    // Bitácora: este día fue BORRADO ahora (gana sobre cualquier 'add' viejo)
    setHistoryDayOps(ops => ({ ...ops, [dateStr]: { op: 'del', at: new Date().toISOString() } }));
    // Limpia también las llaves crudas del día por si fue "hoy" en este
    // dispositivo (evita que el archivador lo re-archive al recargar).
    window.storage.set(`day:${dateStr}`, JSON.stringify([])).catch(() => {});
  };

  // Borra UNA comida de un día pasado y recalcula los totales de esa fecha.
  // Si era la última comida del día, el día completo desaparece.
  const removeEntryFromDate = (dateStr, entryId) => {
    const r1 = (n) => Math.round(n * 10) / 10;
    const prevDetail = Array.isArray(historyDetail[dateStr]) ? historyDetail[dateStr] : [];
    const rest = prevDetail.filter(e => e.id !== entryId);
    if (rest.length === prevDetail.length) return; // no estaba
    if (rest.length === 0) { removeDayFromHistory(dateStr); return; }
    const t = rest.reduce((a, e) => ({ kcal: a.kcal + (e.kcal || 0), p: a.p + (e.p || 0), c: a.c + (e.c || 0), g: a.g + (e.g || 0) }), { kcal: 0, p: 0, c: 0, g: 0 });
    setHistoryDetail(hd => ({ ...hd, [dateStr]: rest }));
    setHistory(h => ({ ...h, [dateStr]: { kcal: Math.round(t.kcal), p: r1(t.p), c: r1(t.c), g: r1(t.g), water: h[dateStr]?.water || 0 } }));
    setHistoryDeleted(dels => Array.from(new Set([...dels, `${dateStr}#${entryId}`])).slice(-400));
  };

  // ── Deshacer: ventana de 6s tras cada registro para revertirlo de un tap ──
  const [undoInfo, setUndoInfo] = useState(null); // { ids: number[] }
  const undoTimerRef = useRef(null);
  const armUndo = useCallback((ids) => {
    if (!ids || ids.length === 0) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoInfo({ ids });
    undoTimerRef.current = setTimeout(() => setUndoInfo(null), 6000);
  }, []);
  const performUndo = useCallback(() => {
    haptic(10);
    setUndoInfo(current => {
      if (current) {
        const ids = new Set(current.ids);
        setEntries(es => es.filter(e => !ids.has(e.id)));
        setMessages(m => m.filter(msg => !(msg.entryId && ids.has(msg.entryId))));
      }
      return null;
    });
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  }, []);

  // ── Registro instantáneo de repetidos ────────────────────────────────────
  // Si TODO el mensaje son alimentos que el cliente ya registró antes
  // (frequentItems, con macros cacheados y sin cantidades nuevas), se
  // registra al momento sin pasar por el LLM: respuesta en milisegundos y
  // cero costo de API. Cualquier duda → flujo normal con LLM.
  const tryInstantLog = (text) => {
    if (text.length > 90) return false;
    if (/\d/.test(text)) return false; // trae cantidades: que el LLM las calcule
    // Preguntas, negaciones y referencias NO son registros (caso F25):
    // "¿arepa engorda?", "hoy no comí arepa" pasaban directo al registro
    // instantáneo si el alimento era frecuente. Ante cualquier señal de que
    // el mensaje no es "comí esto", que decida el LLM.
    if (/[?¿]/.test(text)) return false;
    if (/\b(no|sin|nunca|odio|ayer|antier|mañana|borra|quita|elimina|mueve|cambia|era|eran)\b/i.test(text)) return false;
    if (/\b(resumen|semanal?|semana|agua|reiniciar?|cambiar?|calendario|favoritos?|proporciones?|ayuda|meta|cuant\w*|cu[aá]nt\w*|c[oó]mo voy|qu[eé] (puedo|llevo|com[ií])|dime|hola|gracias|deshacer)\b/i.test(text)) return false;
    const stripArticle = (s) => s.replace(/^(un|una|unos|unas|el|la|los|las|mi|de)\s+/i, '').trim();
    const normKey = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
    // Índice por nombre sin acentos → datos cacheados
    const index = {};
    for (const [k, v] of Object.entries(frequentItems)) index[normKey(k)] = v;
    const segments = text.split(/\s*(?:,|;|\by\b|\be\b)\s*/i).map(s => stripArticle(s.trim())).filter(Boolean);
    if (segments.length === 0) return false;
    const matched = [];
    for (const seg of segments) {
      const hit = index[normKey(seg)];
      // Solo items vistos 2+ veces y con macros reales cacheados
      if (!hit || (hit.count || 0) < 2 || !(hit.kcal > 0)) return false;
      matched.push({
        name: hit.displayName || seg,
        amount: hit.amount || '',
        kcal: hit.kcal || 0, p: hit.p || 0, c: hit.c || 0, g: hit.g || 0,
        needs_quantity: false,
      });
    }
    const r1 = (n) => Math.round(n * 10) / 10;
    const newEntry = {
      id: Date.now(),
      meal: predictMealType(),
      items: matched,
      kcal: Math.round(matched.reduce((s, i) => s + i.kcal, 0)),
      p: r1(matched.reduce((s, i) => s + i.p, 0)),
      c: r1(matched.reduce((s, i) => s + i.c, 0)),
      g: r1(matched.reduce((s, i) => s + i.g, 0)),
      time: new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }),
      rawInput: text,
      hasMissingQuantity: false,
    };
    haptic(12);
    trackFrequency(matched);
    setEntries(e => [...e, newEntry]);
    setMessages(m => [...m, {
      role: 'assistant', content: 'logged', isLogged: true,
      entryId: newEntry.id, quantityWarning: null, ts: Date.now()
    }]);
    armUndo([newEntry.id]);
    return true;
  };

  const handleSend = async (textOverride) => {
    const userMsg = (textOverride || inputApiRef.current?.getText() || '').trim();
    ultimoMsgRef.current = userMsg;
    if (!userMsg || loading) return;
    if (!textOverride) inputApiRef.current?.clear();
    haptic(8);
    setMessages(m => [...m, { role: 'user', content: userMsg, ts: Date.now() }]);

    // ── ACCIÓN PENDIENTE (tanda 2): ¿este mensaje responde una pregunta
    // que la app acaba de hacer? Se consume SIEMPRE (vive un turno).
    const pending = (pendingActionRef.current && Date.now() < pendingActionRef.current.expiresAt)
      ? pendingActionRef.current : null;
    pendingActionRef.current = null;
    let synthetic = null;   // parsed fabricado por código — ni siquiera llama al modelo
    let pendingHint = '';   // o contexto de la pregunta inyectado al modelo
    if (pending) {
      const resolvedDate = resolveDateEs(userMsg, today);
      if (pending.type === 'move_date' && resolvedDate) {
        synthetic = { intent: 'command', command: 'move_entry', meal: pending.data?.meal || null, log_date: resolvedDate, move_from: pending.data?.move_from || null };
      } else if (pending.type === 'delete_day_date' && resolvedDate && resolvedDate < today) {
        synthetic = { intent: 'command', command: 'delete_day', log_date: resolvedDate };
      } else if (pending.type === 'proportion_foods' && !/[?¿]/.test(userMsg) && userMsg.length < 140) {
        synthetic = { intent: 'command', command: 'proportion', items: [{ name: userMsg }] };
      } else {
        // No se pudo resolver por código: el modelo recibe la pregunta que
        // el cliente está respondiendo, para que no re-adivine la intención.
        const guia = pending.type === 'edit_which' ? 'indica la comida y/o cantidad a corregir → command="edit_entry"'
          : pending.type === 'move_date' ? 'indica el día destino → command="move_entry"'
          : pending.type === 'delete_day_date' ? 'indica la fecha a borrar → command="delete_day"'
          : 'indica los alimentos disponibles → command="proportion"';
        pendingHint = `\n\n[NOTA DEL SISTEMA — NO LA ESCRIBIÓ EL CLIENTE, NO LA MENCIONES: la app le acaba de preguntar "${pending.asked}". Este mensaje es su RESPUESTA a esa pregunta; si encaja, ${guia}. Si el mensaje claramente cambia de tema (p.ej. registra comida nueva), ignora esta nota.]`;
      }
    }

    // ¿Está respondiendo a "¿qué ingredientes tienes?" — o pidiendo ideas de
    // recetas por su cuenta? Se responde desde el catálogo, sin pasar por el
    // modelo: es la única forma de garantizar que no invente recetas.
    if (pending && pending.type === 'recipe_ideas') {
      await responderIdeasRecetas(userMsg);
      voiceInputRef.current = false;
      return;
    }
    if (!pending && pideVerFavoritas(userMsg)) {
      await manejarRecetaChat('favorita', '', { texto: userMsg });
      voiceInputRef.current = false;
      return;
    }
    if (!pending && pideIdeasRecetas(userMsg)) {
      await responderIdeasRecetas(userMsg);
      voiceInputRef.current = false;
      return;
    }

    // Camino rápido: alimento repetido conocido → registro inmediato sin LLM.
    // Nunca cuando hay una pregunta pendiente: "arroz" puede ser la respuesta.
    if (!pending && tryInstantLog(userMsg)) {
      voiceInputRef.current = false;
      return;
    }

    setLoading(true);
    setLoadingPreview('Interpretando…');

    const fromVoice = voiceInputRef.current;
    voiceInputRef.current = false;
    const lastEntry = entries.length > 0 ? entries[entries.length - 1] : null;

    // Deterministic append-intent detector. Run on the client BEFORE the LLM call.
    // Catches explicit append phrases; the absence of these words is a strong signal
    // that the client probably wants a NEW meal, not adding to the previous one.
    // No usar \b: en JS las vocales acentuadas (ó, é, í) son caracteres no-palabra,
    // así que \b después de "faltó/olvidé/comí" falla y rompía la detección.
    const APPEND_REGEX = /(me falt[oó]|olvid[eé]|olvid[oó]|tambi[eé]n com[ií] (antes|en (el|esa|ese)|el del?|del? (desayun|almuerz|cena|snack|merienda))|agr[eé]ga(le|me)?|s[uú]ma(le)? a|s[uú]male|no te dije que tambi[eé]n|ah,? (me )?acord[eé] (que|de)|le falta(ba|ban|ron)?|en (esa|ese|el) (desayun|almuerz|cena|snack|merienda)|adem[aá]s de eso com[ií])/i;
    const hasExplicitAppendIntent = APPEND_REGEX.test(userMsg);

    try {
      let parsed = synthetic || await parseFoodEntry(userMsg + pendingHint, { voiceInput: fromVoice, lastEntry, hasExplicitAppendIntent });

      // Guardia de CORRECCIÓN (caso C17): "fueron 2 huevos" clasificado como
      // log_meal DUPLICA el alimento. Si hay marcador de corrección y el
      // alimento ya está registrado hoy, se re-consulta UNA vez con el
      // contexto explícito; el modelo decide con la duda planteada.
      const corrMarker = /\b(era|eran|fue|fueron|en realidad|me equivoqu|mejor dicho|quise decir|no eran?)\b/i.test(userMsg);
      if (!synthetic && parsed?.intent === 'log_meal' && corrMarker && Array.isArray(parsed.items) && parsed.items.length > 0 && parsed.items.length <= 3 && entries.length > 0) {
        const normC = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
        const yaRegistrado = parsed.items.some(ni => entries.some(e => (e.items || []).some(oi => {
          const a = normC(oi.name), b = normC(ni.name);
          return a && b && (a.includes(b) || b.includes(a));
        })));
        if (yaRegistrado) {
          try {
            const retryP = await parseFoodEntry(userMsg + '\n\n[NOTA DEL SISTEMA — NO LA ESCRIBIÓ EL CLIENTE, NO LA MENCIONES: el alimento mencionado YA está en DETALLE COMIDAS DE HOY y el mensaje suena a CORRECCIÓN de cantidad, no a comida nueva. Si es corrección → command="edit_entry" con la comida corregida completa. Solo mantén log_meal si es claro que lo comió OTRA vez.]', { voiceInput: fromVoice, lastEntry, hasExplicitAppendIntent });
            if (retryP && (retryP.intent === 'command' || retryP.intent === 'log_meal')) parsed = retryP;
          } catch (e) { /* si el reintento falla, sigue el parse original */ }
        }
      }
      if (parsed.preview) setLoadingPreview(`Calculando: ${parsed.preview}`);

      // Guardia de COMIDA FUTURA (caso A6): "mañana voy a comer X" no debe
      // registrarse hoy (comida que no existe). "En la mañana comí" sí es
      // registro normal — se descartan esos usos antes de evaluar.
      const sinMomentos = (' ' + userMsg.toLowerCase() + ' ').replace(/\b(en|esta|de|por|a)\s+(la\s+)?ma[ñn]ana\b/g, ' ');
      const esFuturo = /\bma[ñn]ana\b|\bpasado\s+ma[ñn]ana\b|\bel\s+pr[oó]xim[oa]\b|\bla\s+pr[oó]xima\b/.test(sinMomentos);
      if ((parsed.intent === 'log_meal' || parsed.intent === 'append_to_last') && esFuturo && !synthetic) {
        setMessages(m => [...m, { role: 'assistant', content: 'Eso es para mañana, así que no lo registré todavía 😉 Cuéntamelo cuando lo comas y queda en su día. Si quieres dejarlo listo, dime "guárdalo como favorito" y te lo dejo a un toque.', ts: Date.now() }]);
        setLoading(false); setLoadingPreview('');
        return;
      }

      // Aviso de SEGUNDA ACCIÓN (casos E23/E24): si el mensaje traía dos
      // acciones, el modelo ejecuta una y avisa cuál quedó pendiente — antes
      // la segunda se perdía en silencio.
      if (!synthetic && typeof parsed.second_action_notice === 'string' && parsed.second_action_notice.trim().length > 3) {
        const aviso = parsed.second_action_notice.trim();
        setTimeout(() => setMessages(m => [...m, { role: 'assistant', content: `Ojo 👀 ${aviso}`, ts: Date.now() }]), 700);
      }

      if (parsed.name_detected) {
        setName(parsed.name_detected);
        await window.storage.set('name', JSON.stringify(parsed.name_detected));
      }

      const intent = parsed.intent || parsed.type; // backward-tolerant

      // Red de seguridad de FECHA ABSOLUTA (caso A7): si el cliente dio una
      // fecha con día y mes ("el 10 de junio") y el modelo no la construyó
      // (queda fuera de su tabla de 15 días), se parsea por código. Solo
      // completa cuando falta — nunca pisa una fecha válida del modelo.
      if ((intent === 'summary_day' || (intent === 'command' && ['delete_day', 'delete_entry', 'move_entry', 'edit_entry'].includes(parsed.command)))
          && !/^\d{4}-\d{2}-\d{2}$/.test(parsed.log_date || '')) {
        const absDate = parseAbsoluteDateEs(userMsg, today);
        if (absDate) parsed.log_date = absDate;
      }

      // NUTRITION QUERY — info only, no register
      if (intent === 'nutrition_query' && parsed.nutrition_response) {
        setMessages(m => [...m, { role: 'assistant', content: 'macro_query', isMacroQuery: true, data: parsed.nutrition_response, ts: Date.now() }]);
        setLoading(false); setLoadingPreview('');
        return;
      }

      // WATER
      // MEAL SUGGESTION — what should I eat (uses favoriteIngredients)
      if (intent === 'meal_suggestion') {
        await handleMealSuggestion(parsed.meal || null);
        setLoading(false); setLoadingPreview('');
        return;
      }

      if (intent === 'water' && parsed.water_ml) {
        setWater(w => w + parsed.water_ml);
        haptic(15);
        setMessages(m => [...m, { role: 'assistant', content: 'water', isWater: true, ml: parsed.water_ml, ts: Date.now() }]);
        setLoading(false); setLoadingPreview('');
        return;
      }

      // OFF-TOPIC / WARM REPLY
      if (intent === 'off_topic' && parsed.message) {
        // Misma defensa anti razonamiento filtrado que en clarify, pero más
        // suave: aquí solo se bloquea meta-jerga inequívoca (una respuesta
        // legítima sí puede decir "tu historial", así que ese no se filtra).
        const leaked = /\b(frontend|backend|intent|schema|json|el cliente dice|la se[ñn]al|estas instrucciones)\b/i.test(parsed.message);
        const safeMsg = leaked
          ? 'No te entendí del todo — ¿me lo repites de otra forma?'
          : parsed.message;
        setMessages(m => [...m, { role: 'assistant', content: safeMsg, ts: Date.now() }]);
        setLoading(false); setLoadingPreview('');
        return;
      }

      // NAME only
      if (intent === 'name') {
        const firstName = parsed.name_detected ? parsed.name_detected.split(' ')[0] : '';
        setMessages(m => [...m, { role: 'assistant', content: firstName ? `Perfecto, ${firstName}. Cuando comas, cuéntame y lo registro.` : 'Perfecto. Cuando comas, cuéntame y lo registro.', ts: Date.now() }]);
        setLoading(false); setLoadingPreview('');
        return;
      }

      // SUMMARY DAY / WEEK
      if (intent === 'summary_day') {
        // Resumen de un DÍA PASADO (caso A5: "¿qué comí ayer?"): se arma por
        // código desde el historial — antes mostraba el resumen de HOY, que
        // era responder otra pregunta.
        const sumDate = (typeof parsed.log_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.log_date) && parsed.log_date < today) ? parsed.log_date : null;
        if (sumDate) {
          const fmtSum = new Date(sumDate + 'T12:00:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
          const dayArr = Array.isArray(historyDetail[sumDate]) ? historyDetail[sumDate] : [];
          const tot = history[sumDate];
          if (!dayArr.length && !tot) {
            setMessages(m => [...m, { role: 'assistant', content: `El ${fmtSum} no tiene comidas registradas. Si ese día sí comiste algo y quieres anotarlo, dímelo ("el ${fmtSum.split(',')[0]} almorcé...") y lo dejo en su fecha.`, ts: Date.now() }]);
          } else {
            const lineas = dayArr.map(e => `• ${e.meal || 'comida'}: ${(e.items || []).map(it => `${it.name}${it.amount ? ` (${it.amount})` : ''}`).join(', ')} — ${Math.round(e.kcal || 0)} kcal`);
            const totLine = tot ? `\nTotales: ${Math.round(tot.kcal || 0)} kcal · P ${fmt1(tot.p || 0)} g · C ${fmt1(tot.c || 0)} g · G ${fmt1(tot.g || 0)} g` : '';
            setMessages(m => [...m, { role: 'assistant', content: `Esto registraste el ${fmtSum}:\n${lineas.join('\n')}${totLine}`, ts: Date.now() }]);
          }
          setLoading(false); setLoadingPreview('');
          return;
        }
        setMessages(m => [...m, { role: 'assistant', content: 'summary_detailed', isSummaryDetailed: true, entries: [...entries], totals: { ...totals }, ts: Date.now() }]);
        setLoading(false); setLoadingPreview('');
        maybeAppendGapSuggestion();
        return;
      }
      // GUARD DE CIERRE (retro_advice y adjust_favorites): una propuesta debe
      // quedar a ±5% de su objetivo en kcal. El prompt ya lo exige, pero el
      // modelo a veces entrega sumas muy desviadas (caso real: propuso 1599
      // kcal con meta de 1850 = -13%). Aquí se VERIFICA la suma antes de
      // mostrar nada y, si está fuera, se pide UNA recalculada automática con
      // el desvío exacto. Si el reintento tampoco cuadra, se muestra la mejor
      // de las dos (nunca se deja al cliente sin respuesta).
      const cerrarPropuesta = async (resp, key) => {
        const targetDe = (r) => Number(r?.target?.kcal) || Number(r?.goal?.kcal) || Number(goals?.kcal) || 0;
        const target = targetDe(resp);
        const after = Number(resp?.estimated_totals_after?.kcal) || 0;
        if (!target || !after) return resp;
        const dev = (after - target) / target;
        if (Math.abs(dev) <= 0.05) return resp;
        try {
          const nota = `\n\n[NOTA AUTOMÁTICA DE VERIFICACIÓN — NO LA ESCRIBIÓ EL CLIENTE, NO LA MENCIONES: tu propuesta anterior sumó ${Math.round(after)} kcal y el objetivo es ${Math.round(target)} kcal (desvío ${dev > 0 ? '+' : ''}${Math.round(dev * 100)}%), fuera del ±5% permitido. Repite la MISMA respuesta (mismo intent y estructura) recalculando las cantidades de los mismos alimentos hasta que estimated_totals_after quede DENTRO de ±5% del objetivo.]`;
          const retry = await parseFoodEntry(userMsg + nota, { voiceInput: fromVoice, lastEntry, hasExplicitAppendIntent });
          const resp2 = retry?.[key];
          const after2 = Number(resp2?.estimated_totals_after?.kcal) || 0;
          const target2 = targetDe(resp2) || target;
          if (resp2 && after2 && Math.abs((after2 - target2) / target2) < Math.abs(dev)) return resp2;
        } catch (e) { /* reintento fallido: se muestra la propuesta original */ }
        return resp;
      };
      // RETRO ADVICE — el cliente pide consejo sobre cómo ajustar lo que YA registró. Solo aprendizaje.
      if (intent === 'retro_advice' && parsed.retro_advice_response) {
        const data = await cerrarPropuesta(parsed.retro_advice_response, 'retro_advice_response');
        setMessages(m => [...m, { role: 'assistant', content: 'retro_advice', isRetroAdvice: true, data, ts: Date.now() }]);
        setLoading(false); setLoadingPreview('');
        return;
      }
      // ADJUST FAVORITES — el cliente pide reorganizar las cantidades de sus menús favoritos
      // para llegar a la meta diaria. Es solo propuesta visual, no toca ni los favoritos
      // guardados ni el registro real del día.
      if (intent === 'adjust_favorites_to_goal' && parsed.adjust_favorites_response) {
        const data = await cerrarPropuesta(parsed.adjust_favorites_response, 'adjust_favorites_response');
        setMessages(m => [...m, { role: 'assistant', content: 'adjust_favorites', isAdjustFavorites: true, data, ts: Date.now() }]);
        setLoading(false); setLoadingPreview('');
        return;
      }

      if (intent === 'summary_week') {
        setActiveModal('weekly');
        setLoading(false); setLoadingPreview('');
        return;
      }

      // UI COMMAND
      if (intent === 'command') {
        if (parsed.command === 'reset_day') setActiveModal('reset');
        else if (parsed.command === 'change_goals') {
          // La meta la administra el coach desde el CRM; acá solo se explica.
          setMessages(m => [...m, { role: 'assistant', content: 'Tu meta nutricional la administra tu coach y se ajusta según tu plan. Si sientes que necesita un cambio, coméntaselo directamente y él la actualizará — te llegará el aviso aquí en el chat. 💪', ts: Date.now() }]);
        }
        else if (parsed.command === 'calendar') {
          // Si el modelo mandó un mensaje cálido (ej: "eso está completo en tu
          // calendario, te lo abro 👇"), se muestra ANTES de abrir el calendario
          // — clave para fechas viejas: nunca debe parecer un límite o error.
          if (parsed.message) setMessages(m => [...m, { role: 'assistant', content: parsed.message, ts: Date.now() }]);
          // El calendario ya no es una pantalla aparte: es la ventana "Mes"
          // de "Mis gráficas". Se abre ahí, que es donde el cliente lo espera.
          setPerfVentana('mes');
          setShowPerformanceModal(true);
        }
        else if (parsed.command === 'favorites') setActiveModal('favorites');
        else if (parsed.command === 'manage_favorites') {
          // flatMap + splitIngredients: si el modelo devuelve un item con la
          // lista pegada ("pollo, arroz y carne"), igual entra separado.
          const fromItems = (parsed.items || []).flatMap(i => splitIngredients(i.name));
          if (fromItems.length > 0) {
            const merged = Array.from(new Set([...favoriteIngredients, ...fromItems]));
            setFavoriteIngredients(merged);
            setMessages(m => [...m, { role: 'assistant', content: `Guardé estos ingredientes: ${fromItems.join(', ')}. Cuando quieras te armo el día con esto.`, ts: Date.now() }]);
          } else {
            setShowIngredientsModal(true);
          }
        }
        else if (parsed.command === 'edit_entry') {
          // Corregir CANTIDADES de una comida ya registrada, POR CHAT y en
          // el sitio ("eran 300g, no 150"). El modelo reconstruye la lista
          // completa de items corregida (tiene el DETALLE con macros en su
          // contexto) y aquí se REEMPLAZA la comida — nunca se duplica.

          // DÍA PASADO (caso A4: "cámbiale la cantidad al almuerzo de ayer"):
          // antes esto era imposible y se pedía borrar y re-registrar. Ahora
          // se edita en el historial. Como el modelo no siempre conoce el
          // detalle de ese día, la fusión es por nombre: item corregido
          // reemplaza al que coincida, lo no mencionado se conserva, lo
          // nuevo se agrega. Nunca borra por omisión.
          const editPastDate = (typeof parsed.log_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.log_date) && parsed.log_date < today) ? parsed.log_date : null;
          if (editPastDate) {
            const r1e = (n) => Math.round(n * 10) / 10;
            const fmtEd = new Date(editPastDate + 'T12:00:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
            const dayArrE = Array.isArray(historyDetail[editPastDate]) ? historyDetail[editPastDate] : [];
            const wantedE = (parsed.meal || '').toLowerCase();
            const candE = wantedE ? dayArrE.filter(en => (en.meal || '').toLowerCase() === wantedE) : dayArrE;
            const targetPastE = candE[candE.length - 1];
            const fixItems = Array.isArray(parsed.items) ? sanitizeItems(parsed.items) : [];
            if (!targetPastE || fixItems.length === 0) {
              setMessages(m => [...m, { role: 'assistant', content: `No encuentro ${wantedE ? `un ${wantedE}` : 'esa comida'} registrado el ${fmtEd}. Dime cuál comida de ese día corrijo y con qué cantidad queda.`, ts: Date.now() }]);
            } else {
              const normEqP = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
              let merged = (targetPastE.items || []).map(oi => {
                const fix = fixItems.find(ni => normEqP(ni.name) === normEqP(oi.name) || normEqP(oi.name).includes(normEqP(ni.name)) || normEqP(ni.name).includes(normEqP(oi.name)));
                return fix || oi;
              });
              for (const ni of fixItems) {
                if (!merged.some(x => normEqP(x.name) === normEqP(ni.name))) merged = [...merged, ni];
              }
              const nk2 = Math.round(merged.reduce((s, i) => s + (i.kcal || 0), 0));
              const np2 = r1e(merged.reduce((s, i) => s + (i.p || 0), 0));
              const nc2 = r1e(merged.reduce((s, i) => s + (i.c || 0), 0));
              const ng2 = r1e(merged.reduce((s, i) => s + (i.g || 0), 0));
              const antesK = Math.round(targetPastE.kcal || 0);
              const nextDay = dayArrE.map(en => en.id === targetPastE.id ? { ...en, items: merged, kcal: nk2, p: np2, c: nc2, g: ng2 } : en);
              const tD = nextDay.reduce((a, e) => ({ kcal: a.kcal + (e.kcal || 0), p: a.p + (e.p || 0), c: a.c + (e.c || 0), g: a.g + (e.g || 0) }), { kcal: 0, p: 0, c: 0, g: 0 });
              setHistoryDetail(hd => ({ ...hd, [editPastDate]: nextDay }));
              setHistory(h => ({ ...h, [editPastDate]: { kcal: Math.round(tD.kcal), p: r1e(tD.p), c: r1e(tD.c), g: r1e(tD.g), water: h[editPastDate]?.water || 0 } }));
              setHistoryDayOps(ops => ({ ...ops, [editPastDate]: { op: 'add', at: new Date().toISOString() } }));
              setMessages(m => [...m, { role: 'assistant', content: `Corregido: tu ${targetPastE.meal || 'comida'} del ${fmtEd} quedó en ${nk2} kcal · P${Math.round(np2)} C${Math.round(nc2)} G${Math.round(ng2)} (antes ${antesK} kcal). Los totales de ese día ya quedaron ajustados.`, ts: Date.now() }]);
              haptic(15);
            }
            setLoading(false); setLoadingPreview('');
            return;
          }

          const idxEd = Number(parsed.edit_entry_index);
          let targetEd = (Number.isFinite(idxEd) && idxEd >= 1 && idxEd <= entries.length) ? entries[idxEd - 1] : null;
          if (!targetEd) {
            const wantedEd = (parsed.meal || '').toLowerCase();
            const candEd = wantedEd ? entries.filter(en => (en.meal || '').toLowerCase() === wantedEd) : entries;
            targetEd = candEd[candEd.length - 1];
          }
          let newItems = Array.isArray(parsed.items) ? sanitizeItems(parsed.items) : [];
          // CINTURÓN DE SEGURIDAD: los items que el cliente NO tocó conservan
          // sus macros ORIGINALES por código, no por promesa del modelo. Sin
          // esto, el modelo re-estimaba TODA la comida al corregir una sola
          // cosa y los totales bailaban (pollo 180→137, el ghee desaparecía…).
          // Match por nombre+cantidad normalizados: si coinciden con un item
          // original, se copian sus números tal cual.
          if (targetEd && Array.isArray(targetEd.items)) {
            const normEq = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
            newItems = newItems.map(ni => {
              const orig = targetEd.items.find(oi => normEq(oi.name) === normEq(ni.name) && normEq(oi.amount) === normEq(ni.amount));
              return orig ? { ...ni, kcal: orig.kcal, p: orig.p, c: orig.c, g: orig.g,
                ...(orig.fiber != null ? { fiber: orig.fiber } : {}),
                ...(orig.omega3 != null ? { omega3: orig.omega3 } : {}),
                ...(orig.sugar != null ? { sugar: orig.sugar } : {}) } : ni;
            });
          }
          if (!targetEd || newItems.length === 0) {
            const qEd = 'Dime cuál comida corrijo y con qué cantidad queda (ej: "la cena: eran 300g de arroz, no 150") y la ajusto al instante.';
            pendingActionRef.current = { type: 'edit_which', data: {}, asked: qEd, expiresAt: Date.now() + 5 * 60 * 1000 };
            setMessages(m => [...m, { role: 'assistant', content: qEd, ts: Date.now() }]);
          } else {
            const rr = (n) => Math.round(n * 10) / 10;
            const nk = Math.round(newItems.reduce((s, i) => s + (i.kcal || 0), 0));
            const np = rr(newItems.reduce((s, i) => s + (i.p || 0), 0));
            const nc = rr(newItems.reduce((s, i) => s + (i.c || 0), 0));
            const ng = rr(newItems.reduce((s, i) => s + (i.g || 0), 0));
            const antes = Math.round(targetEd.kcal);
            setEntries(es => es.map(en => en.id === targetEd.id ? { ...en, items: newItems, kcal: nk, p: np, c: nc, g: ng } : en));
            setMessages(m => [...m, { role: 'assistant', content: `Corregido: tu ${targetEd.meal || 'comida'} quedó en ${nk} kcal · P${Math.round(np)} C${Math.round(nc)} G${Math.round(ng)} (antes ${antes} kcal). Totales del día ya ajustados.`, ts: Date.now() }]);
            haptic(15);
          }
        }
        else if (parsed.command === 'delete_entry') {
          // Borrar una comida por chat ("bórrame la cena", "elimina eso
          // último, estaba mal"). Con log_date pasado, borra de ESE día del
          // historial (antes solo miraba las comidas de hoy y entraba en un
          // loop de "no encuentro esa comida en tu día de hoy").
          const isPastDel = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && d < today;
          const delDate = isPastDel(parsed.log_date) ? parsed.log_date : null;
          const wantedDel = (parsed.meal || '').toLowerCase();
          const fmtDelDate = (d) => new Date(d + 'T00:00:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
          if (delDate) {
            const dayArr = Array.isArray(historyDetail[delDate]) ? historyDetail[delDate] : [];
            const candPast = wantedDel ? dayArr.filter(en => (en.meal || '').toLowerCase() === wantedDel) : dayArr;
            const targetPast = candPast[candPast.length - 1];
            if (!dayArr.length) {
              setMessages(m => [...m, { role: 'assistant', content: `El ${fmtDelDate(delDate)} no tiene registros, así que no había nada que borrar.`, ts: Date.now() }]);
            } else if (!targetPast) {
              setMessages(m => [...m, { role: 'assistant', content: `Ese día no encuentro ${wantedDel ? `una ${wantedDel}` : 'esa comida'}. Lo que hay registrado el ${fmtDelDate(delDate)}: ${dayArr.map(en => en.meal || 'comida').join(', ')}. Dime cuál borro.`, ts: Date.now() }]);
            } else {
              removeEntryFromDate(delDate, targetPast.id);
              setMessages(m => m.filter(msg => msg.entryId !== targetPast.id));
              setMessages(m => [...m, { role: 'assistant', content: `Listo, borré tu ${targetPast.meal || 'comida'} del ${fmtDelDate(delDate)} (${Math.round(targetPast.kcal || 0)} kcal). Los totales de ese día ya quedaron ajustados.`, ts: Date.now() }]);
              haptic(15);
            }
          } else {
          // "Borra la PRIMERA cena" (caso D21): el modelo señala la comida
          // exacta con su [#N] del detalle; sin índice, cae al comportamiento
          // clásico (la más reciente del tipo).
          const idxDel = Number(parsed.edit_entry_index);
          const byIdxDel = (Number.isFinite(idxDel) && idxDel >= 1 && idxDel <= entries.length) ? entries[idxDel - 1] : null;
          const candDel = wantedDel ? entries.filter(en => (en.meal || '').toLowerCase() === wantedDel) : entries;
          const targetDel = byIdxDel || candDel[candDel.length - 1]; // índice explícito, o la más reciente de ese tipo
          if (!targetDel) {
            setMessages(m => [...m, { role: 'assistant', content: `No encuentro ${wantedDel ? `esa ${wantedDel}` : 'esa comida'} en tu día de hoy, así que no borré nada. Si es de un día anterior, dime la fecha ("borra la cena del 20 de julio") y lo borro directo.`, ts: Date.now() }]);
          } else {
            setEntries(es => es.filter(en => en.id !== targetDel.id));
            setMessages(m => m.filter(msg => msg.entryId !== targetDel.id));
            setMessages(m => [...m, { role: 'assistant', content: `Listo, borré tu ${targetDel.meal || 'comida'} (${Math.round(targetDel.kcal)} kcal · P${Math.round(targetDel.p)} C${Math.round(targetDel.c)} G${Math.round(targetDel.g)}) del día de hoy. Los totales ya quedaron ajustados.`, ts: Date.now() }]);
            haptic(15);
          }
          }
        }
        else if (parsed.command === 'delete_day') {
          // Borrar TODO lo registrado en un día pasado ("borra todo lo del
          // lunes 20 de julio"). Para HOY el modelo usa reset_day (que abre
          // su confirmación); aquí cubrimos el historial.
          const isPastDel = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && d < today;
          const delDate = isPastDel(parsed.log_date) ? parsed.log_date : null;
          const fmtDelDate = (d) => new Date(d + 'T00:00:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
          if (!delDate) {
            if (parsed.log_date === today || /^hoy$/i.test(String(parsed.log_date || ''))) {
              setActiveModal('reset');
            } else {
              const qDel = 'Dime de qué fecha borro todo (por ejemplo: "borra todo lo del 20 de julio").';
              pendingActionRef.current = { type: 'delete_day_date', data: {}, asked: qDel, expiresAt: Date.now() + 5 * 60 * 1000 };
              setMessages(m => [...m, { role: 'assistant', content: qDel, ts: Date.now() }]);
            }
          } else {
            const dayArr = Array.isArray(historyDetail[delDate]) ? historyDetail[delDate] : [];
            if (!dayArr.length) {
              setMessages(m => [...m, { role: 'assistant', content: `El ${fmtDelDate(delDate)} no tiene registros, así que no había nada que borrar.`, ts: Date.now() }]);
            } else {
              const totDel = history[delDate];
              const delIds = new Set(dayArr.map(en => en.id));
              removeDayFromHistory(delDate);
              setMessages(m => m.filter(msg => !delIds.has(msg.entryId)));
              setMessages(m => [...m, { role: 'assistant', content: `Listo, borré todo lo del ${fmtDelDate(delDate)}: ${dayArr.length} comida(s)${totDel ? ` · ${Math.round(totDel.kcal || 0)} kcal` : ''}. Ese día quedó sin registro.`, ts: Date.now() }]);
              haptic(15);
            }
          }
        }
        else if (parsed.command === 'move_entry') {
          // Mover una comida YA registrada entre días — en AMBAS direcciones:
          // hoy → día pasado ("esa cena era de ayer") y día pasado → hoy u
          // otro día pasado ("ese registro era para hoy, no para ayer").
          // Antes solo existía hoy→pasado: pedir "muévela a hoy" caía en un
          // bucle infinito de "¿para qué día?" porque el destino nunca podía
          // ser hoy, y el origen solo se buscaba en las comidas de hoy.
          const isDateStr = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
          let targetDate = (isDateStr(parsed.log_date) && parsed.log_date <= today) ? parsed.log_date : null;
          // Guardia determinística: si el modelo no llenó el destino pero el
          // cliente dijo "hoy" en su mensaje, el destino es HOY. Sin esto,
          // "muévela para hoy" repetía la pregunta para siempre.
          if (!targetDate && /\bhoy\b/i.test(userMsg)) targetDate = today;
          const wanted = (parsed.meal || '').toLowerCase();
          const moveFrom = (isDateStr(parsed.move_from) && parsed.move_from < today) ? parsed.move_from : null;
          const findIn = (arr) => {
            const cand = wanted ? arr.filter(en => (en.meal || '').toLowerCase() === wanted) : arr;
            return cand[cand.length - 1] || null; // la más reciente de ese tipo
          };
          // Origen: primero el día que indique el modelo, luego HOY, luego el
          // día MÁS RECIENTE del historial (14 días) que tenga esa comida.
          let srcDate = null; let target = null;
          if (moveFrom && moveFrom !== targetDate) {
            target = findIn(Array.isArray(historyDetail[moveFrom]) ? historyDetail[moveFrom] : []);
            if (target) srcDate = moveFrom;
          }
          if (!target && targetDate !== today) {
            target = findIn(entries);
            if (target) srcDate = today;
          }
          if (!target) {
            for (let i = 1; i <= 14 && !target; i++) {
              const d = new Date(); d.setDate(d.getDate() - i);
              const key = getLocalDate(d);
              if (key === targetDate) continue; // el origen no puede ser el propio destino
              const hit = findIn(Array.isArray(historyDetail[key]) ? historyDetail[key] : []);
              if (hit) { target = hit; srcDate = key; }
            }
          }
          if (!target && targetDate === today) {
            // último recurso: quizá sí está en hoy y el cliente quiere "moverla a hoy" por error
            target = findIn(entries);
            if (target) srcDate = today;
          }
          const dayLabel = (d) => d === today ? 'hoy' : new Date(d + 'T12:00:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
          if (!targetDate) {
            const q = '¿Para qué día muevo esa comida? Dime por ejemplo "para hoy", "para ayer" o la fecha exacta.';
            pendingActionRef.current = { type: 'move_date', data: { meal: wanted || null, move_from: srcDate && srcDate !== today ? srcDate : moveFrom }, asked: q, expiresAt: Date.now() + 5 * 60 * 1000 };
            setMessages(m => [...m, { role: 'assistant', content: q, ts: Date.now() }]);
          } else if (!target) {
            setMessages(m => [...m, { role: 'assistant', content: `No encuentro ${wanted ? `esa ${wanted}` : 'esa comida'} ni en tu día de hoy ni en tus últimos 14 días, así que no moví nada. Dime en qué día quedó registrada y la muevo.`, ts: Date.now() }]);
          } else if (srcDate === targetDate) {
            setMessages(m => [...m, { role: 'assistant', content: `Tu ${target.meal || 'comida'} ya está registrada en ${dayLabel(targetDate)} — no había nada que mover.`, ts: Date.now() }]);
          } else {
            // 1) Sacarla del día origen
            if (srcDate === today) {
              setEntries(es => es.filter(en => en.id !== target.id));
              setMessages(m => m.filter(msg => msg.entryId !== target.id));
            } else {
              removeEntryFromDate(srcDate, target.id);
            }
            // 2) Meterla en el día destino
            if (targetDate === today) {
              const movedEntry = { ...target, time: new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) };
              silenciarSumaRef.current = true;
              setEntries(es => es.some(en => en.id === movedEntry.id) ? es : [...es, movedEntry]);
            } else {
              addEntriesToDate(targetDate, [{ ...target, time: '' }]);
            }
            setMessages(m => [...m, { role: 'assistant', content: `Hecho: moví tu ${target.meal || 'comida'} (${Math.round(target.kcal)} kcal · P${Math.round(target.p)} C${Math.round(target.c)} G${Math.round(target.g)}) de ${dayLabel(srcDate)} a ${dayLabel(targetDate)}. Quedó contada solo en ${dayLabel(targetDate)} — nada doble.`, ts: Date.now() }]);
            haptic(15);
          }
        }
        else if (parsed.command === 'plan_day') {
          // Si el pedido menciona alimentos ("suelo comer huevos y arepa al
          // desayuno…"), son sus preferencias: (1) se agregan a su lista de
          // ingredientes para el futuro, (2) el plan respeta qué va en cada
          // comida (el texto original viaja al planificador).
          const mencionados = (parsed.items || []).map(it => String(it.name || '').trim()).filter(Boolean);
          if (mencionados.length) {
            setFavoriteIngredients(prev => {
              const ya = new Set(prev.map(x => String(x).toLowerCase().trim()));
              const nuevos = mencionados.filter(n => !ya.has(n.toLowerCase().trim()));
              return nuevos.length ? [...prev, ...nuevos] : prev;
            });
          }
          plannerPrefsRef.current = mencionados.length ? { text: userMsg, extra: mencionados } : { text: '', extra: [] };
          setShowPlannerModal(true);
          generatePlan();
        }
        else if (parsed.command === 'save_day_favorite') {
          saveDayAsFavorite();
        }
        else if (parsed.command === 'favorite_recipe') {
          await manejarRecetaChat('favorita', parsed.recipe_ref || '', { texto: userMsg });
        }
        else if (parsed.command === 'recipes') {
          // Las recetas SIEMPRE salen del catálogo, nunca del modelo: él solo
          // detecta la intención y de qué ingredientes hablaba. Si no nombró
          // ninguno, va el mensaje entero (y si tampoco trae ingredientes,
          // responderIdeasRecetas vuelve a preguntar).
          const ingr = (parsed.items || []).map(i => String(i.name || '').trim()).filter(Boolean).join(' ');
          if (parsed.message) setMessages(m => [...m, { role: 'assistant', content: parsed.message, ts: Date.now() }]);
          await responderIdeasRecetas(ingr || userMsg);
        }
        else if (parsed.command === 'proportion') {
          if (parsed.items && parsed.items.length > 0) {
            const propResult = await calculateProportions(userMsg);
            setMessages(m => [...m, { role: 'assistant', content: 'proportion', isProportion: true, data: propResult, ts: Date.now() }]);
          } else {
            const qProp = 'Indícame qué alimentos tienes disponibles. Calculo proporciones para cuadrar tus macros faltantes.\n\nEjemplo: "tengo pollo, arroz integral, brócoli y aceite de oliva"';
            pendingActionRef.current = { type: 'proportion_foods', data: {}, asked: 'Indícame qué alimentos tienes disponibles', expiresAt: Date.now() + 5 * 60 * 1000 };
            setMessages(m => [...m, { role: 'assistant', content: qProp, ts: Date.now() }]);
          }
        }
        setLoading(false); setLoadingPreview('');
        return;
      }

      // CLARIFY — only when truly ambiguous
      if (intent === 'clarify' && (parsed.clarify_interpretation || parsed.clarify_question)) {
        // Defensa anti "lenguaje de bot": estos campos se muestran TAL CUAL
        // al cliente, y el modelo a veces vuelca ahí su razonamiento interno
        // ("El cliente dice solo 'Pollo'. Reviso historial... la señal del
        // frontend es FALSE"). Si un campo huele a razonamiento (meta-jerga,
        // tercera persona, o parrafada), NO se muestra: se cae a la pregunta
        // sola, o a un fallback cálido genérico.
        const looksInternal = (s) => !s
          || s.length > 160
          || /\b(frontend|backend|intent|schema|json|se[ñn]al|false|true|el cliente|la clienta|historial|contexto|instrucci|reviso|detect[oé]|clasific|append)\b/i.test(s);
        const interp = looksInternal(parsed.clarify_interpretation)
          ? ''
          : `Quiero asegurarme de entenderte: ${parsed.clarify_interpretation}. `;
        const q = looksInternal(parsed.clarify_question)
          ? 'No te entendí del todo — ¿me lo repites con un poco más de detalle? Por ejemplo, qué comiste y la cantidad aproximada.'
          : parsed.clarify_question;
        setMessages(m => [...m, { role: 'assistant', content: `${interp}${q}`, ts: Date.now() }]);
        setLoading(false); setLoadingPreview('');
        return;
      }

      // APPEND — sumar items a una comida ya registrada. Dirigido (caso C15):
      // si el cliente NOMBRA la comida ("agrégale al desayuno"), va a ESA
      // comida aunque no sea la última — antes la banana "del desayuno" caía
      // al almuerzo por apuntar ciegamente a lastEntry.
      if (intent === 'append_to_last' && parsed.items?.length > 0 && entries.length > 0) {
        const wantedApp = (parsed.meal || '').toLowerCase();
        const namedApp = wantedApp ? [...entries].reverse().find(e => (e.meal || '').toLowerCase() === wantedApp) : null;
        const targetApp = namedApp || lastEntry || entries[entries.length - 1];
        const cleanItems = sanitizeItems(parsed.items);
        trackFrequency(cleanItems);
        haptic(12);
        const r1 = (n) => Math.round(n * 10) / 10;
        const addKcal = cleanItems.reduce((s, i) => s + (i.kcal || 0), 0);
        const addP = cleanItems.reduce((s, i) => s + (i.p || 0), 0);
        const addC = cleanItems.reduce((s, i) => s + (i.c || 0), 0);
        const addG = cleanItems.reduce((s, i) => s + (i.g || 0), 0);
        setEntries(es => es.map(e => {
          if (e.id !== targetApp.id) return e;
          const newItems = [...e.items, ...cleanItems];
          return {
            ...e,
            items: newItems,
            kcal: Math.round((e.kcal || 0) + addKcal),
            p: r1((e.p || 0) + addP),
            c: r1((e.c || 0) + addC),
            g: r1((e.g || 0) + addG),
          };
        }));
        setMessages(m => [...m, {
          role: 'assistant', content: 'appended', isAppended: true,
          entryId: targetApp.id, addedItems: cleanItems, quantityWarning: parsed.quantity_warning, ts: Date.now()
        }]);
        setLoading(false); setLoadingPreview('');
        return;
      }

      const r1 = (n) => Math.round(n * 10) / 10;

      // SOLO FAVORITO — guardar como receta SIN contar en el día. Dos casos:
      // (a) el mensaje describe la comida → se guarda directo como favorito;
      // (b) se refiere a lo último registrado ("eso no lo registres") → se
      //     SACA del contador del día y se guarda como favorito.
      // En ambos queda una tarjeta en el chat que muestra la acción y aclara
      // que NO suma al día.
      if (intent === 'save_favorite_only') {
        haptic(12);
        let favSource = null;
        let removedFromDay = false;
        if (parsed.items?.length > 0) {
          const cleanItems = sanitizeItems(parsed.items);
          trackFrequency(cleanItems);
          favSource = {
            meal: parsed.meal || 'comida', items: cleanItems,
            kcal: Math.round(cleanItems.reduce((s, i) => s + (i.kcal || 0), 0)),
            p: r1(cleanItems.reduce((s, i) => s + (i.p || 0), 0)),
            c: r1(cleanItems.reduce((s, i) => s + (i.c || 0), 0)),
            g: r1(cleanItems.reduce((s, i) => s + (i.g || 0), 0)),
          };
        } else if (lastEntry) {
          favSource = lastEntry;
          // Fuera del contador del día + fuera la tarjeta de "registrado"
          setEntries(es => es.filter(e => e.id !== lastEntry.id));
          setMessages(m => m.filter(msg => !(msg.entryId === lastEntry.id && (msg.isLogged || msg.isAppended))));
          removedFromDay = true;
        }
        if (!favSource) {
          setMessages(m => [...m, { role: 'assistant', content: 'No encontré qué guardar. Descríbeme la receta ("guárdame como receta: ...") o registra la comida primero y luego me dices que no la cuente.', ts: Date.now() }]);
          setLoading(false); setLoadingPreview('');
          return;
        }
        const autoName = favSource.items.map(i => i.name).join(', ').slice(0, 60);
        const fav = {
          id: Date.now(),
          name: autoName, autoName,
          items: favSource.items,
          kcal: favSource.kcal, p: favSource.p, c: favSource.c, g: favSource.g,
          meal: favSource.meal,
        };
        setFavorites(f => [...f, fav]);
        setMessages(m => [...m, {
          role: 'assistant', isFavoriteOnly: true,
          data: {
            name: fav.name, meal: fav.meal, items: fav.items,
            kcal: fav.kcal, p: fav.p, c: fav.c, g: fav.g, removedFromDay,
          },
          ts: Date.now(),
        }]);
        setLoading(false); setLoadingPreview('');
        return;
      }

      // BACK-DATED LOGGING — el cliente registra uno o VARIOS días pasados
      // ("ayer cené…", "el lunes desayuné… y el martes almorcé…"). Cada comida
      // va al historial de SU fecha: se lee meals[i].log_date (por comida) con
      // parsed.log_date como respaldo global. Antes existía UN solo log_date
      // para todo el mensaje: al dictar varios días, todo caía amontonado en
      // una sola fecha del historial.
      // GUARDIA DETERMINÍSTICA DE FECHA (caso real: "añade a mi desayuno X"
      // sin mencionar día quedó registrado en AYER porque el modelo dedujo la
      // fecha del historial de conversación). Una fecha pasada del modelo solo
      // se acepta si el MENSAJE del cliente trae una referencia temporal
      // explícita; si no la hay, todo se registra HOY, diga lo que diga el
      // modelo. Mismo patrón que la señal determinística de append.
      const PAST_REF_REGEX = /(ayer|antier|anteayer|anoche|antenoche|pasad[oa]s?\b|hace\s+(\d+|un|una|dos|tres|cuatro|cinco|seis|siete)\s+(d[ií]as?|semanas?)|\b(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b|\bel\s+\d{1,2}\b|\d{1,2}\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)|\d{4}-\d{2}-\d{2})/i;
      const hasExplicitPastRef = PAST_REF_REGEX.test(userMsg);
      const normPastDate = (d) => {
        if (!hasExplicitPastRef) return null; // sin referencia temporal explícita → HOY siempre
        if (!d || typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
        return d < today ? d : null; // solo fechas pasadas; hoy/futuro = flujo normal
      };
      const globalLogDate = normPastDate(parsed.log_date);
      // «Almorcé el bowl mexicano»: si es una receta del recetario, se registra
      // la receta real con su porción (si no la encuentra, sigue lo de siempre).
      if (intent === 'log_meal' && parsed.recipe_ref && !(Array.isArray(parsed.meals) && parsed.meals.length > 1)) {
        const m0 = Array.isArray(parsed.meals) && parsed.meals[0] ? parsed.meals[0] : null;
        const hecho = await manejarRecetaChat('comer', parsed.recipe_ref, {
          texto: userMsg, meal: parsed.meal || (m0 && m0.meal) || null,
          fecha: globalLogDate || normPastDate(m0 && m0.log_date),
        });
        if (hecho) { setLoading(false); setLoadingPreview(''); return; }
      }
      if (intent === 'log_meal') {
        const srcMeals = (Array.isArray(parsed.meals) && parsed.meals.length > 0)
          ? parsed.meals
          : (parsed.items?.length > 0 ? [{ meal: parsed.meal || 'comida', items: parsed.items, log_date: parsed.log_date }] : []);
        // El log_date raíz solo aplica como respaldo cuando NINGUNA comida
        // trae fecha propia. Si al menos una la trae, el LLM está fechando
        // por comida y log_date=null significa HOY — sin esta regla, en
        // "ayer almorcé X y hoy desayuné Y" el desayuno de hoy caía en ayer
        // cada vez que el modelo llenaba también la fecha raíz.
        const anyOwnDate = srcMeals.some(mo => mo && normPastDate(mo.log_date));
        const dated = srcMeals
          .filter(mo => mo && Array.isArray(mo.items) && mo.items.length > 0)
          .map(mo => ({ ...mo, _date: normPastDate(mo.log_date) || (anyOwnDate ? null : globalLogDate) }));
        if (dated.some(mo => mo._date)) {
          const baseId = Date.now();
          const mkEntry = (mo, idx, isToday) => {
            const cleanItems = sanitizeItems(mo.items);
            trackFrequency(cleanItems);
            return {
              id: baseId + idx, meal: mo.meal || 'comida', items: cleanItems,
              kcal: Math.round(cleanItems.reduce((s, i) => s + (i.kcal || 0), 0)),
              p: r1(cleanItems.reduce((s, i) => s + (i.p || 0), 0)),
              c: r1(cleanItems.reduce((s, i) => s + (i.c || 0), 0)),
              g: r1(cleanItems.reduce((s, i) => s + (i.g || 0), 0)),
              time: isToday ? new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) : '',
              rawInput: userMsg, hasMissingQuantity: false,
            };
          };
          const byDate = {};
          const todayEntries = [];
          dated.forEach((mo, idx) => {
            if (mo._date) (byDate[mo._date] = byDate[mo._date] || []).push(mkEntry(mo, idx, false));
            else todayEntries.push(mkEntry(mo, idx, true));
          });
          const dateKeys = Object.keys(byDate).sort();
          dateKeys.forEach(d => addEntriesToDate(d, byDate[d]));
          haptic(15);
          // Comidas de HOY que venían mezcladas en el mismo mensaje: van al
          // día actual por el flujo normal (tarjetas + deshacer).
          if (todayEntries.length > 0) {
            setEntries(e => [...e, ...todayEntries]);
            const todayMsgs = todayEntries.map(ne => ({
              role: 'assistant', content: 'logged', isLogged: true,
              entryId: ne.id, quantityWarning: null, ts: Date.now() + Math.random()
            }));
            if (parsed.quantity_warning) todayMsgs[0].quantityWarning = parsed.quantity_warning;
            setMessages(m => [...m, ...todayMsgs]);
            armUndo(todayEntries.map(ne => ne.id));
          }
          const dayLabel = (d) => new Date(d + 'T12:00:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
          const totOf = (arr) => arr.reduce((a, e) => ({ kcal: a.kcal + e.kcal, p: a.p + e.p, c: a.c + e.c, g: a.g + e.g }), { kcal: 0, p: 0, c: 0, g: 0 });
          let confirmMsg;
          if (dateKeys.length === 1 && todayEntries.length === 0) {
            const tot = totOf(byDate[dateKeys[0]]);
            confirmMsg = `Listo, lo registré en ${dayLabel(dateKeys[0])}, no en hoy. Ese día sumó ${Math.round(tot.kcal)} kcal · P${r1(tot.p)} C${r1(tot.c)} G${r1(tot.g)}. Tu día de hoy queda intacto.`;
          } else {
            const lines = dateKeys.map(d => {
              const tot = totOf(byDate[d]);
              return `· ${dayLabel(d)}: ${byDate[d].length} ${byDate[d].length === 1 ? 'comida' : 'comidas'} — ${Math.round(tot.kcal)} kcal · P${r1(tot.p)} C${r1(tot.c)} G${r1(tot.g)}`;
            });
            const todayNote = todayEntries.length > 0 ? ' Lo de hoy quedó en tu día actual.' : ' Tu día de hoy queda intacto.';
            confirmMsg = `Listo, registré cada comida en su día:\n${lines.join('\n')}${todayNote}`;
          }
          // Las advertencias de estimación ("asumí 150 g") también aplican a
          // lo registrado en días pasados — el cliente debe poder corregir.
          if (parsed.quantity_warning && todayEntries.length === 0) {
            confirmMsg += ` Nota: ${parsed.quantity_warning}.`;
          }
          setMessages(m => [...m, { role: 'assistant', content: confirmMsg, ts: Date.now() }]);
          setLoading(false); setLoadingPreview('');
          return;
        }
      }

      // LOG MULTIPLE MEALS (whole day dictated with meal cues)
      if (intent === 'log_meal' && Array.isArray(parsed.meals) && parsed.meals.length > 0) {
        haptic(15);
        const baseId = Date.now();
        const newEntries = parsed.meals
          .filter(mealObj => mealObj && Array.isArray(mealObj.items) && mealObj.items.length > 0)
          .map((mealObj, idx) => {
            const cleanItems = sanitizeItems(mealObj.items);
            trackFrequency(cleanItems);
            return {
              id: baseId + idx,
              meal: mealObj.meal || 'comida',
              items: cleanItems,
              kcal: Math.round(cleanItems.reduce((s, i) => s + (i.kcal || 0), 0)),
              p: r1(cleanItems.reduce((s, i) => s + (i.p || 0), 0)),
              c: r1(cleanItems.reduce((s, i) => s + (i.c || 0), 0)),
              g: r1(cleanItems.reduce((s, i) => s + (i.g || 0), 0)),
              time: new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }),
              rawInput: userMsg,
              hasMissingQuantity: false,
            };
          });
        if (newEntries.length > 0) {
          setEntries(e => [...e, ...newEntries]);
          const newMsgs = newEntries.map(ne => ({
            role: 'assistant', content: 'logged', isLogged: true,
            entryId: ne.id, quantityWarning: null, ts: Date.now() + Math.random()
          }));
          if (parsed.quantity_warning) newMsgs[0].quantityWarning = parsed.quantity_warning;
          setMessages(m => [...m, ...newMsgs]);
          armUndo(newEntries.map(ne => ne.id));
          setLoading(false); setLoadingPreview('');
          return;
        }
      }

      // LOG MEAL (single new entry)
      if (intent === 'log_meal' && parsed.items?.length > 0) {
        // MADRUGADA (caso A8): una CENA registrada entre las 00:00 y las
        // 02:59 casi siempre es la de anoche — el día ya rotó pero el
        // cliente sigue "en ayer". Se registra en AYER y se avisa con la
        // salida fácil ("muévela a hoy") por si de verdad era de hoy.
        const hourNow = new Date().getHours();
        if (hourNow < 3 && ((parsed.meal || '') === 'cena' || /\bcen[eé]|\banoche\b/i.test(userMsg))) {
          const dAyer = new Date(); dAyer.setDate(dAyer.getDate() - 1);
          const kAyer = getLocalDate(dAyer);
          const cleanNoct = sanitizeItems(parsed.items);
          trackFrequency(cleanNoct);
          const rN = (n) => Math.round(n * 10) / 10;
          const entradaNoct = {
            id: Date.now(), meal: parsed.meal || 'cena', items: cleanNoct,
            kcal: Math.round(cleanNoct.reduce((s, i) => s + (i.kcal || 0), 0)),
            p: rN(cleanNoct.reduce((s, i) => s + (i.p || 0), 0)),
            c: rN(cleanNoct.reduce((s, i) => s + (i.c || 0), 0)),
            g: rN(cleanNoct.reduce((s, i) => s + (i.g || 0), 0)),
            time: '', rawInput: userMsg, hasMissingQuantity: false,
          };
          addEntriesToDate(kAyer, [entradaNoct]);
          haptic(15);
          setMessages(m => [...m, { role: 'assistant', content: `Listo — como ya pasó la medianoche, conté esa ${entradaNoct.meal} (${entradaNoct.kcal} kcal) para AYER, que es donde va la cena de anoche. Si en realidad era de hoy, dime "muévela a hoy" y la paso al instante.`, ts: Date.now() }]);
          setLoading(false); setLoadingPreview('');
          return;
        }
        const cleanItems = sanitizeItems(parsed.items);
        trackFrequency(cleanItems);
        haptic(12);
        const newEntry = {
          id: Date.now(),
          meal: parsed.meal || predictMealType(),
          items: cleanItems,
          kcal: Math.round(cleanItems.reduce((s, i) => s + (i.kcal || 0), 0)),
          p: r1(cleanItems.reduce((s, i) => s + (i.p || 0), 0)),
          c: r1(cleanItems.reduce((s, i) => s + (i.c || 0), 0)),
          g: r1(cleanItems.reduce((s, i) => s + (i.g || 0), 0)),
          time: new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }),
          rawInput: userMsg,
          hasMissingQuantity: false,
        };
        setEntries(e => [...e, newEntry]);
        setMessages(m => [...m, {
          role: 'assistant', content: 'logged', isLogged: true,
          entryId: newEntry.id, quantityWarning: parsed.quantity_warning, ts: Date.now()
        }]);
        armUndo([newEntry.id]);
        setLoading(false); setLoadingPreview('');
        return;
      }

      // FALLBACK GUARDIAN: if the model didn't classify the message as something
      // actionable but the message looks like a meal description, force a retry
      // with a stricter prompt that REQUIRES log_meal output. This protects against
      // the model returning empty items or misclassifying clear meal descriptions.
      console.warn('[MealTracker] LLM returned no actionable intent for:', userMsg, 'parsed=', parsed);
      // OPCIÓN A — heurística laxa: cualquier mensaje >40 chars dispara el retry,
      // sin importar palabras específicas. Si el contenido no es comida, el retry
      // forzado simplemente devolverá items vacío y caeremos al fallback amable.
      // Costo: una llamada extra ocasional (centavos al mes). Beneficio: cubre
      // mensajes como "comí lo de siempre", recetas con palabras no listadas, etc.
      // DOMESTICACIÓN DEL GUARDIÁN (casos C18/C19): forzar log_meal convertía
      // errores de clasificación en REGISTROS FANTASMA. Nunca se fuerza si el
      // mensaje es una pregunta, si hace referencia a algo ya registrado, o
      // si venía respondiendo una pregunta de la app (pendiente).
      const esPregunta = /[?¿]/.test(userMsg);
      const esReferencia = /\b(que (te |le )?(registr|dij|pas[eé]|cont)|lo que (com[ií]|registr)|estaba|deber[ií]a|c[oó]mo voy|me siento)\b/i.test(userMsg);
      const looksLikeMeal = !esPregunta && !esReferencia && !pending && (userMsg.length > 40 ||
        /huevo|tostada|pan|pollo|arroz|leche|café|cafe|cacao|creatina|whey|proteína|yogur|avena|banana|plátano|manzana|fruta|pasta|carne|pescado|atún|salmon|salmón|queso|jamón|jamon|ensalada|sopa|tortilla|arepa|patacón|patacon|frijol|frijoles|lenteja|garbanzo|verdura|fruta|cereal|comí|comi|desayun|almorz|almorc|cené|cene|cena|merien|snack|gramos|cucharada|porción|porcion|taza|vaso|unidad|rodaja|filete|onza|libra/i.test(userMsg));

      if (looksLikeMeal) {
        try {
          const forcedSys = `Eres un parser nutricional. Devuelves SOLO JSON válido, sin markdown.

OBLIGATORIO: el mensaje del cliente describe comida. DEBES devolver intent="log_meal" con la lista completa de alimentos. NO pidas más detalle. NO devuelvas clarify. NO devuelvas off_topic.

Estima cantidades con USDA estándar si no se especifican (1 huevo ≈ 50g, 1 tostada pan integral ≈ 25g, 1 taza arroz cocido ≈ 160g, 1 cucharada ≈ 14g, 1 porción ≈ porción típica).

SCHEMA:
{
  "intent": "log_meal",
  "meal": "desayuno | almuerzo | cena | snack | comida",
  "items": [{"name": "...", "amount": "...", "kcal": N, "p": N, "c": N, "g": N}],
  "quantity_warning": "string|null"
}

EJEMPLO INPUT: "desayuno con 4 huevos revueltos, 2 tostadas integrales con manteca, café negro, creatina con cacao"
EJEMPLO OUTPUT: {"intent":"log_meal","meal":"desayuno","items":[{"name":"Huevo revuelto","amount":"4 unidades (~200g)","kcal":280,"p":24,"c":2,"g":20},{"name":"Pan integral tostado","amount":"2 unidades (~50g)","kcal":130,"p":5,"c":24,"g":2},{"name":"Manteca","amount":"~10g","kcal":72,"p":0,"c":0,"g":8},{"name":"Café negro","amount":"240ml","kcal":2,"p":0,"c":0,"g":0},{"name":"Creatina","amount":"5g","kcal":0,"p":0,"c":0,"g":0},{"name":"Cacao en polvo","amount":"2 cdas (~10g)","kcal":23,"p":2,"c":6,"g":1}],"quantity_warning":"asumí cantidades estándar; ajusta si difiere"}`;
          const { PARSE_SCHEMA } = await cargarChatSpec();
          const forcedResult = await callClaude(userMsg, forcedSys, { schema: PARSE_SCHEMA, clientText: userMsg, model: modelos().smart });
          const cleanF = forcedResult.replace(/```json|```/g, '').trim();
          const matchF = cleanF.match(/\{[\s\S]*\}/);
          const forced = JSON.parse(matchF ? matchF[0] : cleanF);
          if (forced.items && forced.items.length > 0) {
            const cleanItems = sanitizeItems(forced.items);
            trackFrequency(cleanItems);
            haptic(12);
            const r1 = (n) => Math.round(n * 10) / 10;
            const newEntry = {
              id: Date.now(),
              meal: forced.meal || predictMealType(),
              items: cleanItems,
              kcal: Math.round(cleanItems.reduce((s, i) => s + (i.kcal || 0), 0)),
              p: r1(cleanItems.reduce((s, i) => s + (i.p || 0), 0)),
              c: r1(cleanItems.reduce((s, i) => s + (i.c || 0), 0)),
              g: r1(cleanItems.reduce((s, i) => s + (i.g || 0), 0)),
              time: new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }),
              rawInput: userMsg,
              hasMissingQuantity: false,
            };
            setEntries(e => [...e, newEntry]);
            setMessages(m => [...m, {
              role: 'assistant', content: 'logged', isLogged: true,
              entryId: newEntry.id, quantityWarning: forced.quantity_warning, ts: Date.now()
            }]);
            setLoading(false); setLoadingPreview('');
            return;
          }
        } catch (retryErr) {
          console.warn('[MealTracker] forced retry failed:', retryErr);
        }
      }

      // SOFT FALLBACK (never "no entiendo")
      const firstName = name ? name.split(' ')[0] : '';
      const greeting = firstName ? `${firstName}, ` : '';
      setMessages(m => [...m, {
        role: 'assistant',
        content: `${greeting}cuéntame con un poco más de detalle qué comiste, así lo registro bien. Ej: "almuerzo: 150g pollo, taza de arroz, ensalada".`,
        ts: Date.now()
      }]);
    } catch (e) {
      const isOverload = String(e?.message || '').includes('overloaded') || String(e?.message || '').includes('http:5');
      const firstName = name ? name.split(' ')[0] : '';
      const greeting = firstName ? `${firstName}, ` : '';
      // Tono humano SIEMPRE: nada de "error", "problema" ni "servicio" — el
      // cliente no debe sentir nunca que la app falló.
      const msg = isOverload
        ? `${greeting}dame unos segunditos que estoy con varios registros a la vez — vuelve a enviarlo ya mismo y te lo tomo 🙏`
        : `${greeting}¿me lo escribes una vez más? Quiero registrártelo bien y no te alcancé a leer completo 🙏`;
      setMessages(m => [...m, { role: 'assistant', content: msg, ts: Date.now() }]);
    }

    setLoading(false); setLoadingPreview('');
  };

  const startVoice = async () => {
    // Try Whisper-based recording first (MediaRecorder). Fallback to Web Speech if it fails.
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioChunksRef.current = [];
        const candidateMimes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/mpeg'];
        const mimeType = candidateMimes.find(m => MediaRecorder.isTypeSupported(m)) || '';
        // 32 kbps es de sobra para voz dictada (calidad podcast) y hace el
        // archivo mucho más liviano: el audio sube más rápido con datos
        // móviles y la transcripción arranca antes. Si el navegador no
        // soporta la opción, la ignora y graba con su bitrate normal.
        const recOpts = { audioBitsPerSecond: 32000 };
        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType, ...recOpts })
          : new MediaRecorder(stream, recOpts);
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach(t => t.stop());
          const blobType = recorder.mimeType || 'audio/webm';
          const audioBlob = new Blob(audioChunksRef.current, { type: blobType });
          audioChunksRef.current = [];
          if (audioBlob.size < 1000) return; // muy corto, ignorar
          await transcribeAudio(audioBlob, blobType);
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
        setRecording(true);
        haptic(15);
        return;
      } catch (err) {
        // Permisos denegados o error de mic -> caemos a Web Speech
        console.warn('MediaRecorder failed, falling back to Web Speech:', err);
      }
    }
    // Fallback: Web Speech API del navegador
    startVoiceFallback();
  };

  const startVoiceFallback = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('No pude acceder al micrófono. Verifica los permisos del navegador o escribe directamente.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'es';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onstart = () => { setRecording(true); haptic(15); };
    recognition.onend = () => setRecording(false);
    recognition.onerror = () => setRecording(false);
    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript;
        else interimTranscript += event.results[i][0].transcript;
      }
      const txt = (finalTranscript + interimTranscript).trim();
      inputApiRef.current?.setText(txt);
      if (txt) voiceInputRef.current = true;
    };
    recognitionRef.current = recognition;
    try { recognition.start(); } catch (e) { setRecording(false); }
  };

  const stopVoice = () => {
    // MediaRecorder path
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try { mediaRecorderRef.current.stop(); } catch (e) {}
      mediaRecorderRef.current = null;
      setRecording(false);
      haptic(10);
      return;
    }
    // Web Speech fallback path
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }
    setRecording(false);
    haptic(10);
  };

  // Modelo de transcripción principal y respaldo. gpt-4o-mini-transcribe es
  // más rápido, cuesta la mitad y transcribe español igual o mejor que
  // whisper-1. Si OpenAI lo rechazara por cualquier motivo, se reintenta
  // automáticamente con whisper-1 (el comportamiento anterior).
  const TRANSCRIBE_MODELS = ['gpt-4o-mini-transcribe', 'whisper-1'];

  const transcribeAudio = async (audioBlob, mimeType) => {
    setTranscribing(true);
    try {
      const ext = mimeType.includes('mp4') ? 'mp4'
                : mimeType.includes('mpeg') ? 'mp3'
                : mimeType.includes('wav') ? 'wav'
                : 'webm';
      const buildForm = (model) => {
        const formData = new FormData();
        formData.append('file', audioBlob, `recording.${ext}`);
        formData.append('model', model);
        formData.append('language', 'es');
        formData.append('response_format', 'json');
        // Glosario de palabras frecuentes que el transcriptor tiende a oír mal en español latam.
        // Esto le da contexto y reduce errores como "quesito" en lugar de "ponquecito".
        formData.append('prompt', 'Transcripción de una persona dictando lo que comió. Vocabulario frecuente: desayuno, almuerzo, cena, snack, ponqué, ponquecito, arepa, patacón, fainá, tequeño, palta, aguacate, plátano, banana, palta, choclo, poroto, yogur griego, mantequilla de maní, café con leche, huevo, claras de huevo, avena, arroz, pollo, pechuga, atún, salmón, lentejas, quinoa, brócoli, espinaca, almendras, nueces, mantequilla, aceite de oliva.');
        return formData;
      };

      let res = null;
      let lastErrMsg = 'Transcribe failed';
      for (const model of TRANSCRIBE_MODELS) {
        res = await fetch('/api/transcribe', { method: 'POST', body: buildForm(model) });
        if (res.ok) break;
        const errData = await res.json().catch(() => ({}));
        lastErrMsg = errData.error || lastErrMsg;
      }
      if (!res || !res.ok) throw new Error(lastErrMsg);
      const data = await res.json();
      let txt = (data.text || '').trim();
      // Whisper alucina frases típicas de subtítulos cuando el audio está en
      // silencio o casi vacío. Las filtramos para que el cliente no vea texto raro.
      const HALLUCINATIONS = [
        /subt[ií]tulos?.*(amara\.org|comunidad)/i,
        /amara\.org/i,
        /subt[ií]tulos? realizados por/i,
        /subt[ií]tulos? por la comunidad/i,
        /www\.[^\s]+\.(org|com)/i,
        /gracias por (ver|watching)/i,
        /\bsubscribe\b/i,
        /transcripci[oó]n por/i,
      ];
      const isHallucination = txt.length > 0 && HALLUCINATIONS.some(rx => rx.test(txt));
      if (isHallucination) txt = '';
      if (txt) {
        inputApiRef.current?.appendText(txt);
        voiceInputRef.current = true;
      } else {
        // Silencio o sólo alucinación → aviso suave, sin texto fantasma
        setMessages(m => [...m, { role: 'assistant', content: 'No alcancé a escuchar nada. Toca el micrófono y cuéntame qué comiste.', ts: Date.now() }]);
      }
    } catch (err) {
      console.error('Transcribe error:', err);
      alert('No pude transcribir el audio. Intenta de nuevo o escribe directamente.');
    } finally {
      setTranscribing(false);
    }
  };

  const deleteEntry = useCallback((id) => {
    haptic(10);
    setEntries(e => e.filter(x => x.id !== id));
    setEditingEntry(null);
  }, []);

  // Registro desde el Recetario: agrega la entrada Y deja la burbuja de
  // confirmación en el chat, como todos los demás flujos de registro. Antes
  // la comida aparecía en los totales pero el chat quedaba sin rastro y
  // parecía que el botón no había funcionado.
  const registerRecipeEntry = useCallback((entry) => {
    setEntries(e => [...e, entry]);
    setMessages(m => [...m, { role: 'assistant', content: 'logged', isLogged: true, entryId: entry.id, ts: Date.now() }]);
    armUndo([entry.id]);
  }, [armUndo]);

  // Stable handlers passed to MessageBubble (so React.memo can skip re-renders on modal toggles)
  const handleEditEntry = useCallback((id) => { haptic(8); setEditingEntry(id); }, []);
  const handleAcceptFavSuggestion = useCallback(() => { haptic(10); setShowIngredientsModal(true); }, []);
  const handleDismissFavSuggestion = useCallback(() => { window.storage.set('favSuggestionDismissed', JSON.stringify(Date.now())).catch(() => {}); }, []);
  const handleOpenPerformance = useCallback(() => { haptic(8); setShowPerformanceModal(true); }, []);

  // When user taps the star, open a small naming modal first
  const addToFavorites = useCallback((entry) => {
    haptic(15);
    setPendingFavoriteEntry(entry);
  }, []);
  const confirmFavorite = (customName) => {
    if (!pendingFavoriteEntry) return;
    const entry = pendingFavoriteEntry;
    const autoName = entry.items.map(i => i.name).join(', ').slice(0, 60);
    const fav = {
      id: Date.now(),
      name: (customName && customName.trim()) || autoName,
      autoName,
      items: entry.items,
      kcal: entry.kcal, p: entry.p, c: entry.c, g: entry.g,
      meal: entry.meal
    };
    setFavorites(f => [...f, fav]);
    setPendingFavoriteEntry(null);
    haptic(15);
    setMessages(m => [...m, { role: 'assistant', content: `Guardado en favoritos como "${fav.name}". Lo puedes reusar desde Herramientas → Menús favoritos.`, ts: Date.now() }]);
  };

  // Guardar el DÍA completo como favorito (todas las comidas de hoy en un solo paquete).
  // Tres puntos de entrada: chat (intent command save_day_favorite), botón en Herramientas,
  // y opción dentro del modal de guardar comida favorita.
  const saveDayAsFavorite = useCallback((customName) => {
    if (entries.length === 0) {
      setMessages(m => [...m, { role: 'assistant', content: 'Aún no registras nada hoy. Registra al menos una comida y luego guardamos el día.', ts: Date.now() }]);
      return;
    }
    const totals = entries.reduce((acc, e) => ({
      kcal: acc.kcal + (e.kcal || 0),
      p: acc.p + (e.p || 0),
      c: acc.c + (e.c || 0),
      g: acc.g + (e.g || 0),
    }), { kcal: 0, p: 0, c: 0, g: 0 });
    const dateLabel = new Date().toLocaleDateString('es', { month: 'short', day: 'numeric' });
    const autoName = `Día ${dateLabel} · ${Math.round(totals.kcal)}kcal`;
    const fav = {
      id: Date.now(),
      name: (customName && customName.trim()) || autoName,
      autoName,
      type: 'day',
      days: entries.map(e => ({
        meal: e.meal || 'comida',
        items: e.items || [],
        kcal: e.kcal || 0, p: e.p || 0, c: e.c || 0, g: e.g || 0,
        time: e.time || ''
      })),
      kcal: totals.kcal, p: totals.p, c: totals.c, g: totals.g,
    };
    setFavorites(f => [...f, fav]);
    setPendingFavoriteEntry(null);
    haptic(15);
    setMessages(m => [...m, { role: 'assistant', content: `Día guardado como "${fav.name}" en favoritos. Lo puedes reusar desde Herramientas → Menús favoritos.`, ts: Date.now() }]);
  }, [entries]);

  // Signature to know if an entry is already in favorites (for the colored star)
  const favSignature = useCallback((e) => `${e.meal || ''}|${(e.items || []).map(i => (i.name || '').toLowerCase().trim()).sort().join(',')}`, []);
  const favoriteSignatures = useMemo(() => new Set(favorites.map(favSignature)), [favorites, favSignature]);

  // Memoized chat messages list: only re-renders when one of the actual data
  // inputs changes. Without this, every state change in the 6000-line parent
  // (opening a sheet, toggling animations, etc.) re-iterates the message
  // list, which on mobile causes the 1-2s lag perceived as "frozen UI".
  const renameFavorite = (id, newName) => {
    setFavorites(f => f.map(x => x.id === id ? { ...x, name: (newName && newName.trim()) || x.autoName || x.name } : x));
  };

  // Split an appended item set out of its parent entry into a brand new entry.
  // Used when the model put items in a previous meal but the client meant a new meal.
  const separateAppendedItems = useCallback((parentEntryId, itemsToSeparate) => {
    if (!Array.isArray(itemsToSeparate) || itemsToSeparate.length === 0) return;
    haptic(12);
    const r1 = (n) => Math.round(n * 10) / 10;
    const keys = new Set(itemsToSeparate.map(it => `${it.name}|${it.amount || ''}`));
    // Time-based meal prediction (no closure dependency on entries)
    const hour = new Date().getHours();
    const mealByHour = hour < 11 ? 'desayuno' : hour < 16 ? 'almuerzo' : hour < 21 ? 'cena' : 'snack';
    let newEntry = null;
    setEntries(es => {
      const updated = [];
      for (const e of es) {
        if (e.id !== parentEntryId) { updated.push(e); continue; }
        const remaining = e.items.filter(it => !keys.has(`${it.name}|${it.amount || ''}`));
        updated.push({
          ...e,
          items: remaining,
          kcal: Math.round(remaining.reduce((s, i) => s + (i.kcal || 0), 0)),
          p: r1(remaining.reduce((s, i) => s + (i.p || 0), 0)),
          c: r1(remaining.reduce((s, i) => s + (i.c || 0), 0)),
          g: r1(remaining.reduce((s, i) => s + (i.g || 0), 0)),
        });
      }
      newEntry = {
        id: Date.now(),
        meal: mealByHour,
        items: itemsToSeparate.map(i => ({ ...i, needs_quantity: false })),
        kcal: Math.round(itemsToSeparate.reduce((s, i) => s + (i.kcal || 0), 0)),
        p: r1(itemsToSeparate.reduce((s, i) => s + (i.p || 0), 0)),
        c: r1(itemsToSeparate.reduce((s, i) => s + (i.c || 0), 0)),
        g: r1(itemsToSeparate.reduce((s, i) => s + (i.g || 0), 0)),
        time: new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }),
        rawInput: 'separado de comida anterior',
        hasMissingQuantity: false,
      };
      return [...updated, newEntry];
    });
    if (newEntry) {
      setMessages(m => [...m, {
        role: 'assistant', content: 'logged', isLogged: true,
        entryId: newEntry.id, quantityWarning: null, ts: Date.now()
      }]);
    }
  }, []);

  const useFavorite = (fav) => {
    haptic(12);
    // DAY favorite: replica TODAS las comidas del día como entries separadas
    if (fav.type === 'day' && Array.isArray(fav.days) && fav.days.length > 0) {
      const now = Date.now();
      const newEntries = fav.days.map((d, i) => ({
        id: now + i,
        meal: d.meal || 'comida',
        items: d.items || [],
        kcal: d.kcal || 0, p: d.p || 0, c: d.c || 0, g: d.g || 0,
        time: d.time || new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }),
        rawInput: `${fav.name} · ${d.meal || 'comida'}`
      }));
      setEntries(e => [...e, ...newEntries]);
      newEntries.forEach(ne => {
        setMessages(m => [...m, { role: 'assistant', content: 'logged', isLogged: true, entryId: ne.id, ts: Date.now() }]);
      });
      setActiveModal(null);
      return;
    }
    // MEAL favorite (default): una sola comida
    const newEntry = {
      id: Date.now(),
      meal: predictMealType(),
      items: fav.items,
      kcal: fav.kcal, p: fav.p, c: fav.c, g: fav.g,
      time: new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }),
      rawInput: fav.name
    };
    setEntries(e => [...e, newEntry]);
    setMessages(m => [...m, { role: 'assistant', content: 'logged', isLogged: true, entryId: newEntry.id, ts: Date.now() }]);
    setActiveModal(null);
  };

  // «Anotar» en una opción del chat: la registra tal cual, con sus cantidades.
  const anotarOpcion = useCallback((opt, tipo) => {
    const sub = opt.subtotal || {}, items = opt.items || [];
    if (!items.length) return;
    haptic(12);
    const suma = (k) => (sub[k] != null ? Number(sub[k]) : items.reduce((a, x) => a + (Number(x[k]) || 0), 0));
    const ne = { id: Date.now(), meal: tipo || predictMealType(), items, kcal: suma('kcal'), p: suma('p'), c: suma('c'), g: suma('g'),
      time: new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }), rawInput: nombreOpcion(items) };
    setEntries(e => [...e, ne]);
    setMessages(m => [...m, { role: 'assistant', content: 'logged', isLogged: true, entryId: ne.id, ts: Date.now() }]);
  }, []);

  // Memoize the rendered chat messages list so unrelated state changes
  // (opening/closing sheets, modals, animations) don't trigger re-iteration
  // of N messages. On mobile this is the difference between snappy and
  // 1-2s frozen UI.
  const renderedMessages = useMemo(() => messages.map((m, i) => (
    <div key={i} className="mb-3">
      <MessageBubble message={m} goals={goals} totals={totals}
        entries={entries}
        historyDetail={historyDetail}
        onEdit={handleEditEntry}
        onDelete={deleteEntry}
        onFavorite={addToFavorites}
        onAcceptFavSuggestion={handleAcceptFavSuggestion}
        onDismissFavSuggestion={handleDismissFavSuggestion}
        onAcceptAutoFav={acceptAutoFavorite}
        onDismissAutoFav={dismissAutoFavorite}
        favoriteIngredients={favoriteIngredients}
        onOpenPerformance={handleOpenPerformance}
        onSeparateAppended={separateAppendedItems}
        favoriteSignatures={favoriteSignatures}
        favSignature={favSignature}
        onOpenLearning={openLearning}
        onOpenRecetario={abrirRecetarioEn}
        onAnotarOpcion={anotarOpcion}
        v2={v2}
      />
    </div>
  )), [v2, messages, goals, totals, entries, historyDetail, favoriteIngredients, favoriteSignatures, favSignature, handleEditEntry, deleteEntry, addToFavorites, handleAcceptFavSuggestion, handleDismissFavSuggestion, acceptAutoFavorite, dismissAutoFavorite, handleOpenPerformance, separateAppendedItems, openLearning, abrirRecetarioEn]);

  if (view === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: BG, fontFamily: FONT_UI }}>
        <Loader2 className="animate-spin" style={{ color: ACCENT }} size={28} />
      </div>
    );
  }

  // Plan en pausa/finalizado (lo controla el coach desde el CRM). Los datos
  // del cliente NO se tocan: al reactivarlo, entra con todo su avance.
  if (accessBlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6" style={{ background: BG, fontFamily: FONT_UI }}>
        <FontStyles />
        <div className="max-w-sm w-full p-7 rounded-3xl text-center" style={{
          background: '#FFFFFF', border: '1px solid rgba(255,255,255,0.7)',
          boxShadow: '0 1px 0 rgba(255,255,255,0.7) inset, 0 8px 32px rgba(0,0,0,0.06)'
        }}>
          <div className="display mb-2" style={{ fontFamily: FONT_DISPLAY, fontSize: 30, color: TEXT, lineHeight: 1 }}>
            {accessBlocked === 'finalizado' ? 'Plan finalizado' : 'Plan en pausa'}
          </div>
          <div className="h-[2px] w-12 mx-auto mt-1 mb-4 rounded-full" style={{ background: ACCENT }} />
          <div className="text-[14px] mb-6" style={{ color: TEXT_MUTED, lineHeight: 1.5 }}>
            {name ? name.split(' ')[0] + ', tu' : 'Tu'} plan está {accessBlocked === 'finalizado' ? 'finalizado' : 'en pausa'} por ahora.
            Todo tu historial y tu avance quedan guardados tal cual — escríbele a Mauro para reactivarlo y sigues donde ibas.
          </div>
          <button onClick={async () => { const a = await checkAccess(name); if (a.ok) setAccessBlocked(null); }}
            className="w-full py-3 rounded-2xl text-[14px] font-semibold active:scale-[0.98] transition"
            style={{ background: TEXT, color: '#fff' }}>
            Ya me reactivaron — reintentar
          </button>
        </div>
      </div>
    );
  }

  // Visual nueva (instalada con ?v2=1, o un teléfono que ya fue de Mauro):
  // la entrada es la de la cuenta, en negro, con correo y contraseña.
  if (view === 'welcome' && typeof document !== 'undefined' && document.documentElement.classList.contains('marca-v2')) {
    // En el navegador del teléfono, antes de la cuenta: instalar la app.
    if (pedirInstalarPrimero() && !instalarSaltado) {
      return <Suspense fallback={null}><InstalarPrimero alSeguir={() => setInstalarSaltado(true)} /></Suspense>;
    }
    return <Suspense fallback={null}><CuentaV2 nombre={null} datosAceptados={cloudConsent === 'accepted'}
      alSesion={(s, n) => {
        guardarSesion(s); setSesionV2(s); setCuentaAbierta(true);
        if (n) { setName(n); window.storage.set('name', JSON.stringify(n)).catch(() => {}); }
      }}
      alAceptarDatos={acceptCloudConsent} alActivarAvisos={activarPush} alRecorrido={() => setRecorrido(true)}
      alListo={() => { setCuentaAbierta(false); setView('main'); }} /></Suspense>;
  }

  if (view === 'welcome') {
    return <Welcome
      onContinue={() => setView('onboarding')}
      onTutorial={() => setShowTutorial(true)}
      tutorialOpen={showTutorial}
      onCloseTutorial={() => setShowTutorial(false)} />;
  }

  if (view === 'onboarding') {
    return <Onboarding onComplete={(g, n) => {
      // Si ya tenía goals, es un "Cambiar meta", NO un onboarding inicial:
      // preservamos el historial del chat y solo agregamos una nota de cambio.
      // Si no había goals previas, es primer arranque: arrancamos el chat con
      // el saludo normal.
      // Cambio de vista PRIMERO — sin awaits previos. Antes el botón "Empezar"
      // se sentía congelado porque esperaba a localStorage antes de cambiar de
      // pantalla. Disparamos el setView en el mismo tick y dejamos las
      // escrituras a disco como fire-and-forget.
      // g llega null: el cliente YA NO define su meta — la carga el coach
      // desde el CRM (llegará por el sondeo con su anuncio). Si este nombre
      // ya tenía cuenta, la adopción por nombre traerá su meta y todo lo
      // demás en el pull inicial.
      if (n) setName(n);
      setView('main');
      setMessages([{
        role: 'assistant',
        content: n
          ? `${n.split(' ')[0]}, bienvenido. Tu coach te asignará tu meta nutricional y te avisaré aquí cuando llegue. Mientras tanto ya puedes contarme qué comes y lo voy registrando.`
          : 'Bienvenido. Tu coach te asignará tu meta nutricional y te avisaré aquí cuando llegue. Mientras tanto ya puedes contarme qué comes y lo voy registrando.',
        ts: Date.now()
      }]);
      if (n) window.storage.set('name', JSON.stringify(n)).catch(() => {});
    }}
    // Si ya hay metas, es un "Cambiar meta": se puede salir sin guardar nada.
    onCancel={goals && (goals.kcal || goals.p || goals.c || goals.g) ? () => setView('main') : undefined}
    existingGoals={goals} existingName={name} />;
  }

  const predictedMeal = predictMealType();

  // Callbacks estables para el InputBar memoizado. handleSend/startVoice/
  // stopVoice se recrean en cada render (cierran sobre todo el estado); el
  // patrón ref les da una identidad fija sin closures viejas, para que
  // InputBar NUNCA se re-renderice por un cambio ajeno a sus props.
  latestHandlersRef.current = { handleSend, startVoice, stopVoice };

  // ── Visual nueva: en qué sección y opción de la barra se está ──────────
  const seccionV2 = showDash ? 'dash' : showTraining ? 'entreno' : showLearning ? 'aprende' : 'comida';
  // Lote 25 · al volver a Alimentación, su contenido entra subiendo, como las
  // demás secciones (ver FondoBlanco › CSS_L25).
  // La meta de comida (la cambia el coach): su firma.
  const firmaComida = firmaMetaComida;
  const remSinVer = notasCoach.some(r => !r.done_at && !r.seen_at);
  const subV2 = seccionV2 === 'entreno' ? entrenoSub
    : seccionV2 === 'aprende' ? aprendeSub
    : seccionV2 === 'comida' ? (showRecetario ? 'recetas' : (v2 && showPerformanceModal && goals) ? 'calendario' : tab) : null;
  const seccionesV2 = [
    { id: 'dash', subs: [] },
    ...(trainingOn ? [{ id: 'entreno', subs: [
      { id: 'hoy', label: 'Hoy' }, { id: 'mes', label: 'Calendario' }, { id: 'galeria', label: 'Galería' },
    ] }] : []),
    { id: 'comida', subs: [
      { id: 'hoy', label: 'Hoy' }, { id: 'chat', label: 'Chat' }, { id: 'recetas', label: 'Recetas' },
      // El calendario de comidas: qué comió cada día y qué tan cerca quedó
      // de su meta (mes, semana y día). Las herramientas de comida no van en
      // la barra: son la píldora «Opciones» de Hoy.
      // Solo el ícono: con cuatro opciones el texto no cabe en un teléfono.
      { id: 'calendario', label: '', icono: CalendarV2, aria: 'Calendario' },
    ] },
    ...(learningUrl ? [{ id: 'aprende', subs: [
      // Una sola barra: Cápsulas (indispensable, abre aquí), Videos y la
      // Guía (sugeridos, para profundizar) y Programa (cómo funciona el
      // proceso). El centro no repite un selector arriba.
      { id: 'capsulas', label: 'Cápsulas' }, { id: 'videos', label: 'Videos' },
      { id: 'guia', label: 'Guía', aria: 'Guía de alimentación' }, { id: 'programa', label: 'Programa', aria: 'Acerca del programa' },
    ] }] : []),
  ];
  const irSubV2 = (sec, op) => {
    haptic(6);
    if (sec !== 'comida') setShowPerformanceModal(false);
    if (sec === 'dash') {
      setShowRecetario(false); setShowLearning(false); setShowTraining(false); setShowDash(true);
      if (!showDash) setDashReinicio(x => x + 1);
      return;
    }
    if (sec === 'entreno') {
      setEntrenoSub(op);
      if (!showTraining) openTraining();
      return;
    }
    if (sec === 'comida') {
      if (op === 'herr') { openActionsSheet(); return; }
      if (op === 'calendario') {
        if (!goals) { avisarMetaPendiente(); return; }
        if (showPerformanceModal && seccionV2 === 'comida' && !showRecetario) { const el = document.querySelector('[data-view="calendario-comida"]'); if (el) el.scrollTo({ top: 0, behavior: 'smooth' }); return; }
        setShowDash(false); setShowLearning(false); setShowTraining(false); setShowRecetario(false);
        setPerfVentana('mes'); setShowPerformanceModal(true);
        return;
      }
      setShowPerformanceModal(false);
      if (op === 'recetas') {
        if (!goals) { avisarMetaPendiente(); return; }
        if (showRecetario) { setRecetarioScrollSig(x => x + 1); return; }
        setShowDash(false); setShowLearning(false); setShowTraining(false);
        setRecetarioAbrir(null); setShowRecetario(true);
        return;
      }
      // Hoy o Chat: el re-toque en la que ya está hace lo de siempre (Hoy
      // sube al inicio, Chat baja al último mensaje).
      const yaAqui = seccionV2 === 'comida' && !showRecetario && tab === op;
      if (yaAqui && op === 'hoy') { hoyScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      if (yaAqui && op === 'chat') { const sc = chatScrollRef.current; if (sc) sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' }); return; }
      setShowDash(false); setShowRecetario(false); setShowLearning(false); setShowTraining(false);
      setTab(op);
      return;
    }
    if (sec === 'aprende') {
      if (op === 'lecturas') op = 'capsulas';
      if (op === 'programa') {
        setShowRecetario(false); setShowDash(false); setShowTraining(false);
        setProgramaParte(null); setAprendeSub('programa'); setShowLearning(true);
        return;
      }
      // «Hoy» es de la app (AprendeHoy); el centro, si ya estaba cargado, se
      // queda por detrás para volver a él sin recargar.
      if (op === 'hoy') {
        setShowRecetario(false); setShowDash(false); setShowTraining(false);
        setAprendeSub('hoy'); setShowLearning(true);
        // El centro se carga ya por detrás (escondido), en el Onboarding:
        // al tocar Onboarding o Cápsulas solo se cambia de pantalla, sin
        // esperar la carga.
        if (!learningSrc && learningUrl) {
          let uid = cloudUserIdRef.current;
          if (!uid) { try { uid = localStorage.getItem('cloudUserId'); } catch (e) {} }
          setLearningSrc(urlCentro(learningUrl, { uid, name, go: 'lecturas' }));
        }
        return;
      }
      // Con el centro ya abierto no se recarga: se le pide que cambie de
      // pantalla. Si aún no está abierto, se abre ya en la que toca.
      if (showLearning && learningSrc && learningFrameRef.current?.contentWindow) {
        setAprendeSub(op);
        try { learningFrameRef.current.contentWindow.postMessage({ tipo: 'em-ir', a: op }, '*'); } catch (e) {}
        return;
      }
      openLearning(op === 'home' ? undefined : op);
    }
  };
  // Al tocar una sección se abre en su Hoy: Entrenamiento, Alimentación y
  // Aprendizaje, las tres igual.
  // Visual nueva: las manchas del fondo de la pantalla en los tonos de la
  // sección (el Dash, todo azules; Entrenamiento, grises con amarillo suave).
  const MANCHAS_V2 = {
    dash: ['rgba(143,179,232,0.40)', 'rgba(110,158,224,0.22)', 'rgba(198,218,246,0.50)'],
    entreno: ['rgba(169,175,184,0.32)', 'rgba(244,220,147,0.30)', 'rgba(205,210,216,0.38)'],
  };
  // «Más» de la vista compacta: a dónde lleva cada cuadro.
  const irMasCompacta = (dest) => {
    if (dest === 'galeria') return irSubV2('entreno', 'galeria');
    if (dest === 'comida-hoy') return irSubV2('comida', 'hoy');
    if (dest === 'recetas') return irSubV2('comida', 'recetas');
    if (dest === 'comida-calendario') return irSubV2('comida', 'calendario');
    if (dest === 'aprende') return irSubV2('aprende', 'capsulas');
    irSubV2('dash');
    if (dest === 'config' || dest === 'comunidad') setDashPedido({ v: dest, n: Date.now() });
  };
  irSubV2Ref.current = irSubV2;
  const irSeccionV2 = (sec) => {
    if (sec === 'dash') return irSubV2('dash');
    if (sec === 'entreno') return irSubV2('entreno', 'hoy');
    if (sec === 'comida') return irSubV2('comida', 'hoy');
    if (sec === 'aprende') return irSubV2('aprende', 'capsulas');
  };

  return (
    <div className="min-h-screen relative" style={{ background: BG, color: TEXT, fontFamily: FONT_UI }}>
      {/* Manchas orgánicas de fondo — SOLO gradientes radiales, sin filter:blur.
          Los radial-gradient ya son suaves por sí mismos; el blur de 70-95px
          sobre divs gigantes era el mayor costo de GPU en móvil y una de las
          causas de los congelamientos al abrir/cerrar overlays. Mismo look. */}
      <div className="fixed inset-0 pointer-events-none" style={{
        zIndex: 0,
        background: [
          `radial-gradient(55% 42% at 8% 0%, rgba(247,243,232,0.9), transparent 70%)`,
          ...((v2 && MANCHAS_V2[seccionV2]) || [`${ACCENT_PASTEL}4D`, `${C_PROTEIN_PASTEL}33`, `${C_FAT_PASTEL}30`]).map((c, i) => [
            `radial-gradient(48% 40% at 96% 12%, ${c}, transparent 70%)`,
            `radial-gradient(45% 38% at 22% 58%, ${c}, transparent 72%)`,
            `radial-gradient(50% 42% at 96% 94%, ${c}, transparent 72%)`,
          ][i]),
          `radial-gradient(55% 45% at 40% 102%, rgba(250,246,236,0.85), transparent 65%)`,
        ].join(', ')
      }} />
      <FontStyles />
      {v2 && <EstiloFondoBlanco activo={fondoBlanco()} prueba={prueba} l25={lote25()} />}
      {v2 && lote25() && <SinRed />}

      <style>{`
        .num { font-variant-numeric: tabular-nums; font-feature-settings: "tnum"; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-thumb { background: ${BORDER}; border-radius: 3px; }
        button { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulseRing { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.15); } }
        @keyframes shimmer { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
        @keyframes sheetUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
        .sheet-up { animation: sheetUp 0.32s cubic-bezier(0.2, 0, 0, 1); }
        /* X de cierre: halo gris instantáneo al press, sin transición. El usuario VE
           que el botón respondió incluso si el cierre demora un instante en propagar. */
        .active-x:active { background: rgba(0,0,0,0.18) !important; }
        .active-x:active svg { color: #000000 !important; }
        /* FAB Herramientas: invierte a oliva al press para que se vea instantáneo */
        .fab-press:active { background: ${ACCENT_DARK} !important; }
        @keyframes wave { 0%, 100% { transform: scaleY(0.4); } 50% { transform: scaleY(1.4); } }
        .msg-input:empty:before { content: attr(data-placeholder); color: ${TEXT_LIGHT}; pointer-events: none; }
        .msg-input { -webkit-user-modify: read-write-plaintext-only; }
        .fade-up { animation: fadeUp 0.45s cubic-bezier(0.2, 0, 0, 1); }
        /* Mientras el modelo PIENSA, las manchas del fondo del chat derivan
           suavemente (estilo Gemini) y al terminar vuelven a su lugar. Solo
           anima transform + opacity: capa única compuesta en GPU, cero
           repintado de gradientes — no toca el rendimiento del chat. La capa
           está sobredimensionada (inset -8%) para que la deriva nunca
           descubra los bordes. */
        @keyframes bgDrift {
          0%   { transform: translate3d(0, 0, 0) scale(1.1); opacity: 1; }
          25%  { transform: translate3d(-9%, 7%, 0) scale(1.22); opacity: 0.92; }
          50%  { transform: translate3d(8%, -7%, 0) scale(1.12); opacity: 1; }
          75%  { transform: translate3d(-6%, -8%, 0) scale(1.24); opacity: 0.94; }
          100% { transform: translate3d(0, 0, 0) scale(1.1); opacity: 1; }
        }
        .bg-stains-chat.thinking { animation: bgDrift 2.8s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
        /* Capas EXTRA de pensando: cálida y fría PASEAN por toda la pantalla
           en direcciones opuestas — se juntan hacia el centro, se separan y
           vuelven, bien perceptible y rápido. Encendido/apagado con fade de
           opacity para que el final sea suave aunque el transform se corte. */
        .bg-stains-extra { opacity: 0; transition: opacity 0.9s ease; will-change: transform, opacity; }
        .bg-stains-extra.on { opacity: 1; }
        /* Coreografía: los colores CONVERGEN al centro (grandes y muy
           cerca, se cruzan e iluminan), se abren a los lados, suben, bajan y
           vuelven a juntarse. El brillo sube en cada encuentro central: el
           filtro de saturación/brillo va en la MISMA capa que el transform,
           así todo se compone en GPU sin repintar gradientes. */
        .bg-stains-extra { opacity: 0; transition: opacity 0.7s ease; will-change: transform, opacity, filter; }
        .bg-stains-extra.on { opacity: 1; }
        .bg-stains-extra.warm.on { animation: bgRoamA 2.6s ease-in-out infinite; }
        .bg-stains-extra.cool.on { animation: bgRoamB 2.6s ease-in-out infinite; }
        @keyframes bgRoamA {
          0%   { transform: translate3d(-6%, 4%, 0) scale(1.55); filter: saturate(1.5) brightness(1.14); }
          22%  { transform: translate3d(-30%, 0, 0) scale(1); filter: saturate(1.15) brightness(1); }
          48%  { transform: translate3d(0, -26%, 0) scale(1.2); filter: saturate(1.3) brightness(1.06); }
          72%  { transform: translate3d(0, 26%, 0) scale(1); filter: saturate(1.15) brightness(1); }
          100% { transform: translate3d(-6%, 4%, 0) scale(1.55); filter: saturate(1.5) brightness(1.14); }
        }
        @keyframes bgRoamB {
          0%   { transform: translate3d(6%, -4%, 0) scale(1.55); filter: saturate(1.5) brightness(1.14); }
          22%  { transform: translate3d(30%, 0, 0) scale(1); filter: saturate(1.15) brightness(1); }
          48%  { transform: translate3d(0, 26%, 0) scale(1.2); filter: saturate(1.3) brightness(1.06); }
          72%  { transform: translate3d(0, -26%, 0) scale(1); filter: saturate(1.15) brightness(1); }
          100% { transform: translate3d(6%, -4%, 0) scale(1.55); filter: saturate(1.5) brightness(1.14); }
        }
        .mt-pensando { opacity: 0; transition: opacity 0.8s ease; }
        .mt-pensando.on { opacity: 1; animation: mtMece 3.6s ease-in-out infinite; }
        @keyframes mtMece {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          33% { transform: translate3d(7%, -5%, 0) scale(1.1); }
          66% { transform: translate3d(-6%, 4%, 0) scale(1.05); }
        }
        @media (prefers-reduced-motion: reduce) {
          .bg-stains-chat.thinking, .bg-stains-extra.on, .mt-pensando.on { animation: none; }
        }
        .pulse-ring { animation: pulseRing 1.5s ease-in-out infinite; }
        .shimmer-text {
          background: linear-gradient(90deg, ${TEXT_MUTED} 0%, ${ACCENT} 50%, ${TEXT_MUTED} 100%);
          background-size: 200% auto;
          -webkit-background-clip: text; background-clip: text;
          -webkit-text-fill-color: transparent; color: transparent;
          animation: shimmer 2s linear infinite;
        }
        input, textarea, select {
          font-size: 16px !important;
          -webkit-text-size-adjust: 100%;
          -webkit-appearance: none;
          appearance: none;
          touch-action: manipulation;
        }
        html, body {
          -webkit-text-size-adjust: 100%;
          touch-action: manipulation;
          overscroll-behavior: none;
        }
      `}</style>

      {/* Background blobs removed for cleaner look */}

      {/* Header — píldora flotante de marca (edge-to-edge). Ya NO hay barra
          negra de ancho completo: la app llega hasta el borde superior de la
          pantalla y la marca vive en un óvalo grafito flotante con glass.
          El wrapper transparente sigue siendo el headerRef que mide el
          ResizeObserver (safe-area + píldora), así todo lo que se acomoda
          con headerH sigue funcionando igual. Sin chip de racha (el conteo
          de días vive en la vista Hoy con contexto). */}
      <div ref={headerRef} className="fixed top-0 left-0 right-0 w-full" style={{
        zIndex: 50,
        pointerEvents: 'none',
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 10px)',
        paddingBottom: '4px',
      }}>
        <div className="max-w-2xl mx-auto px-4">
          <div className="inline-flex items-baseline gap-2 rounded-full" data-pildora-marca data-chica={v2 && pildoraChica ? '1' : undefined} style={{
            pointerEvents: v2 && pildoraChica ? 'none' : 'auto',
            background: 'rgba(31,31,31,0.90)',
            backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
            padding: '9px 16px 8px',
            boxShadow: '0 1px 0 rgba(255,255,255,0.10) inset, 0 10px 28px rgba(20,22,14,0.28), 0 2px 6px rgba(20,22,14,0.12)',
            // Visual nueva: al bajar se desvanece y sube un poco (sin cambiar
            // el alto que mide headerRef: es opacidad y transformación).
            opacity: v2 && pildoraChica ? 0 : 1,
            transform: v2 && pildoraChica ? 'translateY(-10px) scale(0.94)' : 'none', transformOrigin: 'left center',
            transition: 'opacity .22s ease, transform .28s cubic-bezier(.2,.8,.2,1)',
          }}>
            <span className="display font-normal" style={{
              color: '#FFF',
              fontSize: '14px',
              lineHeight: 1,
              letterSpacing: '0.01em',
              whiteSpace: 'nowrap'
            }}>
              {v2 ? NOMBRE_SECCION[seccionV2] : showTraining ? 'Entrenamiento' : showLearning ? 'Aprendizaje' : 'Entrena con Método'}
            </span>
            {/* Visual nueva: sin el subtítulo (la marca ya está en el ícono y en la entrada). */}
            {!v2 && <span style={{ color: 'rgba(255,255,255,0.55)', fontWeight: 500, fontSize: '12px', whiteSpace: 'nowrap' }}>
              Entrena con Método
            </span>}
          </div>
        </div>
      </div>

      {showRecetario && goals && (
        <Suspense fallback={
          <div className="fixed inset-0 z-[38] flex items-center justify-center" style={{ background: BG }}>
            <Loader2 className="animate-spin" style={{ color: ACCENT }} size={26} />
          </div>
        }>
          <Recetario
            goals={goals}
            consumed={totals}
            scrollSignal={recetarioScrollSig}
            abrir={recetarioAbrir}
            onClose={() => { setShowRecetario(false); setRecetarioAbrir(null); }}
            onRegister={registerRecipeEntry}
          />
        </Suspense>
      )}

      {/* SCROLLER interno del chat (la página no scrollea). inset-0 + max-w
          centrado; el padding-top empuja el contenido bajo el header/tarjeta
          fijos. Los hijos con position:fixed (tarjeta de anillos) siguen
          anclados al viewport porque este contenedor no tiene transform. */}
      <div ref={chatScrollRef} data-chat-scroller className="fixed inset-0 max-w-2xl mx-auto px-5 pb-32 overflow-y-auto" style={{
        zIndex: 1,
        paddingTop: `${zoneH != null
          ? headerH + 6 + zoneH + 6
          : headerH + (cardCompact ? 56 : 158) + (pushPrompt ? 58 : 0)}px`,

        WebkitOverflowScrolling: 'touch',
        // Con el teclado abierto el scroller se bloquea desde el ESTADO, no
        // por JS: los re-renders que dispara el teclado pisaban el valor
        // puesto a mano y el scroll volvía solo.
        overflowY: keyboardOpen ? 'hidden' : 'auto',
        overscrollBehavior: keyboardOpen ? 'none' : 'contain',
      }}>
        {/* Fondo del chat: las mismas manchas de la marca pero repartidas en
            OTRO orden que en Hoy — el durazno arriba a la derecha y el verde
            agua a la izquierda, al revés. Cada pantalla se reconoce por su
            mezcla sin dejar de ser la misma app. Capa fixed aparte porque iOS
            ignora background-attachment dentro de scrollers. */}
        {/* Visual nueva: el MISMO fondo de Hoy y Recetas, byte a byte (las
            manchas sin agrandar). */}
        <div className={`fixed pointer-events-none bg-stains-chat${loading && !v2 ? ' thinking' : ''}`} style={v2 ? { inset: 0, background: BG_STAINS } : {
          top: '-16%', left: '-16%', right: '-16%', bottom: '-16%',
          background: BG_STAINS,
          willChange: loading ? 'transform' : 'auto',
        }} />

        {/* Capas de pensando (cálida + fría) — siempre montadas con opacity
            0 para que el encendido/apagado sea un fade y no un salto. */}
        {/* Visual nueva: una sola capa, sobria, con los colores de la
            sección (verde y su acento amarillo, un toque de azul) que se
            mece despacio mientras piensa; nada de destellos ni saturación. */}
        {v2 ? (
          <div data-pensando-v2 className={`fixed pointer-events-none mt-pensando${loading ? ' on' : ''}`} style={{
            top: '-12%', left: '-12%', right: '-12%', bottom: '-12%',
            background: `radial-gradient(46% 36% at 28% 30%, rgba(124,196,146,0.55), transparent 70%),
              radial-gradient(40% 32% at 76% 62%, rgba(242,213,122,0.48), transparent 70%),
              radial-gradient(36% 30% at 70% 18%, rgba(169,198,238,0.34), transparent 70%)`,
          }} />
        ) : (<>
        <div className={`fixed pointer-events-none bg-stains-extra warm${loading ? ' on' : ''}`} style={{
          top: '-30%', left: '-30%', right: '-30%', bottom: '-30%',
          background: BG_STAINS_WARM,
        }} />
        <div className={`fixed pointer-events-none bg-stains-extra cool${loading ? ' on' : ''}`} style={{
          top: '-30%', left: '-30%', right: '-30%', bottom: '-30%',
          background: BG_STAINS_COOL,
        }} />
        </>)}

        {/* Franja de color del chat — el mismo tratamiento que la portada de
            Hoy, con los colores en otro orden (durazno a la izquierda, verde
            agua a la derecha) para que cada pantalla se reconozca. Llega al
            extremo superior y va POR ENCIMA del scroller pero por debajo de
            la tarjeta de metas: antes vivía dentro del scroller y el velo de
            esa tarjeta la tapaba entera. */}
        {/* Visual nueva: la portada del chat es la MISMA de Hoy en
            Alimentación (fondo y manchas verdes de la sección, apagándose
            hacia abajo) y no cambia de alto ni de color al escribir o al
            bajar: antes se encogía al compactarse la tarjeta y parecía que la
            cabecera cambiaba de color al tocar la barra de texto. */}
        <div ref={chatBandRef} data-portada-chat className="fixed left-0 right-0 top-0 pointer-events-none" style={v2 && enPrueba() ? {
          // Vista en prueba: como en Entrenamiento, lo que sube por detrás de
          // la barra de macros se desvanece hacia blanco antes de llegar a
          // ella (sin manchas de color).
          // Un velo corto y degradado: blanco pleno solo hasta la mitad de la
          // tarjeta y de ahí se deshace en ~70 px. Lo que sube se transparenta
          // suave antes de llegar a la tarjeta, sin el bloque blanco (halo) de
          // antes. La tarjeta pone su propio vidrio encima.
          // Vista en prueba: lo que pasa por detrás de la tarjeta de macros
          // se desenfoca y se aclara apenas, de forma progresiva (desenfoque
          // y velo se apagan juntos hacia abajo, por la máscara). Sin bloque
          // blanco: el velo nunca pasa del 45 %.
          zIndex: 25,
          height: `calc(${headerH}px + ${cardCompact ? 108 : 164}px)`,
          background: 'linear-gradient(180deg, rgba(252,252,253,0.45) 0%, rgba(252,252,253,0.30) 55%, rgba(252,252,253,0) 100%)',
          WebkitBackdropFilter: 'blur(12px)', backdropFilter: 'blur(12px)',
          WebkitMaskImage: 'linear-gradient(180deg, #000 0%, #000 50%, rgba(0,0,0,0.5) 75%, transparent 100%)',
          maskImage: 'linear-gradient(180deg, #000 0%, #000 50%, rgba(0,0,0,0.5) 75%, transparent 100%)',
          transition: 'height 0.25s cubic-bezier(0.2, 0, 0, 1)',
          // Lote 28 (solo Mauro): igual que la barra del Dash: lo que sube se
          // funde a blanco (55 %) y se desenfoca al pasar por detrás de la
          // tarjeta, y el velo sigue 56 px por debajo de ella apagándose.
          ...(lote25() ? {
            // Igual que la barra del Dash: detrás de la tarjeta, blanco al 55 %
            // con desenfoque; de la tarjeta hacia abajo, 56 px en los que el
            // velo (15 % → 0) y el desenfoque se apagan. Antes de ese tramo,
            // nada: el contenido se desvanece justo al pasar por detrás.
            // Sin portada: el degradado de la marca llega hasta el borde de
            // arriba y el contenido solo se desvanece al entrar por detrás de
            // la tarjeta de macros (su propio vidrio lo desenfoca y aclara).
            display: 'none',
          } : {}),
        } : v2 ? (() => { const t = TEMAS_CABECERA.comida; return {
          zIndex: 25,
          height: `calc(${headerH}px + 210px)`,
          background: `radial-gradient(closest-side, ${t.m1} 0%, ${t.m1}00 100%) calc(100% + 30vw) -10vw / 95vw 95vw no-repeat,
            radial-gradient(closest-side, ${t.m2} 0%, ${t.m2}00 100%) -27vw 100% / 80vw 80vw no-repeat,
            radial-gradient(closest-side, ${t.m3}BF 0%, ${t.m3}00 100%) calc(100% + 12vw) 70% / 58vw 58vw no-repeat,
            ${t.base}`,
          WebkitMaskImage: 'linear-gradient(180deg, #000 0%, #000 55%, transparent 100%)',
          maskImage: 'linear-gradient(180deg, #000 0%, #000 55%, transparent 100%)',
        }; })() : {
          // Debajo de la tarjeta de metas (z-30) y de la píldora (z-50), pero
          // ENCIMA del scroller: los degradados se ven, y de paso hacen de
          // diluido para el contenido que pasa por detrás.
          zIndex: 25,
          height: `calc(${headerH}px + ${cardCompact ? 108 : 210}px)`,
          background: `radial-gradient(80% 82% at 4% 2%, #F3C2A8 0%, rgba(243,194,168,0) 72%),
            radial-gradient(84% 78% at 96% 10%, #A9D8C6 0%, rgba(169,216,198,0) 70%),
            radial-gradient(62% 58% at 52% 0%, #F7E3AE 0%, rgba(247,227,174,0) 74%),
            linear-gradient(180deg, #E9EADE 0%, #EBEADF 58%, #EDECE5 84%, rgba(237,236,229,0) 100%)`,
          transition: 'height 0.25s cubic-bezier(0.2, 0, 0, 1)',
        }} />

        {/* Goals card — FIXED + visualViewport tracking. top = altura real
            del header + separación, para que NUNCA quede debajo de él. */}
        {/* Sin `top` aquí: lo escribe el posicionador del viewport visible.
            Si React también lo escribiera, cada re-render lo devolvería al
            sitio del layout viewport y la tarjeta daría un salto. */}
        <div ref={goalsCardRef} className="fixed left-0 right-0" style={{
          // 16px como la barra de texto: la tarjeta queda del MISMO ancho
          // que la barra de escribir (antes 20px la dejaba más angosta).
          paddingLeft: v2 && enPrueba() ? '18px' : '16px', paddingRight: v2 && enPrueba() ? '18px' : '16px',
          paddingTop: cardCompact ? '4px' : '8px',
          paddingBottom: cardCompact ? '6px' : '12px',
          // SIN fondo: el diluido lo pone la franja de color de abajo, que
          // llega hasta aquí. Antes este velo cremoso iba ENCIMA y tapaba
          // los degradados — por eso no se veían.
          background: 'transparent',
          transition: 'padding 0.25s cubic-bezier(0.2, 0, 0, 1)',
          transform: 'translate3d(0, 0, 0)',
          zIndex: 30,
          willChange: 'transform'
        }}>
        <div className="max-w-2xl mx-auto">
        {/* La tarjeta ya NO abre Desempeño al tocar cualquier parte: los
            anillos/círculos explican su macro y "Ver desempeño" (su propia
            etiqueta) es lo ÚNICO que abre el panel — cada tap hace lo que
            dice. */}
        <div className="rounded-3xl relative" data-tarjeta-macros style={{
          padding: cardCompact ? '11px 14px' : '16px',
          ...(v2 ? { borderRadius: 28 } : {}),
          // Se perdía contra el fondo: blanco al 95% sobre un fondo crema
          // claro, con un borde también blanco. Oscurecerla era demasiado
          // (es una tarjeta de datos, no un CTA), así que el contraste sale
          // de tres cosas suaves: blanco PURO y opaco en vez de translúcido,
          // un contorno grafito muy tenue en lugar del borde blanco que la
          // fundía, y una sombra más profunda que la despega de la página.
          background: '#FFFFFF',
          border: v2 ? 'none' : '1px solid rgba(31,31,31,0.09)',
          // Visual nueva: la misma sombra suave de las tarjetas del Dash.
          boxShadow: v2 ? '0 1px 2px rgba(40,40,30,0.04), 0 10px 28px rgba(60,60,40,0.07)'
            : '0 1px 0 rgba(255,255,255,0.9) inset, 0 10px 30px rgba(45,48,32,0.13), 0 2px 6px rgba(45,48,32,0.07)',
          // Vista en prueba: el mismo vidrio de la barra de navegación (y,
          // compacta, su misma forma de píldora).
          ...(v2 && enPrueba() ? {
            borderRadius: cardCompact ? 999 : 28,
            padding: cardCompact ? '9px 16px' : '16px',
            background: 'linear-gradient(160deg, rgba(255,255,255,0.30) 0%, rgba(255,255,255,0.16) 50%, rgba(255,255,255,0.26) 100%)',
            WebkitBackdropFilter: 'blur(36px) saturate(2) contrast(1.05)', backdropFilter: 'blur(36px) saturate(2) contrast(1.05)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.7), inset 0 -1px 0 rgba(255,255,255,0.35), inset 0 0 0 0.8px rgba(255,255,255,0.28), inset 0 0 30px rgba(255,255,255,0.35), inset 0 -16px 24px rgba(30,30,40,0.10), 0 0 0 0.5px rgba(30,30,40,0.045), 0 1px 2px rgba(30,30,40,0.06), 0 18px 44px rgba(40,44,30,0.18)',
          } : {}),
          // Lote 28 (sin portada en el chat): la tarjeta lleva más blanco para
          // que lo que pasa por detrás se desvanezca de verdad al entrar.
          ...(v2 && lote25() ? { background: 'linear-gradient(160deg, rgba(255,255,255,0.74) 0%, rgba(255,255,255,0.60) 50%, rgba(255,255,255,0.68) 100%)' } : {}),
          overflow: 'hidden',
          transition: 'padding 0.25s cubic-bezier(0.2, 0, 0, 1)'
        }}>
          {/* Subtle organic blob inside the card — gradiente puro, sin blur */}
          {!v2 && <div className="absolute pointer-events-none" style={{
            top: '-30%', right: '-20%', width: '60%', height: '120%',
            background: `radial-gradient(circle, ${ACCENT_PASTEL}30, transparent 65%)`
          }} />}
          <div className="relative">
          {/* La meta nutricional la administra el COACH desde el CRM: el
              cliente ya no tiene botón de "Cambiar meta". Cuando el coach la
              actualiza, llega el anuncio al chat automáticamente. */}
          {!cardCompact && (
            <div className="text-center mb-3">
              <div className="text-[12px] font-semibold" style={{ color: TEXT_LIGHT }}>
                {capFirst(formatDate(today).replace(',', ''))}
                {streak >= 2 && (
                  <>
                    <span style={{ color: TEXT_LIGHT, margin: '0 6px' }}>·</span>
                    <span style={{ color: ACCENT_DARK, fontWeight: 600 }}>{streak} días seguidos</span>
                                      </>
                )}
              </div>
            </div>
          )}

          {!goals ? (
            // Cliente nuevo SIN meta: la define el coach desde el CRM. La app
            // funciona igual (registra comida y lleva totales); los anillos
            // aparecen solos cuando la meta llegue con su anuncio.
            <div className="text-center py-2">
              <div className="text-[13px] font-semibold" style={{ color: TEXT }}>{v2 ? '' : '🎯 '}Tu coach está preparando tu meta nutricional</div>
              <div className="text-[12px] mt-1" style={{ color: TEXT_MUTED }}>
                Te avisaré aquí cuando llegue. Mientras tanto cuéntame qué comes y voy llevando tus totales{totals.kcal > 0 ? ` — hoy: ${Math.round(totals.kcal)} kcal · P${Math.round(totals.p)} C${Math.round(totals.c)} G${Math.round(totals.g)}` : ''}.
              </div>
            </div>
          ) : cardCompact ? (
            <>
              <div className="flex items-start justify-between gap-1">
                {[
                  { k: 'kcal', el: <CompactMacro val={totals.kcal} goal={goals.kcal} color={ACCENT} label="kcal" /> },
                  { k: 'p', el: <CompactMacro val={totals.p} goal={goals.p} color={C_PROTEIN} label="P" unit="g" /> },
                  { k: 'c', el: <CompactMacro val={totals.c} goal={goals.c} color={C_CARBS} label="C" unit="g" /> },
                  { k: 'g', el: <CompactMacro val={totals.g} goal={goals.g} color={C_FAT} label="G" unit="g" /> },
                ].map(({ k, el }) => (
                  <div key={k} className="flex-1 min-w-0 flex" onClick={() => { haptic(6); setMacroTip(t => t === k ? null : k); }}>{el}</div>
                ))}
              </div>
              {macroTip && MACRO_INFO[macroTip] && (
                <div className="text-[12px] text-center mt-1.5 px-1 fade-up" style={{ color: TEXT_MUTED, lineHeight: 1.35 }}>
                  <strong style={{ color: macroTip === 'kcal' ? ACCENT_DARK : macroTip === 'p' ? C_PROTEIN_TEXTO : macroTip === 'c' ? C_CARBS_TEXTO : C_FAT_TEXTO }}>{MACRO_INFO[macroTip].t}</strong> {MACRO_INFO[macroTip].d}
                </div>
              )}
            </>
          ) : (
            <>
              {/* Tocar un ANILLO explica ese macro (línea bajo los anillos);
                  el botón "Mi semana" de abajo es lo único que abre el panel. */}
              <div className="grid grid-cols-4 gap-1">
                {[
                  { k: 'kcal', ring: <GlassRing val={totals.kcal} goal={goals.kcal} color={ACCENT} label="Calorías" unit="" /> },
                  { k: 'p', ring: <GlassRing val={totals.p} goal={goals.p} color={C_PROTEIN} label="Proteína" unit="g" /> },
                  { k: 'c', ring: <GlassRing val={totals.c} goal={goals.c} color={C_CARBS} label="Carbos" unit="g" /> },
                  { k: 'g', ring: <GlassRing val={totals.g} goal={goals.g} color={C_FAT} label="Grasas" unit="g" /> },
                ].map(({ k, ring }) => (
                  <div key={k} onClick={(e) => { e.stopPropagation(); haptic(6); setMacroTip(t => t === k ? null : k); }}>
                    {ring}
                  </div>
                ))}
              </div>
              {macroTip && MACRO_INFO[macroTip] && (
                <div className="text-[12px] text-center mt-2 px-2 fade-up" style={{ color: TEXT_MUTED, lineHeight: 1.4 }}>
                  <strong style={{ color: macroTip === 'kcal' ? ACCENT_DARK : macroTip === 'p' ? C_PROTEIN_TEXTO : macroTip === 'c' ? C_CARBS_TEXTO : C_FAT_TEXTO }}>{MACRO_INFO[macroTip].t}</strong> {MACRO_INFO[macroTip].d}
                </div>
              )}
              {/* El acceso a "Mi Semana" vive SOLO en el header — tenerlo
                  también aquí era redundante. El espacio se lo llevan los
                  anillos, que ahora son más grandes. */}
            </>
          )}
          </div>
        </div>
        {/* Recordatorio de pago — vive en la zona FIJA bajo la tarjeta de
            anillos para que SIEMPRE se vea. (Antes estaba arriba de todo el
            historial del chat y el auto-scroll al último mensaje lo dejaba
            fuera de pantalla: se renderizaba pero nadie lo veía.) Un SOLO
            aviso, con el mismo tono premium en todos los casos — antes a los
            5 días saltaba a rojo alarma con ⚠️, que se sentía un grito. */}
        {/* El chat NO lleva el aviso de pago (pedido del coach): el aviso
            vive en Hoy (visual de siempre) o en el Dash (visual nueva). El
            push del teléfono y el bloqueo a los 8 días siguen igual. */}

        {/* Invitación a activar recordatorios push — misma zona fija del
            banner de pago; si ambos aplican se apilan (el cliente en deuda
            también necesita poder activar sus recordatorios). El permiso se
            pide SOLO al tocar "Activar" (regla de iOS: gesto del usuario). */}
        {pushPrompt && (
          <div className="fade-up" style={{
            marginTop: '6px',
            display: 'flex', alignItems: 'center', gap: '10px',
            padding: '9px 13px',
            borderRadius: '16px',
            // Mismo glass premium del banner de pago, en tinte oliva/neutro.
            background: `linear-gradient(135deg, ${ACCENT_PASTEL}40 0%, rgba(255,255,255,0.4) 100%), rgba(255,255,255,0.94)`,
            border: '1px solid rgba(255,255,255,0.65)',
            boxShadow: '0 1px 0 rgba(255,255,255,0.85) inset, 0 8px 24px rgba(60,70,50,0.14), 0 1px 4px rgba(0,0,0,0.05)',
          }}>
            <span style={{ fontSize: '16px', flexShrink: 0, display: 'inline-flex' }}>{v2 ? <BellV2 size={17} weight="regular" /> : '🔔'}</span>
            <div className="flex-1 min-w-0" style={{ fontSize: '12px', color: TEXT_MUTED, lineHeight: 1.3 }}>
              <strong style={{ color: TEXT }}>Recordatorios del día</strong> — te avisamos para que ningún registro se te pase.
            </div>
            <button onClick={activarPush} className="flex-shrink-0 px-3 py-1.5 rounded-full text-[12px] font-semibold active:scale-95 transition"
              style={{ background: '#1F1F1F', color: '#FFF' }}>
              Activar
            </button>
            <button onClick={posponerPush} className="flex-shrink-0 px-2 py-1.5 text-[12px] font-medium active:scale-95 transition"
              style={{ color: TEXT_LIGHT }}>
              Luego
            </button>
          </div>
        )}
        </div>
        </div>



        {/* DIFUMINADO superior (estilo Recetario): capa crema sólida desde el
            borde de la pantalla hasta la tarjeta de anillos que se desvanece
            50px por debajo de ella — los mensajes se diluyen hacia el extremo
            superior en vez de "chocar" con la tarjeta o verse pasar por los
            huecos alrededor. zIndex 25: sobre los mensajes (auto), bajo la
            zona fija de la tarjeta (30). */}
        {(() => {
          const zb = zoneH != null
            ? headerH + 6 + zoneH
            : headerH + (cardCompact ? 56 : 158) + (pushPrompt ? 58 : 0);
          return (
            <div className="fixed left-0 right-0 pointer-events-none" style={{
              zIndex: 25, top: 0, height: `${zb + 50}px`,
              // Semi-transparente (no crema sólido): los mensajes se alcanzan
              // a INTUIR difuminados detrás de la tarjeta hasta el borde
              // superior del teléfono — más profundidad, menos "tapa".
              background: `linear-gradient(180deg, rgba(237,236,229,0.93) 0%, rgba(237,236,229,0.86) ${zb}px, rgba(237,236,229,0) 100%)`,
            }} />
          );
        })()}
        {/* DIFUMINADO inferior: el chat también se apaga contra el borde del
            teléfono y por detrás de la barra de entrada y la de navegación,
            igual que ya lo hacía hacia arriba. */}
        {!enPrueba() && <div className="fixed left-0 right-0 bottom-0 pointer-events-none" style={{
          zIndex: 25,
          height: `calc(${keyboardOpen ? 158 : 176}px + env(safe-area-inset-bottom, 0px))`,
          background: 'linear-gradient(0deg, #EDECE5 0%, #EDECE5 48%, rgba(237,236,229,0.72) 68%, rgba(237,236,229,0.32) 85%, rgba(237,236,229,0) 100%)',
        }} />}
        {/* Chat — sin wrapper, flota sobre el fondo general crema con blobs */}
        <div ref={scrollRef} className="space-y-3 mb-6 relative" style={{ paddingBottom: keyboardOpen ? '120px' : '84px', contain: 'layout paint', willChange: 'transform' }}>
          {/* Editorial hand-drawn food silhouettes — thin organic lines */}
          {!v2 && <div className="absolute inset-0 pointer-events-none select-none" style={{
            backgroundImage: FOOD_SILHOUETTES_BG_URL,
            backgroundRepeat: 'repeat',
            backgroundSize: '280px 280px'
          }} />}
          {v2 && <style>{CSS_CHAT_V2}</style>}
          <div className="relative" data-chat-v2={v2 ? '' : undefined}>
            {renderedMessages}
            {loading && (
              <div className="flex items-center gap-2 text-sm px-4 py-3">
                <Loader2 size={14} className="animate-spin" style={{ color: ACCENT }} />
                <span className="shimmer-text font-medium">{loadingPreview || 'Pensando…'}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Input bar */}
      {/* Jump-to-latest floating arrow — appears when scrolled away from bottom.
          Solo con el chat a la vista: la pestaña sigue en «chat» aunque
          encima esté el Dash, Entrenamiento, Aprendizaje o el Recetario. */}
      {showJumpToLatest && tab === 'chat' && !showDash && !showTraining && !showLearning && !showRecetario && (
        <button
          onClick={() => { haptic(6); const sc = chatScrollRef.current; if (sc) sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' }); }}
          className="fixed z-40 rounded-full transition active:scale-95 flex items-center justify-center"
          style={{
            bottom: keyboardOpen ? '156px' : 'calc(200px + env(safe-area-inset-bottom, 0px))',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '40px',
            height: '40px',
            background: 'rgba(255,255,255,0.95)',
            color: TEXT,
            boxShadow: '0 6px 18px rgba(0,0,0,0.18), 0 1px 3px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.04) inset'
          }}
          title="Ir al último mensaje">
          <ChevronDown size={18} strokeWidth={2.2} style={{ color: TEXT_MUTED }} />
        </button>
      )}

      {/* Anuncio PROMINENTE de recordatorios — solo la primera apertura
          desde la app instalada. Modal centrado imposible de pasar por
          alto; si elige "Ahora no", el banner de la zona fija lo sigue
          recordando en las próximas aperturas. */}
      {pushIntro && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6" style={{ background: 'rgba(20,22,16,0.38)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}>
          <div className="fade-up w-full" style={{
            maxWidth: '340px', borderRadius: '24px', padding: '28px 24px 20px', textAlign: 'center',
            background: `linear-gradient(135deg, ${ACCENT_PASTEL}50 0%, rgba(255,255,255,0.5) 100%), rgba(255,255,255,0.97)`,
            border: '1px solid rgba(255,255,255,0.7)',
            boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 24px 64px rgba(20,25,15,0.35)',
          }}>
            <div style={{ fontSize: '44px', lineHeight: 1, marginBottom: '12px', display: 'flex', justifyContent: 'center' }}>{v2 ? <BellV2 size={40} weight="regular" /> : '🔔'}</div>
            <div style={{ fontSize: '17px', fontWeight: 700, color: TEXT, fontFamily: FONT_DISPLAY, marginBottom: '8px' }}>
              Que ningún registro se te pase
            </div>
            <div style={{ fontSize: '13px', color: TEXT_MUTED, lineHeight: 1.45, marginBottom: '20px' }}>
              Activa los recordatorios y te avisamos en los momentos clave del día — aunque la app esté cerrada. Los apagas cuando quieras.
            </div>
            <button
              onClick={() => { try { localStorage.setItem('mt:pushIntroShown', '1'); } catch (e) {} setPushIntro(false); activarPush(); }}
              className="w-full py-3 rounded-full text-[14px] font-semibold active:scale-95 transition"
              style={{ background: '#1F1F1F', color: '#FFF' }}>
              Activar recordatorios
            </button>
            <button
              onClick={() => { haptic(6); try { localStorage.setItem('mt:pushIntroShown', '1'); } catch (e) {} setPushIntro(false); }}
              className="w-full py-2.5 mt-2 text-[13px] font-medium active:scale-95 transition"
              style={{ color: TEXT_LIGHT }}>
              Ahora no
            </button>
          </div>
        </div>
      )}

      {/* El cartel central rojo de pago vencido se eliminó: bloquear la app
          con un ⚠️ gigante al abrirla era justo el "grito desesperado" que no
          queremos. El aviso premium de PaymentNotice vive fijo en Chat y en
          Hoy — imposible de no ver, sin arruinar la entrada a la app. */}

      {/* ══════════ VISTA HOY (rediseño v3) ══════════
          Overlay sobre el chat (que queda montado debajo conservando su
          estado). Héroe gris suave con manchas orgánicas verde agua y
          anillo oliva degradado; luego herramientas y las comidas del día. */}
      {tab === 'hoy' && (
        <div ref={hoyScrollRef} className="fixed inset-0 overflow-y-auto" style={{
          zIndex: 35, background: BG,
          paddingTop: `${headerH + 10}px`,
          paddingBottom: 'calc(110px + env(safe-area-inset-bottom, 0px))',
          WebkitOverflowScrolling: 'touch',
        }}>
          {/* Degradado orgánico (manchas verde agua + oliva) en el FONDO de
              la página — capa fixed aparte, NO background-attachment (iOS lo
              ignora dentro de contenedores con scroll). Las tarjetas glass
              encima lo dejan respirar. */}
          <div className="fixed inset-0 pointer-events-none" style={{
            // 6 manchas repartidas por TODA la pantalla (no solo esquinas):
            // el glass de las tarjetas deja verlas a través.
            background: BG_STAINS,
          }} />
          {/* DIFUMINADO inferior: el contenido se diluye ANTES de pasar por
              detrás de la barra de opciones — la barra queda flotando encima
              del fade, no del contenido crudo. */}
          {!enPrueba() && <div className="fixed left-0 right-0 bottom-0 pointer-events-none" style={{
            zIndex: 5,
            height: 'calc(128px + env(safe-area-inset-bottom, 0px))',
            background: 'linear-gradient(0deg, #EDECE5 0%, #EDECE5 48%, rgba(237,236,229,0.72) 68%, rgba(237,236,229,0.32) 85%, rgba(237,236,229,0) 100%)',
          }} />}
          <div className="relative max-w-2xl mx-auto px-5">
            {/* PORTADA DE HOY — el color llega al BORDE de la pantalla.
                Antes la franja arrancaba debajo de la píldora de marca y por
                encima quedaba fondo liso, así que el color parecía una mancha
                alrededor del nombre en vez de una portada. Ahora sube por
                detrás de la píldora hasta el extremo superior (los márgenes
                negativos cancelan el padding del scroller) y es OPACA: sin
                velos ni difuminados encima que la laven.
                Sin foto a propósito: Hoy se abre muchas veces al día y una
                imagen empujaría los aros y las comidas fuera de pantalla. */}
            {/* Visual nueva: el saludo vive en el Dash; aquí solo el día. */}
            {v2 ? (
              <div>
                <CabeceraHoy tema="comida" sangria="20px" arriba={`${headerH + 10}px`}
                  activo={seccionV2 === 'comida' && !showRecetario}
                  voz={vozComida({ hoy: today, hora: new Date().getHours(), kcal: totals.kcal, meta: goals?.kcal || 0, comidas: entries.length, racha: streak })}
                  aro={{ ...aroComida(history, goals, today), alTocar: () => setExplicarAroComida(true) }} />
                {explicarAroComida && (() => {
                  const c = progresoComida(history, goals, today);
                  return <ExplicacionAro titulo="Tu semana de comida" grande={`${c.registrados} de 7`} que="días con comida registrada esta semana" alCerrar={() => setExplicarAroComida(false)}
                    partes={[
                      { nombre: 'Al día', valor: c.pendientes ? `${c.pendientes} sin registrar` : 'Sí',
                        detalle: c.pendientes ? `${c.pendientes} día${c.pendientes === 1 ? '' : 's'} que ya pasa${c.pendientes === 1 ? 'ron' : 'ron'} sin registrar nada. Hoy no cuenta hasta que termine.`.replace('pasaron', c.pendientes === 1 ? 'pasó' : 'pasaron') : 'Todos los días que ya pasaron tienen algo registrado.' },
                      ...(c.cerca != null ? [{ nombre: 'Cerca de tus metas', valor: `${Math.round(c.cerca * 100)}%`, detalle: 'Qué tan cerca quedaste de tus calorías y macros en los días registrados (un día sin registrar cuenta 0).' }] : []),
                    ]}
                    nota="El aro se llena con los días registrados. Registrar es lo que te deja ver tu promedio en el Dash." />;
                })()}
                {paymentDue && !paymentDue.bloqueo && <PaymentNotice v2 info={paymentDue} donde="comida" style={{ margin: '0 0 12px' }} />}
                <FilaCristal style={{ marginTop: '-4px' }}>
                  {/* Recordatorios y mensualidad viven en el Dash; aquí, solo la
                      campanita, escribirle al coach y las opciones. */}
                  <BotonCristal tono={TONO_ATAJOS.comida} icono={BellV2} color="#C95F17" rotulo="Avisos" badge={notasCoach.filter(r => !r.done_at).length + avisosSinLeer}
                    onClick={() => { haptic(8); setActiveModal('reminders'); }}>Recordatorios</BotonCristal>
                  {WHATSAPP_COACH && <BotonCristal tono={TONO_ATAJOS.comida} icono={enPrueba() ? WhatsappV2 : ChatV2} color="#25A35A" rotulo="Coach" href={`https://wa.me/${WHATSAPP_COACH}?text=${encodeURIComponent('Hola Mau!')}`}>Escribirle al coach</BotonCristal>}
                  <BotonCristal tono={TONO_ATAJOS.comida} icono={OpcionesV2} color={SECCION.comida.base}
                    onClick={() => { haptic(8); openActionsSheet(); }}>Opciones</BotonCristal>
                </FilaCristal>
              </div>
            ) : (
            <div style={{
              marginLeft: '-20px', marginRight: '-20px',
              marginTop: `calc(-${headerH + 10}px - 6px)`,
              paddingTop: `calc(${headerH + 10}px + 14px)`,
              paddingLeft: '20px', paddingRight: '20px', paddingBottom: '26px',
              // Recto en el centro y redondeado en las puntas. El arco
              // elíptico de lado a lado quedaba exagerado.
              borderRadius: '0 0 38px 38px',
              background: `radial-gradient(78% 62% at 88% 6%, #A9D8C6 0%, rgba(169,216,198,0) 72%),
                radial-gradient(72% 58% at 2% 30%, #F3C2A8 0%, rgba(243,194,168,0) 74%),
                radial-gradient(64% 52% at 46% 0%, #F7E3AE 0%, rgba(247,227,174,0) 74%),
                radial-gradient(96% 70% at 50% 104%, #F6F4ED 0%, rgba(246,244,237,0) 72%),
                linear-gradient(180deg, #E7E9DC 0%, #EDECE5 100%)`,
              boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)',
            }}>
              {/* Subtítulo normal: caja alta + tracking ancho es lenguaje de
                  etiqueta, no de fecha, y en pantalla se lee como plantilla. */}
              <div className="text-[12.5px] font-semibold" style={{ color: ACCENT_DARK, letterSpacing: '-0.01em' }}>
                {capFirst(formatDate(today))}
              </div>
              {/* Mismo tipo que el hero del centro de aprendizaje (.em-hero-name):
                  Bebas, cuerpo grande y line-height apretado. Las dos entradas
                  a la marca — "Hola X" aquí y el nombre allá — se leen igual. */}
              <div style={{
                color: TEXT, fontFamily: FONT_DISPLAY, fontWeight: 400,
                fontSize: '42px', letterSpacing: '0.015em', marginTop: '4px', lineHeight: 0.94,
              }}>
                Hola{name ? `, ${name.split(' ')[0]}` : ''}
              </div>
              <div style={{ width: 44, height: 2, borderRadius: 2, background: ACCENT, marginTop: 8, opacity: 0.75 }} />
              {streak >= 2 ? (
                <div className="text-[13.5px]" style={{ color: TEXT_MUTED, marginTop: '8px' }}>
                  {streak} días seguidos registrando. Sigamos.
                </div>
              ) : (
                <div className="text-[13.5px]" style={{ color: TEXT_MUTED, marginTop: '8px' }}>
                  {totals.kcal > 0 ? 'Ya registraste hoy. Un día a la vez.' : 'Registra tu primera comida cuando la tengas.'}
                </div>
              )}
            </div>
            )}

            {/* Aviso de pago también en Hoy (mismo componente que el chat):
                es la pantalla de aterrizaje, no puede pasar desapercibido. */}
            {paymentDue && !v2 && <PaymentNotice info={paymentDue} style={{ marginTop: '16px', position: 'relative', zIndex: 2 }} />}

            {/* Estado del día. Antes ocupaba muchísimo alto: un aro grande de
                86px con su bloque de texto al lado, y DEBAJO otra fila con los
                tres aros de macros. Ahora los cuatro aros van en una sola fila
                y el texto encima — misma información, casi la mitad de alto,
                y los cuatro se leen de una pasada en vez de en dos zonas. */}
            <div className="relative overflow-hidden" style={{
              // Separada de la portada: encajarla en la curva tapaba el
              // remate del hero y las dos piezas se peleaban.
              marginTop: '18px', position: 'relative', zIndex: 2,
              borderRadius: '28px', padding: '16px 14px 14px',
              background: 'rgba(255,255,255,0.93)',
              boxShadow: '0 1px 0 rgba(255,255,255,0.95) inset, 0 10px 30px rgba(96,102,72,0.11), 0 2px 6px rgba(96,102,72,0.06)',
            }}>
              {!goals ? (
                <div className="relative text-center py-3">
                  <div className="text-[14px] font-bold" style={{ color: TEXT }}>{v2 ? '' : '🎯 '}Tu coach está preparando tu meta</div>
                  <div className="text-[12px] mt-1" style={{ color: TEXT_MUTED }}>Mientras tanto, cuéntame en el chat qué comes y llevo tus totales.</div>
                </div>
              ) : v2 && !entries.length ? (
                // Sin nada registrado: una sola fila (el aro vacío grande y
                // tres macros en cero ocupaban media pantalla para decir «0»).
                <div data-kcal-vacio className="relative flex items-center justify-between gap-3 px-1" style={{ minHeight: 44 }}>
                  <div className="min-w-0">
                    <div className="num" style={{ color: TEXT, fontSize: '19px', fontWeight: 800, lineHeight: 1.1 }}>
                      <span>0</span><span style={{ color: TEXT_LIGHT, fontWeight: 700, fontSize: '14px' }}> / {Math.round(goals.kcal).toLocaleString('es')} kcal</span>
                    </div>
                  </div>
                  <RingGauge size={44} stroke={5} pct={0} color="#46965A" track="rgba(47,127,69,0.14)" shadow={null}>
                    <div className="num" style={{ color: TEXT, fontWeight: 500, fontSize: '12px' }}>0%</div>
                  </RingGauge>
                </div>
              ) : (
                <>
                  <div className="relative flex items-baseline justify-between gap-2 px-1">
                    <div className="min-w-0">
                      <div className="num" style={{ color: TEXT, fontSize: '19px', fontWeight: 800, lineHeight: 1.1 }}>
                        <span style={{ color: totals.kcal > goals.kcal * 1.05 ? DANGER_SOFT : TEXT }}>{Math.round(totals.kcal).toLocaleString('es')}</span>
                        <span style={{ color: TEXT_LIGHT, fontWeight: 700, fontSize: '14px' }}> / {Math.round(goals.kcal).toLocaleString('es')} kcal</span>
                      </div>
                    </div>
                    <div className="text-[12px] font-semibold flex-shrink-0" style={{ color: ACCENT_DARK }}>Tu día · en vivo</div>
                  </div>

                  {/* Frase de estado — celebra SOLO cumplimiento real: kcal en
                      ±5% de la meta Y proteína bien (90-115%). Pasarse no es
                      fiesta: el exceso se dice claro y en rojo. */}
                  {(() => {
                    const ratio = totals.kcal / (goals.kcal || 1);
                    const pOk = !goals.p || (totals.p >= goals.p * 0.9 && totals.p <= goals.p * 1.15);
                    if (ratio > 1.05) return (
                      <div className="text-[12px] font-semibold px-1" style={{ color: DANGER_SOFT, marginTop: '3px' }}>
                        Te excediste por {Math.round(totals.kcal - goals.kcal)} kcal
                      </div>
                    );
                    if (ratio >= 0.95 && pOk) return (
                      <div className="text-[12px] px-1" style={{ color: TEXT_MUTED, marginTop: '3px' }}>Meta del día completa{v2 ? '' : ' 🎉'}</div>
                    );
                    if (ratio >= 0.95) return (
                      <div className="text-[12px] px-1" style={{ color: TEXT_MUTED, marginTop: '3px' }}>Calorías al día — revisa tu proteína</div>
                    );
                    const faltan = Math.round(goals.kcal - totals.kcal);
                    const nota = ratio === 0 ? 'Arranca cuando comas'
                      : ratio < 0.3 ? 'Vas empezando el día'
                      : ratio < 0.6 ? 'Buen ritmo, sigue así'
                      : ratio < 0.85 ? 'Ya casi, te queda poco'
                      : 'A un paso de tu meta';
                    return (
                      <div className="text-[12px] px-1" style={{ color: TEXT_MUTED, marginTop: '3px' }}>
                        Te faltan {faltan} kcal · <span style={{ color: ACCENT_DARK, fontWeight: 600 }}>{nota}</span>
                      </div>
                    );
                  })()}

                  {/* Los CUATRO aros en una fila: calorías primero y algo más
                      grande (es la cifra que manda), luego los tres macros. */}
                  {/* Visual nueva: antes de la primera comida, solo el aro de
                      calorías; los macros aparecen cuando hay algo registrado
                      (tres aros vacíos no dicen nada). */}
                  <div className="relative flex items-start" style={{ marginTop: v2 ? 8 : 14 }} data-aros-hoy={v2 && !entries.length ? 'solo-kcal' : 'todos'}>
                    {[
                      { k: 'kcal', v: totals.kcal, g: goals.kcal, c: v2 ? '#46965A' : ACCENT, size: v2 ? 54 : 62, u: '', grad: true },
                      { k: 'Proteína', v: totals.p, g: goals.p, c: C_PROTEIN, size: v2 ? 46 : 54, u: 'g' },
                      { k: 'Carbos', v: totals.c, g: goals.c, c: C_CARBS, size: v2 ? 46 : 54, u: 'g' },
                      { k: 'Grasas', v: totals.g, g: goals.g, c: C_FAT, size: v2 ? 46 : 54, u: 'g' },
                    ].filter(mch => mch.grad || !v2 || entries.length > 0).map(mch => (
                      <div key={mch.k} className="flex-1 flex flex-col items-center gap-1.5">
                        <RingGauge size={mch.size} stroke={mch.grad ? 6 : 5}
                          pct={Math.min(100, Math.round((mch.v / (mch.g || 1)) * 100))}
                          color={mch.c}
                          gradId={mch.grad && !v2 ? 'ring-kcal' : null}
                          stops={mch.grad && !v2 ? [['0%', '#A8B56B'], ['55%', ACCENT], ['100%', ACCENT_DARK]] : null}
                          track={mch.grad ? 'rgba(47,127,69,0.14)' : 'rgba(31,31,31,0.07)'}
                          // Visual nueva: como los del Dash — planos, sin halo.
                          shadow={v2 ? null : mch.grad ? 'drop-shadow(0 4px 9px rgba(74,82,56,0.28))' : 'drop-shadow(0 3px 7px rgba(60,66,42,0.18))'}>
                          <div className="num" style={{ color: mch.g > 0 && mch.v > mch.g * 1.05 ? DANGER_SOFT : TEXT, fontWeight: 500, fontSize: mch.grad ? '13px' : '11.5px' }}>
                            {mch.grad ? `${Math.round((mch.v / (mch.g || 1)) * 100)}%` : fmt1(mch.v)}
                          </div>
                        </RingGauge>
                        <div className="text-center leading-tight">
                          <div className="text-[12px] font-bold" style={{ color: '#8B8878', letterSpacing: '0.08em' }}>{mch.k}</div>
                          <div className="num text-[12px]" style={{ color: TEXT_LIGHT, fontWeight: 600, marginTop: '1px' }}>
                            {mch.grad ? `${fmt0(mch.v)}/${fmt0(mch.g)}` : `de ${fmt0(mch.g)} ${mch.u}`}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {v2 && !entries.length && (
                    <div data-macros-luego className="text-[12px] text-center" style={{ color: TEXT_LIGHT, marginTop: '8px' }}>Proteína, carbos y grasas aparecen con tu primera comida.</div>
                  )}
                </>
              )}
            </div>

            {/* Herramientas. Con la visual nueva se van al Dash: Hoy queda
                solo con lo del día (lo acumulado y las comidas). */}
            {!v2 && (<>
            <div className="text-[13.5px] font-bold" style={{ color: TEXT, letterSpacing: '-0.01em', margin: '22px 0 10px' }}>
              Tus herramientas
            </div>
            <div className="flex gap-2.5">
              {[
                // "Mi semana" y "Calendario" eran dos botones que contaban lo
                // mismo con distinta forma. Ahora son una sola sección con
                // sus tres ventanas: Mes, Semana y Día. El hueco que quedó NO
                // se rellena: tres herramientas se leen mejor que cuatro.
                { label: 'Mis gráficas', icon: CalendarCheck, grad: `linear-gradient(135deg, #98A465, ${ACCENT_DARK})`, onClick: () => { haptic(8); if (!goals) { avisarMetaPendiente(); return; } setShowPerformanceModal(true); } },
                { label: 'Reto', icon: Mountain, grad: 'linear-gradient(135deg, #E09479, #C05E44)', onClick: () => { haptic(8); window.location.href = '/ranking'; } },
                { label: 'Recordat.', icon: Bell, ink: '#6B4E05', grad: 'linear-gradient(135deg, #FFD95C, #F0AE22)', badge: notasCoach.filter(r => !r.done_at).length, onClick: () => { haptic(8); setActiveModal('reminders'); } },
              ].map(tl => (
                <button key={tl.label} onClick={tl.onClick}
                  className="flex-1 rounded-[26px] py-3.5 px-1 text-center active:scale-95 transition relative"
                  style={{ background: 'rgba(255,255,255,0.92)', boxShadow: '0 1px 0 rgba(255,255,255,0.95) inset, 0 8px 22px rgba(96,102,72,0.10)' }}>
                  <div className="mx-auto rounded-[14px] grid place-items-center" style={{ width: '40px', height: '40px', background: tl.grad, marginBottom: '8px' }}>
                    <tl.icon size={18} strokeWidth={tl.ink ? 2.3 : 2} style={{ color: tl.ink || '#FFF' }} />
                  </div>
                  {tl.badge > 0 && (
                    <span className="absolute rounded-full text-[12px] font-bold grid place-items-center" style={{ top: '8px', right: '14px', background: DANGER, color: '#FFF', minWidth: '17px', height: '17px', padding: '0 4px' }}>{tl.badge}</span>
                  )}
                  <div className="text-[12px] font-bold" style={{ color: '#3A3A34' }}>{tl.label}</div>
                </button>
              ))}
            </div>
            </>)}

            {/* Comidas de hoy. Visual nueva: el día por comidas (Desayuno,
                Almuerzo, Cena, Snacks), cada una con su «+» que abre el chat
                con la comida ya puesta, y el atajo para dictar todo el día. */}
            {v2 ? (
              <DiaComidas entries={entries}
                alAgregar={(m) => {
                  haptic(8); setTab('chat');
                  setTimeout(() => { const api = inputApiRef.current; if (api) { api.setText(`${m.nombre}: `); api.focus && api.focus(); } }, 80);
                }}
                alDictar={() => { haptic(8); setTab('chat'); startVoice(); }}
                ayer={(() => { const d = new Date(); d.setDate(d.getDate() - 1); return historyDetail[getLocalDate(d)] || []; })()}
                alRepetir={(lista) => {
                  haptic(12);
                  const hora = new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
                  const nuevas = lista.map((e, i) => ({ ...e, id: Date.now() + i, time: hora, rawInput: 'repetido de ayer' }));
                  setEntries(e => [...e, ...nuevas]);
                  setMessages(m => [...m, ...nuevas.map(n => ({ role: 'assistant', content: 'logged', isLogged: true, entryId: n.id, quantityWarning: null, ts: Date.now() }))]);
                }}
                debajo={<InvitaReceta entries={entries} goals={goals} consumed={totals}
                  alAbrir={(id, slot) => abrirRecetarioEn({ id, slot })} />} />
            ) : (<>
            <div className="text-[13.5px] font-bold" style={{ color: TEXT, letterSpacing: '-0.01em', margin: '22px 0 10px' }}>
              Hoy
            </div>
            {entries.length === 0 ? (
              <div className="rounded-[28px] p-5 text-center" style={{ background: 'rgba(255,255,255,0.92)', boxShadow: '0 1px 0 rgba(255,255,255,0.95) inset, 0 8px 22px rgba(96,102,72,0.10)' }}>
                {lote25() && <div style={{ display: 'grid' }}><BlobIcono Icono={ForkKnifeVacio} tono="comida" /></div>}
                <div className="text-[14px] font-semibold" style={{ color: TEXT }}>Aún no registras nada hoy</div>
                <div className="text-[12px] mt-1 mb-3" style={{ color: TEXT_MUTED }}>Dicta o escribe tu primera comida en el chat y la calculo al instante.</div>
                <button onClick={() => { haptic(8); setTab('chat'); }}
                  className="px-5 py-2.5 rounded-full text-[13px] font-bold active:scale-95 transition"
                  style={{ background: TEXT, color: '#FFF' }}>
                  Ir al chat
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {entries.map(e => (
                  <div key={e.id} className="rounded-[28px] px-4 py-3.5" style={{ background: 'rgba(255,255,255,0.93)', boxShadow: '0 1px 0 rgba(255,255,255,0.95) inset, 0 10px 30px rgba(96,102,72,0.11), 0 2px 6px rgba(96,102,72,0.06)' }}>
                    <div className="flex items-baseline justify-between">
                      <span className="text-[12.5px] font-extrabold" style={{ color: ACCENT_DARK, letterSpacing: '0.06em' }}>{e.meal || 'comida'}{e.time ? <span style={{ color: TEXT_LIGHT, fontWeight: 600, marginLeft: '6px', textTransform: 'none', letterSpacing: 0 }}>{e.time}</span> : null}</span>
                      <span className="num text-[14px] font-extrabold" style={{ color: TEXT }}>{Math.round(e.kcal)} <span className="text-[12px] font-semibold" style={{ color: TEXT_LIGHT }}>kcal</span></span>
                    </div>
                    <div className="mt-2 space-y-1">
                      {(e.items || []).map((it, i) => (
                        <div key={i} className="flex justify-between gap-3 text-[12.5px]">
                          <span style={{ color: '#3A3A34' }}>{it.name}{it.amount ? <span style={{ color: TEXT_LIGHT }}> · {it.amount}</span> : null}</span>
                          <span className="num flex-shrink-0" style={{ color: TEXT_LIGHT }}>{Math.round(it.kcal || 0)} kcal</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-3 mt-2.5 pt-2.5 text-[12px] font-bold num" style={{ borderTop: '1px solid rgba(47,127,69,0.14)' }}>
                      <span style={{ color: C_PROTEIN_TEXTO }}>P {fmt1(e.p)} g</span>
                      <span style={{ color: C_CARBS_TEXTO }}>C {fmt1(e.c)} g</span>
                      <span style={{ color: C_FAT_TEXTO }}>G {fmt1(e.g)} g</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            </>)}

            {/* Firma — réplica exacta de .em-signature del Centro de Aprendizaje.
                Sin el botón "Cerrar sesión" que lleva allá: en la app del cliente
                no hay sesión que cerrar, y un botón que no hace nada es peor que
                no tenerlo. */}
        {/* Visual nueva: la firma va solo en el Dash y en «Acerca del programa». */}
        <div data-firma-vieja style={{ margin: '10px 0 0', padding: '14px 2px 6px', textAlign: 'left', display: v2Activa() ? 'none' : undefined }}>
              <div style={{ width: 28, height: 1, background: BORDER, margin: '14px 0 10px' }} />
              <div style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '-.01em', color: TEXT_MUTED }}>Mauro Morón</div>
              <div style={{ fontSize: '12px', fontWeight: 400, letterSpacing: '.01em', color: TEXT_LIGHT, margin: '2px 0 0' }}>ISSA Certified Fitness &amp; Nutrition Coach</div>
              <div style={{ fontSize: '12px', color: TEXT_LIGHT, opacity: 0.75, margin: '12px 0 0' }}>© 2026 · Acceso personal e intransferible</div>
        </div>
          </div>
        </div>
      )}

      {/* ══════════ CENTRO DE APRENDIZAJE (overlay interno) ══════════
          Iframe a pantalla casi completa: sin barra de URL del navegador,
          se siente una sección más de la app. Vive bajo la barra de
          navegación (z-37 < 45): cambiar de pestaña lo cierra. El alto deja
          libre la franja de la barra para que el final del contenido del
          centro nunca quede tapado. */}
      {/* Iframe invisible de la consulta silenciosa (ver arriba). No se ve,
          no se toca y se desmonta solo. */}
      {learningPing && !showLearning && (
        <iframe title="" aria-hidden="true" tabIndex={-1} src={learningPing}
          style={{ position: 'fixed', width: 1, height: 1, left: -9999, top: -9999, border: 0, opacity: 0, pointerEvents: 'none' }} />
      )}

      {/* MÓDULO DE ENTRENAMIENTO — mismo tratamiento que el centro de
          recursos: overlay con iframe, no window.open, para que no aparezca
          la barra de URL del navegador y se sienta una sección más. */}
      {(showTraining || (v2 && capasVistas.entrena)) && (
        <div ref={capaEntrenaRef} data-view="entrena" data-capa-v2 {...capaProps(showTraining)} className="fixed inset-0 overflow-y-auto" style={{ zIndex: showTraining ? 37 : 36, background: BG }}>
          <div className="fixed inset-0 pointer-events-none" style={{ background: v2 ? BG_STAINS_ENTRENO : BG_STAINS }} />
          {/* Con la barra de cristal nueva lo de atrás tiene que verse: sin
              el difuminado de abajo. */}
          {!v2 && <div className="fixed left-0 right-0 bottom-0 pointer-events-none" style={{
            zIndex: 2,
            height: 'calc(96px + env(safe-area-inset-bottom, 0px))',
            background: 'linear-gradient(0deg, rgba(237,236,229,0.96) 0%, rgba(237,236,229,0.72) 42%, rgba(237,236,229,0.3) 72%, rgba(237,236,229,0) 100%)',
          }} />}
          <CapaActiva.Provider value={showTraining}>
          <Suspense fallback={null}>
            <Entrenamiento name={name} seccionV2={v2 ? entrenoSub : null} alSeccionV2={setEntrenoSub} compacta={compacta}
              avisoPago={v2 && paymentDue && !paymentDue.bloqueo ? <PaymentNotice v2 info={paymentDue} donde="entreno" style={{ marginBottom: '12px' }} /> : null}
              recordatorios={v2 ? { pendientes: notasCoach.filter(r => !r.done_at).length + avisosSinLeer, abrir: () => { haptic(8); setActiveModal('reminders'); } } : null} />
          </Suspense>
          </CapaActiva.Provider>
        </div>
      )}

      {/* DASH (visual nueva): cómo vas en todo, en una pantalla. */}
      {(showDash || (v2 && capasVistas.dash)) && (
        <div data-view="dash" data-capa-v2 {...capaProps(showDash)} className="fixed inset-0 overflow-y-auto" style={{ zIndex: showDash ? 37 : 36, background: BG }}>
          <div className="fixed inset-0 pointer-events-none" style={{ background: v2 ? BG_STAINS_DASH : BG_STAINS }} />
          <CapaActiva.Provider value={showDash}>
          <Suspense fallback={null}>
            <Dash name={name} history={history} detalle={historyDetail} goals={goals} goalsHistory={goalsHistory} kcalHoy={totals?.kcal || 0} reinicio={dashReinicio} abrir={dashPedido}
              avisoPago={paymentDue && !paymentDue.bloqueo ? <PaymentNotice v2={v2} info={paymentDue} donde="dash" style={{ marginTop: '16px' }} /> : null}
              alIr={(sec, op) => irSubV2(sec, op)} entrenoOn={trainingOn}
              racha={streak} pendientes={notasCoach.filter(r => !r.done_at).length}
              acciones={{
                // Los atajos que antes vivían en «Tus herramientas» de Hoy.
                recordatorios: () => { haptic(8); setActiveModal('reminders'); },
                // La línea de recordatorios del Dash: los del coach y abrir
                // una cápsula o un video concretos.
                recordatoriosCoach: notasCoach,
                marcarRecordatorio: (id) => toggleCoachReminder(id),
                abrirAprendizaje: (destino) => openLearning(destino),
                // Configuración y Comunidad (visual nueva)
                recorrido: () => { haptic(8); setRecorrido(true); },
                programa: () => irSubV2('aprende', 'programa'),
                activarPush: () => activarPush(),
                firmaComunidad: (f) => setFirmas(x => (x.dash === f ? x : { ...x, dash: f })),
                // Cerrar sesión: la información queda en el teléfono y en la
                // nube; solo pide la contraseña para volver a entrar.
                cerrarSesion: sesionV2 ? () => { haptic(8); guardarSesion(''); setSesionV2(''); try { sessionStorage.removeItem('mt:cuentaSaltada'); } catch (e) {} setCuentaSaltada(false); } : null,
                calendarioComida: () => irSubV2('comida', 'calendario'),
                // Vista de la app (completa / compacta): por ahora solo quien
                // está en la prueba (vistaApp.js) ve el cambio en Configuración.
                vista: puedeCompacta(name) ? { compacta, modo: modoVista, cambiar: (m) => guardarVista(m) } : null,
                // Sin la cuenta, el recorrido ni la mudanza encima: entonces
                // puede salir la bienvenida a la Comunidad.
                ventanaLibre: !(name && !cuentaSaltada && (!sesionV2 || cuentaAbierta)) && !recorrido && !mudanza && !primeraVez && !repaso,
              }} />
          </Suspense>
          </CapaActiva.Provider>
        </div>
      )}

      {(showLearning || (v2 && capasVistas.aprende)) && (
        <div data-capa-v2 data-aprende {...capaProps(showLearning)} className="fixed inset-0" style={{ zIndex: showLearning ? 37 : 36, background: fondoBlanco() ? '#FCFCFD' : BG }}>
          <CapaActiva.Provider value={showLearning}>
          <div className="fixed inset-0 pointer-events-none" style={{ background: BG_STAINS }} />
          {/* El difuminado SUPERIOR ya no se dibuja aquí: se pintaba encima
              del iframe y por tanto también sobre el botón de "volver" del
              centro, que quedaba lavado. Ahora lo dibuja la propia página
              del centro (.em-top-fade), que sí puede dejar ese botón por
              encima. El de abajo sí se queda: ahí no hay nada que tapar. */
          }
          {/* Y el mismo difuminado abajo: el final del centro se apaga por
              detrás de la barra en vez de cortarse contra ella. */}
          {!enPrueba() && <div className="fixed left-0 right-0 bottom-0 pointer-events-none" style={{
            zIndex: 2,
            height: 'calc(96px + env(safe-area-inset-bottom, 0px))',
            background: 'linear-gradient(0deg, rgba(237,236,229,0.96) 0%, rgba(237,236,229,0.72) 42%, rgba(237,236,229,0.3) 72%, rgba(237,236,229,0) 100%)',
          }} />}
          {learningSrc && (
          <iframe
            ref={learningFrameRef}
            key={learningKey}
            title="Centro de aprendizaje"
            src={learningSrc}
            data-centro
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            // Visual nueva: el aro «Material visto» de la cabecera de Lecturas
            // muestra el mismo % que el Dash; se lo mandamos al centro.
            onLoad={v2 ? (ev) => {
              const w = ev.currentTarget.contentWindow;
              if (prueba && w) {
                // La franja curva del centro, del mismo alto que la de las otras secciones.
                const sonda = document.createElement('div');
                sonda.style.cssText = `position:fixed;visibility:hidden;height:calc(env(safe-area-inset-top, 0px) + ${fondoBlanco() ? 36 : 34}px)`;
                document.body.appendChild(sonda);
                const banda = sonda.offsetHeight; sonda.remove();
                try { w.postMessage({ tipo: 'em-vista', prueba: true, banda, lote25: lote25() }, '*'); } catch (e) { /* sin centro */ }
              }
              // Con sus partes: el centro explica el aro al tocarlo, como los demás.
              try { if (w) w.postMessage({ tipo: 'em-avisos', n: avisosAprende }, '*'); } catch (e) { /* sin centro */ }
              leerAprendizajeConCache(name).then(a => { if (a && w) { try { w.postMessage({ tipo: 'em-aprende', pct: a.pct, vistas: a.vistas, total: a.total, bloques: (a.bloques || []).map(b => ({ titulo: b.titulo, vistas: b.vistas, total: b.total, cuenta: b.cuenta !== false })) }, '*'); } catch (e) { /* sin centro */ } } }).catch(() => {});
            } : undefined}
            style={{
              position: 'absolute', top: 0, left: 0, width: '100%',
              // Lote 28 (fondo blanco, solo Mauro): a toda la altura, para que
              // lo de abajo pase por detrás de la barra y se desvanezca ahí
              // (antes el iframe terminaba 64 px arriba y se veía la capa crema).
              height: fondoBlanco() ? '100%' : 'calc(100% - 64px - env(safe-area-inset-bottom, 0px))',
              border: 0, background: 'transparent',
              // Con «Hoy» abierto el centro sigue cargado por detrás.
              visibility: v2 && (aprendeSub === 'hoy' || aprendeSub === 'programa') ? 'hidden' : 'visible',
            }}
          />
          )}
          {v2 && aprendeSub === 'hoy' && (
            <div data-view="aprende" className="absolute inset-0 overflow-y-auto" style={{ zIndex: 1, background: BG }}>
              <Suspense fallback={null}>
                <AprendeHoy nombre={name} alAbrir={(destino) => openLearning(destino)}
                  arriba="calc(62px + env(safe-area-inset-top, 0px))" />
              </Suspense>
            </div>
          )}
          {v2 && aprendeSub === 'programa' && (
            <div data-view="aprende" className="absolute inset-0 overflow-y-auto" style={{ zIndex: 1, background: BG }}>
              <Suspense fallback={null}>
                <AcercaPrograma nombre={name} parte={programaParte} alRecorrido={() => { haptic(8); setRecorrido(true); }}
                  arriba="calc(62px + env(safe-area-inset-top, 0px))" />
              </Suspense>
            </div>
          )}
          </CapaActiva.Provider>
        </div>
      )}

      {/* ══════════ BARRA DE NAVEGACIÓN (rediseño v3) ══════════
          Siempre montada (como el sheet): el display lo gobierna React según
          actionsExpanded y la visibility la gobierna el handler del
          visualViewport (teclado). Así closeActionsSheet puede re-mostrarla
          por DOM directo SIN esperar el re-render de 1-2s del árbol gigante. */}
      {!v2 && (
      <div ref={navBarRef} className="fixed left-0 right-0 bottom-0 z-[45] px-4" style={{
        paddingBottom: 'calc(10px + env(safe-area-inset-bottom, 0px))',
        pointerEvents: 'none',
        display: actionsExpanded ? 'none' : 'block'
      }}>
          {/* Barra OVALADA (rounded-full) y un poco más alta que la v1.
              Aprendizaje NO va dentro: es otro producto (el centro de
              recursos, en su propio dominio). Vive en un círculo pegado al
              costado — juntos, pero no revueltos. */}
          <div className="max-w-md mx-auto flex items-center gap-2">
          <div className="flex-1 flex rounded-full px-3 py-2.5" style={{
            pointerEvents: 'auto',
            background: 'rgba(255,255,255,0.86)',
            backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
            boxShadow: '0 1px 0 rgba(255,255,255,0.95) inset, 0 12px 34px rgba(60,66,42,0.16), 0 2px 8px rgba(60,66,42,0.08)',
          }}>
            {[
              // El Recetario vive DEBAJO de esta barra (z-38 < z-45): navegar
              // a Hoy/Chat lo cierra — sin botón "atrás" en su header.
              // Re-tap en la pestaña ya activa: Hoy sube al inicio, Chat baja
              // al mensaje más reciente y Recetario sube al inicio. (El
              // re-tap de Aprendizaje recarga el centro; su botón está
              // fuera de esta barra.)
              { key: 'hoy', label: 'Hoy', icon: Home, active: tab === 'hoy' && !showRecetario && !showLearning && !showTraining, onClick: () => { haptic(6); if (tab === 'hoy' && !showRecetario && !showLearning && !showTraining) { hoyScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); return; } setShowRecetario(false); setShowLearning(false); setShowTraining(false); setTab('hoy'); } },
              { key: 'chat', label: 'Chat', icon: MessageCircle, active: tab === 'chat' && !showRecetario && !showLearning && !showTraining, onClick: () => { haptic(6); if (tab === 'chat' && !showRecetario && !showLearning && !showTraining) { const sc = chatScrollRef.current; if (sc) sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' }); return; } setShowRecetario(false); setShowLearning(false); setShowTraining(false); setTab('chat'); } },
              { key: 'recetario', label: trainingOn ? 'Recetas' : 'Recetario', icon: BookOpen, active: showRecetario, onClick: () => { haptic(8); if (!goals) { avisarMetaPendiente(); return; } if (showRecetario) { setRecetarioScrollSig(x => x + 1); return; } setShowLearning(false); setShowTraining(false); setRecetarioAbrir(null); setShowRecetario(true); } },
              // "Entrena" solo existe para quien está en la prueba: sin link
              // del servidor, este item no se pinta y la barra queda igual
              // que siempre para el resto.
              ...(trainingOn ? [{ key: 'entrena', label: 'Entrena', icon: Dumbbell, active: showTraining, onClick: () => { if (showTraining) return; openTraining(); } }] : []),
              // openActionsSheet (DOM directo) y NO setActionsExpanded: el
              // sheet aparece en el mismo frame del tap; con solo estado, el
              // re-render del árbol gigante tardaba 1-2s en móvil y el botón
              // se sentía congelado.
              { key: 'herr', label: 'Herram.', icon: LayoutGrid, onClick: () => { haptic(8); openActionsSheet(); } },
            ].map(n => (
              <button key={n.key} onClick={n.onClick}
                className="flex-1 flex flex-col items-center gap-1 py-1 active:scale-95 transition"
                style={{ color: n.active ? ACCENT_DARK : '#9A988C', WebkitTapHighlightColor: 'transparent' }}>
                <n.icon size={22} strokeWidth={n.active ? 2.4 : 2} />
                <span className="font-bold" style={{
                  fontSize: trainingOn ? '9.5px' : '10.5px',
                  letterSpacing: trainingOn ? '-0.01em' : '0.01em',
                  whiteSpace: 'nowrap',
                }}>{n.label}</span>
              </button>
            ))}
          </div>

          {/* APRENDIZAJE — pastilla aparte, al ladito de la barra. Mismo
              icono + etiqueta + tamaños que un item de la barra, para que
              se lea igual de bien; lo único que cambia es que va suelto,
              porque es otro producto. */}
          {learningUrl && (
            <button
              onClick={() => { if (showLearning) { haptic(6); setLearningKey(k => k + 1); return; } setShowTraining(false); openLearning(); }}
              title="Aprendizaje"
              className="flex-none flex flex-col items-center justify-center gap-1 rounded-full active:scale-95 transition"
              style={{
                pointerEvents: 'auto',
                width: '68px',
                paddingTop: '10px', paddingBottom: '10px',
                background: showLearning ? ACCENT_DARK : 'rgba(255,255,255,0.86)',
                color: showLearning ? '#FFF' : '#9A988C',
                backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
                boxShadow: '0 1px 0 rgba(255,255,255,0.95) inset, 0 12px 34px rgba(60,66,42,0.16), 0 2px 8px rgba(60,66,42,0.08)',
                WebkitTapHighlightColor: 'transparent',
              }}>
              <span style={{ position: 'relative', display: 'block', lineHeight: 0 }}>
                <GraduationCap size={22} strokeWidth={showLearning ? 2.4 : 2} />
                {/* Punto de novedad: SIN número. Aquí solo dice "hay algo
                    nuevo"; el número de cuánto falta y de qué sección está
                    adentro, en cada tarjeta del centro. Se esconde mientras
                    el centro está abierto: ahí ya lo está viendo. */}
                {learningPend > 0 && !showLearning && (
                  <span aria-hidden="true" style={{
                    position: 'absolute', top: '-3px', right: '-4px',
                    width: '9px', height: '9px', borderRadius: '999px',
                    background: DANGER, boxShadow: '0 0 0 2px rgba(255,255,255,0.92)',
                  }} />
                )}
              </span>
              <span className="text-[12px] font-bold" style={{ letterSpacing: '0.01em' }}>Aprende</span>
              {learningPend > 0 && !showLearning && (
                <span className="sr-only">{learningPend} sin leer</span>
              )}
            </button>
          )}
          </div>
      </div>
      )}
      {v2 && compacta && (<>
        <BarraCompacta barRef={navBarRef} oculta={actionsExpanded} entrenoOn={trainingOn}
          activa={seccionV2 === 'entreno' && entrenoSub !== 'galeria' ? 'entreno' : (showRecetario || (seccionV2 === 'comida' && subV2 === 'chat')) ? 'comida' : 'mas'}
          comidaSub={showRecetario ? 'recetas' : 'chat'}
          alChat={() => irSubV2('comida', 'chat')}
          alRecetas={() => irSubV2('comida', 'recetas')}
          alEntreno={() => irSubV2('entreno', seccionV2 === 'entreno' && entrenoSub === 'mes' ? 'mes' : 'hoy')}
          alComida={() => irSubV2('comida', 'chat')}
          alMas={() => { haptic(6); setMasAbierto(true); }} puntoMas={comunidad.nuevas > 0} />
        <HojaMas abierta={masAbierto} alCerrar={() => setMasAbierto(false)}
          alVerCompleta={() => guardarVista('completa')}
          grupos={gruposMas({
            entrenoOn: trainingOn, aprendeOn: !!learningUrl,
            whatsapp: WHATSAPP_COACH ? `https://wa.me/${WHATSAPP_COACH}?text=${encodeURIComponent('Hola Mau!')}` : null,
            ir: irMasCompacta, comunidadNuevas: comunidad.nuevas,
          })} />
      </>)}
      <ReporteUso seccion={seccionV2 === 'comida' ? (subV2 === 'recetas' ? 'recetas' : subV2 === 'chat' ? 'chat' : 'comida') : seccionV2} />
      {v2 && !compacta && (
        <BarraV2
          barRef={navBarRef}
          oculta={actionsExpanded}
          secciones={seccionesV2}
          seccion={seccionV2}
          sub={subV2}
          alSeccion={irSeccionV2}
          alSub={irSubV2}
          punto={{
            aprende: learningPend > 0 && !showLearning,
            // Recordatorios del coach sin ver: salen en el Hoy de las dos.
            entreno: seccionV2 !== 'entreno' && (remSinVer || hayNovedad('entreno', firmas.entreno)),
            comida: seccionV2 !== 'comida' && (remSinVer || hayNovedad('comida', firmaComida)),
            // Lo nuevo de la Comunidad sin ver (de la última semana) también.
            dash: seccionV2 !== 'dash' && (hayNovedad('dash', firmas.dash) || comunidad.reciente),
          }}
        />
      )}

      {/* Sheet de Herramientas + píldora de recordatorios — viven en la
          RAÍZ, no dentro del scroller del chat: su zIndex:1 creaba un
          stacking context que atrapaba el z-50 del sheet DEBAJO de la vista
          Hoy (z-35) y del Recetario — abrir Herramientas fuera del chat
          dejaba la app "congelada" (sheet invisible + barras ocultas). */}
      {/* El FAB negro "Herramientas" se eliminó: duplicaba el botón
          "Herram." de la barra de navegación inferior, y su apertura por
          pointerdown disparaba el ghost-click de iOS sobre el backdrop del
          sheet recién abierto — el menú se cerraba solo y el botón parecía
          congelado. */}

      {/* Píldora de RECORDATORIOS pendientes del coach — flota arriba de
          la zona de barras SOLO cuando hay algo pendiente, para que
          no pase desapercibido (dentro del sheet quedaba escondido). Sin
          pendientes desaparece y no estorba. */}
      {/* Solo en el chat: en Hoy ya existe el icono de Recordatorios entre
          las herramientas — la píldora ahí redundaba. */}
      {/* Visual nueva: los recordatorios viven en el Dash y en los «Hoy», no en el chat. */}
      {!v2 && tab === 'chat' && !showRecetario && !showLearning && !showTraining && !showDash && notasCoach.some(r => !r.done_at) && (
        <button
          onPointerDown={(e) => { e.preventDefault(); haptic(8); setActiveModal('reminders'); }}
          onClick={(e) => e.preventDefault()}
          className="fixed z-40 rounded-full active:scale-90 items-center justify-center fade-up"
          style={{
            display: actionsExpanded ? 'none' : 'flex',
            // Discreto: solo el círculo con la campanita (sin texto, que
            // gritaba) y un pelín más abajo que antes.
            bottom: 'calc(176px + env(safe-area-inset-bottom, 0px))',
            right: '20px',
            width: '46px', height: '46px',
            background: 'linear-gradient(135deg, #FFD95C 0%, #F0AE22 100%)',
            border: '1px solid rgba(255,255,255,0.45)',
            boxShadow: '0 1px 0 rgba(255,255,255,0.35) inset, 0 8px 22px rgba(180,140,20,0.42), 0 2px 6px rgba(0,0,0,0.12)',
            touchAction: 'manipulation',
            WebkitTapHighlightColor: 'transparent'
          }}
          title="Recordatorios de tu coach pendientes">
          <Bell size={18} strokeWidth={2.4} style={{ color: '#6B4E05' }} />
          <span className="absolute rounded-full text-[12px] font-bold flex items-center justify-center"
            style={{ top: '-4px', right: '-4px', background: '#C75A4A', color: '#FFF', minWidth: '18px', height: '18px', padding: '0 4px', boxShadow: '0 2px 6px rgba(31,31,31,0.10), 0 12px 30px rgba(31,31,31,0.18)' }}>
            {notasCoach.filter(r => !r.done_at).length}
          </span>
        </button>
      )}

      {/* Bottom sheet — actions (always mounted to keep close instant on mobile) */}
      {(() => {
        const anyModalOpen = showWellbeingModal || showIngredientsModal || showPlannerModal || showPerformanceModal || showCapabilitiesModal || activeModal || editingEntry !== null || pendingFavoriteEntry;
        const visible = actionsExpanded && !anyModalOpen;
        return (
        <div
          ref={actionsSheetRef}
          className="fixed inset-0 z-50 flex items-end justify-center"
          style={{
            // Blur sutil del fondo (6px): profundidad premium. Es seguro —
            // el congelamiento histórico venía del re-render del árbol, no
            // del blur (la barra de navegación y la píldora ya lo usan); y
            // como el sheet vive con display:none, el blur solo se computa
            // mientras está abierto. En WebViews viejos degrada a solo dim.
            background: v2 ? 'rgba(31,31,31,0.38)' : 'rgba(20,22,16,0.38)',
            backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
            display: visible ? 'flex' : 'none',
            contain: 'strict'
          }}
          onClick={() => { haptic(6); closeActionsSheet(); }}>
          <div
            className={`w-full max-w-md rounded-t-3xl px-4 pt-2 ${visible ? 'sheet-up' : ''}`}
            style={v2 ? {
              // Visual nueva: fondo cálido liso de la marca, sin manchas.
              background: lote25() ? '#FFFFFF' : '#F6F4EE', borderRadius: '28px 28px 0 0',
              boxShadow: '0 -8px 40px rgba(0,0,0,0.16)',
              paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
              maxHeight: '82vh', overflowY: 'auto',
            } : {
              // EL DEGRADADO VIVE AQUÍ: en la tarjeta de fondo de la hoja,
              // detrás de los botones (que se quedan blancos). Son las
              // mismas manchas de color de la app — oliva arriba-izquierda,
              // terracota arriba-derecha, miel al medio y azul abajo —
              // sobre el crema. Estáticas (no animan) y solo se pintan
              // mientras la hoja está abierta.
              background: `radial-gradient(130% 68% at 4% -4%, rgba(154,175,104,0.72), transparent 62%),
                radial-gradient(120% 62% at 100% -2%, rgba(224,148,121,0.55), transparent 60%),
                radial-gradient(105% 55% at 62% 34%, rgba(246,218,156,0.42), transparent 66%),
                radial-gradient(130% 66% at 30% 108%, rgba(116,174,203,0.45), transparent 64%),
                radial-gradient(110% 58% at 96% 92%, rgba(169,184,123,0.34), transparent 66%),
                ${BG}`,
              boxShadow: '0 -8px 40px rgba(0,0,0,0.18)',
              paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
              maxHeight: '78vh',
              overflowY: 'auto'
            }}
            onClick={(e) => e.stopPropagation()}>
            {lote25() ? <div style={{ margin: '-8px -16px 12px' }}><CabezaMarcaCompacta tono="comida" etiqueta="Opciones de alimentación" nombre="¿Qué quieres hacer?" alCerrar={() => { swallowGhostClick(); closeActionsSheet(); }} /></div> : (<>
            {/* Grabber */}
            <div className="flex justify-center mb-2">
              <div className="h-1 w-10 rounded-full" style={{ background: BORDER }} />
            </div>
            <div className="flex items-center justify-between mb-3 px-1">
              {v2 ? (
                <div>
                  <div style={{ fontSize: 13, fontWeight: 650, color: SECCION.comida.ink }}>Opciones de alimentación</div>
                  <div style={{ fontSize: 21, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em' }}>¿Qué quieres hacer?</div>
                </div>
              ) : (
              <div>
                <div className="text-[12px] font-semibold" style={{ color: ACCENT }}>Acciones</div>
                <div className="text-[15px] font-bold" style={{ color: TEXT, letterSpacing: '-0.01em' }}>¿Qué quieres hacer?</div>
              </div>
              )}
              {/* Cierre: X usando onPointerDown (touchstart inmediato) + feedback visual
                  visible al press (scale-90 + halo gris). El cierre real está optimizado
                  con DOM-mutation directo en closeActionsSheet. */}
              <button
                onPointerDown={(e) => { e.preventDefault(); swallowGhostClick(); closeActionsSheet(); }}
                onClick={(e) => e.preventDefault()}
                aria-label="Cerrar"
                className="p-2 rounded-full active:scale-90 active-x"
                style={{
                  background: v2 ? '#FFFFFF' : SURFACE_2,
                  touchAction: 'manipulation',
                  WebkitTapHighlightColor: 'transparent'
                }}>
                <X size={16} style={{ color: TEXT_MUTED }} />
              </button>
            </div>
            </>)}
            {/* Las acciones, una sola lista para las dos visuales. */}
            {(() => {
              const pend = notasCoach.filter(r => !r.done_at).length;
              const grupos = [
                { titulo: 'Día a día', items: [
                  { L: ChefHat, P: ChefHatV2, label: 'Arma mi día', grad: `linear-gradient(135deg, #98A465, ${ACCENT_DARK})`,
                    onClick: () => { haptic(8); plannerPrefsRef.current = { text: '', extra: [] }; setShowPlannerModal(true); generatePlan(); } },
                  { L: Repeat, P: RepeatV2, label: 'Repetir comida de ayer', grad: 'linear-gradient(135deg, #7C8CA3, #4E5D74)',
                    onClick: () => { haptic(8); goToChat(); repeatYesterday(); closeActionsSheet(); } },
                  { L: Star, P: StarV2, label: 'Menús favoritos', grad: 'linear-gradient(135deg, #D4B581, #9C7C3C)',
                    onClick: () => { haptic(8); setActiveModal('favorites'); } },
                  { L: ShoppingBasket, P: BasketV2, label: 'Mis ingredientes', grad: 'linear-gradient(135deg, #E09479, #C05E44)',
                    onClick: () => { haptic(8); setShowIngredientsModal(true); } },
                  { L: BookOpen, P: BookOpenV2, label: 'Ideas de recetas', grad: 'linear-gradient(135deg, #A9B87B, #6E7B45)',
                    onClick: pedirIdeasRecetas },
                  { L: Pin, P: PushPinV2, label: 'Guardar día como favorito', grad: 'linear-gradient(135deg, #74AECB, #3F81A6)',
                    onClick: () => { haptic(8); closeActionsSheet(); requestAnimationFrame(() => requestAnimationFrame(() => saveDayAsFavorite())); } },
                ] },
                { titulo: 'Tu progreso', soloClasica: true, items: [
                  { L: BarChart3, P: ChartBarV2, label: 'Mis gráficas', grad: `linear-gradient(135deg, #98A465, ${ACCENT_DARK})`,
                    onClick: () => { haptic(8); setPerfVentana('semana'); setShowPerformanceModal(true); } },
                  { L: FileText, P: FileTextV2, label: 'Resumen del día', grad: 'linear-gradient(135deg, #7C8CA3, #4E5D74)',
                    onClick: () => { haptic(8); goToChat(); closeActionsSheet(); handleSend('ver resumen diario'); } },
                  { L: Calendar, P: CalendarV2, label: 'Mi mes', grad: 'linear-gradient(135deg, #74AECB, #3F81A6)',
                    onClick: () => { haptic(8); setPerfVentana('mes'); setShowPerformanceModal(true); } },
                  { L: Scale, P: ScalesV2, label: 'Ayuda con proporciones', grad: 'linear-gradient(135deg, #E09479, #C05E44)',
                    onClick: () => { haptic(8); goToChat(); closeActionsSheet(); inputApiRef.current?.setText('Ayúdame con proporciones, tengo: '); } },
                ] },
                { titulo: 'Ajustes', items: [
                  { L: Bell, P: BellV2, soloClasica: true, label: pend > 0 ? `Mis recordatorios (${pend})` : 'Mis recordatorios', grad: 'linear-gradient(135deg, #C4A353, #8A6D16)',
                    onClick: () => { haptic(8); setActiveModal('reminders'); } },
                  { L: RotateCcw, P: ReiniciarV2, label: 'Reiniciar día', grad: 'linear-gradient(135deg, #9A9A8F, #62625A)',
                    onClick: () => { haptic(8); setActiveModal('reset'); } },
                ] },
              ];
              // Visual nueva: tarjetas blancas con el ícono de LÍNEA en un
              // círculo verde de la sección, como el resto de la marca.
              // Visual nueva: fuera lo que ya vive en otro lado — las gráficas y
              // el mes están en el Dash y en «Calendario»; el resumen del día,
              // en Hoy; los recordatorios, en su píldora. «Ayuda con
              // proporciones» se queda, en el día a día.
              const gruposV2 = [
                { titulo: 'Día a día', items: [...grupos[0].items, grupos[1].items.find(it => it.label === 'Ayuda con proporciones')] },
                { titulo: 'Ajustes', items: grupos[2].items.filter(it => !it.soloClasica) },
              ];
              if (v2) return (
                <div data-opciones-v2 style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {gruposV2.map(g => (
                    <div key={g.titulo}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: TEXT_MUTED, margin: '0 4px 8px' }}>{g.titulo}</div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        {g.items.map(it => <OpcionV2 key={it.label} Icono={it.P} label={it.label} onClick={it.onClick} />)}
                      </div>
                    </div>
                  ))}
                </div>
              );
              return (
            <div className="space-y-2.5">
              {grupos.map(g => (
              <div key={g.titulo}>
                <div className="flex items-center gap-2 mb-1.5 px-1">
                  <span className="text-[12px] font-bold" style={{ color: TEXT_MUTED }}>{g.titulo}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {g.items.map(it => (
                    <ActionChipMini key={it.label} icon={<it.L size={15} strokeWidth={2.2} />} label={it.label} grad={it.grad} onClick={it.onClick} />
                  ))}
                </div>
              </div>
              ))}
            </div>
              );
            })()}
          </div>
        </div>
        );
      })()}

      <InputBar
        barRef={inputBarRef}
        apiRef={inputApiRef}
        hidden={actionsExpanded || tab !== 'chat' || showRecetario || showLearning || showTraining || showDash || (v2 && showPerformanceModal && !!goals)}
        liftPx={keyboardOpen ? 0 : 70}
        recording={recording}
        transcribing={transcribing}
        loading={loading}
        predictedMeal={predictedMeal}
        onSend={stableSend}
        onStartVoice={stableStartVoice}
        onStopVoice={stableStopVoice}
        onFocusInput={stableFocusInput}
        onBlurInput={stableBlurInput}
      />

      {/* Deshacer — visible 6s después de registrar. Un tap revierte la(s)
          entrada(s) recién creadas y sus burbujas del chat. */}
      {undoInfo && (
        <div className="fixed left-1/2 z-50 fade-up" style={{ transform: 'translateX(-50%)', bottom: keyboardOpen ? '160px' : '178px' }}>
          {/* Discreto: lo protagonista después de registrar es la comida, no
              deshacerla. Pastilla crema chica; la papelera de la tarjeta
              sigue para borrar después. */}
          <button
            onClick={performUndo}
            className="flex items-center gap-1.5 pl-3 pr-3.5 py-1.5 rounded-full active:scale-95"
            style={{ background: 'rgba(244,241,235,0.96)', color: '#3A3A3C', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)', border: '1px solid rgba(0,0,0,0.06)' }}>
            <RotateCcw size={12} strokeWidth={2.2} />
            <span className="text-[12px] font-semibold">Deshacer</span>
          </button>
        </div>
      )}

      {activeModal === 'reset' && (
        <ConfirmModal
          title="Reiniciar el día"
          body="Se borra el registro de hoy. La acción es definitiva."
          confirmLabel="Sí, reiniciar"
          onConfirm={() => {
            haptic([15, 30, 15]);
            setEntries([]); setWater(0); setPerfectDayShown(false);
            setActiveModal(null);
            setMessages(m => [...m, { role: 'assistant', content: 'Limpio. Empezamos de nuevo.', ts: Date.now() }]);
          }}
          onCancel={() => setActiveModal(null)} />
      )}

      {/* Más de 5 días de mora: encima de TODO y sin forma de cerrarlo. Se
          quita solo cuando el coach marca el pago en el CRM (se revisa al
          volver a la app y con el botón). */}
      {paymentDue && paymentDue.bloqueo && (
        <BloqueoPago v2={v2} info={paymentDue} alRevisar={() => revisarPagoRef.current && revisarPagoRef.current()} />
      )}


      {recorrido && v2 && (
        <Suspense fallback={null}>
          <RecorridoApp nombre={name} alIr={(sec, op) => (op ? irSubV2(sec, op) : irSeccionV2(sec))}
            alTerminar={() => { setRecorrido(false); irSubV2('aprende', 'programa'); }} />
        </Suspense>
      )}

      {avisoSuma && <AvisoSuma key={avisoSuma.k} evento={avisoSuma} alCerrar={() => setAvisoSuma(null)} />}
      {metaComida && <Suspense fallback={null}><MetaComida key={metaComida.k} perfecto={metaComida.perfecto} totals={totals} goals={goals} history={history} hoy={today}
        alCerrar={() => setMetaComida(null)} alCalendario={v2 ? () => { setMetaComida(null); irSubV2('comida', 'calendario'); } : null} /></Suspense>}
      {recoAprende && <Suspense fallback={null}>
        <Reconocimiento key={recoAprende.k} tema="aprende" grande
          numero={{ valor: recoAprende.n, sufijo: recoAprende.total ? `/${recoAprende.total}` : '', pie: recoAprende.tipo === 'cap' ? 'cápsulas de la fase' : 'videos' }}
          puntos={Array.from({ length: Math.max(1, Math.min(7, recoAprende.total || recoAprende.n)) }, (_, i) => (i < Math.min(7, recoAprende.n) ? (i === Math.min(7, recoAprende.n) - 1 ? 'hoy' : 'hecho') : 'nada'))}
          etiqueta="Aprendizaje"
          titulo={recoAprende.completa ? ['Fase completa.', 'Todas las cápsulas, leídas.']
            : recoAprende.tipo === 'cap' ? ['Tres cápsulas más.', recoAprende.total && recoAprende.n * 2 >= recoAprende.total && recoAprende.n < recoAprende.total ? 'Mitad de la fase.' : (recoAprende.total ? `${recoAprende.n} de ${recoAprende.total}.` : null)]
            : ['Dos videos más.', recoAprende.total ? `${recoAprende.n} de ${recoAprende.total}.` : null]}
          linea={`Lo que entiendes, lo sostienes.${recoAprende.siguiente ? ` La próxima: ${recoAprende.siguiente}.` : ''}`}
          chips={[[String(recoAprende.caps), recoAprende.caps === 1 ? 'cápsula leída' : 'cápsulas leídas'], [recoAprende.pct != null ? `${recoAprende.pct} %` : '—', 'material visto'], [String(recoAprende.pods), recoAprende.pods === 1 ? 'video visto' : 'videos vistos']]}
          boton={{ texto: recoAprende.tipo === 'cap' ? 'Seguir leyendo' : 'Seguir' }} enlace={{ texto: 'Más tarde' }}
          alCerrar={() => setRecoAprende(null)} />
      </Suspense>}
      {avisoCiclo && <Suspense fallback={null}>
        <AvisoCicloFin fase={avisoCiclo.fase} pendientes={avisoCiclo.pendientes} hoyToca={avisoCiclo.hoyToca} fin={avisoCiclo.fin}
          alCerrar={cerrarAvisoCiclo} alCalendario={() => { cerrarAvisoCiclo(); irSubV2('entrena', 'calendario'); }} />
      </Suspense>}


      {activeModal === 'weekly' && (
        <WeeklyModal history={history} goals={goals} onClose={() => setActiveModal(null)} />
      )}

      {activeModal === 'reminders' && (
        // Visual nueva: la hoja de la marca, «Avisos de tu coach».
        v2 && lote25() ? (
          <AvisosCoach onClose={() => setActiveModal(null)} onActivate={() => activarPush(25000)}
            coachReminders={notasCoach} onToggleReminder={toggleCoachReminder} ciclo={cicloUltima}
            alDash={() => { if (irSubV2Ref.current) irSubV2Ref.current('dash'); }} />
        ) : (
        <RemindersModal onClose={() => setActiveModal(null)} onActivate={() => activarPush(25000)}
          coachReminders={notasCoach} onToggleReminder={toggleCoachReminder} ciclo={v2 ? cicloUltima : null} />
        )
      )}

      {activeModal === 'favorites' && (
        <FavoritesModal
          favorites={favorites}
          onUse={useFavorite}
          onRename={renameFavorite}
          onDelete={(id) => {
            haptic(10);
            setFavorites(f => f.filter(x => x.id !== id));
            // Lápida: registra el borrado explícito para que el favorito no
            // "resucite" desde el server ni desde otro dispositivo.
            setFavoritesDeleted(t => t.includes(id) ? t : [...t, id].slice(-300));
          }}
          onClose={() => setActiveModal(null)} />
      )}

      {pendingFavoriteEntry && (
        <FavoriteNameModal
          entry={pendingFavoriteEntry}
          todayEntriesCount={entries.length}
          onConfirm={(name) => confirmFavorite(name)}
          onCancel={() => setPendingFavoriteEntry(null)}
          onSaveWholeDay={(name) => saveDayAsFavorite(name)} />
      )}

      {activeModal === 'perfect' && (
        <PerfectDayModal
          name={name} totals={totals} goals={goals}
          onClose={() => setActiveModal(null)} />
      )}

      {editingEntry !== null && (
        <EditEntryModal
          entry={entries.find(e => e.id === editingEntry)}
          onSave={(updated) => {
            haptic(12);
            setEntries(es => es.map(e => e.id === editingEntry ? updated : e));
            setEditingEntry(null);
          }}
          onDelete={() => deleteEntry(editingEntry)}
          onClose={() => setEditingEntry(null)} />
      )}

      {showWellbeingModal && (
        <WellbeingModal
          name={name}
          existing={wellbeing[today]}
          onSave={saveWellbeing}
          onClose={() => setShowWellbeingModal(false)} />
      )}

      {showIngredientsModal && (
        <IngredientsModal
          ingredients={favoriteIngredients}
          onSave={(list) => { setFavoriteIngredients(list); setShowIngredientsModal(false); }}
          onClose={() => setShowIngredientsModal(false)} />
      )}

      {showPlannerModal && (
        <PlannerModal
          loading={plannerLoading}
          proposal={plannerProposal}
          ingredients={favoriteIngredients}
          onRegenerate={generatePlan}
          onRegister={registerPlan}
          onSaveFavorite={savePlanAsFavorite}
          onEditIngredients={() => { setShowPlannerModal(false); setShowIngredientsModal(true); }}
          onOpenRecetario={(arg) => { setShowPlannerModal(false); abrirRecetarioEn(arg); }}
          onClose={() => { setShowPlannerModal(false); setPlannerProposal(null); }} />
      )}

      {showPerformanceModal && goals && !(v2 && (seccionV2 !== 'comida' || showRecetario)) && (
        <PaginaOVentana v2={v2}>
        <PerformanceModal
          pagina={v2}
          history={history}
          historyDetail={historyDetail}
          entries={entries}
          goals={goals}
          today={today}
          name={name}
          wellbeing={wellbeing}
          goalsHistory={goalsHistory}
          ventanaInicial={perfVentana}
          onClose={() => setShowPerformanceModal(false)}
          onBorrarComida={(dateStr, entryId) => {
            haptic(10);
            if (dateStr === today) deleteEntry(entryId);
            else removeEntryFromDate(dateStr, entryId);
          }}
          onBorrarDia={(dateStr) => {
            haptic(12);
            if (dateStr === today) { setShowPerformanceModal(false); setActiveModal('reset'); }
            else removeDayFromHistory(dateStr);
          }}
          onEditarComida={(dateStr, entryId) => {
            // Hoy tiene su editor de siempre. Para un día pasado no hay
            // editor: se corrige por el chat, que YA entiende "cámbiale la
            // cantidad al almuerzo del lunes". Hacer un segundo editor peor
            // que el chat, solo para días pasados, no valía la pena.
            setShowPerformanceModal(false);
            if (dateStr === today) { handleEditEntry(entryId); return; }
            goToChat();
            inputApiRef.current?.setText(`Corrige lo que comí el ${fraseFecha(dateStr, today)}: `);
          }}
          onAgregarComida={(dateStr) => {
            // Igual: registrar pasa por el chat, que es donde vive todo el
            // reconocimiento de alimentos. Se deja la frase empezada con el
            // día ya puesto para que no tenga que explicarlo.
            setShowPerformanceModal(false);
            goToChat();
            inputApiRef.current?.setText(dateStr === today ? '' : `El ${fraseFecha(dateStr, today)} comí `);
          }} />
        </PaginaOVentana>
      )}

      {showCapabilitiesModal && (
        <CapabilitiesModal onClose={() => setShowCapabilitiesModal(false)} />
      )}

      {/* Cloud sync consent — solo una vez, cuando el cliente entró por primera vez al main */}
      {/* Cuenta con contraseña (visual nueva): activarla la primera vez, o
          entrar de nuevo tras cerrar sesión. Encima de todo. En «Ver como»
          (el coach mirando desde el CRM) nunca: no es su cuenta. */}
      {view === 'main' && v2 && name && !enVerComoEncuesta() && !cuentaSaltada && (!sesionV2 || cuentaAbierta) && (
        <Suspense fallback={null}><CuentaV2 nombre={name} datosAceptados={cloudConsent === 'accepted'}
          alSesion={(s) => { guardarSesion(s); setSesionV2(s); setCuentaAbierta(true); }}
          alAceptarDatos={acceptCloudConsent} alActivarAvisos={activarPush} alRecorrido={() => setRecorrido(true)}
          alListo={() => { setCuentaAbierta(false); terminarPrimeraVez(); }}
          alSaltar={() => { try { sessionStorage.setItem('mt:cuentaSaltada', '1'); } catch (e) {} setCuentaSaltada(true); setCuentaAbierta(false); }} /></Suspense>
      )}
      {/* Primera vez en la app nueva con cuenta ya activa: las ventanas de
          primera vez que le falten (datos, avisos, invitación al recorrido),
          una sola vez en este teléfono. */}
      {primeraVez && (
        <Suspense fallback={null}><CuentaV2 nombre={name} pendientes datosAceptados={cloudConsent !== null}
          alAceptarDatos={acceptCloudConsent} alActivarAvisos={activarPush} alRecorrido={() => setRecorrido(true)}
          alListo={terminarPrimeraVez} /></Suspense>
      )}
      {verEncuesta && (
        <Suspense fallback={null}><EncuestaApp nombre={name} alCerrar={() => setEncuesta(false)} /></Suspense>
      )}
      {repaso && (
        <Suspense fallback={null}><RepasoRecorrido alVer={() => { setRepasoVisto(true); setRecorrido(true); }} alSaltar={() => setRepasoVisto(true)} /></Suspense>
      )}
      {view === 'main' && cloudConsent === null && cuentaRevisada && !mudanza && !primeraVez && (v2 ? (
        // Visual nueva: la ventana de datos nueva (antes salía la vieja,
        // «Guardá tu progreso en la nube», a quien seguía sin cuenta).
        <Suspense fallback={null}><CuentaV2 nombre={name} pendientes datosAceptados={false}
          alAceptarDatos={acceptCloudConsent} alRechazarDatos={declineCloudConsent} alListo={() => {}} /></Suspense>
      ) : (
        <CloudConsentModal onAccept={acceptCloudConsent} onDecline={declineCloudConsent} />
      ))}

      {/* MUDANZA a la dirección nueva (ver mudanza.js). */}
      {view === 'main' && mudanza && (
        <AvisoMudanza estado={mudanza} cuenta={llegadaCuenta} alPasar={mudarse}
          alCerrar={() => {
            if (mudanza === 'llegada') {
              try { localStorage.removeItem('mt:llegoDeMudanza'); if (llegadaCuenta) localStorage.setItem('mt:comprobacionVista', String(Date.now())); } catch (e) {}
              setLlegadaCuenta(null);
            }
            else if (mudanza === 'comprobacion') { try { localStorage.setItem('mt:comprobacionVista', String(Date.now())); } catch (e) {} setLlegadaCuenta(null); }
            else { try { sessionStorage.setItem('mt:mudanzaLuego', '1'); } catch (e) {} }
            setMudanza(null);
          }} />
      )}

      {/* NOVEDADES · solo si el interruptor está encendido y este cliente no
          la ha visto. Se espera a que el storage esté leído (si no, saldría
          un instante a quien ya la vio) y a que el consentimiento de nube
          esté resuelto, para no apilar dos ventanas. */}
      {mostrarNovedades && (
        <NovedadesModal items={v2 ? NOVEDADES.items.map(it => ({ ...it, puntos: it.puntos.map(t => t.replace('Están en Aprende, el botón de abajo a la derecha', 'Están en Aprendizaje, el último botón de la barra')) })) : NOVEDADES.items} onTerminar={marcarNovedadesVistas} />
      )}
    </div>
  );
}

// El aviso de la mudanza. Neutro a propósito (grafito sobre blanco): lo ven
// todos los clientes, con la visual vieja o la nueva.
// «Encontramos tus 84 días de comidas y tus 37 entrenos.»
function fraseEncontrado(c) {
  if (!c) return '';
  const partes = [];
  if (c.dias > 0) partes.push(`tus ${c.dias} ${c.dias === 1 ? 'día' : 'días'} de comidas`);
  if (c.entrenos > 0) partes.push(`tus ${c.entrenos} ${c.entrenos === 1 ? 'entreno' : 'entrenos'}`);
  return partes.length ? `Encontramos ${partes.join(' y ')}.` : '';
}

function AvisoMudanza({ estado, cuenta, alPasar, alCerrar }) {
  const iphone = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  const boton = { width: '100%', border: 'none', borderRadius: 999, padding: '13px 18px', fontFamily: 'inherit', fontSize: 15.5, fontWeight: 700, cursor: 'pointer' };
  return (
    <div role="dialog" aria-label="La app se muda" data-mudanza={estado} className="fixed inset-0 flex items-end sm:items-center justify-center p-4"
      style={{ zIndex: 90, background: 'rgba(31,31,31,0.38)', paddingBottom: 'calc(16px + env(safe-area-inset-bottom, 0px))' }}>
      <div className="w-full max-w-md fade-up" style={{ background: '#FFFFFF', borderRadius: 28, padding: '24px 22px 18px', boxShadow: '0 16px 44px rgba(31,31,31,0.20)', fontFamily: FONT_UI }}>
        {estado === 'comprobacion' ? (
          <>
            <div style={{ fontSize: 22, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em' }}>Todo está aquí</div>
            <div data-encontrado style={{ fontSize: 15.5, color: TEXT, marginTop: 8, lineHeight: 1.5 }}>
              {fraseEncontrado(cuenta)} Tu chat, tus metas y tus gráficas siguen igual.
            </div>
            <button onClick={alCerrar} style={{ ...boton, marginTop: 16, background: TEXT, color: '#fff' }}>Seguir</button>
          </>
        ) : estado === 'llegada' ? (
          <>
            <div style={{ fontSize: 22, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em' }}>Listo, ya estás en la app nueva</div>
            <div style={{ fontSize: 15, color: TEXT_MUTED, marginTop: 8, lineHeight: 1.5 }}>
              {fraseEncontrado(cuenta) ? `${fraseEncontrado(cuenta)} ` : 'Tus datos se están cargando aquí. '}Ahora agrégala a tu pantalla de inicio y borra el ícono de la app vieja.
            </div>
            <div style={{ fontSize: 14.5, color: TEXT, marginTop: 12, lineHeight: 1.5, background: '#F4F1EB', borderRadius: 20, padding: '12px 14px' }}>
              {iphone
                ? <>En Safari toca <b>Compartir</b> (el cuadrito con la flecha) → <b>Agregar a inicio</b>. Al abrirla, escribe tu nombre como siempre: tus datos aparecen solos.</>
                : pasosInstalar().map((paso, i) => <div key={i}>{i + 1}. {paso}</div>)}
            </div>
            <button onClick={alCerrar} style={{ ...boton, marginTop: 16, background: TEXT, color: '#fff' }}>Entendido</button>
          </>
        ) : (
          <>
            <div style={{ fontSize: 22, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em' }}>La app se muda a una dirección nueva</div>
            <div style={{ fontSize: 15, color: TEXT_MUTED, marginTop: 8, lineHeight: 1.5 }}>
              Es la misma app, con tu misma cuenta. Toca el botón: guardamos todos tus datos en tu cuenta y te abrimos la nueva.
              {' '}Allí la agregas a tu pantalla de inicio y borras esta.
            </div>
            {estado === 'error' && (
              <div role="alert" style={{ fontSize: 14, color: DANGER, marginTop: 10, lineHeight: 1.45 }}>
                No pude guardar tus datos ahora. Revisa tu conexión e inténtalo otra vez: no se ha perdido nada.
              </div>
            )}
            <button onClick={alPasar} disabled={estado === 'guardando'} data-pasar
              style={{ ...boton, marginTop: 16, background: TEXT, color: '#fff', opacity: estado === 'guardando' ? 0.7 : 1 }}>
              {estado === 'guardando' ? 'Guardando tus datos…' : estado === 'error' ? 'Intentar otra vez' : 'Pasar a la app nueva'}
            </button>
            {estado !== 'guardando' && (
              <button onClick={alCerrar} style={{ ...boton, marginTop: 6, background: 'transparent', color: TEXT_MUTED, fontWeight: 600 }}>Ahora no</button>
            )}
            <div style={{ fontSize: 12, color: TEXT_LIGHT, marginTop: 8, lineHeight: 1.45, textAlign: 'center' }}>
              Tus datos se guardan en tu cuenta de la app para poder pasarlos.
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function NovedadesModal({ items, onTerminar }) {
  const [i, setI] = React.useState(0);
  const total = items.length;
  const n = items[i] || {};
  const ultima = i >= total - 1;

  // A propósito NO se cierra tocando fuera ni con la tecla Atrás: se sale
  // avanzando hasta el final. Es la única forma de asegurar que el cliente
  // vea todas las novedades, que es el motivo de que exista esta ventana.
  return (
    // El fondo se difumina en vez de solo oscurecerse: la app sigue ahí
    // detrás, insinuada, y la tarjeta flota encima. Es el mismo recurso de
    // vidrio que usa el resto de la app, no una cortina negra.
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-6"
      style={{
        background: 'rgba(18,19,14,.52)',
        backdropFilter: 'blur(14px) saturate(115%)',
        WebkitBackdropFilter: 'blur(14px) saturate(115%)',
      }}
      role="dialog" aria-modal="true" aria-label="Novedades">
      <style>{`
        @keyframes novLatido {
          0%, 100% { transform: scale(1); opacity: 1; }
          50%      { transform: scale(1.06); opacity: .86; }
        }
        .nov-chispa svg { animation: novLatido 2.4s ease-in-out infinite; transform-origin: center; }
        @media (prefers-reduced-motion: reduce) { .nov-chispa svg { animation: none; } }
      `}</style>

      {/* TARJETA — vidrio, sin borde sólido. El filo claro es un reflejo
          interior (inset), no una línea dibujada; lo que la separa del fondo
          es la sombra larga. Ancho contenido: se ve una tarjeta puesta
          encima de la app, no otra pantalla. */}
      <div className="w-full overflow-hidden"
        style={{
          maxWidth: 352,
          background: 'rgba(255,255,255,.74)',
          backdropFilter: 'blur(26px) saturate(150%)',
          WebkitBackdropFilter: 'blur(26px) saturate(150%)',
          borderRadius: 28, fontFamily: FONT_UI,
          boxShadow: '0 1px 0 rgba(255,255,255,.9) inset, 0 0 0 1px rgba(255,255,255,.34) inset, 0 30px 74px rgba(16,18,12,.44), 0 8px 20px rgba(16,18,12,.20)',
        }}>

        {/* BANDA OSCURA — la misma cara que tus cápsulas informativas: el
            cliente ya reconoce ese formato, así que el anuncio se lee como
            parte del material, no como un pop-up cualquiera. */}
        <div style={{
          background: 'linear-gradient(158deg, rgba(35,37,27,.96) 0%, rgba(20,20,20,.98) 100%)',
          padding: '20px 24px 22px',
          position: 'relative', overflow: 'hidden',
        }}>
          {/* Mancha oliva difuminada, para que la banda no sea un rectángulo plano */}
          <div aria-hidden="true" style={{
            position: 'absolute', top: -70, right: -50, width: 190, height: 190,
            borderRadius: '50%', pointerEvents: 'none',
            background: 'radial-gradient(circle, rgba(47,127,69,.52) 0%, rgba(47,127,69,0) 70%)',
          }} />
          <div style={{ position: 'relative' }}>
            {/* DISTINTIVO — la razón para leer. Un rótulo gris que diga
                "Novedades" no invita a nada; una chispa que late y un
                "algo nuevo para ti" sí hacen que el cliente se detenga.
                Es el único elemento con movimiento de toda la ventana:
                si todo se moviera, no destacaría nada. */}
            <div className="flex items-center justify-between mb-4">
              <span className="nov-chispa" style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '5px 12px 5px 9px', borderRadius: 999,
                background: 'rgba(47,127,69,.20)',
                boxShadow: '0 0 0 1px rgba(169,180,120,.34) inset',
              }}>
                <svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
                  <path d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9z" fill="#C4D19A" />
                </svg>
                <span style={{
                  fontSize: 12, fontWeight: 700, color: '#C4D19A', whiteSpace: 'nowrap',
                }}>Algo nuevo para ti</span>
              </span>
              {total > 1 && (
                <span className="num" style={{ fontSize: 12, color: 'rgba(255,255,255,.45)' }}>{i + 1} / {total}</span>
              )}
            </div>

            <div className="flex items-start gap-3">
              {n.icono && <div style={{ fontSize: 32, lineHeight: 1, marginTop: 1 }}>{n.icono}</div>}
              <div className="min-w-0">
                {/* Bebas, la tipografía de los títulos de la marca */}
                <div style={{
                  fontFamily: FONT_DISPLAY, fontWeight: 400,
                  fontSize: 35, lineHeight: .94, letterSpacing: '.02em',
                  color: '#FFF',
                }}>{n.titulo}</div>
                <div style={{ width: 34, height: 2, background: ACCENT, borderRadius: 2, margin: '10px 0 9px' }} />
                <div style={{ fontSize: 14.5, lineHeight: 1.38, color: 'rgba(255,255,255,.68)' }}>{n.bajada}</div>
              </div>
            </div>
          </div>
        </div>

        {/* CUERPO — tres líneas, una idea cada una, en texto grande: se lee
            de corrido sin esfuerzo. Cada línea es una lámina de vidrio
            (reflejo arriba, sombrita abajo), no una caja con borde. */}
        <div style={{ padding: '20px 24px 22px' }}>
          <div className="flex flex-col gap-2.5 mb-6">
            {(n.puntos || []).map((p, k) => (
              <div key={k} className="flex items-start gap-3" style={{
                background: 'rgba(255,255,255,.58)',
                borderRadius: 20, padding: '11px 13px',
                boxShadow: '0 1px 0 rgba(255,255,255,.85) inset, 0 2px 6px rgba(20,22,14,.055)',
              }}>
                <span aria-hidden="true" style={{
                  flex: 'none', width: 19, height: 19, borderRadius: '50%',
                  background: ACCENT_LIGHT, color: ACCENT_DARK, marginTop: 2,
                  display: 'grid', placeContent: 'center',
                }}>
                  <svg viewBox="0 0 24 24" width="10" height="10" fill="none">
                    <polyline points="20 6 9 17 4 12" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span style={{ fontSize: 15.5, lineHeight: 1.44, color: TEXT }}>{p}</span>
              </div>
            ))}
          </div>

          {total > 1 && (
            <div className="flex justify-center gap-1.5 mb-4">
              {items.map((_, k) => (
                <div key={k} style={{
                  width: k === i ? 18 : 6, height: 6, borderRadius: 999,
                  background: k === i ? ACCENT : 'rgba(20,22,14,.16)',
                  transition: 'width .25s ease, background .25s ease',
                }} />
              ))}
            </div>
          )}

          {/* BOTÓN — centrado y del ancho de su texto, no una barra de lado a
              lado. Negro de marca con Bebas, nunca oliva: el oliva en esta
              app es el color del dato (barras, anillos), no el de los botones. */}
          <div className="flex justify-center">
            <button type="button"
              onClick={() => { haptic(10); if (ultima) onTerminar(); else setI(i + 1); }}
              className="active:scale-[0.97] transition"
              style={{
                minWidth: 176, padding: '13px 34px 11px', borderRadius: 999,
                background: '#141414', color: '#fff', border: 'none',
                fontFamily: FONT_DISPLAY, fontSize: 20, lineHeight: 1, letterSpacing: '.07em',
                boxShadow: '0 1px 0 rgba(255,255,255,.16) inset, 0 10px 24px rgba(16,18,12,.30)',
              }}>
              {ultima ? (total > 1 ? 'Listo, ya lo vi' : 'Entendido') : 'Siguiente'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CloudConsentModal({ onAccept, onDecline }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)' }}>
      <div className="w-full max-w-md p-6 rounded-3xl" style={{ background: SURFACE, border: `1px solid ${BORDER}`, fontFamily: FONT_UI }}>
        <div className="text-[12px] font-semibold mb-2" style={{ color: ACCENT }}>Tu progreso a salvo</div>
        <div className="text-[18px] font-bold mb-3" style={{ color: TEXT, letterSpacing: '-0.01em' }}>
          Guardá tu progreso en la nube
        </div>
        <div className="text-[13px] mb-3 leading-relaxed" style={{ color: TEXT_MUTED }}>
          A partir de hoy, tus favoritos, ingredientes y registros se guardan también en la nube. Así no los pierdes si cambias de teléfono o se borra la caché del navegador.
        </div>
        <div className="text-[13px] mb-3 leading-relaxed" style={{ color: TEXT_MUTED }}>
          Vas a poder consultar tus tableros de desempeño desde cualquier dispositivo. Y tu coach podrá ver tu progreso en vivo para acompañarte mejor.
        </div>
        <div className="text-[12px] mb-5 leading-relaxed" style={{ color: TEXT_LIGHT }}>
          Tus datos se guardan en servidores seguros y se usan únicamente para mostrarte tu progreso y para que tu coach te acompañe. No compartimos tu información con terceros. Al tocar Aceptar autorizas su tratamiento con esos fines. Puedes seguir usando la app sin aceptar, pero tus datos solo quedarán en este teléfono.
        </div>
        <div className="flex gap-2">
          <button onClick={onDecline} className="flex-1 py-3 rounded-full text-sm font-medium" style={{ background: SURFACE_2, color: TEXT }}>
            Ahora no
          </button>
          <button onClick={onAccept} className="flex-1 py-3 rounded-full text-sm font-semibold" style={{ background: ACCENT, color: '#fff' }}>
            Aceptar
          </button>
        </div>
      </div>
    </div>
  );
}

function composeDayOpening(name, yesterday, goals, opts = {}) {
  const { gapDays = 1, hour = new Date().getHours() } = opts;
  const firstName = name ? name.split(' ')[0] : '';
  const hi = firstName ? `Hola ${firstName}.` : 'Hola.';

  // Recovery: 2+ días sin usar la app. Sin culpa, sin arrastrar déficit.
  if (gapDays >= 2) {
    const dStr = gapDays >= 7 ? 'una semana' : `${gapDays} días`;
    return `${hi} Pasaron ${dStr} desde tu último registro. Retomamos hoy desde cero, sin arrastrar nada de antes. Cuando quieras, cuéntame qué comiste.`;
  }

  if (!yesterday || !goals) {
    return `${hi} Empecemos. Cuéntame qué comiste o pregúntame las calorías de cualquier alimento. También puedo organizar tu día con los ingredientes que te gustan.`;
  }

  const timePhrase = hour < 11 ? 'Arrancamos el día.' : hour < 16 ? 'Seguimos con el día.' : 'Cerramos bien el día.';

  // Cliente aún SIN meta (la define el coach): saludo sin comparar contra
  // metas que no existen.
  if (!goals || !goals.kcal) {
    return `${hi} ${timePhrase} Tu coach aún está preparando tu meta nutricional — te avisaré aquí cuando llegue. Mientras tanto cuéntame qué comes y lo registro.`;
  }

  const tolerance = 0.05;
  const inRange = (val, goal) => val >= goal * (1 - tolerance) && val <= goal * (1 + tolerance);
  const pDiff = goals.p - yesterday.p;
  const cDiff = goals.c - yesterday.c;
  const gDiff = goals.g - yesterday.g;

  let dayNote;
  if (yesterday.kcal === 0) {
    dayNote = 'Ayer no quedó registro; hoy lo retomamos.';
  } else if (inRange(yesterday.kcal, goals.kcal) && inRange(yesterday.p, goals.p) &&
      inRange(yesterday.c, goals.c) && inRange(yesterday.g, goals.g)) {
    dayNote = 'Ayer cerraste alineado con tus cuatro metas.';
  } else {
    const offBy = [
      { name: 'proteína', diff: pDiff, abs: Math.abs(pDiff), unit: 'g' },
      { name: 'carbohidratos', diff: cDiff, abs: Math.abs(cDiff), unit: 'g' },
      { name: 'grasas', diff: gDiff, abs: Math.abs(gDiff), unit: 'g' },
    ].sort((a, b) => b.abs - a.abs)[0];
    if (offBy.abs < 10) {
      dayNote = 'Ayer cerraste muy cerca de tus metas.';
    } else if (offBy.diff > 0) {
      dayNote = `Ayer la ${offBy.name} quedó ${offBy.abs}${offBy.unit} por debajo; hoy la priorizamos desde el desayuno.`;
    } else {
      dayNote = `Ayer la ${offBy.name} quedó ${offBy.abs}${offBy.unit} por encima; hoy la moderamos.`;
    }
  }
  return `${hi} ${timePhrase} ${dayNote}`;
}

// ─── Barra de entrada AISLADA ────────────────────────────────────────────
// El texto que el cliente escribe vive AQUÍ, no en el componente padre.
// Antes, cada tecla disparaba setInput en el padre y re-renderizaba las
// 6.000 líneas de MealTracker — ese era el lag al teclear. Ahora teclear
// solo re-renderiza este componente chico. El padre lee/escribe el texto
// vía `apiRef` (getText/setText/appendText/clear).
const InputBar = memo(function InputBar({
  barRef, apiRef, hidden, recording, transcribing, loading, predictedMeal,
  onSend, onStartVoice, onStopVoice, onFocusInput, onBlurInput, liftPx = 0,
}) {
  const [text, setText] = useState('');
  const divRef = useRef(null);

  const writeDom = useCallback((value) => {
    const el = divRef.current;
    if (!el) return;
    if (!value) {
      // Clear fully (browsers leave a <br> that would break the :empty placeholder)
      if (el.innerHTML !== '') el.innerHTML = '';
    } else if ((el.textContent || '') !== value) {
      el.textContent = value;
      // Move caret to the end if the element is focused
      if (document.activeElement === el) {
        const range = document.createRange();
        const sel = window.getSelection();
        range.selectNodeContents(el);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
  }, []);

  useEffect(() => {
    apiRef.current = {
      getText: () => divRef.current?.textContent || '',
      setText: (value) => { writeDom(value); setText(value || ''); },
      appendText: (value) => {
        const prev = (divRef.current?.textContent || '').trim();
        const next = prev ? `${prev} ${value}` : value;
        writeDom(next); setText(next);
      },
      clear: () => { writeDom(''); setText(''); },
      focus: () => { const el = divRef.current; if (el && el.focus) { el.focus(); writeDom(el.textContent || ''); } },
    };
    return () => { apiRef.current = null; };
  }, [apiRef, writeDom]);

  // Colchón inicial bajo el campo (sitio para la barra de navegación). Después
  // lo gobierna `colocar`, que mide el teclado; por eso NO va en el estilo de
  // React: así un re-render no vuelve a poner los 90 px con el teclado abierto.
  useEffect(() => {
    const el = barRef && barRef.current;
    if (el && !el.style.paddingBottom) el.style.paddingBottom = `calc(${20 + liftPx}px + env(safe-area-inset-bottom, 0px))`;
  }, [barRef, liftPx]);

  const send = () => {
    const value = (divRef.current?.textContent || '').trim();
    if (!value) return;
    writeDom(''); setText('');
    // Al enviar se cierra el teclado y vuelve la barra de módulos.
    if (divRef.current && typeof divRef.current.blur === 'function') divRef.current.blur();
    onSend(value);
  };

  return (
    <div ref={barRef} data-barra-escribir className="fixed bottom-0 left-0 right-0 px-4 pt-6 z-40" style={{
      // Vista en prueba: el mismo desvanecido a blanco que en Entrenamiento.
      background: enPrueba() ? 'linear-gradient(180deg, rgba(252,252,253,0) 0%, rgba(252,252,253,0.25) 50%, rgba(252,252,253,0.55) 100%)'
        : `linear-gradient(180deg, transparent, ${BG}E6 30%, ${BG} 100%)`,
      // El colchón de abajo (sitio para la barra de navegación, o casi nada
      // con el teclado abierto) lo pone `colocar` en MealTracker, que mide el
      // teclado; aquí solo el valor inicial, para no pisarlo al re-renderizar.
      display: hidden ? 'none' : 'block'
    }}>
      <div className="max-w-2xl mx-auto">
        {/* Voice waveform when recording */}
        {recording && (
          <div className="flex items-center justify-center gap-1 mb-2 h-6">
            {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
              <div key={i} style={{
                width: '3px',
                height: '100%',
                background: C_PROTEIN,
                borderRadius: '2px',
                animation: `wave 0.9s ease-in-out ${i * 0.08}s infinite`,
                transformOrigin: 'center'
              }} />
            ))}
          </div>
        )}
        {/* Visual nueva: sin el aviso de «se registrará como…»; el chat ya
            responde con la comida y se corrige ahí si hace falta. */}
        {!v2Activa() && text.trim() && !text.toLowerCase().match(/desayuno|almuerzo|cena|snack|reiniciar|cambiar|resumen|semanal|calendario|favoritos|proporciones|agua|cuántas|cuanto|cuánto/) && (
          <div className="flex justify-center mb-2">
            <div className="text-[12px] px-3 py-1.5 rounded-full" style={{
              // Opaca y con sombra: antes iba al 37% de opacidad sobre la
              // zona transparente de la barra, así que los mensajes del chat
              // se transparentaban por detrás y no se leía ni una cosa ni la
              // otra. Y centrada de verdad (era inline-block con text-center,
              // que la dejaba pegada a la izquierda encima del texto).
              background: '#FFFFFF',
              color: ACCENT_DARK,
              fontWeight: 600,
              border: `1px solid ${ACCENT_PASTEL}`,
              boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)',
              whiteSpace: 'nowrap',
            }}>
              → se registrará como {predictedMeal}
            </div>
          </div>
        )}
        {/* Barra OVALADA (rounded-full) con micrófono circular — el px-2
            extra del contenido compensa la curva del óvalo. */}
        <div className="flex items-center gap-2 p-2 rounded-full" data-caja-escribir style={enPrueba() ? {
          // Vista en prueba: blanca y sin borde (Apple pone sus campos de
          // texto en blanco, no en vidrio), con una sombra suave.
          background: '#FFFFFF', border: 'none',
          boxShadow: recording ? `0 0 0 3px ${C_PROTEIN}25, 0 8px 28px rgba(40,44,30,0.10), 0 1px 2px rgba(40,44,30,0.06)` : '0 8px 28px rgba(40,44,30,0.10), 0 1px 2px rgba(40,44,30,0.06)',
          transition: 'box-shadow 0.2s'
        } : {
          background: SURFACE,
          border: `1px solid ${recording ? C_PROTEIN : BORDER}`,
          boxShadow: recording ? `0 0 0 3px ${C_PROTEIN}25, 0 8px 32px rgba(0,0,0,0.08)` : '0 8px 32px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.04)',
          transition: 'border 0.2s, box-shadow 0.2s'
        }}>
          {/* contenteditable instead of <input>. Atributos defensivos para minimizar
              la barra de AutoFill de iOS (key/credit/location) que en iOS 17+ aparece
              ocasionalmente en contenteditable. */}
          {/* NO uso role="textbox" ni aria-multiline — esos atributos hacen que iOS
              Safari trate al elemento como "campo de formulario" y muestre la barra
              de asistente (chevrons arriba/abajo + ícono teclado) flotando sobre
              el input. Sin esos atributos, iOS lo trata como contenido editable
              "neutro" y la barra desaparece en muchos casos. En modo PWA
              (agregado a inicio) directamente no aparece nunca. */}
          <div
            ref={divRef}
            contentEditable={!recording && !transcribing}
            suppressContentEditableWarning={true}
            data-placeholder={recording ? 'Escuchando…' : transcribing ? 'Transcribiendo…' : 'Dicta o escribe lo que comiste…'}
            onInput={(e) => setText(e.currentTarget.textContent || '')}
            onFocus={onFocusInput}
            onBlur={onBlurInput}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.blur();
                send();
              }
            }}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="sentences"
            spellCheck="false"
            inputMode="text"
            enterKeyHint="send"
            data-form-type="other"
            data-1p-ignore="true"
            data-lpignore="true"
            className="msg-input flex-1 bg-transparent pl-4 pr-2 py-3 outline-none"
            style={{ color: TEXT, fontSize: '16px', minHeight: '24px', maxHeight: '120px', overflowY: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
          />
          {/* Voice is the PRIMARY action (grafito, prominent). Send only appears when there's text. */}
          <button
            type="button"
            onClick={recording ? onStopVoice : onStartVoice}
            disabled={transcribing}
            className="rounded-full transition active:scale-[0.95] disabled:opacity-60 shrink-0 flex items-center justify-center"
            style={{
              width: '50px', height: '50px',
              background: recording ? C_PROTEIN : '#1F1F1F',
              color: '#fff',
              boxShadow: recording ? `0 0 0 3px ${C_PROTEIN}30` : '0 2px 8px rgba(0,0,0,0.18)',
              transition: 'background 0.2s, box-shadow 0.2s'
            }}
            title={recording ? 'Detener dictado' : transcribing ? 'Transcribiendo…' : 'Dictar por voz'}>
            {transcribing
              ? <Loader2 size={22} strokeWidth={2} className="animate-spin" />
              : <Mic size={22} strokeWidth={2} className={recording ? 'pulse-ring' : ''} style={{ color: '#EDECE5' }} />}
          </button>
          {text.trim() && !recording && (
            <button
              type="button"
              onClick={send}
              disabled={loading}
              className="rounded-full transition disabled:opacity-30 active:scale-[0.95] shrink-0 flex items-center justify-center fade-up"
              style={{ width: '50px', height: '50px', background: '#1F1F1F', color: '#fff', boxShadow: '0 2px 6px rgba(31,31,31,0.10), 0 12px 30px rgba(31,31,31,0.18)' }}
              title="Enviar">
              <ArrowUp size={20} strokeWidth={2.5} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
});

function FontStyles() {
  // Las fuentes (Inter + Bebas Neue) ahora se importan self-hosted en
  // src/main.jsx vía @fontsource — sin @import a Google Fonts que bloqueaba
  // el primer pintado.
  return (
    <style>{`
      body, * { font-family: ${FONT_UI}; -webkit-font-smoothing: antialiased; }
      .display { font-family: ${FONT_DISPLAY}; letter-spacing: 0.01em; }
    `}</style>
  );
}

// El español escribe días y meses en minúscula; a principio de línea la
// fecha necesita mayúscula inicial. `capitalize` de Tailwind no sirve: subiría
// también "De" y "Agosto".
function capFirst(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function formatDate(iso) {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
}

function formatDateShort(iso) {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' });
}

// Visual nueva: los aros como los del Dash, estilo Apple (ArcoApple y
// PuntaApple en GraficasV2.jsx). La crema queda de respaldo para el riel.
const PISTA_V2 = '#F4F1EB';
const CURVA_ARO = '1s cubic-bezier(.22,.8,.24,1)';

// True Apple-style glass ring — the chart is the focal element
function CompactMacro({ val, goal, color, label, unit = '' }) {
  // Columna vertical: aro (con la etiqueta ADENTRO) y el número debajo.
  // Antes iban aro+texto en fila y en iPhones angostos el último macro se
  // cortaba contra el borde; en columna cada macro necesita ~55px y entran
  // los 4 hasta en un SE. El aro conserva SIEMPRE su color; solo el texto
  // avisa el exceso en rojo pastel.
  const pct = goal > 0 ? Math.min(1, val / goal) : 0;
  const over = goal > 0 && val > goal * 1.05;
  // Vista en prueba: el grosor y el riel de los aros del Dash.
  const P = enPrueba();
  const size = P ? 32 : 30;
  const stroke = P ? 4.5 : 3.5;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const dash = circ * pct;
  const center = size / 2;
  return (
    <div className="flex-1 min-w-0 flex flex-col items-center" style={{ gap: '3px' }}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size}>
          {v2Activa() ? (
            // Estilo Apple: riel de su color, degradado a lo largo y punta con sombrita.
            <>
              <circle cx={center} cy={center} r={radius} fill="none" stroke={rielDe(color, P ? 0.13 : 0.07, PISTA_V2)} strokeWidth={stroke} />
              <ArcoApple m={center} r={radius} grosor={stroke} frac={pct} color={color} transicion="stroke-dashoffset 0.6s ease" />
              <g transform={`rotate(-90 ${center} ${center})`}>
                <PuntaApple m={center} r={radius} grosor={stroke} frac={pct} color={color} transicion="0.6s ease" radioPunto={Math.max(1.1, stroke / 2 - 1.6)} />
              </g>
            </>
          ) : (<>
          <circle cx={center} cy={center} r={radius} fill="none" stroke={color} strokeOpacity="0.16" strokeWidth={stroke} />
          <g transform={`rotate(-90 ${center} ${center})`}>
            <circle cx={center} cy={center} r={radius} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
              strokeDasharray={`${dash} ${circ}`} style={{ transition: 'stroke-dasharray 0.6s ease' }} />
          </g>
          </>)}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-[12px] font-bold" style={{ color: TEXT_LIGHT }}>{label}</div>
      </div>
      <div className="num whitespace-nowrap leading-none">
        <span className="text-[12px]" style={{ fontWeight: 600, color: over ? DANGER_SOFT : TEXT, letterSpacing: '-0.01em' }}>{Math.round(val)}</span>
        <span className="text-[12px] font-medium" style={{ color: TEXT_LIGHT }}>/{Math.round(goal)}{unit}</span>
      </div>
    </div>
  );
}

function GlassRing({ val, goal, color, label, unit = 'g' }) {
  // SVG con viewBox + texto DENTRO del SVG: el anillo escala con el ancho de su
  // celda (grid-cols-4), así nunca se apiña ni se corta en teléfonos angostos.
  const size = 88;
  // Vista en prueba: el grosor y el riel de los aros del Dash.
  const P = enPrueba();
  const stroke = P ? 8 : 5.5;
  const center = size / 2;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const pctReal = goal > 0 ? Math.min(1, val / goal) : 0;
  // Visual nueva: al aparecer se llena desde cero, como los del Dash.
  const pctDesdeCero = useDesdeCero(pctReal);
  const v2 = v2Activa();
  const pct = v2 ? pctDesdeCero : pctReal;
  const dash = circ * pct;
  return (
    <div className="flex flex-col items-center min-w-0 w-full">
      <svg viewBox={`0 0 ${size} ${size}`} style={{ width: '100%', height: 'auto', maxWidth: size, display: 'block' }}>
        {v2 ? (
          // Estilo Apple: riel de su color, degradado a lo largo y punta con sombrita.
          <>
            <circle cx={center} cy={center} r={radius} fill="none" stroke={rielDe(color, P ? 0.13 : 0.07, PISTA_V2)} strokeWidth={stroke} />
            <ArcoApple m={center} r={radius} grosor={stroke} frac={pct} objetivo={pctReal} color={color} transicion={`stroke-dashoffset ${CURVA_ARO}`} />
            <g transform={`rotate(-90 ${center} ${center})`}>
              <PuntaApple m={center} r={radius} grosor={stroke} frac={pct} color={color} transicion={CURVA_ARO} radioPunto={Math.max(1.1, stroke / 2 - 1.6)} />
            </g>
          </>
        ) : (<>
        <circle cx={center} cy={center} r={radius} fill="none" stroke={color} strokeOpacity="0.14" strokeWidth={stroke} />
        <g transform={`rotate(-90 ${center} ${center})`}>
          <circle cx={center} cy={center} r={radius} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={`${dash} ${circ}`} style={{ transition: 'stroke-dasharray 1.1s cubic-bezier(0.34, 1.56, 0.64, 1)' }} />
        </g>
        </>)}
        <text x={center} y={center - 1} textAnchor="middle" dominantBaseline="middle" className="num" style={{ fontWeight: 700, fontSize: 20, fill: goal > 0 && val > goal * 1.05 ? DANGER_SOFT : TEXT, letterSpacing: '-0.02em' }}>{Math.round(val)}</text>
        <text x={center} y={center + 13} textAnchor="middle" dominantBaseline="middle" className="num" style={{ fontWeight: 500, fontSize: 12, fill: TEXT_LIGHT }}>/{fmt1(goal)}{unit}</text>
      </svg>
      <div className="text-[12px] mt-2 font-semibold text-center truncate w-full" style={{ color: TEXT_MUTED, letterSpacing: '0.03em' }}>
        {label}
      </div>
    </div>
  );

}

// Aro de progreso en SVG — trazo fino con punta redonda, centro SIN relleno
// (se ve el glass de la tarjeta detrás). `gradId` + `stops` pintan el trazo
// con degradado; sin ellos usa `color` plano. El id debe ser único por
// instancia para que los <defs> no colisionen entre aros.
function RingGauge({ size = 78, stroke = 6, pct = 0, color = ACCENT, track = 'rgba(31,31,31,0.08)', gradId = null, stops = null, shadow = null, children }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct));
  // Visual nueva, estilo Apple: riel de su color, degradado a lo largo del
  // aro, punta con sombrita y el punto blanco.
  if (v2Activa()) {
    const m = size / 2;
    return (
      <div className="relative grid place-items-center flex-shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} style={{ overflow: 'visible' }}>
          <circle cx={m} cy={m} r={r} fill="none" stroke={rielDe(color, 0.07, PISTA_V2)} strokeWidth={stroke} />
          <ArcoApple m={m} r={r} grosor={stroke} frac={p / 100} color={color} transicion="stroke-dashoffset 0.7s cubic-bezier(0.2, 0, 0, 1)" />
          <g transform={`rotate(-90 ${m} ${m})`}>
            <PuntaApple m={m} r={r} grosor={stroke} frac={p / 100} color={color} transicion="0.7s cubic-bezier(0.2, 0, 0, 1)" radioPunto={Math.max(1.1, stroke / 2 - 1.6)} />
          </g>
        </svg>
        <div className="absolute inset-0 grid place-items-center">{children}</div>
      </div>
    );
  }
  return (
    <div className="relative grid place-items-center flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', filter: shadow || undefined, overflow: 'visible' }}>
        {gradId && stops && (
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              {stops.map(([off, c]) => <stop key={off} offset={off} stopColor={c} />)}
            </linearGradient>
          </defs>
        )}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={v2Activa() ? PISTA_V2 : track} strokeWidth={stroke} />
        {p > 0 && (
          <circle cx={size / 2} cy={size / 2} r={r} fill="none"
            stroke={gradId ? `url(#${gradId})` : color}
            strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={circ * (1 - p / 100)}
            style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.2, 0, 0, 1)' }} />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

// Aviso de pago — UNO solo para el chat y para Hoy. Cobrar con altura: sin
// bordes sólidos, glass con tinte miel (o terracota suave si lleva meses),
// la SUMA de la deuda destacada y una línea que informa sin regañar. Nunca
// bloquea la app ni cambia a rojo de alarma.
// El texto del corte, dicho con el mes de verdad.
//
// Antes esto era: "Tu fecha de corte fue el {dia_corte} de {mes de HOY}". Dos
// errores en una línea. Uno: el mes que se debe casi nunca es el de hoy — a un
// cliente con corte el 31 se le debe AGOSTO y el texto le decía septiembre.
// Dos: pegar el día del corte con el mes actual fabrica fechas que no existen;
// un cliente vio literalmente "el 31 de septiembre".
//
// Ahora el mes sale de `meses[0]` (el que el servidor marcó como vencido) y el
// día se recorta al último día de ESE mes, que es justo lo que el servidor
// cobra: quien paga el 31 y el mes tiene 30, su corte fue el 30.
function textoCorte(info) {
  const mes = Array.isArray(info.meses) && info.meses[0] ? info.meses[0] : null;
  if (!mes || !info.dia_corte) return 'Tienes una mensualidad pendiente.';
  const [anio, m] = mes.split('-').map(Number);
  if (!anio || !m) return 'Tienes una mensualidad pendiente.';
  const ultimoDia = new Date(Date.UTC(anio, m, 0)).getUTCDate();
  const dia = Math.min(Number(info.dia_corte), ultimoDia);
  const nombreMes = new Date(Date.UTC(anio, m - 1, 1))
    .toLocaleDateString('es', { month: 'long', timeZone: 'UTC' });
  const esteAnio = new Date().getFullYear() === anio;
  return `Tu fecha de corte fue el ${dia} de ${nombreMes}${esteAnio ? '' : ` de ${anio}`}.`;
}

function BloqueoPago({ info, alRevisar, v2 = false }) {
  const [revisando, setRevisando] = useState(false);
  useEffect(() => { marcarVistoPago('bloqueo', 'app'); }, []);
  // Mientras está puesto, nada de atrás se mueve ni se toca.
  useEffect(() => {
    const previo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previo; };
  }, []);
  const total = info.monto_total || info.monto;
  const revisar = async () => {
    setRevisando(true);
    try { await alRevisar(); } finally { setTimeout(() => setRevisando(false), 600); }
  };
  return (
    <div role="alertdialog" aria-modal="true" aria-label="Pago pendiente"
      onPointerDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000, display: 'grid', placeItems: 'center', padding: 24,
        background: 'rgba(246,244,238,0.55)',
        backdropFilter: 'blur(16px) saturate(0.9)', WebkitBackdropFilter: 'blur(16px) saturate(0.9)',
        touchAction: 'none',
      }}>
      <div style={{
        width: '100%', maxWidth: 380, background: '#fff', borderRadius: 28, padding: '28px 24px 22px',
        boxShadow: '0 16px 44px rgba(31,31,31,0.20)', textAlign: 'center',
      }}>
        <div style={{
          width: 52, height: 52, borderRadius: 99, margin: '0 auto 14px', display: 'grid', placeItems: 'center',
          background: v2 ? '#F6E6B8' : 'rgba(224,171,158,0.28)', color: v2 ? '#7A5500' : '#8A4A3C',
        }}><CreditCard size={24} strokeWidth={2} /></div>
        <div style={{ fontSize: 22, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em', lineHeight: 1.15 }}>
          Tu mensualidad está pendiente
        </div>
        {total ? (
          <div className="num" style={{ fontSize: v2 ? 30 : 26, fontWeight: 800, color: v2 ? TEXT : '#8A4A3C', marginTop: 10, letterSpacing: '-0.02em' }}>
            {fmtMonto(total, info.moneda)}
          </div>
        ) : null}
        <div style={{ fontSize: 15, color: TEXT_MUTED, lineHeight: 1.5, marginTop: 10 }}>
          {textoCorte(info)} Pasaron {info.dias_vencido} días, así que la app queda en pausa hasta registrar el pago.
        </div>
        <button onClick={revisar} disabled={revisando} style={{
          marginTop: 20, width: '100%', height: 50, borderRadius: 999, border: 'none', cursor: 'pointer',
          background: TEXT, color: '#fff', fontSize: 16, fontWeight: 700, fontFamily: 'inherit', opacity: revisando ? 0.6 : 1,
        }}>{revisando ? 'Revisando…' : 'Ya pagué · revisar de nuevo'}</button>
        {/* Antes no había salida: con una duda, o si ya pagó y no pasa, quedaba atrapado. */}
        {WHATSAPP_COACH && <a data-pago-coach href={`https://wa.me/${WHATSAPP_COACH}?text=${encodeURIComponent('Hola Mau! Tengo una duda con mi mensualidad.')}`} target="_blank" rel="noopener noreferrer" style={{
          marginTop: 10, width: '100%', height: 48, borderRadius: 999, display: 'grid', placeItems: 'center', textDecoration: 'none',
          background: '#F1EFE9', color: TEXT, fontSize: 16, fontWeight: 700, boxSizing: 'border-box',
        }}>Escribirle a mi coach</a>}
      </div>
    </div>
  );
}

// «Lo vio»: el aviso (o el bloqueo) se le pintó en pantalla. Se avisa al CRM
// como mucho una vez cada 30 minutos por teléfono, con qué vio y dónde.
export function marcarVistoPago(que = 'aviso', donde = '') {
  try {
    let n = window.__mtNombre || '';
    if (!n) { try { n = JSON.parse(localStorage.getItem('mt:name') || '""'); } catch (e) { n = ''; } }
    if (!n) return;
    const k = `mt:pagoVisto:${que}`;
    const ult = Number(localStorage.getItem(k) || 0);
    if (Date.now() - ult < 30 * 60 * 1000) return;
    localStorage.setItem(k, String(Date.now()));
    fetch('/api/payment-status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: n, visto: true, que, donde }) }).catch(() => {});
  } catch (e) { /* nunca rompe la app */ }
}

function PaymentNotice({ info, style, v2 = false, donde = '' }) {
  useEffect(() => { if (info) marcarVistoPago('aviso', donde); }, [!!info, donde]);
  if (!info) return null;
  const meses = info.meses_deuda || 1;
  const dias = info.dias_vencido || 0;
  // Visual nueva: tarjeta blanca como las del Dash, el ícono en un círculo
  // ámbar (el acento de la marca), el monto grande en grafito.
  if (v2) {
    const totalV2 = info.monto_total || info.monto;
    // Corte: «15 de septiembre» (sin el «Tu fecha de corte fue el…»).
    const corte = textoCorte(info).replace(/^Tu fecha de corte fue el /, '').replace(/\.$/, '');
    const fila = (
      <div data-aviso-pago className="fade-up" style={{
        display: 'flex', alignItems: 'center', gap: 11, padding: '10px 14px', borderRadius: 20, background: '#FFFFFF',
        boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)', fontFamily: 'inherit', ...style,
      }}>
        <span aria-hidden="true" style={{ width: 34, height: 34, borderRadius: 99, background: '#F6E6B8', color: '#7A5500', display: 'grid', placeItems: 'center', flex: 'none' }}>
          <CreditCard size={17} strokeWidth={2.1} />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.06em', color: TEXT_MUTED, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {meses > 1 ? `${meses} mensualidades pendientes` : 'Mensualidad pendiente'}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 1, minWidth: 0 }}>
            {totalV2 ? <span className="num" style={{ color: TEXT, fontSize: 19, fontWeight: 800, letterSpacing: '-0.02em', flex: 'none' }}>{fmtMonto(totalV2, info.moneda)}</span> : null}
            <span style={{ fontSize: 13, color: TEXT_MUTED, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {meses > 1 ? 'total acumulado' : `corte ${corte}`}
            </span>
          </div>
        </div>
        {dias > 0 && <span style={{ fontSize: 12, fontWeight: 700, color: '#7A5500', background: '#FBF1D3', padding: '4px 9px', borderRadius: 99, whiteSpace: 'nowrap', flex: 'none' }}>hace {dias} {dias === 1 ? 'día' : 'días'}</span>}
      </div>
    );
    return fila;
  }
  // Dos niveles de tono, ambos serenos: miel para el mes en curso, terracota
  // suave cuando ya son varios meses. Ni uno solo grita.
  const serio = meses > 1 || dias >= 15;
  const t = serio
    ? { tinte: 'rgba(224,171,158,0.30)', tinte2: 'rgba(224,171,158,0.14)', ink: '#8A4A3C', label: DANGER_SOFT, sombra: 'rgba(190,110,90,0.20)' }
    : { tinte: 'rgba(240,220,170,0.42)', tinte2: 'rgba(240,220,170,0.18)', ink: '#6B5A22', label: '#A88431', sombra: 'rgba(180,140,20,0.18)' };
  const total = info.monto_total || info.monto;
  return (
    <div className="fade-up" style={{
      padding: '12px 14px',
      borderRadius: '18px',
      background: `linear-gradient(135deg, ${t.tinte} 0%, ${t.tinte2} 100%), rgba(255,255,255,0.92)`,
      boxShadow: `0 1px 0 rgba(255,255,255,0.85) inset, 0 10px 28px ${t.sombra}, 0 2px 6px rgba(0,0,0,0.05)`,
      ...style,
    }}>
      <div className="flex items-center gap-2" style={{ marginBottom: '5px' }}>
        <CreditCard size={14} strokeWidth={2.2} style={{ color: t.label, flexShrink: 0 }} />
        <span className="text-[12px] font-semibold" style={{ color: t.label, letterSpacing: '-0.01em' }}>
          {meses > 1 ? `${meses} mensualidades pendientes` : 'Mensualidad pendiente'}
        </span>
      </div>
      {total ? (
        <div className="num" style={{ color: t.ink, fontSize: '21px', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
          {fmtMonto(total, info.moneda)}
        </div>
      ) : null}
      <div className="text-[12px]" style={{ color: TEXT_MUTED, lineHeight: 1.45, marginTop: total ? '3px' : 0 }}>
        {meses > 1
          ? <>Es el total acumulado de tu programa. Cuando lo pongas al día, este aviso desaparece solo.</>
          : <>{textoCorte(info)} Al registrar el pago, este aviso desaparece solo.</>}
      </div>
    </div>
  );
}

// Visual nueva: una opción de la hoja de alimentación. Tarjeta blanca,
// ícono de línea en círculo verde de la sección. Mismo tap instantáneo que
// ActionChipMini (se descarta si el dedo se movió: era scroll).
function OpcionV2({ Icono, label, onClick }) {
  const startRef = useRef(null);
  return (
    <button
      onPointerDown={(e) => { startRef.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={(e) => {
        const st = startRef.current; startRef.current = null;
        if (!st || Math.abs(e.clientX - st.x) > 8 || Math.abs(e.clientY - st.y) > 8) return;
        e.preventDefault(); onClick?.();
      }}
      onClick={(e) => e.preventDefault()}
      className="active:scale-[0.97]"
      style={{
        display: 'flex', alignItems: 'center', gap: 10, padding: '11px 12px', minHeight: 58,
        borderRadius: 20, border: 'none', background: '#FFFFFF', textAlign: 'left', fontFamily: 'inherit',
        boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)',
        transition: 'transform 0.08s ease-out', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent',
      }}>
      <span style={{ width: 36, height: 36, borderRadius: 999, flex: 'none', display: 'grid', placeItems: 'center', background: SECCION.comida.tint, color: SECCION.comida.ink }}>
        <Icono size={19} />
      </span>
      <span style={{ fontSize: 13.5, fontWeight: 650, color: TEXT, lineHeight: 1.25, letterSpacing: '-0.01em' }}>{label}</span>
    </button>
  );
}

function ActionChipMini({ icon, label, color, pastel, grad, onClick }) {
  // Chip compacto + tap instantáneo: usa onPointerDown para disparar al
  // primer touchstart sin esperar el click sintético de iOS. Llevamos un
  // ref del punto de inicio para descartar el tap si el dedo se movió
  // (evita falsos positivos cuando la hoja se scrollea).
  const startRef = useRef(null);
  return (
    <button
      onPointerDown={(e) => {
        startRef.current = { x: e.clientX, y: e.clientY, t: Date.now() };
      }}
      onPointerUp={(e) => {
        const s = startRef.current;
        startRef.current = null;
        if (!s) return;
        const dx = Math.abs(e.clientX - s.x);
        const dy = Math.abs(e.clientY - s.y);
        if (dx > 8 || dy > 8) return; // fue scroll, no tap
        e.preventDefault();
        onClick?.();
      }}
      onClick={(e) => e.preventDefault()}
      className="flex items-center gap-2.5 px-3 py-2.5 rounded-[22px] active:scale-[0.97]"
      style={{
        // El chip se queda BLANCO: el color de la hoja vive en el fondo
        // degradado de atrás, y los botones blancos recortados encima son
        // los que lo hacen ver premium. Teñirlos también ensuciaba la
        // rejilla.
        background: '#FFFFFF',
        border: '1px solid rgba(60,70,50,0.07)',
        boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)',
        transition: 'transform 0.08s ease-out',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent'
      }}>
      {/* Insignia en "squircle" con el MISMO lenguaje que las herramientas
          de la vista Hoy: degradado de color + icono de línea BLANCO. Si no
          llega `grad` cae al pastel viejo (compatibilidad). */}
      <div className="flex items-center justify-center rounded-[10px] shrink-0" style={{ width: 32, height: 32, background: grad || pastel || ACCENT_PASTEL, color: grad ? '#FFF' : (color || ACCENT_DARK), fontSize: typeof icon === 'string' ? 16 : undefined, lineHeight: 1 }}>
        {icon}
      </div>
      <div className="text-[12px] font-medium leading-tight text-left" style={{ color: TEXT, letterSpacing: '-0.01em' }}>{label}</div>
    </button>
  );
}

function DaySeparator({ date }) {
  return (
    <div className="flex items-center gap-3 my-5">
      <div className="flex-1 h-px" style={{ background: BORDER }} />
      <div className="px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold capitalize" style={{
        background: ACCENT_PASTEL + '60', color: ACCENT_DARK, letterSpacing: '0.05em'
      }}>
        {formatDate(date)}
      </div>
      <div className="flex-1 h-px" style={{ background: BORDER }} />
    </div>
  );
}

// Botón "ir al Recetario" — el mismo en la tarjeta de recetas y en los pies
// de las propuestas de proporciones, para que el camino al recetario se vea
// SIEMPRE igual y el cliente lo reconozca.
function BotonRecetario({ label, onClick, tono = ACCENT_DARK, v2 = v2Activa() }) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12px] font-bold active:scale-95 transition"
      style={{ background: v2 ? TEXT : tono, color: '#FFF', boxShadow: v2 ? 'none' : '0 4px 12px rgba(60,70,50,0.18)' }}>
      <BookOpen size={13} strokeWidth={2.3} /> {label}
    </button>
  );
}

// Query para el buscador del Recetario a partir de los alimentos que se
// acaban de proponer: "pechuga de pollo", "arroz"… El buscador ya descarta
// palabras vacías, así que se le pasan los nombres tal cual.
function queryDeItems(options = []) {
  const nombres = [];
  for (const o of options) {
    for (const it of (o.items || [])) {
      const n = String(it.name || '').trim().toLowerCase();
      if (n && !nombres.includes(n)) nombres.push(n);
    }
  }
  return nombres.slice(0, 3).join(' ');
}

// ── LA ACLARATORIA ────────────────────────────────────────────────────────
// Va al pie de TODA propuesta armada con los ingredientes favoritos del
// cliente (proporciones). Deja claro de dónde salen esas opciones y que el
// Recetario es otra cosa y sigue estando ahí — con esos mismos ingredientes
// o con otros. Sin esto, el cliente cree que la app solo sabe combinar su
// lista y nunca vuelve a abrir el recetario.
// `v2` llega del chat (que se pinta antes de que la visual se encienda); en
// el planificador se mira el documento.
// El aviso legal, en una línea: el coach es quien ajusta el plan. El texto
// completo sale con «Más» (antes era un párrafo en cada propuesta y sonaba a
// desconfianza en la propia app).
function AvisoCalculo({ texto }) {
  const [mas, setMas] = useState(false);
  return (
    <div data-aviso-calculo className="mt-3 pt-2.5 border-t text-[12px]" style={{ borderColor: BORDER_SOFT, color: TEXT_LIGHT, lineHeight: 1.5 }}>
      Cálculo orientativo · tu coach es quien ajusta tu plan.{' '}
      {mas ? <span>{texto}</span> : (
        <button type="button" onClick={() => setMas(true)} style={{ border: 0, background: 'none', padding: 0, fontFamily: 'inherit', fontSize: 'inherit', color: TEXT_MUTED, fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}>Más</button>
      )}
    </div>
  );
}

// Con la visual nueva, la explicación larga sale solo la PRIMERA vez (se
// lee una vez y luego estorba en el chat); después, una línea y los botones.
const NOTA_RECETARIO_VISTA = 'mt:notaRecetarioVista';
// Las opciones del chat: nombre, dos datos y «Anotar». Al tocar el nombre
// salen las cantidades. (Antes: cada alimento con su cifra y cuatro macros.)
function nombreOpcion(items) {
  const n = items.map(it => String(it.name || '').split(/[,(]/)[0].trim()).filter(Boolean).slice(0, 3).map((x, i) => (i ? x.toLowerCase() : x));
  return n.length < 2 ? (n[0] || 'Opción') : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`;
}
function OpcionesChat({ options, titulo, tipo = null, onAnotar, onAbrir, query }) {
  const [abierta, setAbierta] = useState(null);
  const [puestas, setPuestas] = useState({});
  return (
    <div data-opciones-chat>
      <div style={{ fontSize: 16, fontWeight: 750, color: TEXT, marginBottom: 2 }}>{titulo}</div>
      {options.map((opt, i) => (
        <div key={i} data-opcion={i} style={{ padding: '12px 0', borderBottom: '1px solid rgba(31,31,31,0.09)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" aria-expanded={abierta === i} onClick={() => setAbierta(a => (a === i ? null : i))} style={{ flex: 1, minWidth: 0, minHeight: 44, border: 0, background: 'none', padding: 0, textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer' }}>
              <span style={{ display: 'block', fontSize: 16, fontWeight: 700, color: TEXT, lineHeight: 1.25 }}>{nombreOpcion(opt.items)}</span>
              {opt.subtotal && <span className="num" style={{ display: 'block', fontSize: 14.5, color: TEXT_MUTED, marginTop: 2 }}>{Math.round(opt.subtotal.kcal || 0)} kcal, {Math.round(opt.subtotal.p || 0)} g de proteína</span>}
            </button>
            {onAnotar && <button type="button" data-anotar-opcion disabled={!!puestas[i]} onClick={() => { setPuestas(p => ({ ...p, [i]: true })); onAnotar(opt, tipo); }}
              style={{ flex: 'none', height: 44, padding: '0 18px', borderRadius: 999, border: 0, background: puestas[i] ? '#E1F0E4' : '#1F1F1F', color: puestas[i] ? '#24663A' : '#fff', fontFamily: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>{puestas[i] ? 'Anotada' : 'Anotar'}</button>}
          </div>
          {abierta === i && <div data-opcion-cantidades style={{ marginTop: 8 }}>{opt.items.map((it, j) => (
            <div key={j} className="num" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 14.5, color: TEXT_MUTED, padding: '3px 0' }}><span>{it.name}{it.amount ? `, ${it.amount}` : ''}</span><span>{Math.round(it.kcal || 0)} kcal</span></div>
          ))}</div>}
        </div>
      ))}
      {typeof onAbrir === 'function' && <button type="button" onClick={() => onAbrir(query ? { query } : {})} style={{ width: '100%', minHeight: 48, border: 0, background: 'none', padding: 0, display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'inherit', fontSize: 15.5, fontWeight: 650, color: TEXT, cursor: 'pointer' }}><ChefHat size={19} strokeWidth={1.9} /> {query ? 'Recetas con esto' : 'Ver el recetario'}</button>}
    </div>
  );
}

function NotaRecetario({ onAbrir, query = '', v2 = v2Activa() }) {
  const [larga] = useState(() => { try { return !(v2 && localStorage.getItem(NOTA_RECETARIO_VISTA)); } catch (e) { return true; } });
  useEffect(() => { if (v2 && larga) { try { localStorage.setItem(NOTA_RECETARIO_VISTA, '1'); } catch (e) { /* nada */ } } }, [v2, larga]);
  if (typeof onAbrir !== 'function') return null;
  return (
    <div className="mt-3 p-3 rounded-[16px]" data-nota-recetario={larga ? 'larga' : 'corta'} style={{
      background: v2 ? '#F4F1EB' : `linear-gradient(135deg, ${ACCENT_PASTEL}50, rgba(255,255,255,0.25))`,
      border: '1px solid rgba(255,255,255,0.6)',
    }}>
      <div className="text-[12px]" style={{ color: TEXT, lineHeight: 1.55 }}>
        {larga ? <>
          Esto va <strong>con lo que ya comes</strong>. En el <strong>Recetario</strong> hay platos completos, paso a paso.
        </> : null}
      </div>
      <div className="mt-2.5 flex items-center gap-2 flex-wrap">
        {query && <BotonRecetario v2={v2} label="Recetas con esto" onClick={() => onAbrir({ query })} />}
        {/* Un solo botón: el que busca con lo suyo; si no hay nada que buscar, el recetario entero. */}
        {!query && <button onClick={() => onAbrir({})}
          className="px-3 py-1.5 rounded-full text-[12px] font-semibold active:scale-95 transition"
          style={{ background: 'rgba(255,255,255,0.85)', color: TEXT, boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' }}>
          Ver todo el recetario
        </button>}
      </div>
    </div>
  );
}

// Con la visual nueva el chat usa la paleta de la marca: el verde de la
// sección solo en detalles (etiquetas, cifras), los bloques internos en crema
// neutra y los botones en grafito. Se pasa `v2` como prop y no se mira el
// documento: el chat se memoriza y se pinta antes de que la visual se encienda.
const PALETA_CHAT = { ACCENT, ACCENT_DARK, ACCENT_PASTEL, ACCENT_LIGHT, BORDER };
// Calendario de comidas con la visual nueva: fondo crema claro, tarjetas
// blancas con la sombra del Dash, el verde de Alimentación y cada macro en su
// color (los mismos del Dash).
const FONDO_V2 = '#F3F1EB';
const VERDE_V2 = '#2F7F45';
const SOMBRA_TARJETA_V2 = '0 1px 2px rgba(40,40,30,0.04), 0 6px 16px rgba(60,60,40,0.06)';
const COLOR_MACRO_V2 = { kcal: '#46965A', p: C_PROTEIN, c: C_CARBS, g: C_FAT };
const PALETA_CHAT_V2 = { ACCENT: '#46965A', ACCENT_DARK: '#2A6A3A', ACCENT_PASTEL: '#E9E5DB', ACCENT_LIGHT: '#F4F1EB', BORDER: 'rgba(31,31,31,0.12)' };
// Las burbujas, al estilo de las tarjetas del Dash: blancas, sin degradados
// ni bordes, sombra suave. Las del cliente en un verde muy tenue.
const CSS_CHAT_V2 = `
[data-chat-v2] .fade-up > .rounded-\\[22px\\] { background: #FFFFFF !important; border: none !important; border-radius: 20px 20px 20px 6px !important;
  box-shadow: 0 1px 2px rgba(40,40,30,0.05), 0 6px 18px rgba(60,60,40,0.07) !important; }
[data-chat-v2] .fade-up[data-rol="user"] > div { background: #E3F0E6 !important; box-shadow: none !important; border-radius: 20px 20px 6px 20px !important; }
[data-chat-v2] .shimmer-text { background-image: linear-gradient(90deg, #6B6B6B 0%, #2F7F45 50%, #6B6B6B 100%) !important; animation-duration: 2.6s !important; }
/* Todas las respuestas (consultas, opciones, avisos, resúmenes): menos aire
   y una jerarquía clara — etiqueta verde en mayúscula, título grande, texto
   legible y lo secundario en gris. Sin oliva. */
[data-chat-v2] .fade-up > .rounded-\\[22px\\] { padding: 12px 14px !important; line-height: 1.38 !important; font-size: 14.5px !important; }
[data-chat-v2] .fade-up > .rounded-\\[22px\\] .text-\\[11\\.5px\\].font-semibold { font-size: 12px !important; font-weight: 800 !important; letter-spacing: .01em; color: #2F7F45 !important; }
[data-chat-v2] .fade-up > .rounded-\\[22px\\] :is(.text-\\[10px\\], .text-\\[10\\.5px\\], .text-\\[11px\\], .text-\\[12px\\]) { font-size: 12.5px !important; line-height: 1.38 !important; }
[data-chat-v2] .fade-up > .rounded-\\[22px\\] :is(.text-xs, .text-\\[12\\.5px\\], .text-\\[13px\\]) { font-size: 14px !important; line-height: 1.38 !important; }
[data-chat-v2] .fade-up > .rounded-\\[22px\\] .text-base { font-size: 19px !important; font-weight: 800 !important; letter-spacing: -0.02em; }
[data-chat-v2] .fade-up > .rounded-\\[22px\\] .leading-relaxed { line-height: 1.42 !important; }
[data-chat-v2] .fade-up > .rounded-\\[22px\\] .italic { font-style: normal !important; }
[data-chat-v2] .fade-up > .rounded-\\[22px\\] :is(.mb-3, .mb-4) { margin-bottom: 8px !important; }
[data-chat-v2] .fade-up > .rounded-\\[22px\\] :is(.mt-3, .mt-4, .pt-3) { margin-top: 8px !important; }
[data-chat-v2] .fade-up > .rounded-\\[22px\\] .space-y-3 > * + * { margin-top: 8px !important; }
[data-chat-v2] .fade-up > .rounded-\\[22px\\] [style*="background: rgb(241, 239, 233)"] { background: #F6F4EF !important; border-radius: 14px !important; box-shadow: none !important; }
`;

// Visual nueva: la tarjeta de una comida registrada. Jerarquía clara y sin
// aire de más: arriba el momento (SNACK · 12:00) y las acciones; luego el
// total grande con sus macros; los alimentos en filas compactas; y abajo
// cómo va el día, con su barrita.
function TarjetaComidaV2({ e, isHistorical, goals, totals, quantityWarning, esFavorita, onFavorite, onEdit, onDelete }) {
  const r1 = (x) => fmt1(x ?? 0);
  const macros = (o, tam = 12.5) => (
    <span className="num" style={{ display: 'inline-flex', gap: 10, fontSize: tam, fontWeight: 700 }}>
      <span style={{ color: C_PROTEIN_TEXTO }}>P {r1(o.p)} g</span><span style={{ color: C_CARBS_TEXTO }}>C {r1(o.c)} g</span><span style={{ color: C_FAT_TEXTO }}>G {r1(o.g)} g</span>
    </span>
  );
  const meta = goals && goals.kcal ? goals.kcal : 0;
  const left = Math.round(meta - totals.kcal);
  const ratio = meta ? totals.kcal / meta : 0;
  const nota = left < 0 ? '' : ratio >= 0.95 ? '¡Meta del día cerrada!' : ratio >= 0.6 ? 'Vas muy bien' : ratio >= 0.3 ? 'Buen ritmo' : 'Quedó registrado';
  const boton = { border: 0, background: 'transparent', width: 44, height: 44, margin: '-8px 0', padding: 0, borderRadius: 99, cursor: 'pointer', display: 'grid', placeItems: 'center', flex: 'none' };
  return (
    <div className="flex justify-start fade-up">
      <div data-tarjeta-comida style={{ width: '100%', maxWidth: '92%', background: '#FFFFFF', borderRadius: '20px 20px 20px 6px', padding: '12px 14px 12px',
        boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)', fontFamily: 'inherit', lineHeight: 1.25 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.01em', color: '#2A6A3A', background: '#E3F0E6', padding: '4px 9px', borderRadius: 99 }}>{e.meal}</span>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: TEXT_LIGHT }}>{e.time}</span>
          <span style={{ flex: 1 }} />
          {onFavorite && <button onClick={() => onFavorite(e)} style={boton} aria-label={esFavorita ? 'Ya está en favoritos' : 'Guardar en favoritos'}><Star size={20} style={{ color: esFavorita ? C_CARBS : TEXT_LIGHT, fill: esFavorita ? C_CARBS : 'none' }} /></button>}
          {!isHistorical && <>
            <button onClick={() => onEdit(e.id)} style={boton} aria-label="Editar"><Pencil size={20} style={{ color: TEXT_MUTED }} /></button>
            <button onClick={() => onDelete(e.id)} style={boton} aria-label="Borrar"><Trash2 size={20} style={{ color: TEXT_MUTED }} /></button>
          </>}
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 12, rowGap: 2, marginTop: 8 }}>
          <span className="num" style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.03em', color: TEXT }}>{Math.round(e.kcal ?? 0)}<span style={{ fontSize: 14, fontWeight: 700, color: TEXT_MUTED, marginLeft: 3 }}>kcal</span></span>
          {macros(e, 13)}
        </div>
        {quantityWarning && (
          <div style={{ marginTop: 8, padding: '7px 10px', borderRadius: 12, background: '#FBF1E5', color: WARN, fontSize: 12.5, display: 'flex', gap: 6, alignItems: 'flex-start' }}>
            <Info size={13} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{quantityWarning} <button onClick={() => onEdit(e.id)} style={{ border: 0, background: 'none', padding: 0, color: WARN, textDecoration: 'underline', fontWeight: 700, fontFamily: 'inherit', fontSize: 12.5, cursor: 'pointer' }}>Ajustar cantidad</button></span>
          </div>
        )}
        <div style={{ marginTop: 8 }}>
          {e.items.map((it, i) => (
            <div key={i} data-alimento style={{ padding: '6px 0', borderTop: '1px solid #F0EDE6' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ flex: 1, minWidth: 0, fontSize: 14.5, fontWeight: 650, color: TEXT }}>
                  {it.name}{it.amount ? <span style={{ fontWeight: 500, color: TEXT_MUTED }}> · {it.amount}</span> : null}
                  {it.needs_quantity && <span style={{ fontSize: 12, fontWeight: 700, color: WARN }}> · estimado</span>}
                </span>
                <span className="num" style={{ fontSize: 13.5, fontWeight: 700, color: TEXT_MUTED, flex: 'none' }}>{it.kcal} kcal</span>
              </div>
              <div style={{ marginTop: 2 }}>{macros(it, 11.5)}</div>
            </div>
          ))}
        </div>
        {!isHistorical && meta > 0 && (
          <div style={{ marginTop: 6, paddingTop: 9, borderTop: '1px solid #F0EDE6' }}>
            <div style={{ height: 5, borderRadius: 99, background: '#EEEAE1', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${Math.min(100, Math.round(ratio * 100))}%`, borderRadius: 99, background: left < 0 ? '#D9A21E' : 'linear-gradient(90deg, #7CC492, #46965A)' }} />
            </div>
            <div className="num" style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 6, fontSize: 12.5 }}>
              <span style={{ color: TEXT_MUTED }}>Llevas <b style={{ color: TEXT }}>{Math.round(totals.kcal).toLocaleString('es-CO')}</b> de {Math.round(meta).toLocaleString('es-CO')} kcal</span>
              {nota && <span style={{ color: '#2A6A3A', fontWeight: 800, textAlign: 'right' }}>{nota}</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Chat (visual nueva): sin emojis y con jerarquía ─────────────────────
// La IA (y algunos textos viejos) traen emojis; en la visual nueva la
// iconografía es la de la marca, así que se quitan de todo lo que pinta el
// chat. Y el texto suelto se lee con jerarquía: **negritas**, listas con el
// punto de la marca y subtítulos cortos que terminan en «:».
const RE_EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\u20E3]/gu;
const sinEmoji = (t) => (typeof t === 'string'
  ? t.replace(RE_EMOJI, '').replace(/[ \t]{2,}/g, ' ').replace(/ +([,.;:!?)])/g, '$1').replace(/^[ \t]+|[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim()
  : t);
const limpiarEmojis = (x, prof = 0) => {
  if (typeof x === 'string') return sinEmoji(x);
  if (prof > 4 || x == null || typeof x !== 'object' || React.isValidElement(x)) return x;
  if (Array.isArray(x)) return x.map(v => limpiarEmojis(v, prof + 1));
  const o = {}; for (const k in x) o[k] = limpiarEmojis(x[k], prof + 1); return o;
};
const negritas = (t, k0) => String(t).split(/(\*\*[^*]+\*\*)/g).map((p, i) => (/^\*\*[^*]+\*\*$/.test(p)
  ? <b key={k0 + '-' + i} style={{ fontWeight: 700 }}>{p.slice(2, -2)}</b> : p));
function TextoChatV2({ texto }) {
  const lineas = String(texto || '').split('\n');
  return lineas.map((l, i) => {
    const vineta = l.match(/^\s*(?:[-•*·]|\d+[.)])\s+(.*)$/);
    if (vineta) return (
      <div key={i} style={{ display: 'flex', gap: 9, alignItems: 'baseline', margin: '3px 0' }}>
        <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 12, background: '#F2C94C', flex: 'none', transform: 'translateY(-2px)' }} />
        <span>{negritas(vineta[1], i)}</span>
      </div>
    );
    if (!l.trim()) return <div key={i} style={{ height: 8 }} />;
    const sub = l.trim().length <= 48 && /:$/.test(l.trim()) && !/\*\*/.test(l);
    if (sub) return <div key={i} style={{ fontSize: 13, fontWeight: 750, letterSpacing: '0.01em', color: TEXT, marginTop: i ? 6 : 0, marginBottom: 2 }}>{l.trim().slice(0, -1)}</div>;
    return <div key={i}>{negritas(l, i)}</div>;
  });
}

const MessageBubble = memo(function MessageBubble({ message: mensajeOriginal, onAnotarOpcion, goals, totals, entries, historyDetail, onEdit, onDelete, onFavorite, onAcceptFavSuggestion, onDismissFavSuggestion, onAcceptAutoFav, onDismissAutoFav, favoriteIngredients = [], onOpenPerformance, onSeparateAppended, favoriteSignatures, favSignature, onOpenLearning, onOpenRecetario, v2 = false }) {
  const message = v2 ? limpiarEmojis(mensajeOriginal) : mensajeOriginal;
  const { ACCENT, ACCENT_DARK, ACCENT_PASTEL, ACCENT_LIGHT, BORDER } = v2 ? PALETA_CHAT_V2 : PALETA_CHAT;
  // ── PROPUESTAS DEL RECETARIO ─────────────────────────────────────────
  // Tarjetas TOCABLES, no un párrafo de texto: cada receta abre su ficha
  // completa en el Recetario (pasos, porción ajustada, registrar). El chat
  // propone; el Recetario es donde se gestiona.
  if (message.isRecipeIdeas && message.data) {
    const { ask, entrada, slotLabel, slotKey, consulta = '', recetas = [], total = 0, totalRecetario, modo, titulo, slotComida, fecha } = message.data;
    const abrir = (arg) => onOpenRecetario?.(arg);
    // Recetas por su nombre (registrar, guardar como favorita o ver las favoritas).
    if (modo) {
      const elegir = (id) => window.dispatchEvent(new CustomEvent('mt:elegirReceta', { detail: { id, modo, slot: slotComida || null, fecha: fecha || null } }));
      return (
        <div className="flex justify-start fade-up">
          <div data-recetas-chat={modo} className="max-w-[92%] w-full p-4 rounded-[22px] rounded-bl-lg" style={{
            background: `linear-gradient(135deg, ${ACCENT_PASTEL}55, rgba(255,255,255,0.35)), rgba(255,255,255,0.96)`,
            border: '1px solid rgba(255,255,255,0.7)',
            boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 8px 24px rgba(96,102,72,0.14), 0 1px 4px rgba(0,0,0,0.05)',
          }}>
            <div className="flex items-center gap-2 mb-2.5">
              <div className="flex items-center justify-center rounded-[9px]" style={{ width: 22, height: 22, background: v2 ? ACCENT : `linear-gradient(135deg, #A9B87B, #6E7B45)` }}>
                {modo === 'comer' ? <BookOpen size={12} strokeWidth={2.3} style={{ color: '#FFF' }} /> : <StarV2 size={12} weight="fill" color="#FFF" />}
              </div>
              <span className="text-[12px] font-bold" style={{ color: ACCENT_DARK }}>{modo === 'comer' ? 'Recetario' : 'Recetas favoritas'}</span>
            </div>
            {titulo && <div className="text-[13.5px] mb-3" style={{ color: TEXT, lineHeight: 1.5 }}>{titulo}</div>}
            <div className="space-y-2">
              {recetas.map(r => (
                <button key={r.id} data-receta-chat={r.id} onClick={() => (modo === 'comer' || modo === 'favorita') ? elegir(r.id) : abrir({ id: r.id })}
                  className="w-full text-left p-3 rounded-[18px] flex items-center gap-3 active:scale-[0.98] transition"
                  style={{ background: '#FFFFFF', boxShadow: '0 1px 0 rgba(255,255,255,0.8) inset, 0 4px 14px rgba(96,102,72,0.12)' }}>
                  <span className="flex items-center justify-center rounded-[13px] flex-shrink-0" style={{ width: 42, height: 42, background: ACCENT_PASTEL + '70', fontSize: 21, color: ACCENT_DARK }}>{v2 ? <ChefHatV2 size={21} weight="regular" /> : r.icon}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[13.5px] font-bold truncate" style={{ color: TEXT, letterSpacing: '-0.01em' }}>{r.name}</span>
                    <span className="block text-[12px] mt-0.5" style={{ color: TEXT_LIGHT }}>{r.slot} · {r.time}</span>
                    <span className="block text-[12px] mt-1 num" style={{ color: TEXT_MUTED }}>
                      {r.kcal} kcal · <span style={{ color: C_PROTEIN_TEXTO }}>P{r.p}</span> <span style={{ color: C_CARBS_TEXTO }}>C{r.c}</span> <span style={{ color: C_FAT_TEXTO }}>G{r.g}</span>
                    </span>
                  </span>
                  {modo === 'comer' ? <span className="text-[12px] font-bold px-2.5 py-1.5 rounded-full flex-shrink-0" style={{ background: '#1F1F1F', color: '#FFF' }}>Registrar</span>
                    : modo === 'favorita' ? <StarV2 size={22} weight="regular" color="#1F1F1F" style={{ flexShrink: 0 }} />
                    : modo === 'hecha' ? <StarV2 size={22} weight="fill" color="#F2C94C" style={{ flexShrink: 0 }} />
                    : <ChevronRight size={17} style={{ color: TEXT_LIGHT, flexShrink: 0 }} />}
                </button>
              ))}
            </div>
            {(modo === 'hecha' || modo === 'favoritas') && (
              <div className="mt-3"><BotonRecetario v2={v2} label="Ver tus favoritas" onClick={() => abrir({ favoritas: true })} /></div>
            )}
          </div>
        </div>
      );
    }
    const nMas = Math.max(0, total - recetas.length);
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[92%] w-full p-4 rounded-[22px] rounded-bl-lg" style={{
          background: `linear-gradient(135deg, ${ACCENT_PASTEL}55, rgba(255,255,255,0.35)), rgba(255,255,255,0.96)`,
          border: '1px solid rgba(255,255,255,0.7)',
          boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 8px 24px rgba(96,102,72,0.14), 0 1px 4px rgba(0,0,0,0.05)',
        }}>
          <div className="flex items-center gap-2 mb-2.5">
            <div className="flex items-center justify-center rounded-[9px]" style={{ width: 22, height: 22, background: v2 ? ACCENT : `linear-gradient(135deg, #A9B87B, #6E7B45)` }}>
              <BookOpen size={12} strokeWidth={2.3} style={{ color: '#FFF' }} />
            </div>
            <span className="text-[12px] font-bold" style={{ color: ACCENT_DARK }}>
              Recetario
            </span>
          </div>

          {ask ? (
            <>
              <div className="text-[13.5px] mb-3" style={{ color: TEXT, lineHeight: 1.5 }}>
                Dime uno o dos ingredientes que tengas a mano — "pollo y arroz", "huevos", "salmón" — y te muestro las recetas que encajan con tu meta.
              </div>
              <div className="text-[12px] mb-3" style={{ color: TEXT_MUTED, lineHeight: 1.5 }}>
                O ábrelo y míralas todas{totalRecetario ? ` (${totalRecetario})` : ''}: puedes buscar por receta o por ingrediente, filtrar por comida y ver el paso a paso.
              </div>
              <BotonRecetario v2={v2} label={totalRecetario ? `Ver las ${totalRecetario} recetas` : 'Abrir el Recetario'} onClick={() => abrir({})} />
            </>
          ) : recetas.length === 0 ? (
            <>
              <div className="text-[13.5px] mb-3" style={{ color: TEXT, lineHeight: 1.5 }}>
                No encontré ninguna receta con <strong>{entrada}</strong>. Prueba con otro ingrediente, o ábrelo y busca directamente{totalRecetario ? ` entre las ${totalRecetario}` : ''}.
              </div>
              <BotonRecetario v2={v2} label="Abrir el Recetario" onClick={() => abrir({})} />
            </>
          ) : (
            <>
              <div className="text-[12px] mb-2.5" style={{ color: TEXT_MUTED, lineHeight: 1.5 }}>
                {entrada
                  ? <>Con <strong style={{ color: TEXT }}>{entrada}</strong>, del recetario te sirven {recetas.length === 1 ? 'esta' : 'estas'}.</>
                  : <>Del recetario, {slotLabel ? <>para <strong style={{ color: TEXT }}>{String(slotLabel).toLowerCase()}</strong></> : 'estas'} — las más rápidas primero.</>}
                {' '}Toca la que te guste y la abro completa.
              </div>
              <div className="space-y-2">
                {recetas.map(r => (
                  <button key={r.id} onClick={() => abrir({ id: r.id, query: consulta, slot: slotKey })}
                    className="w-full text-left p-3 rounded-[18px] flex items-center gap-3 active:scale-[0.98] transition"
                    style={{ background: '#FFFFFF', boxShadow: '0 1px 0 rgba(255,255,255,0.8) inset, 0 4px 14px rgba(96,102,72,0.12)' }}>
                    <span className="flex items-center justify-center rounded-[13px] flex-shrink-0" style={{ width: 42, height: 42, background: ACCENT_PASTEL + '70', fontSize: 21, color: ACCENT_DARK }}>{v2 ? <ChefHatV2 size={21} weight="regular" /> : r.icon}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13.5px] font-bold truncate" style={{ color: TEXT, letterSpacing: '-0.01em' }}>{r.name}</span>
                      <span className="block text-[12px] mt-0.5" style={{ color: TEXT_LIGHT }}>{r.slot} · {r.time}</span>
                      <span className="block text-[12px] mt-1 num" style={{ color: TEXT_MUTED }}>
                        {r.kcal} kcal · <span style={{ color: C_PROTEIN_TEXTO }}>P{r.p}</span> <span style={{ color: C_CARBS_TEXTO }}>C{r.c}</span> <span style={{ color: C_FAT_TEXTO }}>G{r.g}</span>
                      </span>
                      <span className="block text-[12px] mt-1 truncate" style={{ color: TEXT_LIGHT }}>
                        Lleva: {r.ing.join(', ')}{r.nIng > r.ing.length ? '…' : ''}
                      </span>
                    </span>
                    <ChevronRight size={17} style={{ color: TEXT_LIGHT, flexShrink: 0 }} />
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2 flex-wrap">
                <BotonRecetario v2={v2}
                  label={nMas > 0 ? `Ver las otras ${nMas}` : (totalRecetario ? `Ver las ${totalRecetario} recetas` : 'Abrir el Recetario')}
                  onClick={() => abrir(nMas > 0 ? { query: consulta, slot: slotKey } : {})} />
                {nMas > 0 && totalRecetario && (
                  <button onClick={() => abrir({})} className="text-[12px] font-semibold underline underline-offset-2" style={{ color: TEXT_MUTED }}>
                    o las {totalRecetario} completas
                  </button>
                )}
              </div>
              <div className="mt-3 pt-2.5 text-[12px]" style={{ borderTop: `1px solid ${BORDER_SOFT}`, color: TEXT_LIGHT, lineHeight: 1.5 }}>
                Son ideas, no las registré. Cada receta viene con su paso a paso y su porción ajustada a tu meta — desde ahí la registras con un toque. O dímelo por aquí y la anoto.
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (message.isAutoFavoriteSuggestion && message.suggestedKey) {
    const alreadyAdded = favoriteIngredients.includes(message.suggestedKey);
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[90%] p-4 rounded-[22px] rounded-bl-lg text-sm" style={{
          background: ACCENT_PASTEL + '40',
          boxShadow: '0 1px 0 rgba(255,255,255,0.7) inset, 0 8px 24px rgba(96,102,72,0.12), 0 1px 4px rgba(0,0,0,0.04)',
        }}>
          <div className="flex items-center gap-2 mb-2">
            <Star size={14} style={{ color: ACCENT_DARK }} />
            <span className="text-[12px] font-bold" style={{ color: ACCENT_DARK }}>Sugerencia</span>
          </div>
          {alreadyAdded ? (
            <div className="text-[13px]" style={{ color: TEXT, lineHeight: 1.5 }}>
              Agregué <strong>{message.suggestedName}</strong> a tus ingredientes favoritos.
            </div>
          ) : (
            <>
              <div className="text-[13px] mb-3" style={{ color: TEXT, lineHeight: 1.5 }}>
                Noto que registras <strong>{message.suggestedName}</strong> con frecuencia. ¿Lo agrego a tu lista de ingredientes favoritos para usarlo en "Arma mi día"?
              </div>
              <div className="flex gap-2">
                <button onClick={() => onAcceptAutoFav(message.suggestedKey)}
                  className="flex-1 py-2 rounded-xl text-[12px] font-semibold active:scale-95"
                  style={{ background: '#1F1F1F', color: '#fff' }}>
                  Sí, agregar
                </button>
                <button onClick={() => onDismissAutoFav(message.suggestedKey)}
                  className="flex-1 py-2 rounded-xl text-[12px] font-semibold active:scale-95"
                  style={{ background: '#FFFFFF', color: TEXT_MUTED, border: `1px solid ${BORDER}` }}>
                  No, gracias
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (message.isFavSuggestion) {
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[90%] p-4 rounded-[22px] rounded-bl-lg text-sm" style={{
          background: ACCENT_PASTEL + '40',
          boxShadow: '0 1px 0 rgba(255,255,255,0.7) inset, 0 8px 24px rgba(96,102,72,0.12), 0 1px 4px rgba(0,0,0,0.04)',
        }}>
          <div className="flex items-center gap-2 mb-2">
            <ChefHat size={14} style={{ color: ACCENT_DARK }} />
            <span className="text-[12px] font-bold" style={{ color: ACCENT_DARK }}>Sugerencia</span>
          </div>
          <div className="text-[13px] mb-3" style={{ color: TEXT, lineHeight: 1.5 }}>{message.content}</div>
          <div className="flex gap-2">
            <button onClick={onAcceptFavSuggestion}
              className="flex-1 py-2 rounded-xl text-[12px] font-semibold transition active:scale-95"
              style={{ background: '#1F1F1F', color: '#fff' }}>
              Sí, configurar
            </button>
            <button onClick={onDismissFavSuggestion}
              className="flex-1 py-2 rounded-xl text-[12px] font-semibold transition active:scale-95"
              style={{ background: '#FFFFFF', color: TEXT_MUTED, border: `1px solid ${BORDER}` }}>
              Más tarde
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (message.isDaySeparator) return <DaySeparator date={message.date} />;

  if (message.isInfo) {
    return (
      <div className="flex justify-center fade-up">
        <div className="px-4 py-2 rounded-full text-[12px] font-medium flex items-center gap-2" style={{
          background: ACCENT_PASTEL + '50', color: ACCENT_DARK, letterSpacing: '0.01em',
        }}>
          <CheckCircle2 size={12} strokeWidth={2.2} />
          {message.content}
        </div>
      </div>
    );
  }

  // Anuncio oficial (aviso del coach, actualización de la app, recordatorio
  // de Aprendizaje). Color propio — azul humo — para que destaque del chat
  // blanco sin confundirse con las confirmaciones oliva.
  if (message.isAnnouncement) {
    // UN COLOR POR TIPO de aviso (rediseño v3): el cliente aprende a leerlos
    // de un vistazo. Coach = oliva · Aprendizaje = azul agua · Pago = miel
    // (vencido = rojo suave) · Atención = ámbar · resto = azul humo.
    const tagLow = String(message.tag || '').toLowerCase();
    const tone = /venc/.test(tagLow) ? { tint: '#EBC6BE', ink: '#9C3E30', icon: DANGER }
      : /pago|corte|mensualidad/.test(tagLow) ? { tint: '#E8D9B4', ink: '#8A6A2A', icon: '#C9A45D' }
      : /aprend|recurso/.test(tagLow) ? { tint: '#C4DEE9', ink: '#2E6A8A', icon: C_WATER }
      : /coach|meta|recordatorio/.test(tagLow) ? { tint: ACCENT_PASTEL, ink: ACCENT_DARK, icon: ACCENT }
      : /atenci|alerta|ojo/.test(tagLow) ? { tint: '#EBD3B0', ink: '#8F5716', icon: WARN }
      : { tint: C_FAT_PASTEL, ink: C_FAT, icon: C_FAT };
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[92%] px-4 py-3.5 rounded-[22px] rounded-bl-lg text-[14px]" style={{
          // Glass premium: sin bordes sólidos — vidrio con el tinte del tipo,
          // hairline translúcido, brillo interior y sombra suave del acento.
          background: `linear-gradient(135deg, ${tone.tint}55, ${tone.tint}22), rgba(255,255,255,0.94)`,
          border: '1px solid rgba(255,255,255,0.65)',
          boxShadow: `0 1px 0 rgba(255,255,255,0.85) inset, 0 8px 24px ${tone.icon}2E, 0 1px 4px rgba(0,0,0,0.05)`,
          lineHeight: 1.45,
        }}>
          <div className="flex items-center gap-1.5 mb-1.5">
            <Megaphone size={13} strokeWidth={2.2} style={{ color: tone.icon }} />
            <span className="text-[12px] font-bold" style={{ color: tone.ink }}>
              {message.tag || 'Aviso'}
            </span>
          </div>
          {/* whitespace-pre-line: los avisos largos se escriben en párrafos
              y hay que respetarlos (un muro de texto no se lee). */}
          {lote25()
            ? <TextoPlegable texto={message.content} />
            : <div className="whitespace-pre-line" style={{ color: TEXT, fontWeight: 500 }}>{message.content}</div>}
          {message.showRecetarioButton && typeof onOpenRecetario === 'function' && (
            <button onClick={() => onOpenRecetario({})}
              className="mt-2.5 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold active:scale-95 transition"
              style={{ background: v2 ? TEXT : ACCENT_DARK, color: '#fff' }}>
              <BookOpen size={13} /> Abrir el Recetario
            </button>
          )}
          {message.showLearnButton && typeof onOpenLearning === 'function' && (
            <button onClick={() => onOpenLearning(message.learnTarget)}
              className="mt-2.5 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold active:scale-95 transition"
              style={{ background: C_FAT, color: '#fff' }}>
              <GraduationCap size={13} /> {message.learnLabel || 'Abrir Aprendizaje'}
            </button>
          )}
        </div>
      </div>
    );
  }

  // Guardado SOLO como favorito (no cuenta en el día): tarjeta que deja
  // constancia visible de la acción sin sumar al contador.
  if (message.isFavoriteOnly && message.data) {
    const d = message.data;
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[92%] p-4 rounded-[22px] rounded-bl-lg text-sm" style={{
          background: '#FFFFFF',
          boxShadow: '0 1px 0 rgba(255,255,255,0.85) inset, 0 8px 24px rgba(212,181,129,0.22), 0 1px 4px rgba(0,0,0,0.05)',
        }}>
          <div className="flex items-center gap-1.5 mb-2">
            <Star size={13} strokeWidth={2.2} style={{ color: C_CARBS_TEXTO, fill: C_CARBS }} />
            <span className="text-[12px] font-bold" style={{ color: C_CARBS_TEXTO }}>
              Guardado en favoritos · no cuenta en tu día
            </span>
          </div>
          <div className="text-[14px] font-semibold mb-1" style={{ color: TEXT }}>{d.name}</div>
          <div className="text-[12px] mb-2" style={{ color: TEXT_MUTED }}>
            {(d.items || []).map(it => `${it.name}${it.amount ? ' · ' + it.amount : ''}`).join(' · ')}
          </div>
          <div className="flex gap-3 text-xs num mb-2">
            <span style={{ color: ACCENT, fontWeight: 600 }}>{Math.round(d.kcal || 0)} kcal</span>
            <span style={{ color: C_PROTEIN_TEXTO }}>P {Math.round(d.p || 0)}g</span>
            <span style={{ color: C_CARBS_TEXTO }}>C {Math.round(d.c || 0)}g</span>
            <span style={{ color: C_FAT_TEXTO }}>G {Math.round(d.g || 0)}g</span>
          </div>
          <div className="text-[12px]" style={{ color: TEXT_LIGHT, lineHeight: 1.5 }}>
            {d.removedFromDay ? 'La saqué de tu contador del día — tus totales ya no la incluyen. ' : ''}
            Quedó como receta en Herramientas → Menús favoritos (ahí puedes renombrarla).
          </div>
        </div>
      </div>
    );
  }

  if (message.role === 'user') {
    return (
      <div className="flex justify-end fade-up" data-rol="user">
        <div className="max-w-[85%] px-4 py-3 rounded-[22px] rounded-br-lg text-[15px]" style={{
          background: ACCENT_PASTEL, color: TEXT, fontWeight: 500, lineHeight: 1.4,
          boxShadow: '0 0 0 1px rgba(74,82,56,0.10) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 18px rgba(60,66,42,0.10)'
        }}>
          {message.content}
        </div>
      </div>
    );
  }

  // El card "isWelcomeHints" con la lista de hints + botón "¿Qué puedo hacer aquí?"
  // se eliminó por pedido del usuario: ya no aporta y duplica lo que está en
  // Herramientas. Los mensajes marcados como isWelcomeHints caen al render normal
  // de assistant abajo y se ven como un saludo simple.

  if (message.isWater) {
    return (
      <div className="flex justify-start fade-up">
        <div className="px-4 py-2.5 rounded-[22px] rounded-bl-lg text-sm flex items-center gap-2" style={{
          background: '#FFFFFF',
          boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)'
        }}>
          <Droplet size={14} style={{ color: C_WATER }} />
          <span style={{ color: TEXT }}>+{message.ml} ml registrados</span>
        </div>
      </div>
    );
  }

  if (message.isMacroQuery && message.data) {
    const d = message.data;
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[85%] p-4 rounded-[22px] rounded-bl-lg text-sm" style={{
          background: '#FFFFFF',
          boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)'
        }}>
          <div className="flex items-center gap-2 mb-2">
            <Info size={12} style={{ color: ACCENT }} />
            <span className="text-[12px] font-semibold" style={{ color: ACCENT }}>Consulta nutricional</span>
          </div>
          <div className="text-base font-semibold mb-1" style={{ color: TEXT }}>{d.food}</div>
          <div className="text-xs num mb-2" style={{ color: TEXT_LIGHT }}>{d.amount}</div>
          <div className="flex gap-3 text-xs num">
            <span style={{ color: ACCENT, fontWeight: 600 }}>{fmt0(d.kcal)} kcal</span>
            <span style={{ color: C_PROTEIN_TEXTO }}>P {fmt1(d.p)} g</span>
            <span style={{ color: C_CARBS_TEXTO }}>C {fmt1(d.c)} g</span>
            <span style={{ color: C_FAT_TEXTO }}>G {fmt1(d.g)} g</span>
          </div>
          <div className="mt-2 text-[12px] italic" style={{ color: TEXT_LIGHT }}>
            Consulta informativa — no se registra.
          </div>
        </div>
      </div>
    );
  }

  if (message.isRetroAdvice && message.data) {
    const d = message.data;
    const adjustments = Array.isArray(d.adjustments) ? d.adjustments : [];
    const after = d.estimated_totals_after || {};
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[92%] p-4 rounded-[22px] rounded-bl-lg text-sm" style={{
          background: 'rgba(255,255,255,0.95)',
          boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)'
        }}>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles size={12} style={{ color: ACCENT }} />
            <span className="text-[12px] font-semibold" style={{ color: ACCENT }}>Análisis y ajuste sugerido</span>
          </div>
          {d.summary && (
            <div className="text-[13px] mb-3 leading-relaxed" style={{ color: TEXT }}>{d.summary}</div>
          )}
          <div className="space-y-3">
            {adjustments.map((a, idx) => {
              const items = Array.isArray(a.suggested_items) ? a.suggested_items : [];
              const totalK = items.reduce((s, it) => s + (it.kcal || 0), 0);
              const totalP = items.reduce((s, it) => s + (it.p || 0), 0);
              const totalC = items.reduce((s, it) => s + (it.c || 0), 0);
              const totalG = items.reduce((s, it) => s + (it.g || 0), 0);
              const entryShaped = {
                id: Date.now() + idx,
                meal: a.meal || 'comida',
                items: items.map(it => ({
                  name: it.name, amount: it.amount,
                  kcal: it.kcal || 0, p: it.p || 0, c: it.c || 0, g: it.g || 0
                })),
                kcal: totalK, p: totalP, c: totalC, g: totalG,
                time: ''
              };
              return (
                <div key={idx} className="p-3 rounded-xl" style={{ background: SURFACE_2, boxShadow: '0 1px 0 rgba(255,255,255,0.85) inset, 0 3px 12px rgba(60,70,50,0.08)' }}>
                  <div className="text-[12px] font-semibold mb-1" style={{ color: TEXT_MUTED }}>{a.meal || 'comida'}</div>
                  {a.original_summary && (
                    <div className="text-[12px] mb-1.5" style={{ color: TEXT_LIGHT }}>Original: {a.original_summary}</div>
                  )}
                  <div className="text-[12px] font-semibold mb-1" style={{ color: TEXT }}>Sugerido:</div>
                  <ul className="text-[12px] mb-2 space-y-0.5" style={{ color: TEXT }}>
                    {items.map((it, j) => (
                      <li key={j}>• {it.name}{it.amount ? ` — ${it.amount}` : ''}</li>
                    ))}
                  </ul>
                  <div className="flex gap-3 text-[12px] num mb-2">
                    <span style={{ color: ACCENT, fontWeight: 600 }}>{fmt0(totalK)} kcal</span>
                    <span style={{ color: C_PROTEIN_TEXTO }}>P {fmt1(totalP)}</span>
                    <span style={{ color: C_CARBS_TEXTO }}>C {fmt1(totalC)}</span>
                    <span style={{ color: C_FAT_TEXTO }}>G {fmt1(totalG)}</span>
                  </div>
                  {a.change_note && (
                    <div className="text-[12px] italic mb-2" style={{ color: TEXT_MUTED }}>{a.change_note}</div>
                  )}
                  {items.length > 0 && onFavorite && (
                    <button onClick={() => onFavorite(entryShaped)}
                      className="text-[12px] font-semibold py-1.5 px-3 rounded-full"
                      style={{ background: ACCENT, color: '#fff' }}>
                      Guardar como favorito
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {(after.kcal || after.p || after.c || after.g) && (
            <div className="mt-3 pt-3 border-t" style={{ borderColor: BORDER_SOFT }}>
              <div className="text-[12px] font-semibold mb-1" style={{ color: TEXT_MUTED }}>Quedarías hoy en</div>
              <div className="flex gap-3 text-[12px] num">
                <span style={{ color: ACCENT, fontWeight: 600 }}>{fmt0(after.kcal)} kcal</span>
                <span style={{ color: C_PROTEIN_TEXTO }}>P {fmt1(after.p)}</span>
                <span style={{ color: C_CARBS_TEXTO }}>C {fmt1(after.c)}</span>
                <span style={{ color: C_FAT_TEXTO }}>G {fmt1(after.g)}</span>
              </div>
            </div>
          )}
          {d.tip && (
            <div className="mt-3 text-[12px] italic leading-relaxed" style={{ color: TEXT_MUTED }}>{v2 ? '' : '💡 '}{d.tip}</div>
          )}
          <div className="mt-3 text-[12px] italic" style={{ color: TEXT_LIGHT }}>
            Solo aprendizaje — no se modifica tu registro de hoy.
          </div>
        </div>
      </div>
    );
  }

  // Ajuste sugerido para favoritos. Visualmente parecido al de retro_advice pero
  // enfocado en los menús/días guardados — el cliente puede guardar la versión
  // ajustada como un favorito nuevo (no pisa el original).
  if (message.isAdjustFavorites && message.data) {
    const d = message.data;
    const adjustments = Array.isArray(d.adjustments) ? d.adjustments : [];
    const after = d.estimated_totals_after || {};
    const current = d.current_totals || {};
    const goal = d.goal || {};
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[92%] p-4 rounded-[22px] rounded-bl-lg text-sm" style={{
          background: 'rgba(255,255,255,0.95)',
          boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)'
        }}>
          <div className="flex items-center gap-2 mb-2">
            <Star size={12} style={{ color: C_CARBS_TEXTO }} />
            <span className="text-[12px] font-semibold" style={{ color: C_CARBS_TEXTO }}>Ajuste de tus favoritos</span>
          </div>
          {d.summary && (
            <div className="text-[13px] mb-2 leading-relaxed" style={{ color: TEXT }}>{d.summary}</div>
          )}
          {d.logic && (
            <div className="text-[12px] mb-3 p-2.5 rounded-lg leading-relaxed" style={{ background: ACCENT_LIGHT, color: ACCENT_DARK }}>
              <span className="font-semibold">Cómo lo ajusté: </span>{d.logic}
            </div>
          )}
          {(current.kcal || goal.kcal) && (
            <div className="mb-3 p-2.5 rounded-lg" style={{ background: SURFACE_2, boxShadow: '0 1px 0 rgba(255,255,255,0.85) inset, 0 3px 12px rgba(60,70,50,0.08)' }}>
              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <div>
                  <div className="text-[12px]" style={{ color: TEXT_LIGHT }}>Suma actual</div>
                  <div className="num" style={{ color: TEXT }}>{fmt0(current.kcal)} kcal · P{fmt1(current.p)} C{fmt1(current.c)} G{fmt1(current.g)}</div>
                </div>
                <div>
                  <div className="text-[12px]" style={{ color: TEXT_LIGHT }}>Meta</div>
                  <div className="num" style={{ color: TEXT }}>{fmt0(goal.kcal)} kcal · P{fmt1(goal.p)} C{fmt1(goal.c)} G{fmt1(goal.g)}</div>
                </div>
              </div>
            </div>
          )}
          <div className="space-y-3">
            {adjustments.map((a, idx) => {
              const items = Array.isArray(a.suggested_items) ? a.suggested_items : [];
              const totalK = a.kcal || items.reduce((s, it) => s + (it.kcal || 0), 0);
              const totalP = a.p || items.reduce((s, it) => s + (it.p || 0), 0);
              const totalC = a.c || items.reduce((s, it) => s + (it.c || 0), 0);
              const totalG = a.g || items.reduce((s, it) => s + (it.g || 0), 0);
              const entryShaped = {
                id: Date.now() + idx,
                meal: a.favorite_type === 'day' ? 'comida' : (a.favorite_name || 'comida'),
                items: items.map(it => ({
                  name: it.name, amount: it.amount,
                  kcal: it.kcal || 0, p: it.p || 0, c: it.c || 0, g: it.g || 0
                })),
                kcal: totalK, p: totalP, c: totalC, g: totalG,
                time: ''
              };
              return (
                <div key={idx} className="p-3 rounded-xl" style={{ background: SURFACE_2, boxShadow: '0 1px 0 rgba(255,255,255,0.85) inset, 0 3px 12px rgba(60,70,50,0.08)' }}>
                  <div className="flex items-center gap-1.5 mb-1">
                    <Star size={11} style={{ color: C_CARBS_TEXTO }} />
                    <span className="text-[12px] font-semibold" style={{ color: TEXT }}>{a.favorite_name || 'Favorito'}</span>
                  </div>
                  {a.original_summary && (
                    <div className="text-[12px] mb-1.5" style={{ color: TEXT_LIGHT }}>Original: {a.original_summary}</div>
                  )}
                  <div className="text-[12px] font-semibold mb-1" style={{ color: TEXT }}>Versión ajustada:</div>
                  <ul className="text-[12px] mb-2 space-y-0.5" style={{ color: TEXT }}>
                    {items.map((it, j) => (
                      <li key={j}>• {it.name}{it.amount ? ` — ${it.amount}` : ''}</li>
                    ))}
                  </ul>
                  <div className="flex gap-3 text-[12px] num mb-2">
                    <span style={{ color: ACCENT, fontWeight: 600 }}>{fmt0(totalK)} kcal</span>
                    <span style={{ color: C_PROTEIN_TEXTO }}>P {fmt1(totalP)}</span>
                    <span style={{ color: C_CARBS_TEXTO }}>C {fmt1(totalC)}</span>
                    <span style={{ color: C_FAT_TEXTO }}>G {fmt1(totalG)}</span>
                  </div>
                  {a.change_note && (
                    <div className="text-[12px] italic mb-2" style={{ color: TEXT_MUTED }}>{a.change_note}</div>
                  )}
                  {items.length > 0 && onFavorite && (
                    <button onClick={() => onFavorite(entryShaped)}
                      className="text-[12px] font-semibold py-1.5 px-3 rounded-full"
                      style={{ background: C_CARBS, color: '#fff' }}>
                      Guardar versión ajustada
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {(after.kcal || after.p || after.c || after.g) && (
            <div className="mt-3 pt-3 border-t" style={{ borderColor: BORDER_SOFT }}>
              <div className="text-[12px] font-semibold mb-1" style={{ color: TEXT_MUTED }}>Suma ajustada</div>
              <div className="flex gap-3 text-[12px] num">
                <span style={{ color: ACCENT, fontWeight: 600 }}>{fmt0(after.kcal)} kcal</span>
                <span style={{ color: C_PROTEIN_TEXTO }}>P {fmt1(after.p)}</span>
                <span style={{ color: C_CARBS_TEXTO }}>C {fmt1(after.c)}</span>
                <span style={{ color: C_FAT_TEXTO }}>G {fmt1(after.g)}</span>
              </div>
              {(() => {
                const tgt = d.target && d.target.kcal ? d.target : goal;
                if (!tgt || !tgt.kcal) return null;
                const dk = Math.round((after.kcal || 0) - tgt.kcal);
                const onTarget = Math.abs(dk) <= tgt.kcal * 0.04;
                return (
                  <div className="text-[12px] mt-1.5 font-medium" style={{ color: onTarget ? SUCCESS : WARN }}>
                    {onTarget ? '✓ Cuadra con el objetivo' : `${dk > 0 ? '+' : ''}${dk} kcal vs objetivo (${fmt0(tgt.kcal)})`}
                  </div>
                );
              })()}
            </div>
          )}
          {d.tip && (
            <div className="mt-3 text-[12px] italic leading-relaxed" style={{ color: TEXT_MUTED }}>{v2 ? '' : '💡 '}{d.tip}</div>
          )}
          <div className="mt-3 text-[12px] italic" style={{ color: TEXT_LIGHT }}>
            Propuesta visual — tus favoritos originales siguen guardados intactos.
          </div>
        </div>
      </div>
    );
  }

  if (message.isLogged && message.entryId) {
    let e = entries.find(x => x.id === message.entryId);
    let isHistorical = false;
    if (!e && historyDetail) {
      for (const dayEntries of Object.values(historyDetail)) {
        const found = (dayEntries || []).find(x => x.id === message.entryId);
        if (found) { e = found; isHistorical = true; break; }
      }
    }
    if (!e) {
      // Hide orphan messages silently (no more "Comida eliminada" ghost)
      return null;
    }
    if (v2) return (
      <TarjetaComidaV2 e={e} isHistorical={isHistorical} goals={goals} totals={totals} quantityWarning={message.quantityWarning}
        esFavorita={!!(favoriteSignatures && favSignature && favoriteSignatures.has(favSignature(e)))}
        onFavorite={onFavorite} onEdit={onEdit} onDelete={onDelete} />
    );
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[90%] p-4 rounded-[22px] rounded-bl-lg text-sm w-full" style={{
          background: '#FFFFFF',
          boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)'
        }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1 rounded-full" style={{ background: ACCENT_PASTEL + '60' }}>
                <CheckCircle2 size={11} style={{ color: ACCENT_DARK }} strokeWidth={2.2} />
              </div>
              <span className="text-[12px] font-semibold" style={{ color: ACCENT_DARK }}>{e.meal}</span>
              <span className="text-[12px]" style={{ color: TEXT_LIGHT }}>{e.time}</span>
            </div>
            <div className="flex gap-1">
              {(() => { const isFav = favoriteSignatures && favSignature && favoriteSignatures.has(favSignature(e)); return (
              <button onClick={() => onFavorite(e)} className="w-11 h-11 -my-2 grid place-items-center rounded-full hover:bg-black/5 transition" title={isFav ? 'Ya está en favoritos' : 'Guardar en favoritos'}>
                <Star size={12} style={{ color: isFav ? C_CARBS : TEXT_LIGHT, fill: isFav ? C_CARBS : 'none' }} />
              </button>
              ); })()}
              {!isHistorical && (
                <>
                  <button onClick={() => onEdit(e.id)} className="w-11 h-11 -my-2 grid place-items-center rounded-full hover:bg-black/5 transition">
                    <Pencil size={12} style={{ color: TEXT_LIGHT }} />
                  </button>
                  <button onClick={() => onDelete(e.id)} className="w-11 h-11 -my-2 grid place-items-center rounded-full hover:bg-black/5 transition">
                    <Trash2 size={12} style={{ color: TEXT_LIGHT }} />
                  </button>
                </>
              )}
            </div>
          </div>

          {message.quantityWarning && (
            <div className="mb-3 p-2.5 rounded-xl flex items-start gap-2 text-[12px]" style={{
              background: '#FBF1E5', color: WARN
            }}>
              <Info size={12} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <span>{message.quantityWarning}</span>
                <button onClick={() => onEdit(e.id)} className="ml-1 underline font-medium">Ajustar cantidad</button>
              </div>
            </div>
          )}

          <div className="space-y-1.5 mb-3">
            {e.items.map((it, i) => (
              <div key={i} className="text-xs">
                <div className="flex justify-between gap-3">
                  <span style={{ color: TEXT }}>
                    {it.name}{it.amount ? ` · ${it.amount}` : ''}
                    {it.needs_quantity && <span className="ml-1 text-[12px]" style={{ color: WARN }}>· estimado</span>}
                  </span>
                  <span className="num" style={{ color: TEXT_LIGHT }}>{it.kcal} kcal</span>
                </div>
                {/* Macros por ingrediente: en comidas de varios alimentos el
                    total no deja ver QUÉ aporta cada cosa — con esto el
                    cliente aprende y sabe qué ajustar. */}
                <div className="flex gap-2.5 text-[12px] num mt-0.5">
                  <span style={{ color: C_PROTEIN_TEXTO }}>P {fmt1(it.p ?? 0)} g</span>
                  <span style={{ color: C_CARBS_TEXTO }}>C {fmt1(it.c ?? 0)} g</span>
                  <span style={{ color: C_FAT_TEXTO }}>G {fmt1(it.g ?? 0)} g</span>
                </div>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t" style={{ borderColor: BORDER_SOFT }}>
            <div className="flex justify-between text-xs">
              <span style={{ color: TEXT_MUTED }}>Total comida</span>
              <span className="num font-medium" style={{ color: ACCENT_DARK }}>{Math.round(e.kcal ?? 0)} kcal</span>
            </div>
            <div className="flex gap-3 text-[12px] mt-1 num">
              <span style={{ color: C_PROTEIN_TEXTO }}>P {fmt1(e.p)} g</span>
              <span style={{ color: C_CARBS_TEXTO }}>C {fmt1(e.c)} g</span>
              <span style={{ color: C_FAT_TEXTO }}>G {fmt1(e.g)} g</span>
            </div>
          </div>
          {!isHistorical && (
            <div className="mt-3 pt-3 border-t text-[12px] num" style={{ borderColor: BORDER_SOFT, color: TEXT_LIGHT }}>
              {(() => {
                const left = Math.round(goals.kcal - totals.kcal);
                const ratio = totals.kcal / (goals.kcal || 1);
                // Una frase corta que acompañe al dato. Registrar y que solo
                // te devuelvan números se siente frío; pero pasarse de la meta
                // NO se celebra: ahí el mensaje es de ajuste, no de ánimo.
                const nota = left < 0 ? 'Sin drama: mañana ajustas'
                  : ratio >= 0.95 ? '¡Meta del día cerrada!'
                  : ratio >= 0.6 ? 'Vas muy bien'
                  : ratio >= 0.3 ? 'Buen ritmo'
                  : 'Bien ahí, quedó registrado';
                const base = left > 0 ? `Llevas ${Math.round(totals.kcal)} kcal · te quedan ${left} disponibles`
                  : left === 0 ? `Llevas ${Math.round(totals.kcal)} kcal · meta del día alcanzada`
                  : `Llevas ${Math.round(totals.kcal)} kcal · ${Math.abs(left)} sobre la meta`;
                return (
                  <>
                    {base}
                    <span style={{ color: ACCENT_DARK, fontWeight: 700 }}> · {nota}</span>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (v2 && (message.isMealSuggestion || message.isGapSuggestions) && message.data && !message.data.missingFavorites && (message.data.options || []).length) {
    const { options, mealType, gaps = [] } = message.data;
    const falta = message.isGapSuggestions ? gaps.filter(g => g.remaining > 0 && g.goal > 0 && g.remaining / g.goal >= 0.1).slice(0, 2).map(g => `${Math.round(g.remaining)} ${g.unit} de ${g.label}`) : [];
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[94%] w-full" style={{ background: '#FFFFFF', borderRadius: 24, borderBottomLeftRadius: 8, padding: '16px 16px 8px', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' }}>
          {falta.length > 0 && <div style={{ fontSize: 15, color: TEXT, marginBottom: 10 }}>Hoy te faltan <b>{falta.join(' y ')}</b>.</div>}
          <OpcionesChat options={options} titulo="Con lo que sueles comer" tipo={mealType || null} onAnotar={onAnotarOpcion} onAbrir={onOpenRecetario} query={queryDeItems(options)} />
          <AvisoCalculo texto="Es un cálculo con los ingredientes que registraste como habituales. Para criterio personalizado, consulta con tu coach." />
        </div>
      </div>
    );
  }

  if (message.isMealSuggestion && message.data) {
    const { options = [], missingFavorites, mealType, remaining } = message.data;
    const mealLabel = mealType ? mealType.charAt(0).toUpperCase() + mealType.slice(1) : 'Comida';
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[92%] p-4 rounded-[22px] rounded-bl-lg text-sm w-full" style={{
          background: '#FFFFFF',
          boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)'
        }}>
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1 rounded-full" style={{ background: ACCENT_PASTEL + '60' }}>
              <ChefHat size={11} style={{ color: ACCENT_DARK }} strokeWidth={2.2} />
            </div>
            <span className="text-[12px] font-semibold" style={{ color: ACCENT_DARK }}>{mealLabel} · con lo que sueles comer</span>
          </div>

          {missingFavorites ? (
            <div className="p-3 rounded-xl text-[12.5px]" style={{ background: ACCENT_PASTEL + '30', color: TEXT, lineHeight: 1.55 }}>
              Para sugerirte opciones con lo que comes habitualmente, necesito que primero configures tus alimentos favoritos en <strong>Mis ingredientes</strong> (desde Herramientas).
              <div className="mt-2 text-[12px]" style={{ color: TEXT_MUTED }}>
                Cuanto más completa esté tu lista de ingredientes saludables, mejores opciones puedo darte. Para criterio personalizado, también puedes consultar con tu coach.
              </div>
            </div>
          ) : options.length === 0 ? (
            <div className="p-3 rounded-xl text-[12.5px]" style={{ background: ACCENT_PASTEL + '30', color: TEXT, lineHeight: 1.55 }}>
              Con la lista actual de ingredientes no puedo armar opciones para esa comida. Agrega más alimentos en <strong>Mis ingredientes</strong> y te doy mejores propuestas.
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                {options.map((opt, i) => (
                  <div key={i} className="p-3 rounded-xl" style={{ background: ACCENT_PASTEL + '30', boxShadow: '0 1px 0 rgba(255,255,255,0.7) inset, 0 3px 12px rgba(96,102,72,0.10)' }}>
                    <div className="text-[12px] font-bold mb-1.5" style={{ color: ACCENT_DARK }}>Opción {i + 1}</div>
                    <div className="space-y-0.5">
                      {opt.items.map((it, j) => (
                        <div key={j} className="text-[12.5px] flex justify-between gap-3">
                          <span style={{ color: TEXT }}>{it.name}{it.amount ? ` · ${it.amount}` : ''}</span>
                          <span className="num" style={{ color: TEXT_LIGHT }}>{Math.round(it.kcal || 0)} kcal</span>
                        </div>
                      ))}
                    </div>
                    {opt.subtotal && (
                      <div className="text-[12px] pt-1.5 mt-1.5 border-t flex gap-3 num" style={{ borderColor: BORDER_SOFT, color: TEXT_MUTED }}>
                        <span>≈ {Math.round(opt.subtotal.kcal || 0)} kcal</span>
                        <span style={{ color: C_PROTEIN_TEXTO }}>P {fmt1(opt.subtotal.p)} g</span>
                        <span style={{ color: C_CARBS_TEXTO }}>C {fmt1(opt.subtotal.c)} g</span>
                        <span style={{ color: C_FAT_TEXTO }}>G {fmt1(opt.subtotal.g)} g</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          <NotaRecetario v2={v2} onAbrir={onOpenRecetario} query={queryDeItems(options)} />

          <AvisoCalculo texto="Esto es solo cálculo organizativo basado en los ingredientes que registraste como habituales. No constituye consejo nutricional. Para criterio personalizado, consulta con tu coach." />
        </div>
      </div>
    );
  }

  if (message.isGapSuggestions && message.data) {
    const { gaps = [], options = [], missingFavorites } = message.data;
    const significantGaps = gaps.filter(g => g.remaining > 0 && (g.goal > 0 && g.remaining / g.goal >= 0.10));
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[92%] p-4 rounded-[22px] rounded-bl-lg text-sm w-full" style={{
          background: '#FFFFFF',
          boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)'
        }}>
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1 rounded-full" style={{ background: ACCENT_PASTEL + '60' }}>
              <PieChart size={11} style={{ color: ACCENT_DARK }} strokeWidth={2.2} />
            </div>
            <span className="text-[12px] font-semibold" style={{ color: ACCENT_DARK }}>Lo que falta hoy</span>
          </div>

          <div className="space-y-1 mb-3">
            {significantGaps.map((g, i) => (
              <div key={i} className="text-[12px] flex justify-between gap-3">
                <span style={{ color: TEXT }}>Faltan <strong>{Math.round(g.remaining * 10) / 10}{g.unit}</strong> de {g.label}</span>
                <span className="num" style={{ color: TEXT_LIGHT }}>meta {g.goal}{g.unit}</span>
              </div>
            ))}
          </div>

          {missingFavorites ? (
            <div className="p-3 rounded-xl text-[12px]" style={{ background: ACCENT_PASTEL + '30', color: TEXT, lineHeight: 1.55 }}>
              Para ayudarte con equivalencias de lo que comes habitualmente, agrega tus alimentos favoritos en <strong>Mis ingredientes</strong> (desde Herramientas). Necesito al menos 3 para calcular opciones reales.
            </div>
          ) : options.length > 0 && (
            <>
              <div className="text-[12px] font-semibold mb-2 mt-1" style={{ color: TEXT_LIGHT }}>
                De tus ingredientes, equivalencias para cubrirlo
              </div>
              <div className="space-y-2.5">
                {options.map((opt, i) => (
                  <div key={i} className="p-3 rounded-xl" style={{ background: ACCENT_PASTEL + '30', boxShadow: '0 1px 0 rgba(255,255,255,0.7) inset, 0 3px 12px rgba(96,102,72,0.10)' }}>
                    <div className="text-[12px] font-bold mb-1.5" style={{ color: ACCENT_DARK }}>Opción {i + 1}</div>
                    <div className="space-y-0.5">
                      {opt.items.map((it, j) => (
                        <div key={j} className="text-[12px] flex justify-between gap-3">
                          <span style={{ color: TEXT }}>{it.name}{it.amount ? ` · ${it.amount}` : ''}</span>
                          <span className="num" style={{ color: TEXT_LIGHT }}>{Math.round(it.kcal || 0)} kcal</span>
                        </div>
                      ))}
                    </div>
                    {opt.subtotal && (
                      <div className="text-[12px] pt-1.5 mt-1.5 border-t flex gap-3 num" style={{ borderColor: BORDER_SOFT, color: TEXT_MUTED }}>
                        <span>≈ {Math.round(opt.subtotal.kcal || 0)} kcal</span>
                        <span style={{ color: C_PROTEIN_TEXTO }}>P {fmt1(opt.subtotal.p)} g</span>
                        <span style={{ color: C_CARBS_TEXTO }}>C {fmt1(opt.subtotal.c)} g</span>
                        <span style={{ color: C_FAT_TEXTO }}>G {fmt1(opt.subtotal.g)} g</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          <NotaRecetario v2={v2} onAbrir={onOpenRecetario} query={queryDeItems(options)} />

          <AvisoCalculo texto="Esto es solo cálculo organizativo. No constituye consejo nutricional ni reemplaza la valoración de un profesional." />
        </div>
      </div>
    );
  }

  if (message.isAppended && message.entryId) {
    const e = entries.find(x => x.id === message.entryId);
    if (!e) return null;
    const added = message.addedItems || [];
    const addedKeys = new Set(added.map(it => `${it.name}|${it.amount || ''}`));
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[90%] p-4 rounded-[22px] rounded-bl-lg text-sm w-full" style={{
          background: '#FFFFFF',
          boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)'
        }}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="p-1 rounded-full" style={{ background: ACCENT_PASTEL + '60' }}>
                <CheckCircle2 size={11} style={{ color: ACCENT_DARK }} strokeWidth={2.2} />
              </div>
              <span className="text-[12px] font-semibold" style={{ color: ACCENT_DARK }}>{e.meal} actualizado</span>
              <span className="text-[12px]" style={{ color: TEXT_LIGHT }}>{e.time}</span>
            </div>
            <div className="flex gap-1">
              {(() => { const isFav = favoriteSignatures && favSignature && favoriteSignatures.has(favSignature(e)); return (
              <button onClick={() => onFavorite(e)} className="w-11 h-11 -my-2 grid place-items-center rounded-full hover:bg-black/5 transition" title={isFav ? 'Ya está en favoritos' : 'Guardar en favoritos'}>
                <Star size={12} style={{ color: isFav ? C_CARBS : TEXT_LIGHT, fill: isFav ? C_CARBS : 'none' }} />
              </button>
              ); })()}
              <button onClick={() => onEdit(e.id)} className="w-11 h-11 -my-2 grid place-items-center rounded-full hover:bg-black/5 transition">
                <Pencil size={12} style={{ color: TEXT_LIGHT }} />
              </button>
              <button onClick={() => onDelete(e.id)} className="w-11 h-11 -my-2 grid place-items-center rounded-full hover:bg-black/5 transition">
                <Trash2 size={12} style={{ color: TEXT_LIGHT }} />
              </button>
            </div>
          </div>

          {/* Confirmation banner: makes "this was added to existing meal" obvious */}
          {onSeparateAppended && (
            <div className="mb-3 p-2.5 rounded-xl flex items-start gap-2 text-[12px]" style={{ background: ACCENT_PASTEL + '40', boxShadow: '0 1px 0 rgba(255,255,255,0.7) inset, 0 3px 12px rgba(96,102,72,0.10)' }}>
              <Info size={12} style={{ color: ACCENT_DARK, flexShrink: 0, marginTop: 1 }} />
              <div style={{ color: ACCENT_DARK, lineHeight: 1.4 }}>
                Sumé esto a tu <strong>{e.meal} de las {e.time}</strong>. Si era una comida nueva, sepárala con el botón de abajo.
              </div>
            </div>
          )}

          {message.quantityWarning && (
            <div className="mb-3 p-2.5 rounded-xl flex items-start gap-2 text-[12px]" style={{ background: '#FBF1E5', color: WARN }}>
              <Info size={12} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{message.quantityWarning}</span>
            </div>
          )}

          <div className="text-[12px] font-semibold mb-1.5" style={{ color: ACCENT_DARK }}>
            Sumé estos {added.length === 1 ? 'ítem' : 'ítems'}
          </div>
          <div className="space-y-1 mb-3 p-2.5 rounded-xl" style={{ background: ACCENT_PASTEL + '30' }}>
            {added.map((it, i) => (
              <div key={i} className="text-xs flex justify-between gap-3">
                <span style={{ color: TEXT }}>+ {it.name}{it.amount ? ` · ${it.amount}` : ''}</span>
                <span className="num" style={{ color: TEXT_LIGHT }}>{Math.round(it.kcal ?? 0)} kcal</span>
              </div>
            ))}
          </div>

          <div className="text-[12px] font-semibold mb-1.5" style={{ color: TEXT_LIGHT }}>
            Comida completa
          </div>
          <div className="space-y-1 mb-3">
            {e.items.map((it, i) => {
              const isAdded = addedKeys.has(`${it.name}|${it.amount || ''}`);
              return (
                <div key={i} className="text-xs flex justify-between gap-3">
                  <span style={{ color: isAdded ? ACCENT_DARK : TEXT, fontWeight: isAdded ? 600 : 400 }}>
                    {it.name}{it.amount ? ` · ${it.amount}` : ''}
                  </span>
                  <span className="num" style={{ color: TEXT_LIGHT }}>{Math.round(it.kcal ?? 0)} kcal</span>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t" style={{ borderColor: BORDER_SOFT }}>
            <div className="flex justify-between text-xs">
              <span style={{ color: TEXT_MUTED }}>Nuevo total comida</span>
              <span className="num font-medium" style={{ color: ACCENT_DARK }}>{Math.round(e.kcal ?? 0)} kcal</span>
            </div>
            <div className="flex gap-3 text-[12px] mt-1 num">
              <span style={{ color: C_PROTEIN_TEXTO }}>P {fmt1(e.p)} g</span>
              <span style={{ color: C_CARBS_TEXTO }}>C {fmt1(e.c)} g</span>
              <span style={{ color: C_FAT_TEXTO }}>G {fmt1(e.g)} g</span>
            </div>
          </div>

          {onSeparateAppended && (
            <button
              onClick={() => onSeparateAppended(e.id, added)}
              className="mt-3 w-full py-2 rounded-xl text-[12px] font-semibold transition active:scale-[0.98] flex items-center justify-center gap-1.5"
              style={{ background: '#FFFFFF', color: TEXT_MUTED, border: `1px dashed ${BORDER}` }}
              title="Si esto era una comida nueva y no un agregado, sepárala">
              <span style={{ fontSize: '12px' }}>↗</span>
              Separar como comida nueva
            </button>
          )}
        </div>
      </div>
    );
  }

  if (message.isProportion && message.data) {
    const d = message.data;
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[90%] p-4 rounded-[22px] rounded-bl-lg text-sm" style={{
          background: '#FFFFFF',
          boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)'
        }}>
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1 rounded-full" style={{ background: ACCENT_PASTEL + '60' }}>
              <Sparkles size={11} style={{ color: ACCENT }} />
            </div>
            <span className="text-[12px] font-semibold" style={{ color: ACCENT_DARK }}>Proporciones</span>
          </div>
          <div className="space-y-2 mb-3">
            {d.proportions?.map((p, i) => (
              <div key={i} className="flex justify-between gap-3 text-xs">
                <div>
                  <div style={{ color: TEXT }}>{p.name}</div>
                  <div className="text-[12px] num" style={{ color: TEXT_LIGHT }}>{p.amount}</div>
                </div>
                <div className="text-right num text-[12px]" style={{ color: TEXT_MUTED }}>
                  <div>{fmt0(p.kcal)} kcal</div>
                  <div>P{fmt1(p.p)} C{fmt1(p.c)} G{fmt1(p.g)}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t flex justify-between text-xs" style={{ borderColor: BORDER_SOFT }}>
            <span style={{ color: TEXT_MUTED }}>Total</span>
            <span className="num font-medium" style={{ color: ACCENT_DARK }}>{d.totals?.kcal} kcal</span>
          </div>
          {d.note && <div className="mt-2 text-[12px] italic" style={{ color: ACCENT_DARK }}>{d.note}</div>}
        </div>
      </div>
    );
  }

  if (message.isSummaryDetailed) {
    const dayEntries = message.entries || [];
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[90%] p-4 rounded-[22px] rounded-bl-lg text-sm w-full" style={{
          background: '#FFFFFF',
          boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)'
        }}>
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1 rounded-full" style={{ background: ACCENT_PASTEL + '60' }}>
              <LineChart size={11} style={{ color: ACCENT_DARK }} />
            </div>
            <span className="text-[12px] font-semibold" style={{ color: ACCENT_DARK }}>Detalle del día</span>
          </div>
          {dayEntries.length === 0 ? (
            <div className="text-xs italic py-2" style={{ color: TEXT_LIGHT }}>Sin comidas registradas hoy.</div>
          ) : (
            <div className="space-y-3">
              {dayEntries.map((e, i) => (
                <div key={i} className="pb-3" style={{ borderBottom: i < dayEntries.length - 1 ? `1px solid ${BORDER_SOFT}` : 'none' }}>
                  <div className="flex justify-between items-baseline mb-1.5">
                    <span className="text-[12px] font-semibold" style={{ color: ACCENT_DARK }}>{e.meal}</span>
                    <span className="text-[12px] num" style={{ color: TEXT_LIGHT }}>{e.time}</span>
                  </div>
                  <div className="space-y-0.5 mb-1.5">
                    {e.items.map((it, j) => (
                      <div key={j} className="flex justify-between gap-2 text-xs">
                        <span style={{ color: TEXT }}>
                          {it.name}{it.amount ? ` · ${it.amount}` : ''}
                          {it.needs_quantity && <span className="ml-1 text-[12px]" style={{ color: WARN }}>· estimado</span>}
                        </span>
                        <span className="num" style={{ color: TEXT_LIGHT, flexShrink: 0 }}>{it.kcal} kcal</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-3 text-[12px] num">
                    <span style={{ color: ACCENT_DARK, fontWeight: 600 }}>{Math.round(e.kcal ?? 0)} kcal</span>
                    <span style={{ color: C_PROTEIN_TEXTO }}>P {fmt1(e.p)} g</span>
                    <span style={{ color: C_CARBS_TEXTO }}>C {fmt1(e.c)} g</span>
                    <span style={{ color: C_FAT_TEXTO }}>G {fmt1(e.g)} g</span>
                  </div>
                </div>
              ))}
              <div className="pt-2">
                <div className="text-[12px] font-semibold mb-2" style={{ color: TEXT_LIGHT }}>Total acumulado</div>
                <div className="space-y-1.5 text-xs">
                  <Row label="Calorías" val={`${fmt0(message.totals.kcal)} / ${fmt0(goals.kcal)}`} diff={goals.kcal - message.totals.kcal} unit="kcal" color={ACCENT} />
                  <Row label="Proteína" val={`${fmt1(message.totals.p)} / ${fmt1(goals.p)}`} diff={goals.p - message.totals.p} unit="g" color={C_PROTEIN} />
                  <Row label="Carbos" val={`${fmt1(message.totals.c)} / ${fmt1(goals.c)}`} diff={goals.c - message.totals.c} unit="g" color={C_CARBS} />
                  <Row label="Grasas" val={`${fmt1(message.totals.g)} / ${fmt1(goals.g)}`} diff={goals.g - message.totals.g} unit="g" color={C_FAT} />
                </div>
              </div>
              {onOpenPerformance && (
                <button onClick={onOpenPerformance}
                  className="mt-3 w-full py-2.5 rounded-xl text-[12px] font-semibold active:scale-[0.98]"
                  style={{ background: ACCENT_PASTEL + '60', color: ACCENT_DARK, border: `1px solid ${ACCENT_PASTEL}` }}>
                  Ver desempeño de la semana →
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (message.isSummary) {
    return (
      <div className="flex justify-start fade-up">
        <div className="max-w-[90%] p-4 rounded-[22px] rounded-bl-lg text-sm" style={{
          background: '#FFFFFF',
          boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)'
        }}>
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1 rounded-full" style={{ background: ACCENT_PASTEL + '60' }}>
              <LineChart size={11} style={{ color: ACCENT_DARK }} />
            </div>
            <span className="text-[12px] font-semibold" style={{ color: ACCENT_DARK }}>Resumen del día</span>
          </div>
          <div className="space-y-2 text-xs">
            <Row label="Calorías" val={`${fmt0(totals.kcal)} / ${fmt0(goals.kcal)}`} diff={goals.kcal - totals.kcal} unit="kcal" color={ACCENT} />
            <Row label="Proteína" val={`${fmt1(totals.p)} / ${fmt1(goals.p)}`} diff={goals.p - totals.p} unit="g" color={C_PROTEIN} />
            <Row label="Carbos" val={`${fmt1(totals.c)} / ${fmt1(goals.c)}`} diff={goals.c - totals.c} unit="g" color={C_CARBS} />
            <Row label="Grasas" val={`${fmt1(totals.g)} / ${fmt1(goals.g)}`} diff={goals.g - totals.g} unit="g" color={C_FAT} />
          </div>
        </div>
      </div>
    );
  }

  if (v2) return (
    <div className="flex justify-start fade-up" data-rol="assistant">
      <div data-texto-chat className="max-w-[86%] px-4 py-3 rounded-[22px] rounded-bl-lg" style={{
        background: '#FFFFFF', color: TEXT, fontSize: 15, lineHeight: 1.5,
        boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)',
      }}>
        <TextoChatV2 texto={message.content} />
      </div>
    </div>
  );
  return (
    <div className="flex justify-start fade-up">
      <div className="max-w-[85%] px-4 py-3 rounded-[22px] rounded-bl-lg text-[15px] whitespace-pre-wrap" style={{
        background: '#FFFFFF',
        color: TEXT, lineHeight: 1.5,
        boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)'
      }}>
        {message.content}
      </div>
    </div>
  );
});

function Row({ label, val, diff, unit, color }) {
  return (
    <div className="flex justify-between items-center">
      <div className="flex items-center gap-2">
        <div className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
        <span style={{ color: TEXT_MUTED }}>{label}</span>
      </div>
      <div className="flex gap-2 items-baseline">
        <span className="num" style={{ color: TEXT }}>{val} {unit}</span>
        <span className="text-[12px] num" style={{ color: diff >= 0 ? TEXT_LIGHT : WARN }}>
          {diff >= 0 ? `−${fmt1(diff)}` : `+${fmt1(Math.abs(diff))}`}
        </span>
      </div>
    </div>
  );
}

// Contexto que ModalShell expone para que ModalHeader (y otros hijos) puedan
// disparar el cierre INSTANTÁNEO sin esperar al re-render del padre.
const ModalCloseContext = React.createContext(null);

// Visual nueva: el calendario de comidas se abre como PÁGINA de Alimentación
// (misma capa que el recetario: manchas de fondo, píldora de marca arriba y
// la barra abajo), no como ventana. En la visual de siempre, la ventana.
function PaginaOVentana({ v2, children }) {
  if (!v2) return children;
  return (
    <div data-view="calendario-comida" data-capa-v2 data-activa="" className="fixed inset-0 overflow-y-auto" style={{ zIndex: 38, background: BG }}>
      <div className="fixed inset-0 pointer-events-none" style={{ zIndex: 0, background: BG_STAINS }} />
      <div style={{
        position: 'relative', maxWidth: 560, margin: '0 auto', padding: '0 20px',
        paddingTop: 'calc(46px + env(safe-area-inset-top, 0px) + 12px)',
        paddingBottom: 'calc(120px + env(safe-area-inset-bottom, 0px))',
      }}>
        {children}
      </div>
    </div>
  );
}

function ModalShell({ children, onClose, maxWidth = 'max-w-md', fondo = null }) {
  // Cierre instantáneo en mobile: mutamos el DOM directamente (display:none)
  // SIN setState — igual que closeActionsSheet. Eso evita re-renderizar el
  // árbol del modal (con su PerformanceModal de varios miles de DOM nodes).
  // El setState del padre que desmonta el modal se programa al siguiente
  // rAF, cuando ya no hay nada visible.
  const outerRef = React.useRef(null);

  // COLCHÓN ANTI-TECLADO (iOS): con el teclado abierto, iOS dibuja su pastilla
  // de AutoFill (contacto/llave/tarjeta) flotando al ras del teclado y TAPABA
  // los botones inferiores de los modales — el cliente no podía tocar
  // "guarda el día completo" al nombrar un favorito. Seguimos el visual
  // viewport (igual que la barra de escribir) y levantamos la hoja del modal
  // para que quede completa sobre el teclado, con ~56px extra para que los
  // íconos del sistema floten sobre espacio vacío y no sobre los botones.
  const [kbLift, setKbLift] = React.useState(0);
  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const update = () => {
      const hiddenBottom = Math.max(0, window.innerHeight - (vv.offsetTop + vv.height));
      const kbOpen = (window.innerHeight - vv.height) > 100;
      setKbLift(kbOpen ? hiddenBottom + 56 : 0);
    };
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    update();
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);
  const handleClose = React.useCallback(() => {
    if (outerRef.current) {
      outerRef.current.style.display = 'none';
      // Force layout flush para que el paint salga antes del setState del padre
      void outerRef.current.offsetWidth;
    }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (typeof onClose === 'function') onClose();
      });
    });
  }, [onClose]);

  // Visual nueva: la hoja blanca de la marca, sin el borde crema.
  const v2 = v2Activa();
  return (
    <ModalCloseContext.Provider value={handleClose}>
      <div ref={outerRef} className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" style={{
        background: v2 ? 'rgba(31,31,31,0.34)' : 'rgba(20,22,16,0.38)',
        backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
        // Sin teclado: las hojas inferiores respetan el home-indicator en la
        // app instalada (env=0 en navegador normal). Con teclado manda kbLift.
        paddingBottom: kbLift ? `${kbLift}px` : 'calc(16px + env(safe-area-inset-bottom, 0px))',
      }} onClick={handleClose}>
        <div className={`w-full ${maxWidth} overflow-y-auto p-6 rounded-3xl fade-up`} style={{
          background: fondo || SURFACE, border: v2 ? 'none' : `1px solid ${BORDER}`, fontFamily: FONT_UI,
          ...(v2 ? { borderRadius: 28, boxShadow: '0 16px 44px rgba(31,31,31,0.20)' } : {}),
          maxHeight: kbLift ? `calc(100vh - ${kbLift + 24}px)` : '85vh',
        }} onClick={e => e.stopPropagation()}>
          {children}
        </div>
      </div>
    </ModalCloseContext.Provider>
  );
}

function ConfirmModal({ title, body, confirmLabel, onConfirm, onCancel }) {
  return (
    <ModalShell onClose={onCancel} maxWidth="max-w-sm">
      <div className="text-lg font-bold mb-2" style={{ color: TEXT }}>{title}</div>
      <div className="text-sm mb-6" style={{ color: TEXT_MUTED }}>{body}</div>
      <div className="flex gap-2">
        <button onClick={onCancel} className="flex-1 py-3 rounded-full text-sm font-medium transition" style={{ background: SURFACE_2, color: TEXT }}>
          Cancelar
        </button>
        <button onClick={onConfirm} className="flex-1 py-3 rounded-full text-sm font-medium transition" style={{ background: ACCENT, color: '#fff' }}>
          {confirmLabel}
        </button>
      </div>
    </ModalShell>
  );
}

function ModalHeader({ accent, label, title, onClose }) {
  // Usa el cierre optimizado del context de ModalShell (display:none directo
  // antes de que el padre re-renderice el árbol grande). Cae al onClose si el
  // modal no está envuelto en ModalShell.
  // onPointerDown corre al primer touchstart sin esperar el click sintético
  // de iOS Safari (~50-300ms). preventDefault en click bloquea el doble disparo.
  const contextClose = React.useContext(ModalCloseContext);
  const handleClose = contextClose || onClose;
  const v2 = v2Activa();
  return (
    <div className="flex items-start justify-between mb-5">
      <div>
        <div className="font-semibold" style={{ color: accent, fontSize: v2 ? 13 : 12 }}>{label}</div>
        <div className="font-bold tracking-tight mt-0.5" style={{ color: TEXT, letterSpacing: '-0.02em', fontSize: v2 ? 24 : 20, fontWeight: v2 ? 800 : 700, lineHeight: 1.15 }}>{title}</div>
      </div>
      <button
        onPointerDown={(e) => { e.preventDefault(); swallowGhostClick(); handleClose(); }}
        onClick={(e) => e.preventDefault()}
        aria-label="Cerrar"
        className="-m-2 p-3 rounded-full active:scale-90 active-x"
        style={{
          touchAction: 'manipulation',
          WebkitTapHighlightColor: 'transparent'
        }}>
        <X size={18} style={{ color: TEXT_MUTED }} />
      </button>
    </div>
  );
}

function WeeklyModal({ history, goals, onClose }) {
  const days = Object.entries(history).sort((a, b) => a[0].localeCompare(b[0])).slice(-7);
  const maxKcal = Math.max(goals.kcal, ...days.map(([, t]) => t.kcal || 0), 1);
  return (
    <ModalShell onClose={onClose}>
      <ModalHeader accent={ACCENT} label="Resumen" title="Últimos 7 días" onClose={onClose} />
      {days.length === 0 ? (
        <div className="text-center py-8 text-sm" style={{ color: TEXT_MUTED }}>
          Sin datos históricos.<br />
          <span className="text-xs" style={{ color: TEXT_LIGHT }}>Los días se archivan al cambiar la fecha.</span>
        </div>
      ) : (
        <div className="space-y-3">
          {days.map(([date, t]) => {
            const pct = (t.kcal / maxKcal) * 100;
            return (
              <div key={date}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium" style={{ color: TEXT }}>{capFirst(formatDateShort(date))}</span>
                  <span className="num" style={{ color: TEXT_MUTED }}>{t.kcal} kcal</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: BORDER_SOFT }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: ACCENT }} />
                </div>
                <div className="flex gap-3 mt-1 text-[12px] num">
                  <span style={{ color: C_PROTEIN_TEXTO }}>P {t.p}g</span>
                  <span style={{ color: C_CARBS_TEXTO }}>C {t.c}g</span>
                  <span style={{ color: C_FAT_TEXTO }}>G {t.g}g</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}

// ── MIS RECORDATORIOS: estado y control de los push desde Herramientas ──
// Antes el único punto de entrada era el banner (que desaparece al activar
// o posponer): quien lo cerraba no tenía cómo volver a activarlos ni ver
// si estaban andando. Este modal muestra el estado real y los horarios.
function RemindersModal({ onClose, onActivate, coachReminders = [], onToggleReminder, ciclo = null }) {
  // checking | unsupported | denied | inactive | active
  const [status, setStatus] = useState('checking');
  // Visual nueva: amarillo del Dash y grafito, nada de oliva; letra más grande.
  const v2 = v2Activa();
  const acento = v2 ? SECCION.dash.ink : ACCENT;
  const hecho = v2 ? TEXT : ACCENT;
  const pendienteBg = v2 ? SECCION.dash.tint : '#FBEFCF';
  const crema = v2 ? '#F4F1EB' : SURFACE_2;

  const refresh = useCallback(async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') {
      setStatus('unsupported'); return;
    }
    if (Notification.permission === 'denied') { setStatus('denied'); return; }
    if (Notification.permission === 'granted') {
      setStatus((await suscrito()) ? 'active' : 'inactive');
      return;
    }
    setStatus('inactive');
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const { activar, ocupado: busy, sinPregunta } = useActivar(onActivate, refresh);

  const pill = {
    checking:    { txt: 'Verificando…',      bg: SURFACE_2, fg: TEXT_MUTED },
    active:      { txt: '● Activos',         bg: v2 ? SECCION.dash.tint : `${ACCENT}1A`, fg: v2 ? SECCION.dash.ink : ACCENT_DARK },
    inactive:    { txt: '○ Sin activar',     bg: '#FBEFCF', fg: '#8A6D16' },
    denied:      { txt: '✕ Bloqueados',      bg: `${DANGER}15`, fg: DANGER },
    unsupported: { txt: 'No disponible aquí', bg: SURFACE_2, fg: TEXT_MUTED },
  }[status];

  return (
    <ModalShell onClose={onClose} maxWidth="max-w-md">
      <ModalHeader accent={acento} label={v2 ? 'Recordatorios' : 'Ajustes'} title="Mis recordatorios" onClose={onClose} />

      {/* La última semana del ciclo: la ventana sale una vez; después queda
          aquí, como aviso de contexto (no es algo que marcar). */}
      {ciclo && (
        <div data-recordatorio-ciclo className="mb-4" style={{ display: 'flex', alignItems: 'center', gap: 12, background: crema, borderRadius: 20, padding: '13px 14px' }}>
          <span style={{ width: 38, height: 38, borderRadius: 12, background: TEXT, color: '#F2C94C', display: 'grid', placeItems: 'center', flex: 'none', fontSize: 13.5, fontWeight: 800 }}>S{ciclo.num}</span>
          <span style={{ minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 15, fontWeight: 750, color: TEXT }}>Última semana del ciclo</span>
            <span style={{ display: 'block', fontSize: 13, color: TEXT_MUTED, lineHeight: 1.4, marginTop: 1 }}>
              La próxima cambian algunos ejercicios. {ciclo.pendientes
                ? `Cierra esta con ${ciclo.pendientes === 1 ? 'tu entreno' : `tus ${ciclo.pendientes} entrenos`}.`
                : 'Esta ya la cerraste.'}
            </span>
          </span>
        </div>
      )}

      {/* Recordatorios que el COACH dejó para este cliente. Tocar = marcar
          cumplido (el coach lo ve ✓ en su CRM en el próximo refresco). */}
      <div className="font-semibold mb-2" style={{ color: v2 ? TEXT : TEXT_LIGHT, fontSize: v2 ? 16 : 12, fontWeight: v2 ? 750 : 600 }}>
        De tu coach
      </div>
      {coachReminders.length === 0 ? (
        v2 ? (
          <div data-sin-recordatorios className="mb-4" style={{ display: 'flex', alignItems: 'center', gap: 12, background: crema, borderRadius: 20, padding: '14px 16px' }}>
            <span style={{ width: 38, height: 38, borderRadius: 99, background: SECCION.dash.tint, display: 'grid', placeItems: 'center', flex: 'none' }}>
              <BellV2 size={19} color={SECCION.dash.ink} />
            </span>
            <span style={{ fontSize: 15, color: TEXT_MUTED, lineHeight: 1.4 }}>Por ahora no tienes recordatorios de tu coach.</span>
          </div>
        ) : (
        <p className="mb-4 p-3 rounded-xl text-center" style={{ background: SURFACE_2, color: TEXT_LIGHT, fontSize: 12 }}>
          Por ahora no tienes recordatorios de tu coach. ✓
        </p>
        )
      ) : (
        <div className="space-y-2 mb-4">
          {coachReminders.slice().sort((a, b) => (a.done_at ? 1 : 0) - (b.done_at ? 1 : 0)).map(r => (
            <button key={r.id} onClick={() => onToggleReminder && onToggleReminder(r.id)}
              className="w-full flex items-start gap-2.5 p-3 rounded-xl text-left active:scale-[0.98] transition"
              style={{ background: r.done_at ? crema : pendienteBg, ...(v2 ? { borderRadius: 20, padding: '13px 14px' } : {}) }}>
              <span className="flex-shrink-0 w-[18px] h-[18px] rounded-md flex items-center justify-center mt-0.5"
                style={{ background: r.done_at ? hecho : '#FFF', border: r.done_at ? 'none' : `1.5px solid ${v2 ? SECCION.dash.base : '#D9C58A'}` }}>
                {r.done_at ? <Check size={12} strokeWidth={3} style={{ color: '#FFF' }} /> : null}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block font-medium" style={{
                  fontSize: v2 ? 15.5 : 13,
                  color: r.done_at ? TEXT_LIGHT : TEXT,
                  textDecoration: r.done_at ? 'line-through' : 'none',
                  lineHeight: 1.35,
                }}>{r.text}</span>
                {r.done_at && (
                  <span className="block mt-0.5" style={{ color: TEXT_LIGHT, fontSize: v2 ? 12.5 : 12 }}>
                    ✓ cumplido {r.done_by === 'coach' ? 'según tu coach' : ''} · toca para desmarcar
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mb-3 pt-3 border-t" style={{ borderColor: v2 ? 'rgba(31,31,31,0.09)' : BORDER_SOFT, ...(v2 ? { paddingTop: 16, marginTop: 4 } : {}) }}>
        <span className="font-semibold" style={{ color: v2 ? TEXT : TEXT_MUTED, fontSize: v2 ? 16 : 12, fontWeight: v2 ? 750 : 600 }}>Notificaciones</span>
        <span className="px-3 py-1 rounded-full text-[12px] font-bold" style={{ background: pill.bg, color: pill.fg }}>{pill.txt}</span>
      </div>

      {status === 'inactive' && (
        <p className="text-[12px] text-center mb-3" style={{ color: TEXT_LIGHT, lineHeight: 1.5 }}>
          Te acompañamos con avisos en el momento justo para que ningún registro se te pase.
        </p>
      )}
      {status === 'inactive' && (
        <button onClick={activar} disabled={busy}
          className="w-full py-3 rounded-full text-[13px] font-semibold active:scale-95 transition"
          style={{ background: '#1F1F1F', color: '#FFF', opacity: busy ? 0.6 : 1 }}>
          {busy ? 'Activando…' : sinPregunta ? 'Intentar de nuevo' : (v2 ? 'Activar recordatorios' : '🔔 Activar recordatorios')}
        </button>
      )}
      {status === 'inactive' && sinPregunta && <SinPregunta />}
      {status === 'denied' && v2 && (
        <p style={{ color: TEXT_MUTED, fontSize: 13.5, lineHeight: 1.45, margin: 0 }}>
          Están bloqueadas en los ajustes del teléfono.
        </p>
      )}
      {status === 'denied' && !v2 && (
        <p className="text-[12px] text-center" style={{ color: TEXT_MUTED, lineHeight: 1.5 }}>
          Las notificaciones están bloqueadas para esta app. Actívalas desde
          Ajustes del teléfono → Notificaciones → Entrena con Método, y vuelve aquí.
        </p>
      )}
      {status === 'unsupported' && (
        <p className="text-[12px] text-center" style={{ color: TEXT_MUTED, lineHeight: 1.5 }}>
          Este navegador no permite notificaciones. En iPhone: abre la app desde
          el ícono de tu pantalla de inicio (si no lo tienes: Compartir → Agregar
          a pantalla de inicio) y vuelve a intentar desde ahí.
        </p>
      )}
    </ModalShell>
  );
}

function Stat({ label, val, goal, color, unit = '' }) {
  const fmt = unit ? fmt1 : fmt0;
  return (
    <div className="text-center p-2 rounded-xl" style={{ background: SURFACE_2 }}>
      <div className="text-[12px] font-semibold" style={{ color: TEXT_LIGHT }}>{label}</div>
      <div className="text-sm font-medium num mt-0.5" style={{ color }}>{fmt(val)}{unit}</div>
      <div className="text-[12px] num" style={{ color: TEXT_LIGHT }}>de {fmt0(goal)}{unit}</div>
    </div>
  );
}

function FavoritesModal({ favorites, onUse, onDelete, onRename, onClose }) {
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');
  return (
    <ModalShell onClose={onClose}>
      <ModalHeader accent={C_CARBS} label="Favoritos" title="Menús favoritos" onClose={onClose} />
      {favorites.length === 0 ? (
        <div className="text-center py-8 text-sm" style={{ color: TEXT_MUTED }}>
          Aún sin menús guardados.<br />
          <span className="text-xs" style={{ color: TEXT_LIGHT }}>
            Toca la estrella en cualquier comida para guardarla.
          </span>
        </div>
      ) : (
        <div className="space-y-2">
          {favorites.map((f) => (
            <div key={f.id} className="p-3 rounded-2xl flex items-center gap-3" style={{
              background: SURFACE_2, border: `1px solid ${BORDER_SOFT}`
            }}>
              <div className="flex-1 min-w-0">
                {editingId === f.id ? (
                  <input
                    autoFocus
                    value={editValue}
                    onChange={e => setEditValue(e.target.value)}
                    onBlur={() => { onRename(f.id, editValue); setEditingId(null); }}
                    onKeyDown={e => {
                      if (e.key === 'Enter') { onRename(f.id, editValue); setEditingId(null); }
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    placeholder={f.autoName || f.name}
                    className="w-full bg-white text-sm font-medium px-2 py-1 rounded border outline-none"
                    style={{ color: TEXT, borderColor: BORDER }}
                  />
                ) : (
                  <div className="flex items-center gap-1.5">
                    <div className="text-sm font-medium truncate" style={{ color: TEXT }}>{f.name}</div>
                    {f.type === 'day' && (
                      <span className="text-[12px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0"
                        style={{ background: ACCENT_PASTEL, color: ACCENT_DARK }}>
                        día · {Array.isArray(f.days) ? f.days.length : 0} comidas
                      </span>
                    )}
                  </div>
                )}
                <div className="text-[12px] num" style={{ color: TEXT_LIGHT }}>
                  {Math.round(f.kcal || 0)} kcal · P{Math.round(f.p || 0)} C{Math.round(f.c || 0)} G{Math.round(f.g || 0)}
                </div>
              </div>
              {editingId !== f.id && (
                <button
                  onClick={() => { setEditValue(f.name); setEditingId(f.id); }}
                  className="p-1.5 rounded-full hover:bg-black/5 transition"
                  title="Renombrar">
                  <Pencil size={12} style={{ color: TEXT_LIGHT }} />
                </button>
              )}
              <button onClick={() => onUse(f)} className="px-3 py-1.5 rounded-full text-xs font-medium transition hover:scale-105"
                style={{ background: ACCENT, color: '#fff' }}>
                Usar
              </button>
              <button onClick={() => onDelete(f.id)} className="p-1.5 rounded-full hover:bg-black/5 transition">
                <Trash2 size={12} style={{ color: TEXT_LIGHT }} />
              </button>
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
}

function FavoriteNameModal({ entry, todayEntriesCount = 0, onConfirm, onCancel, onSaveWholeDay }) {
  const autoName = (entry?.items || []).map(i => i.name).join(', ').slice(0, 60);
  const [value, setValue] = useState('');
  const canOfferDay = typeof onSaveWholeDay === 'function' && todayEntriesCount >= 2;
  return (
    <ModalShell onClose={onCancel} maxWidth="max-w-sm">
      <ModalHeader accent={C_CARBS} label="Guardar favorito" title="Ponle un nombre" onClose={onCancel} />
      <div className="text-[12px] mb-3" style={{ color: TEXT_MUTED, lineHeight: 1.55 }}>
        Opcional. Si lo dejas vacío, lo guardo con los nombres de los alimentos.
      </div>
      <input
        autoFocus
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') { onConfirm(value); }
          if (e.key === 'Escape') onCancel();
        }}
        placeholder={autoName}
        className="w-full bg-white text-sm font-medium px-3 py-2.5 rounded-xl border outline-none mb-4"
        style={{ color: TEXT, borderColor: BORDER }}
      />
      <div className="text-[12px] mb-4" style={{ color: TEXT_LIGHT }}>
        Sin nombre quedaría: <em>{autoName}</em>
      </div>
      <div className="flex gap-2 mb-3">
        <button onClick={onCancel}
          className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold transition active:scale-[0.98]"
          style={{ background: SURFACE_2, color: TEXT_MUTED, border: `1px solid ${BORDER}` }}>
          Cancelar
        </button>
        <button onClick={() => onConfirm(value)}
          className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold transition active:scale-[0.98]"
          style={{ background: '#1F1F1F', color: '#fff' }}>
          Guardar esta comida
        </button>
      </div>
      {canOfferDay && (
        <div className="pt-3 border-t" style={{ borderColor: BORDER_SOFT }}>
          <div className="text-[12px] mb-2" style={{ color: TEXT_MUTED, lineHeight: 1.5 }}>
            ¿Prefieres guardar todo el día completo en vez de solo esta comida?
          </div>
          <button onClick={() => onSaveWholeDay(value)}
            className="w-full py-2.5 rounded-xl text-[12px] font-semibold transition active:scale-[0.98]"
            style={{ background: C_CARBS_PASTEL, color: C_CARBS_TEXTO, border: `1px solid ${C_CARBS}` }}>
            Mejor guarda el día completo
          </button>
        </div>
      )}
    </ModalShell>
  );
}


// Fallback de micros por palabra clave (densidad USDA aproximada por gramo).
// Solo se usa para registros VIEJOS que no traen fiber/omega3/sugar estimados
// por el LLM en cada item — los registros nuevos llegan con esos campos y son
// mucho más precisos. Se muestran solo Fibra, Omega-3 y Azúcar añadida:
// calcio/hierro/vitD se quitaron a propósito (son territorio de laboratorio,
// las metas dependen de sexo/edad, y con estimación parcial solo generaban
// alarmas falsas de "bajo" permanente).
const MICRO_DB = {
  // fiber g, omega3 g, azúcar AÑADIDA g por 1g de alimento
  'arroz':       { fiber: 0.004, omega3: 0,      sugar: 0 },
  'pollo':       { fiber: 0,     omega3: 0.0001, sugar: 0 },
  'pechuga':     { fiber: 0,     omega3: 0.0001, sugar: 0 },
  'pescado':     { fiber: 0,     omega3: 0.012,  sugar: 0 },
  'salmon':      { fiber: 0,     omega3: 0.022,  sugar: 0 },
  'atun':        { fiber: 0,     omega3: 0.013,  sugar: 0 },
  'sardina':     { fiber: 0,     omega3: 0.015,  sugar: 0 },
  'huevo':       { fiber: 0,     omega3: 0.001,  sugar: 0 },
  'avena':       { fiber: 0.1,   omega3: 0.0014, sugar: 0 },
  'banana':      { fiber: 0.026, omega3: 0,      sugar: 0 },
  'platano':     { fiber: 0.026, omega3: 0,      sugar: 0 },
  'manzana':     { fiber: 0.024, omega3: 0,      sugar: 0 },
  'palta':       { fiber: 0.067, omega3: 0.0011, sugar: 0 },
  'aguacate':    { fiber: 0.067, omega3: 0.0011, sugar: 0 },
  'arepa':       { fiber: 0.03,  omega3: 0,      sugar: 0 },
  'pan':         { fiber: 0.07,  omega3: 0,      sugar: 0 },
  'yogur':       { fiber: 0,     omega3: 0,      sugar: 0 },
  'leche':       { fiber: 0,     omega3: 0,      sugar: 0 },
  'queso':       { fiber: 0,     omega3: 0.001,  sugar: 0 },
  'almendra':    { fiber: 0.13,  omega3: 0.0001, sugar: 0 },
  'mantequilla mani': { fiber: 0.06, omega3: 0.0001, sugar: 0 },
  'espinaca':    { fiber: 0.022, omega3: 0.0014, sugar: 0 },
  'brocoli':     { fiber: 0.026, omega3: 0.001,  sugar: 0 },
  'lenteja':     { fiber: 0.079, omega3: 0.001,  sugar: 0 },
  'frijol':      { fiber: 0.06,  omega3: 0.001,  sugar: 0 },
  'tomate':      { fiber: 0.012, omega3: 0,      sugar: 0 },
  'aceite oliva':{ fiber: 0,     omega3: 0.008,  sugar: 0 },
  'nuez':        { fiber: 0.067, omega3: 0.09,   sugar: 0 },
  'nueces':      { fiber: 0.067, omega3: 0.09,   sugar: 0 },
  'chia':        { fiber: 0.34,  omega3: 0.178,  sugar: 0 },
  'linaza':      { fiber: 0.27,  omega3: 0.228,  sugar: 0 },
  // Más fruta y verdura, para que el fallback les acredite su FIBRA. Todas
  // con azúcar añadida 0: la fructosa de la fruta entera no es azúcar
  // añadida, y la capa determinística de foods.js lo sostiene aunque el
  // registro viejo traiga otro número.
  'mango':       { fiber: 0.016, omega3: 0,      sugar: 0 },
  'papaya':      { fiber: 0.017, omega3: 0,      sugar: 0 },
  'pina':        { fiber: 0.014, omega3: 0,      sugar: 0 },
  'sandia':      { fiber: 0.004, omega3: 0,      sugar: 0 },
  'melon':       { fiber: 0.009, omega3: 0,      sugar: 0 },
  'uva':         { fiber: 0.009, omega3: 0,      sugar: 0 },
  'fresa':       { fiber: 0.02,  omega3: 0,      sugar: 0 },
  'mora':        { fiber: 0.053, omega3: 0,      sugar: 0 },
  'arandano':    { fiber: 0.024, omega3: 0,      sugar: 0 },
  'naranja':     { fiber: 0.024, omega3: 0,      sugar: 0 },
  'mandarina':   { fiber: 0.018, omega3: 0,      sugar: 0 },
  'pera':        { fiber: 0.031, omega3: 0,      sugar: 0 },
  'kiwi':        { fiber: 0.03,  omega3: 0.0004, sugar: 0 },
  'durazno':     { fiber: 0.015, omega3: 0,      sugar: 0 },
  'guayaba':     { fiber: 0.054, omega3: 0,      sugar: 0 },
  'zanahoria':   { fiber: 0.028, omega3: 0,      sugar: 0 },
  'lechuga':     { fiber: 0.013, omega3: 0.0001, sugar: 0 },
  'pepino':      { fiber: 0.005, omega3: 0,      sugar: 0 },
  'ahuyama':     { fiber: 0.011, omega3: 0,      sugar: 0 },
  'papa':        { fiber: 0.018, omega3: 0,      sugar: 0 },
  'yuca':        { fiber: 0.018, omega3: 0,      sugar: 0 },
  'garbanzo':    { fiber: 0.076, omega3: 0.001,  sugar: 0 },
  'quinua':      { fiber: 0.028, omega3: 0.0009, sugar: 0 },
  // Fuentes de azúcar añadida (para que el fallback también la detecte)
  'gaseosa':     { fiber: 0,     omega3: 0,      sugar: 0.106 },
  'refresco':    { fiber: 0,     omega3: 0,      sugar: 0.106 },
  'coca':        { fiber: 0,     omega3: 0,      sugar: 0.106 },
  'jugo':        { fiber: 0.002, omega3: 0,      sugar: 0.09 },
  'chocolate':   { fiber: 0.07,  omega3: 0,      sugar: 0.47 },
  'galleta':     { fiber: 0.02,  omega3: 0,      sugar: 0.30 },
  'helado':      { fiber: 0,     omega3: 0,      sugar: 0.21 },
  'postre':      { fiber: 0.01,  omega3: 0,      sugar: 0.30 },
  'torta':       { fiber: 0.01,  omega3: 0,      sugar: 0.35 },
  'pastel':      { fiber: 0.01,  omega3: 0,      sugar: 0.35 },
  'dulce':       { fiber: 0,     omega3: 0,      sugar: 0.55 },
  'miel':        { fiber: 0,     omega3: 0,      sugar: 0.82 },
  'panela':      { fiber: 0,     omega3: 0,      sugar: 0.95 },
  'azucar':      { fiber: 0,     omega3: 0,      sugar: 1.0 },
  'mermelada':   { fiber: 0.01,  omega3: 0,      sugar: 0.49 },
  'arequipe':    { fiber: 0,     omega3: 0,      sugar: 0.50 },
};
// Fibra y omega-3 son METAS (más es mejor); azúcar añadida es TECHO de
// referencia (~AHA hombres 36g; OMS <10% kcal). Menos es mejor.
const DAILY_MICRO_GOALS = { fiber: 28, omega3: 1.6, sugar: 36 };

// Normaliza para comparar: minúsculas, sin tildes y sin puntuación. Antes
// se comparaba con `name.toLowerCase()` a secas, así que "azúcar" no
// matcheaba la llave 'azucar' y en cambio "café sin azucar" sí — el
// fallback le sumaba 1 g de azúcar por gramo a un café sin azúcar.
const normMicro = (s) => String(s || '')
  .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();

function matchMicroKey(name) {
  const n = normMicro(name);
  if (!n) return null;
  // Se recorre de llave más larga a más corta para que "mantequilla mani"
  // gane sobre "mani", y se exige que la llave calce en LÍMITE DE PALABRA:
  // sin eso "coca" matcheaba "cocado" y "dulce" matcheaba "maíz dulce".
  for (const key of MICRO_KEYS) {
    if (new RegExp(`(^| )${key}( |$)`).test(n)) return key;
  }
  return null;
}
const MICRO_KEYS = Object.keys(MICRO_DB).map(normMicro)
  .sort((a, b) => b.length - a.length);

function estimateMicros(items) {
  const result = { fiber: 0, omega3: 0, sugar: 0 };
  for (const it of items) {
    // La azúcar AÑADIDA se recalcula SIEMPRE con la capa determinística, no
    // solo al registrar: las semanas que ya están guardadas traen el número
    // viejo del modelo (un banano con 14 g), y esas son justamente las que
    // el cliente está mirando cuando dice que la app le acusa la fruta.
    const azucarOk = azucarAnadidaDeItem(it);
    // Vía preferida: el LLM ya estimó los micros de este item al registrarlo
    // (los campos solo existen cuando vinieron en su respuesta).
    if (it.fiber != null || it.omega3 != null || it.sugar != null) {
      result.fiber += Number(it.fiber) > 0 ? Number(it.fiber) : 0;
      result.omega3 += Number(it.omega3) > 0 ? Number(it.omega3) : 0;
      result.sugar += Number(azucarOk) > 0 ? Number(azucarOk) : 0;
      continue;
    }
    // Fallback para registros viejos: tabla por palabra clave
    const key = matchMicroKey(it.name);
    if (!key) continue;
    // Try to extract grams from amount string ("100g", "50 g", "1 unidad (~50g)")
    let grams = 0;
    const amt = (it.amount || '').toLowerCase();
    const gMatch = amt.match(/(\d+(?:\.\d+)?)\s*g/);
    if (gMatch) grams = parseFloat(gMatch[1]);
    else if (it.kcal && it.kcal > 0) {
      // Rough fallback: assume 1.5 kcal per gram (mixed foods average)
      grams = it.kcal / 1.5;
    }
    if (grams <= 0) continue;
    const db = MICRO_DB[key];
    result.fiber += db.fiber * grams;
    result.omega3 += db.omega3 * grams;
    // Misma regla que arriba: si es comida entera, cero, pase lo que pase.
    result.sugar += azucarOk === 0 ? 0 : db.sugar * grams;
  }
  return result;
}

// Meta VIGENTE en una fecha dada (misma lógica que el server): cada día del
// histórico se evalúa contra la meta que regía ESE día. Sin historial se usa
// la meta actual; fechas anteriores a la primera entrada usan la primera.
//
// Vivía en el bloque de Panorama y se fue con él por error, pero las gráficas
// de Semana y Mes lo usan para pintar cada día contra SU meta.
function goalsVigentes(goalsHistory, currentGoals, date) {
  if (!Array.isArray(goalsHistory) || goalsHistory.length === 0) return currentGoals || null;
  let g = null;
  for (const h of goalsHistory) {
    if (h.since <= date) g = h; else break;
  }
  return g || goalsHistory[0] || currentGoals || null;
}

function PerformanceModal({ history, historyDetail, entries, goals, today, name, wellbeing, goalsHistory, onClose,
                           ventanaInicial, onBorrarComida, onBorrarDia, onEditarComida, onAgregarComida, pagina = false }) {
  // El día que se está mirando en la pestaña "Día". Arranca en hoy.
  // Dentro de Alimentación: ventana de tiempo. "Tendencia" se quitó — a 12
  // semanas casi nadie la entendía y el mes ya cuenta esa historia.
  const [alimTab, setAlimTab] = useState(ventanaInicial || 'mes'); // mes | semana | dia
  const [diaSel, setDiaSel] = useState(today);
  // Qué mes se está viendo en la pestaña Mes. 0 = el actual, 1 = el anterior…
  const [mesAtras, setMesAtras] = useState(0);
  const irAlDia = (fecha) => { haptic(8); setDiaSel(fecha); setAlimTab('dia'); };

  // ── La paleta de este panel ─────────────────────────────────────────
  // Antes este modal SOMBREABA los tokens de la app con la paleta del CRM
  // (pizarra + esmeralda de Tailwind) para que se viera como el reporte del
  // coach. El efecto real era que la app se partía en dos: la proteína es
  // terracota en "Hoy" y aquí era azul, el fondo pasaba de crema a pizarra, y
  // el calendario —que sí usaba los tokens de la app— chocaba con el resto.
  // El cliente no está leyendo el CRM: está en su app.
  //
  // Ahora el panel usa las superficies y la tinta de la app, y para los datos
  // una sola escala de estado de tres colores, verificada con el validador de
  // paletas (banda de luminosidad, piso de croma, separación bajo daltonismo
  // y contraste sobre blanco):
  //
  //   EN META    #00704E  verde pino    L0.48 C0.10 · 6.1:1
  //   POR ENCIMA #CE806B  terracota     L0.68 C0.10 · 3.0:1 (marca, no texto)
  //   POR DEBAJO #1C62A9  azul acero    L0.49 C0.12 · 6.2:1
  //
  // Peor par bajo protanopia/deuteranopia ΔE 12.1 (objetivo ≥ 8) y ΔE 15.2 con
  // visión normal (piso 15). El terracota no llega al 4.5:1 que pide un texto
  // pequeño, así que como TEXTO se usa su paso oscuro (#A4523A, 5.5:1) y el
  // claro queda solo para rellenos.
  //
  // El oliva de la marca NO entra aquí: es color de marca y de confirmación,
  // no de dato. Un tablero con el color de la marca hace que todo grite lo
  // mismo y nada destaque.
  // Visual nueva: el verde es el de Alimentación, como en el resto de la app.
  const v2p = v2Activa();
  const EN_META = v2p ? '#2A6A3A' : '#00704E', POR_ENCIMA = '#CE806B', POR_DEBAJO = '#1C62A9';
  const EN_META_T = '#E3F0EA', POR_ENCIMA_T = '#F8E8E1', POR_DEBAJO_T = '#E3EBF5';
  const ENCIMA_TINTA = '#A4523A';
  // Las barras van TODAS del mismo color. El que dice si te pasaste o te
  // quedaste corto es la línea punteada de la meta, no el color: pintar cada
  // barra según su valor gasta el color en repetir lo que la altura ya dice, y
  // deja la pantalla con cuatro colores discutiendo entre ellos.
  const DATO = v2p ? '#46965A' : '#0E8060';   // paso claro del verde meta: el relleno no debe
                            // pesar más que la línea que lo cruza
  const NEUTRO = '#DAD6CB';   // sin registro

  // Combined history including today
  const combinedHistory = { ...history };
  const combinedDetail = { ...historyDetail };
  if (entries.length > 0) {
    const t = entries.reduce((acc, e) => ({
      kcal: acc.kcal + (e.kcal || 0),
      p: acc.p + (e.p || 0),
      c: acc.c + (e.c || 0),
      g: acc.g + (e.g || 0),
    }), { kcal: 0, p: 0, c: 0, g: 0 });
    combinedHistory[today] = t;
    combinedDetail[today] = entries;
  }

  const daysBack = (n) => {
    const arr = [];
    const base = new Date();
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(base);
      d.setDate(d.getDate() - i);
      const key = getLocalDate(d);
      arr.push({ date: key, jsDate: new Date(d), data: combinedHistory[key] || null });
    }
    return arr;
  };

  // ── TU SEMANA = LUNES A DOMINGO ───────────────────────────────────────
  // Antes esto era una ventana móvil de 7 días (hoy hacia atrás). El CRM de
  // tu coach mide la semana de lunes a domingo, y con dos ventanas distintas
  // los números NUNCA podían cuadrar: si tu coach te mandaba el resumen un
  // martes, él estaba mirando lunes-martes y tú los 7 días anteriores. Ahora
  // las dos pantallas hablan exactamente de los mismos días.
  const semanaDeLunes = (base) => {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    const dow = d.getDay() || 7;                 // domingo = 7
    d.setDate(d.getDate() - (dow - 1));          // retrocede hasta el lunes
    const arr = [];
    for (let i = 0; i < 7; i++) {
      const x = new Date(d);
      x.setDate(d.getDate() + i);
      const key = getLocalDate(x);
      arr.push({ date: key, jsDate: x, data: combinedHistory[key] || null });
    }
    return arr;
  };
  const week = semanaDeLunes(new Date());
  const _lunesPasado = new Date();
  _lunesPasado.setDate(_lunesPasado.getDate() - 7);
  const weekPrev = semanaDeLunes(_lunesPasado);

  // Un día cuenta como REGISTRADO si tiene datos — el mismo criterio del CRM.
  // Pedir kcal > 0 dejaba fuera días que sí registraste.
  const reg = (d) => !!(d && d.data);

  const month = daysBack(30);

  // El MES DEL CALENDARIO (no los últimos 30 días): la grilla se lee mejor
  // cuando las columnas son días de la semana de verdad.
  const hoyJs = new Date();
  // La rejilla de UN mes. `atras` = 0 es el mes en curso, 1 el anterior, etc.
  // Antes esto era un solo mes fijo y no había forma de ver el anterior: en
  // los primeros días de un mes nuevo, la pantalla quedaba casi vacía justo
  // cuando lo interesante era el mes que acababa de cerrar.
  const gridDeMes = (atras) => {
    const base = new Date(hoyJs.getFullYear(), hoyJs.getMonth() - atras, 1);
    const y = base.getFullYear(), m = base.getMonth();
    const dias = new Date(y, m + 1, 0).getDate();
    const offset = (base.getDay() + 6) % 7;   // lunes = 0
    const celdas = [];
    for (let i = 0; i < offset; i++) celdas.push(null);
    for (let d = 1; d <= dias; d++) {
      const key = getLocalDate(new Date(y, m, d));
      celdas.push({ dia: d, date: key, data: combinedHistory[key] || null });
    }
    return { celdas, nombre: base.toLocaleDateString('es', { month: 'long', year: 'numeric' }), dias };
  };
  const mesGrid = gridDeMes(mesAtras);
  // Las barras de macros de la pestaña Mes hablan del MES QUE SE ESTÁ VIENDO,
  // no de los últimos 30 días: si arriba se ve agosto, el promedio de abajo
  // tiene que ser el de agosto o los números no cuadran con el calendario.
  // Del mes en curso se cortan los días que aún no han pasado.
  const diasDelMes = mesGrid.celdas.filter(c => c && c.date <= today)
    .map(c => ({ date: c.date, jsDate: new Date(c.date + 'T00:00:00'), data: c.data }));

  // Trend: group last 12 weeks by week
  const trendDays = daysBack(84);
  const weeks = [];
  for (let i = 0; i < 12; i++) {
    const chunk = trendDays.slice(i * 7, i * 7 + 7);
    const recorded = chunk.filter(reg);
    const avg = (key) => recorded.length > 0
      ? recorded.reduce((s, d) => s + (d.data[key] || 0), 0) / recorded.length
      : 0;
    weeks.push({
      label: `S${i + 1}`,
      startDate: chunk[0]?.date,
      kcal: Math.round(avg('kcal')),
      p: Math.round(avg('p')),
      c: Math.round(avg('c')),
      g: Math.round(avg('g')),
      registered: recorded.length,
    });
  }

  const stats = (days, key) => {
    const recorded = days.filter(reg);
    if (recorded.length === 0) return { avg: 0, pct: 0, inGoal: 0 };
    const avg = recorded.reduce((s, d) => s + (d.data[key] || 0), 0) / recorded.length;
    // Trazabilidad: el "% de la meta" y los días "en meta" se evalúan contra
    // la meta VIGENTE en cada fecha (goals_history) — cambiar la meta hoy no
    // reescribe el cumplimiento de días pasados.
    const goalOf = (date) => (goalsVigentes(goalsHistory, goals, date) || goals)[key] || 1;
    const inGoal = recorded.filter(d => {
      const v = d.data[key] || 0;
      const goal = goalOf(d.date);
      return v >= goal * 0.9 && v <= goal * 1.1;
    }).length;
    const pct = Math.round((recorded.reduce((s, d) => s + ((d.data[key] || 0) / goalOf(d.date)), 0) / recorded.length) * 100);
    return { avg: Math.round(avg), pct, inGoal };
  };

  // Wellbeing averages (week)
  const weekWb = week
    .map(d => wellbeing[d.date])
    .filter(Boolean);
  const wbAvg = weekWb.length > 0 ? {
    energy: (weekWb.reduce((s, w) => s + (w.energy || 0), 0) / weekWb.length).toFixed(1),
    hunger: (weekWb.reduce((s, w) => s + (w.hunger || 0), 0) / weekWb.length).toFixed(1),
    mood: (weekWb.reduce((s, w) => s + (w.mood || 0), 0) / weekWb.length).toFixed(1),
    count: weekWb.length,
  } : null;

  // ─── BEHAVIOR METRICS (process-focused, not goal-binary) ───
  // 1. Adherencia: días registrados últimos 7 vs 7 anteriores
  // La comparación es contra la SEMANA PASADA completa (lunes a domingo),
  // no contra los 7 días anteriores a hoy.
  const prev7 = weekPrev;
  const recordedLast7 = week.filter(reg).length;
  const recordedPrev7 = prev7.filter(reg).length;
  const adherenceDelta = recordedLast7 - recordedPrev7;

  // 2. Hora promedio del primer registro (cuándo arranca el día)
  const firstEntryHours = week.map(d => {
    const det = combinedDetail[d.date];
    if (!det || det.length === 0) return null;
    const sorted = [...det].sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
    const [h, m] = (sorted[0].time || '12:00').split(':').map(Number);
    return (h || 0) + (m || 0) / 60;
  }).filter(x => x !== null);
  const avgFirstHour = firstEntryHours.length > 0
    ? firstEntryHours.reduce((s, h) => s + h, 0) / firstEntryHours.length
    : null;
  const fmtHour = (h) => {
    if (h === null) return '—';
    const hh = Math.floor(h);
    const mm = Math.round((h - hh) * 60);
    return `${hh}:${String(mm).padStart(2, '0')}`;
  };

  // 3. Tendencia de proteína (últimos 7 vs 7 anteriores)
  const protLast7 = recordedLast7 > 0
    ? Math.round(week.filter(reg).reduce((s, d) => s + (d.data.p || 0), 0) / recordedLast7)
    : 0;
  const protPrev7 = recordedPrev7 > 0
    ? Math.round(prev7.filter(reg).reduce((s, d) => s + (d.data.p || 0), 0) / recordedPrev7)
    : 0;
  const protDelta = protLast7 - protPrev7;

  // 4. Detalle promedio: items registrados por día (mide cuán completo es el registro)
  const itemsPerDay = week.map(d => {
    const det = combinedDetail[d.date];
    if (!det || det.length === 0) return null;
    return det.reduce((s, e) => s + ((e.items && e.items.length) || 0), 0);
  }).filter(x => x !== null);
  const avgItemsPerDay = itemsPerDay.length > 0
    ? Math.round(itemsPerDay.reduce((s, n) => s + n, 0) / itemsPerDay.length)
    : 0;

  // Micros (last 7 days, average per day with data)
  const microSum = { fiber: 0, omega3: 0, sugar: 0 };
  let microDays = 0;
  for (const d of week) {
    const det = combinedDetail[d.date];
    if (!det || det.length === 0) continue;
    const allItems = det.flatMap(e => e.items || []);
    const m = estimateMicros(allItems);
    microSum.fiber += m.fiber;
    microSum.omega3 += m.omega3;
    microSum.sugar += m.sugar;
    microDays++;
  }
  const microAvg = microDays > 0 ? {
    fiber: microSum.fiber / microDays,
    omega3: microSum.omega3 / microDays,
    sugar: microSum.sugar / microDays,
  } : null;

  // ── TUS ALIMENTOS DE LA SEMANA ────────────────────────────────────────
  // Agrupa por nombre todo lo que registraste de lunes a domingo. No es una
  // calificación de tu comida: es tu dieta real puesta en orden, para que
  // veas de dónde salen de verdad tus calorías y tu proteína. La base son las
  // calorías que vienen desglosadas en alimentos — un día que registraste
  // solo el total no cuenta acá, y por eso se dice cuántos días la sostienen.
  const alimentosSemana = (() => {
    const mapa = new Map();
    let kcalDetalle = 0, azucarTotal = 0, diasConDetalle = 0;
    for (const d of week) {
      const det = combinedDetail[d.date];
      if (!det || !det.length) continue;
      diasConDetalle++;
      for (const e of det) {
        for (const it of (e.items || [])) {
          const nombre = String(it.name || '').trim();
          if (!nombre) continue;
          const clave = nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
          const micro = estimateMicros([it]);
          const f = mapa.get(clave) || { nombre, veces: 0, kcal: 0, p: 0, azucar: 0 };
          f.veces++;
          f.kcal += Number(it.kcal) || 0;
          f.p += Number(it.p) || 0;
          f.azucar += micro.sugar;
          mapa.set(clave, f);
          kcalDetalle += Number(it.kcal) || 0;
          azucarTotal += micro.sugar;
        }
      }
    }
    const lista = [...mapa.values()].map(f => ({
      nombre: f.nombre,
      veces: f.veces,
      kcal: Math.round(f.kcal),
      p: Math.round(f.p * 10) / 10,
      azucar: Math.round(f.azucar * 10) / 10,
      pct: kcalDetalle > 0 ? Math.round((f.kcal / kcalDetalle) * 100) : 0,
    }));
    return {
      diasConDetalle,
      azucarDia: diasConDetalle ? Math.round((azucarTotal / diasConDetalle) * 10) / 10 : null,
      topKcal: [...lista].sort((a, b) => b.kcal - a.kcal).slice(0, 5),
      topVeces: [...lista].sort((a, b) => b.veces - a.veces).slice(0, 5),
      topProte: lista.filter(f => f.p >= 3).sort((a, b) => b.p - a.p).slice(0, 5),
      topAzucar: lista.filter(f => f.azucar >= 1).sort((a, b) => b.azucar - a.azucar).slice(0, 3),
    };
  })();

  const dayShort = (date) => {
    const [y, m, dd] = date.split('-').map(Number);
    const d = new Date(y, m - 1, dd);
    return d.toLocaleDateString('es', { weekday: 'short' }).slice(0, 1).toUpperCase();
  };
  const monthDay = (date) => {
    const [y, m, dd] = date.split('-').map(Number);
    return dd;
  };

  const Chart = ({ days, goal, label, unit, showLabels = false, type = 'day' }) => {
    if (!goal || goal <= 0) return null;
    // Scale top = max(140% of goal, max recorded value with some padding)
    const maxRecorded = Math.max(0, ...days.map(d => (d.data ? (d.data[label] || 0) : 0)));
    const maxScale = Math.max(goal * 1.4, maxRecorded * 1.1, goal * 1.1);
    const goalPct = (goal / maxScale) * 100; // % from bottom where the goal line sits
    // Etiquetas SELECTIVAS, no un número sobre cada barra. Siete cifras
    // apretadas se leen como ruido y encima chocaban con la línea de la meta —
    // el mismo problema que tenía el rótulo "meta 2100". Se rotulan el día más
    // alto, el más bajo y hoy: los tres que uno busca. El resto se ve tocando
    // la barra.
    const valores = days.map(d => (d.data ? (d.data[label] || 0) : 0));
    const conDato = valores.filter(v => v > 0);
    const rotulados = new Set();
    if (type === 'day' && conDato.length) {
      const vMax = Math.max(...conDato), vMin = Math.min(...conDato);
      rotulados.add(valores.indexOf(vMax));
      if (vMin !== vMax) rotulados.add(valores.indexOf(vMin));
      const iHoy = days.findIndex(d => d.date === today);
      if (iHoy >= 0 && valores[iHoy] > 0) rotulados.add(iHoy);
    }
    return (
      <div>
        <div className="relative w-full" style={{ height: '110px', background: SURFACE_2 + '60', borderRadius: '8px', padding: '8px 6px' }}>
          {/* La línea de la meta va ENCIMA de las barras (zIndex 3, no 1). Si
              queda debajo, las barras que la cruzan —justo las que interesan—
              la tapan, y con las barras de un solo color la línea es lo único
              que dice si te pasaste. */}
          <div className="absolute left-0 right-0 flex items-center" style={{ bottom: `${goalPct}%`, height: '1px', zIndex: 3, pointerEvents: 'none' }}>
            <div className="flex-1 border-t-[1.5px] border-dashed" style={{ borderColor: TEXT, opacity: 0.8 }} />
          </div>
          {/* Bars */}
          <div className="absolute inset-0 flex items-end gap-[3px] px-2 pb-2 pt-2" style={{ zIndex: 2 }}>
            {days.map((d, i) => {
              const val = d.data ? (d.data[label] || 0) : 0;
              const pct = goal > 0 ? val / goal : 0;
              const heightPct = val > 0 ? Math.min((val / maxScale) * 100, 100) : 0;
              // Un solo color para todas las barras: la altura ya dice cuánto
              // fue y la línea punteada dice contra qué. Pintarlas de verde,
              // ámbar y azul según el valor era repetir en color lo que la
              // barra ya contaba, y dejaba tres o cuatro colores peleándose la
              // atención en cada tarjeta.
              const fillColor = val === 0 ? NEUTRO : DATO;
              const isToday = d.date === today;
              // Si la barra termina justo por debajo de la meta, su rótulo cae
              // encima de la línea punteada y queda tachado: en ese caso se
              // sube hasta pasarla.
              // Ojo: un margen en % se calcula contra el ANCHO del contenedor,
              // no contra su alto, así que aquí el desplazamiento va en píxeles
              // sobre el alto real de la caja (110 px menos 16 de padding).
              const chocaConMeta = heightPct < goalPct && goalPct - heightPct < 16;
              const subir = chocaConMeta ? Math.round((goalPct - heightPct) * 0.94) + 7 : 2;
              return (
                <div key={i} className="flex-1 h-full flex flex-col justify-end items-center" style={{ minWidth: 0 }}>
                  {rotulados.has(i) && val > 0 && (
                    <div className="text-[12px] font-bold num" style={{
                      color: TEXT_MUTED,
                      marginBottom: `${subir}px`,
                      textShadow: '0 0 3px #fff, 0 0 2px #fff',
                    }}>
                      {Math.round(val)}
                    </div>
                  )}
                  <div
                    className="w-full"
                    style={{
                      height: val > 0 ? `${heightPct}%` : '2px',
                      background: fillColor,
                      opacity: val === 0 ? 0.45 : 1,
                      borderRadius: '3px 3px 1px 1px',
                      minHeight: val > 0 ? '4px' : '2px',
                      transition: 'height 0.4s cubic-bezier(0.2, 0, 0, 1)',
                      outline: isToday ? `1.5px solid ${TEXT}` : 'none',
                      outlineOffset: '1px',
                    }}
                    title={`${d.date}: ${Math.round(val)}${unit} (${Math.round(pct * 100)}% de la meta)`}
                  />
                </div>
              );
            })}
          </div>
        </div>
        {showLabels && (
          <div className="flex gap-[3px] w-full mt-1.5 px-2">
            {days.map((d, i) => {
              const showLbl = type === 'day' || i === 0 || i === days.length - 1 || (type === 'month' && i % 7 === 0);
              const isToday = d.date === today;
              return (
                <div key={i} className="flex-1 text-center" style={{ fontSize: '12px', color: isToday ? TEXT : TEXT_LIGHT, minWidth: 0, fontWeight: isToday ? 700 : 500 }}>
                  {showLbl ? (type === 'day' ? dayShort(d.date) : monthDay(d.date)) : ''}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const StatBlock = ({ label, goal, unit, data, statKey }) => {
    const s = stats(data, statKey);
    const recorded = data.filter(reg).length;
    if (v2p) {
      // Visual nueva: la misma tarjeta y las mismas columnas del Dash, cada
      // macro en su color, y la raya gris es la meta.
      const mes = data.length > 14;
      const LETRA = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
      return (
        <TarjetaV2 titulo={label} style={{ marginTop: 0, marginBottom: 12 }}
          detalle={`Promedio diario · la raya es tu meta de ${goal}${unit === '' ? ' kcal' : ' ' + unit}.`}
          accion={<span style={{ textAlign: 'right' }}>
            <span style={{ fontSize: 22, fontWeight: 750, color: TEXT, letterSpacing: '-0.02em' }}>{s.avg}</span>
            <span style={{ fontSize: 13, color: TEXT_MUTED }}>{unit || ' kcal'}</span>
          </span>}>
          <div data-grafica-comida style={{ fontSize: 13, color: s.pct >= 90 && s.pct <= 110 ? EN_META : TEXT_MUTED, fontWeight: 650, marginTop: 4 }}>
            {s.pct}% de tu meta{recorded > 0 ? ` · ${s.inGoal} de ${recorded} días en meta ±10%` : ''}
          </div>
          {recorded === 0 ? (
            <div style={{ fontSize: 14, color: TEXT_LIGHT, marginTop: 10 }}>Aún sin registros en este periodo.</div>
          ) : (
            <Columnas
              datos={data.map(d => ({ fecha: d.date, valor: d.data ? (d.data[statKey] || 0) : 0 }))}
              color={COLOR_MACRO_V2[statKey] || VERDE_V2}
              marca={() => goal}
              etiquetaX={(d, i) => (mes ? (i % 7 === 0 || i === data.length - 1 ? String(Number(d.fecha.slice(8))) : '') : LETRA[new Date(d.fecha + 'T00:00:00').getDay()])}
              textoValor={(d) => `${new Date(d.fecha + 'T00:00:00').toLocaleDateString('es', { day: 'numeric', month: 'short' })}: ${d.valor ? Math.round(d.valor) + (unit || ' kcal') : 'sin registro'}`}
            />
          )}
        </TarjetaV2>
      );
    }
    return (
      <div className="mb-4" style={{ background: SURFACE, border: `1px solid ${BORDER_SOFT}`, borderRadius: '14px', padding: '12px 12px 10px', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' }}>
        <div className="flex justify-between items-end mb-2">
          <div>
            {/* El título va en tinta. Ponerlo del color de la barra hacía que
                cada tarjeta gritara un color distinto y que el texto pareciera
                un dato más; el color se reserva para las marcas. */}
            <div className="text-[12.5px] font-bold" style={{ color: TEXT }}>{label}</div>
            <div className="text-[12px] mt-0.5" style={{ color: TEXT_LIGHT }}>
              Promedio diario · meta {goal}{unit}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[18px] font-bold num leading-tight" style={{ color: TEXT }}>
              {s.avg}<span className="text-[12px] num" style={{ color: TEXT_MUTED }}>{unit}</span>
            </div>
            <div className="text-[12px] num" style={{ color: s.pct >= 90 && s.pct <= 110 ? EN_META : s.pct > 110 ? ENCIMA_TINTA : TEXT_LIGHT }}>
              {s.pct}% de meta
            </div>
          </div>
        </div>
        <Chart days={data} goal={goal} label={statKey} unit={unit} showLabels={true} type={data.length > 14 ? 'month' : 'day'} />
        {recorded > 0 && (
          <div className="text-[12px] mt-1.5" style={{ color: TEXT_LIGHT }}>
            {recorded === 1 && s.inGoal === 0
              ? '1 día registrado · fuera del rango ±10% de la meta'
              : recorded === 1 && s.inGoal === 1
              ? '1 día registrado · en meta ±10%'
              : `${s.inGoal} de ${recorded} días en meta ±10%`}
          </div>
        )}
        {recorded === 0 && (
          <div className="text-[12px] mt-1.5 italic" style={{ color: TEXT_LIGHT }}>
            Aún sin registros en este periodo.
          </div>
        )}
      </div>
    );
  };

  // Lista de alimentos con barra proporcional. Se usa para "los que más
  // calorías te aportaron", "los que más repites" y "de dónde sale tu
  // proteína": las tres son descriptivas, ninguna señala culpables.
  const ListaAlimentos = ({ titulo, nota, items, valor, unidad, sufijo }) => {
    if (!items || items.length === 0) return null;
    const max = Math.max(1, ...items.map(valor));
    return (
      <div className="mb-3" style={{ background: SURFACE, border: `1px solid ${BORDER_SOFT}`, borderRadius: '14px', padding: '12px', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' }}>
        <div className="text-[12.5px] font-bold" style={{ color: TEXT }}>{titulo}</div>
        <div className="text-[12px] mb-2 mt-0.5" style={{ color: TEXT_LIGHT }}>{nota}</div>
        {items.map((f, i) => (
          <div key={i} className="py-1.5" style={{ borderBottom: i < items.length - 1 ? `1px solid ${BORDER_SOFT}` : 'none' }}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[13px] font-semibold truncate" style={{ color: TEXT }}>{f.nombre}</span>
              <span className="text-[13px] font-bold num whitespace-nowrap" style={{ color: TEXT }}>{valor(f)}{unidad}</span>
            </div>
            <div className="h-1.5 rounded-full mt-1 overflow-hidden" style={{ background: SURFACE_2 }}>
              <div style={{ width: `${(valor(f) / max) * 100}%`, height: '100%', background: DATO, borderRadius: '999px' }} />
            </div>
            <div className="text-[12px] mt-0.5" style={{ color: TEXT_LIGHT }}>
              {f.veces}{f.veces === 1 ? ' vez' : ' veces'} esta semana{sufijo ? ` · ${sufijo(f)}` : ''}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Calendario del mes. Cada día se pinta contra la meta que regía ESE día
  // (goalsVigentes), igual que en el panel de tu coach: cambiar la meta hoy
  // no reescribe cómo te fue el mes pasado.
  // Tres estados, no cuatro. "Cerca" era un cuarto color que nadie sabía
  // distinguir de "en tu meta" —¿cerca de qué, si en meta ya es ±10%?— y
  // metía una cuarta tonalidad en una rejilla de 31 casillas.
  const ESTADOS = {
    meta:   { marca: EN_META,    tinte: EN_META_T,    tinta: EN_META,      label: 'En tu meta' },
    encima: { marca: POR_ENCIMA, tinte: POR_ENCIMA_T, tinta: ENCIMA_TINTA, label: 'Por encima' },
    debajo: { marca: POR_DEBAJO, tinte: POR_DEBAJO_T, tinta: POR_DEBAJO,   label: 'Por debajo' },
  };
  const estadoDelDia = (celda) => {
    if (!celda || !celda.data) return null;
    const g = goalsVigentes(goalsHistory, goals, celda.date) || goals;
    if (!g || !g.kcal) return { clave: null, pct: null };
    const pct = Math.round(((celda.data.kcal || 0) / g.kcal) * 100);
    if (pct >= 90 && pct <= 110) return { clave: 'meta', pct };
    return { clave: pct > 110 ? 'encima' : 'debajo', pct };
  };

  // Visual nueva: el mismo calendario que el de entreno (casillas blancas,
  // días en el color de la sección, flechas redondas). El verde se usa poco:
  // los días EN META con un tinte verde claro; por encima o por debajo, solo
  // con borde y su flechita.
  const CalendarioV2 = () => {
    const g = mesGrid;
    const conDatos = g.celdas.filter(c => c && c.data);
    const registrados = conDatos.length;
    const promKcal = registrados ? Math.round(conDatos.reduce((a, c) => a + (c.data.kcal || 0), 0) / registrados) : 0;
    const enMeta = conDatos.filter(c => estadoDelDia(c)?.clave === 'meta').length;
    const flecha = { width: 44, height: 44, borderRadius: 999, border: 'none', background: '#FFFFFF', color: TEXT, cursor: 'pointer',
      display: 'grid', placeItems: 'center', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' };
    const chip = (clave) => clave === 'meta'
      ? { background: '#E3F0E6', color: SECCION.comida.ink, border: '1.5px solid #E3F0E6' }
      : clave === 'encima'
        ? { background: '#fff', color: ENCIMA_TINTA, border: `1.5px solid ${POR_ENCIMA}` }
        : { background: '#fff', color: TEXT_MUTED, border: '1.5px solid #B9B6AE' };
    const flechita = { encima: '↑', debajo: '↓', meta: '' };
    return (
      <div data-calendario-comidas className="mb-4">
        <div className="flex items-center justify-between" style={{ margin: '2px 0 4px' }}>
          <button onClick={() => { haptic(6); setMesAtras(m => m + 1); }} style={flecha} aria-label="Mes anterior">
            <ChevronLeft size={18} strokeWidth={2.4} />
          </button>
          <div className="text-center min-w-0">
            <div style={{ fontWeight: 800, fontSize: 17, color: TEXT, textTransform: 'capitalize' }}>{g.nombre.replace(' de ', ' ')}</div>
            {mesAtras > 0 && (
              <button onClick={() => { haptic(6); setMesAtras(0); }} style={{ border: 'none', background: 'none', color: SECCION.comida.ink, fontWeight: 700, fontSize: 13, padding: 0, cursor: 'pointer', fontFamily: 'inherit' }}>
                Volver a hoy
              </button>
            )}
          </div>
          <button onClick={() => { haptic(6); setMesAtras(m => Math.max(0, m - 1)); }} disabled={mesAtras === 0}
            style={{ ...flecha, opacity: mesAtras === 0 ? 0.35 : 1 }} aria-label="Mes siguiente">
            <ChevronRight size={18} strokeWidth={2.4} />
          </button>
        </div>
        <div style={{ height: 8 }} />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginBottom: 12 }}>
          {[[`${registrados}`, `/${g.dias}`, 'días registrados'], [promKcal ? promKcal.toLocaleString('es-CO') : '—', '', 'kcal promedio'], [`${enMeta}`, '', 'días en meta']].map(([n, extra, t]) => (
            <div key={t} style={{ background: '#FFFFFF', borderRadius: 12, padding: '9px 8px', textAlign: 'center', boxShadow: SOMBRA_TARJETA_V2 }}>
              <div style={{ fontSize: 19, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em', lineHeight: 1.1 }}>{n}<span style={{ fontSize: 12, color: TEXT_LIGHT, fontWeight: 600 }}>{extra}</span></div>
              <div data-letra-fija style={{ fontSize: 13, color: TEXT_MUTED, marginTop: 2, letterSpacing: '-0.01em' }}>{t}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 3, marginBottom: 6 }}>
          {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => (
            <div key={d} style={{ fontSize: 13, fontWeight: 800, color: SECCION.comida.ink, textAlign: 'center', letterSpacing: '.02em' }}>{d}</div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 3 }}>
          {g.celdas.map((c, i) => {
            if (!c) return <div key={i} />;
            const est = estadoDelDia(c);
            const clave = est && est.clave;
            const esHoy = c.date === today;
            const futuro = c.date > today;
            return (
              <button key={i} data-dia-comida={clave || (c.data ? 'sin_meta' : 'sin_registro')} disabled={futuro} onClick={() => irAlDia(c.date)}
                title={`${c.date}${clave ? ` · ${Math.round(c.data.kcal || 0)} kcal (${est.pct}% de tu meta) · ${ESTADOS[clave].label}` : ' · sin registro'}`}
                style={{
                  minHeight: 58, borderRadius: 12, padding: '4px 3px', cursor: futuro ? 'default' : 'pointer', fontFamily: 'inherit',
                  display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 4, minWidth: 0,
                  background: clave === 'meta' ? '#DDEFE1' : esHoy ? '#F2F8F3' : '#FFFFFF', opacity: futuro ? 0.45 : 1,
                  border: esHoy ? `1.5px solid ${VERDE_V2}` : '1px solid rgba(31,31,31,0.07)',
                }}>
                <span style={{ fontSize: 13, fontWeight: 800, color: esHoy ? SECCION.comida.ink : TEXT_MUTED, textAlign: 'left', padding: '0 2px' }}>{c.dia}</span>
                {/* Verde = en tu meta, sin número (dic 2026): repetir las kcal en los
                    30 días llenaba la pantalla y escondía los que se salieron. La
                    cifra sale solo en esos; la de cualquier día, al tocarlo. */}
                {c.data && clave !== 'meta' && (
                  <span data-letra-fija style={{ ...chip(clave), position: 'relative', borderRadius: 7, fontSize: 13, fontWeight: 750, padding: '2px 0', textAlign: 'center', letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    {fmt1((c.data.kcal || 0) / 1000)}k{clave && flechita[clave] ? <span aria-hidden="true" style={{ position: 'absolute', top: -13, right: 1, fontSize: 13, fontWeight: 800, lineHeight: 1 }}>{flechita[clave]}</span> : null}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div data-leyenda-comida style={{ display: 'flex', flexWrap: 'wrap', gap: '3px 10px', fontSize: 12, color: TEXT_MUTED, marginTop: 8, paddingBottom: lote25() ? 86 : 0 }}>
          {[['meta', 'En tu meta (±10%)'], ['encima', 'Por encima ↑'], ['debajo', 'Por debajo ↓']].map(([k, t]) => (
            <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 13, height: 9, borderRadius: 3, ...chip(k), padding: 0 }} />{t}
            </span>
          ))}
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 13, height: 9, borderRadius: 3, background: '#fff', border: '1px solid rgba(31,31,31,0.12)' }} />Sin registro
          </span>
        </div>
      </div>
    );
  };

  const Calendario = () => {
    const g = mesGrid;
    const conDatos = g.celdas.filter(c => c && c.data);
    const registrados = conDatos.length;
    const promKcal = registrados ? Math.round(conDatos.reduce((a, c) => a + (c.data.kcal || 0), 0) / registrados) : 0;
    const enMeta = conDatos.filter(c => estadoDelDia(c)?.clave === 'meta').length;
    return (
      <div className="mb-4" style={{ background: SURFACE, border: `1px solid ${BORDER_SOFT}`, borderRadius: '14px', padding: '12px', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' }}>
        {/* Se cambia de mes con las flechas, no apilando calendarios. Antes se
            pintaban DOS meses uno debajo del otro para que los primeros días
            de un mes nuevo no dejaran la pantalla vacía; el precio era el
            doble de scroll y un techo de dos meses. Con las flechas se llega
            a cualquier mes y solo se ve uno. */}
        <div className="flex items-center justify-between gap-2 mb-1">
          <button onClick={() => { haptic(6); setMesAtras(m => m + 1); }}
            className="w-8 h-8 rounded-lg flex items-center justify-center active:scale-90 transition"
            style={{ background: SURFACE_2, color: TEXT_MUTED, border: `1px solid ${BORDER_SOFT}` }}
            aria-label="Mes anterior">
            <ChevronLeft size={16} strokeWidth={2.4} />
          </button>
          <div className="text-center min-w-0">
            <div className="text-[13px] font-bold capitalize truncate" style={{ color: TEXT }}>{g.nombre}</div>
            {mesAtras > 0 && (
              <button onClick={() => { haptic(6); setMesAtras(0); }} className="text-[12px] underline" style={{ color: TEXT_LIGHT }}>
                volver a este mes
              </button>
            )}
          </div>
          <button onClick={() => { haptic(6); setMesAtras(m => Math.max(0, m - 1)); }}
            disabled={mesAtras === 0}
            className="w-8 h-8 rounded-lg flex items-center justify-center active:scale-90 transition"
            style={{ background: SURFACE_2, color: TEXT_MUTED, border: `1px solid ${BORDER_SOFT}`, opacity: mesAtras === 0 ? 0.35 : 1 }}
            aria-label="Mes siguiente">
            <ChevronRight size={16} strokeWidth={2.4} />
          </button>
        </div>
        <div className="text-[12px] text-center mb-3" style={{ color: TEXT_LIGHT }}>Toca un día para verlo</div>

        <div className="grid grid-cols-3 gap-2 mb-3">
          <div className="text-center">
            <div className="text-[17px] font-bold num" style={{ color: TEXT }}>{registrados}<span className="text-[12px]" style={{ color: TEXT_LIGHT }}>/{g.dias}</span></div>
            <div className="text-[12px] font-semibold" style={{ color: TEXT_LIGHT }}>días registrados</div>
          </div>
          <div className="text-center">
            <div className="text-[17px] font-bold num" style={{ color: TEXT }}>{promKcal || '—'}</div>
            <div className="text-[12px] font-semibold" style={{ color: TEXT_LIGHT }}>kcal promedio</div>
          </div>
          <div className="text-center">
            <div className="text-[17px] font-bold num" style={{ color: TEXT }}>{enMeta}</div>
            <div className="text-[12px] font-semibold" style={{ color: TEXT_LIGHT }}>días en meta</div>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-1">
          {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, i) => (
            <div key={i} className="text-center text-[12px] font-bold" style={{ color: TEXT_LIGHT }}>{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {g.celdas.map((c, i) => {
            if (!c) return <div key={i} />;
            const est = estadoDelDia(c);
            const e = est && est.clave ? ESTADOS[est.clave] : null;
            const esHoy = c.date === today;
            // Se toca y se abre ESE día. Los futuros no: no hay nada que ver.
            const futuro = c.date > today;
            return (
              <button key={i} disabled={futuro} onClick={() => irAlDia(c.date)}
                className="rounded-lg flex flex-col items-center justify-center active:scale-95 transition relative overflow-hidden"
                style={{
                  // Tinte claro con el número en tinta, no bloque saturado con
                  // número blanco: sobre el terracota el blanco se quedaba en
                  // 3:1 y las cifras chiquitas no se leían. El color del estado
                  // sigue estando —en la barrita de abajo y en las kcal— pero
                  // ya no compite con el número.
                  aspectRatio: '1', background: e ? e.tinte : SURFACE_2,
                  color: TEXT,
                  border: esHoy ? `2px solid ${TEXT}` : `1px solid ${e ? e.tinte : BORDER_SOFT}`,
                  opacity: futuro ? 0.4 : 1,
                  padding: 0, cursor: futuro ? 'default' : 'pointer',
                }}
                title={`${c.date}${e ? ` · ${Math.round(c.data.kcal || 0)} kcal (${est.pct}% de tu meta) · ${e.label}` : ' · sin registro'}`}>
                <div className="text-[12px] font-bold leading-none" style={{ color: e ? TEXT : TEXT_LIGHT }}>{c.dia}</div>
                {e && <div className="text-[12px] leading-none mt-0.5 num font-semibold" style={{ color: e.tinta }}>{Math.round((c.data.kcal || 0) / 100) / 10}k</div>}
                {/* Barrita inferior: el estado se lee también sin color */}
                {e && <div className="absolute bottom-0 left-0 right-0" style={{ height: '3px', background: e.marca }} />}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-3 text-[12px]" style={{ color: TEXT_MUTED }}>
          {[ESTADOS.debajo, ESTADOS.meta, ESTADOS.encima].map((e, i) => (
            <span key={i} className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: e.tinte, borderBottom: `2px solid ${e.marca}` }} />{e.label}
            </span>
          ))}
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: SURFACE_2, border: `1px solid ${BORDER_SOFT}` }} />Sin registro
          </span>
        </div>
      </div>
    );
  };


  // Tono sin alarmas: esto es información educativa, no un diagnóstico. Un
  // valor por debajo de la referencia NO es "deficiencia" — casi siempre solo
  // significa que esa semana se registraron pocas fuentes. Por eso: nada de
  // "⚠ bajo"; cuando falta, se sugiere QUÉ comida sumar. La única señal en
  // La única señal en terracota es pasarse del techo de azúcar añadida
  // (dirección inversa: menos es
  // mejor), y aun ahí el texto es neutro.
  const MicroRow = ({ label, value, goal, unit, hint, suggestion, direction = 'more' }) => {
    const pct = goal > 0 ? value / goal : 0;
    const barPct = Math.max(0, Math.min(1, pct));
    const covered = direction === 'more' ? pct >= 0.9 : pct <= 1;
    const status = direction === 'more'
      ? (covered ? '✓ bien cubierto' : 'puedes sumar fuentes')
      : (covered ? '✓ dentro de la referencia' : 'por encima de la referencia');
    const statusColor = covered ? EN_META : (direction === 'less' ? ENCIMA_TINTA : TEXT_MUTED);
    const barColor = covered ? EN_META : (direction === 'less' ? POR_ENCIMA : DATO);
    return (
      <div className="py-2" style={{ borderBottom: `1px solid ${BORDER_SOFT}` }}>
        <div className="flex justify-between items-baseline mb-1.5">
          <div>
            <div className="text-[12px] font-medium" style={{ color: TEXT }}>{label}</div>
            {hint && <div className="text-[12px]" style={{ color: TEXT_LIGHT }}>{hint}</div>}
          </div>
          <div className="text-right">
            <div className="text-[12px] num" style={{ color: TEXT }}>
              <strong>{value < 10 ? value.toFixed(1) : Math.round(value)}{unit}</strong>
              <span style={{ color: TEXT_LIGHT, fontWeight: 400 }}>/día · {direction === 'less' ? 'máx' : 'meta'} {goal}{unit}</span>
            </div>
            <div className="text-[12px]" style={{ color: statusColor }}>{status}</div>
          </div>
        </div>
        {/* Barra de progreso hacia la referencia diaria */}
        <div className="relative h-1.5 rounded-full overflow-hidden" style={{ background: BORDER_SOFT }}>
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${barPct * 100}%`, background: barColor }}
          />
        </div>
        {direction === 'more' && !covered && suggestion && (
          <div className="text-[12px] mt-1.5" style={{ color: TEXT_LIGHT }}>
            Puedes sumar: {suggestion}
          </div>
        )}
      </div>
    );
  };

  // Visual nueva: ya no es una ventana, es una PÁGINA de Alimentación (como
  // el calendario de Entrenamiento): la voz de la sección arriba, con su
  // etiqueta, y el contenido en la página con las manchas de fondo.
  const Marco = pagina ? MarcoPagina : MarcoVentana;
  return (
    <Marco onClose={onClose} fondo={v2p ? FONDO_V2 : null}>
      {!pagina && <ModalHeader accent={v2p ? SECCION.comida.ink : TEXT_MUTED} label={v2p ? 'Calendario de comidas' : 'Mis gráficas'} title={v2p ? null : (name ? `Cómo te ha ido, ${name.split(' ')[0]}` : 'Cómo te ha ido')} onClose={onClose} />}
      {/* Visual nueva: la voz de la sección, en dos tonos y sin curva */}
      {v2p && <div style={{ marginTop: pagina ? 0 : -26 }}><CabeceraHoy tema="comida" fondo={false} voz={{ etiqueta: pagina ? 'Calendario' : undefined, a: 'Cada día suma.', b: 'Mira cómo vas.', sub: 'Qué comiste cada día y qué tan cerca quedaste de tu meta.' }} /></div>}

      {/* UNA sola sección, tres ventanas de tiempo. Antes esto vivía partido
          en dos botones —"Mi semana" y "Calendario"— que contaban lo mismo
          con distinta forma: el calendario te mostraba el mes y te dejaba
          entrar a un día, y Mi semana te daba las gráficas. Tener que
          adivinar cuál de los dos abrir para ver lo del martes pasado no
          tenía sentido. Ahora es Mes → Semana → Día, de lo general a lo
          concreto, y desde el mes o la semana se entra al día tocándolo. */}
      <div>
          {/* Visual nueva: el selector como el del calendario de entreno (estilo
              Apple): carril gris translúcido y la opción elegida en una píldora
              blanca que flota, con el texto en el verde de la sección. */}
          <div className="flex gap-1 p-1 rounded-xl mb-4" data-pestanas-comida style={v2p
            ? { background: 'rgba(118,118,128,0.12)', borderRadius: 999, padding: 3, gap: 2 }
            : { background: SURFACE_2 }}>
            {[{ key: 'mes', label: 'Mes' }, { key: 'semana', label: 'Semana' }, { key: 'dia', label: 'Día' }].map(t => (
              <button key={t.key} onClick={() => { haptic(6); setAlimTab(t.key); }}
                aria-pressed={alimTab === t.key}
                className="flex-1 py-2 rounded-lg text-[12px] font-semibold transition active:scale-[0.98]"
                style={v2p ? {
                  background: alimTab === t.key ? '#FFFFFF' : 'transparent',
                  color: alimTab === t.key ? SECCION.comida.ink : TEXT_MUTED,
                  borderRadius: 999, fontSize: 15, fontWeight: alimTab === t.key ? 700 : 600, padding: '8px 0',
                  boxShadow: alimTab === t.key ? '0 3px 8px rgba(0,0,0,0.12), 0 3px 1px rgba(0,0,0,0.04)' : 'none',
                } : {
                  background: alimTab === t.key ? TEXT : 'transparent',
                  color: alimTab === t.key ? '#fff' : TEXT_MUTED,
                }}>
                {t.label}
              </button>
            ))}
          </div>

          {alimTab === 'semana' && (
          <div>
          {/* Qué días son EXACTAMENTE: lunes a domingo, los mismos que mira tu
              coach. Sin esto, "esta semana" se presta a que cada uno entienda
              días distintos. */}
          <div className="text-[12px] mb-3" style={{ color: TEXT_LIGHT }}>
            Semana de <span style={{ color: TEXT_MUTED, fontWeight: 600 }}>
              {week[0].jsDate.toLocaleDateString('es', { day: 'numeric', month: 'short' })} a {week[6].jsDate.toLocaleDateString('es', { day: 'numeric', month: 'short' })}
            </span> · lunes a domingo
          </div>
          <StatBlock label="Calorías" goal={goals.kcal} unit="" data={week} statKey="kcal" />
          <StatBlock label="Proteína" goal={goals.p} unit="g" data={week} statKey="p" />
          <StatBlock label="Carbohidratos" goal={goals.c} unit="g" data={week} statKey="c" />
          <StatBlock label="Grasas" goal={goals.g} unit="g" data={week} statKey="g" />

          {/* Behavior metrics — process-focused, celebrate the habit, not just the goal */}
          {recordedLast7 > 0 && (
            <div className="mb-5">
              <div className="text-[12px] font-semibold mb-3" style={{ color: TEXT }}>Tu comportamiento esta semana</div>
              {/* Tarjetas al estilo de marca: blanco + sombra de tarjeta de la
                  app (antes: beige plano con borde, se veía de otra app). Los
                  números grandes van TODOS en grafito — el color semántico
                  queda solo en los deltas pequeños; antes el terracota del
                  macro proteína se leía como alerta roja. */}
              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-xl" style={{ background: SURFACE, boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)' }}>
                  <div className="text-[12px] font-semibold" style={{ color: TEXT_LIGHT }}>Adherencia</div>
                  <div className="text-[18px] font-bold num mt-0.5" style={{ color: TEXT }}>{recordedLast7}<span className="text-[12px]" style={{ color: TEXT_LIGHT }}>/7 días</span></div>
                  <div className="text-[12px] mt-0.5 num" style={{ color: adherenceDelta > 0 ? EN_META : adherenceDelta < 0 ? ENCIMA_TINTA : TEXT_LIGHT }}>
                    {adherenceDelta > 0 ? `+${adherenceDelta} vs semana anterior` : adherenceDelta < 0 ? `${adherenceDelta} vs semana anterior` : 'igual que la semana anterior'}
                  </div>
                </div>

                <div className="p-3 rounded-xl" style={{ background: SURFACE, boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)' }}>
                  <div className="text-[12px] font-semibold" style={{ color: TEXT_LIGHT }}>Inicio del día</div>
                  <div className="text-[18px] font-bold num mt-0.5" style={{ color: TEXT }}>{fmtHour(avgFirstHour)}</div>
                  <div className="text-[12px] mt-0.5" style={{ color: TEXT_LIGHT }}>hora del primer registro en promedio</div>
                </div>

                <div className="p-3 rounded-xl" style={{ background: SURFACE, boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)' }}>
                  <div className="text-[12px] font-semibold" style={{ color: TEXT_LIGHT }}>Proteína · tendencia</div>
                  <div className="text-[18px] font-bold num mt-0.5" style={{ color: TEXT }}>{protLast7}<span className="text-[12px]" style={{ color: TEXT_LIGHT }}>g/día</span></div>
                  <div className="text-[12px] mt-0.5 num" style={{ color: protDelta > 0 ? EN_META : protDelta < 0 ? ENCIMA_TINTA : TEXT_LIGHT }}>
                    {protDelta > 0 ? `+${protDelta}g vs semana anterior` : protDelta < 0 ? `${protDelta}g vs semana anterior` : 'igual que la semana anterior'}
                  </div>
                </div>

                <div className="p-3 rounded-xl" style={{ background: SURFACE, boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)' }}>
                  <div className="text-[12px] font-semibold" style={{ color: TEXT_LIGHT }}>Detalle del registro</div>
                  <div className="text-[18px] font-bold num mt-0.5" style={{ color: TEXT }}>{avgItemsPerDay}<span className="text-[12px]" style={{ color: TEXT_LIGHT }}> items/día</span></div>
                  <div className="text-[12px] mt-0.5" style={{ color: TEXT_LIGHT }}>promedio de alimentos registrados por día</div>
                </div>
              </div>
            </div>
          )}

          {/* Wellbeing */}
          {wbAvg && (
            <div className="mb-5 p-3 rounded-xl" style={{ background: SURFACE, boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 0 0 1px rgba(60,66,42,0.07) inset, 0 1px 1px rgba(60,66,42,0.10), 0 6px 20px rgba(60,66,42,0.10)' }}>
              <div className="text-[12px] font-semibold mb-2" style={{ color: TEXT }}>Bienestar promedio</div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-[12px]" style={{ color: TEXT_LIGHT }}>Energía</div>
                  <div className="text-[16px] font-bold num" style={{ color: TEXT }}>{wbAvg.energy}<span className="text-[12px]" style={{ color: TEXT_LIGHT }}>/5</span></div>
                </div>
                <div>
                  <div className="text-[12px]" style={{ color: TEXT_LIGHT }}>Hambre</div>
                  <div className="text-[16px] font-bold num" style={{ color: TEXT }}>{wbAvg.hunger}<span className="text-[12px]" style={{ color: TEXT_LIGHT }}>/5</span></div>
                </div>
                <div>
                  <div className="text-[12px]" style={{ color: TEXT_LIGHT }}>Ánimo</div>
                  <div className="text-[16px] font-bold num" style={{ color: TEXT }}>{wbAvg.mood}<span className="text-[12px]" style={{ color: TEXT_LIGHT }}>/5</span></div>
                </div>
              </div>
              <div className="text-[12px] mt-2" style={{ color: TEXT_LIGHT }}>{wbAvg.count} de 7 check-ins</div>
            </div>
          )}

          {/* Micronutrients */}
          {microAvg && (
            <div className="mb-3">
              <div className="text-[12px] font-semibold mb-2" style={{ color: TEXT }}>Calidad de tu semana (promedio diario)</div>
              <div>
                <MicroRow label="Fibra" value={microAvg.fiber} goal={DAILY_MICRO_GOALS.fiber} unit="g" hint="digestión, saciedad"
                  suggestion="avena, legumbres, verduras, fruta entera" />
                <MicroRow label="Omega-3" value={microAvg.omega3} goal={DAILY_MICRO_GOALS.omega3} unit="g" hint="cardiovascular, antiinflamatorio"
                  suggestion="pescado graso 2×/semana, nueces, chía" />
                <MicroRow label="Azúcar añadida" value={microAvg.sugar} goal={DAILY_MICRO_GOALS.sugar} unit="g" hint="gaseosas, dulces, postres"
                  direction="less" />
              </div>
              <div className="text-[12px] mt-3 italic" style={{ color: TEXT_LIGHT, lineHeight: 1.5 }}>
                Estimación aproximada a partir de lo que registras (base USDA) — no captura todo lo que comes, así que un valor por debajo de la referencia no significa deficiencia. Información educativa; para una evaluación real, consulta con un profesional de la salud.
              </div>
            </div>
          )}
          {/* ── TUS ALIMENTOS ──────────────────────────────────────────────
              Lo mismo que ve tu coach en su panel, en la parte que te sirve a
              ti: de dónde salen tus calorías, qué repites y de dónde sacas la
              proteína. Sin rankings de "lo peor": esto es para decidir, no
              para sentirte mal. */}
          {alimentosSemana.diasConDetalle > 0 && (
            <div className="mb-5">
              <div className="text-[12px] font-semibold mb-1" style={{ color: TEXT }}>Tus alimentos esta semana</div>
              <div className="text-[12px] mb-3" style={{ color: TEXT_LIGHT }}>
                Sobre {alimentosSemana.diasConDetalle} {alimentosSemana.diasConDetalle === 1 ? 'día' : 'días'} en que registraste qué comiste, no solo el total.
              </div>

              <ListaAlimentos
                titulo="De aquí salieron tus calorías"
                nota="Los cinco que más aportaron. Suelen explicar la semana entera."
                items={alimentosSemana.topKcal}
                valor={(f) => f.kcal}
                unidad=" kcal"
                sufijo={(f) => `${f.pct}% de lo que registraste`} />

              <ListaAlimentos
                titulo="Lo que más repites"
                nota="Tu dieta real. Un cambio acá pesa más que cualquier alimento nuevo."
                items={alimentosSemana.topVeces}
                valor={(f) => f.veces}
                unidad="×"
                sufijo={(f) => `${f.kcal} kcal en total`} />

              <ListaAlimentos
                titulo="De dónde sale tu proteína"
                nota="Si tu proteína queda corta, es acá donde se arregla."
                items={alimentosSemana.topProte}
                valor={(f) => f.p}
                unidad=" g"
                sufijo={(f) => `${f.kcal} kcal`} />

              {/* Azúcar añadida: el único dato "duro" que sí vale la pena que
                  veas, porque es la palanca más concreta que puedes mover tú
                  solo. NO cuenta el azúcar de la fruta entera ni del lácteo. */}
              {alimentosSemana.azucarDia != null && (
                <div className="mb-3" style={{ background: SURFACE, border: `1px solid ${BORDER_SOFT}`, borderRadius: '14px', padding: '12px', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' }}>
                  <div className="flex justify-between items-end">
                    <div>
                      <div className="text-[12.5px] font-bold" style={{ color: TEXT }}>Azúcar añadida</div>
                      <div className="text-[12px] mt-0.5" style={{ color: TEXT_LIGHT }}>Promedio por día · referencia OMS: menos de 25 g</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[18px] font-bold num leading-tight" style={{ color: TEXT }}>
                        {alimentosSemana.azucarDia}<span className="text-[12px]" style={{ color: TEXT_MUTED }}>g</span>
                      </div>
                      <div className="text-[12px] num" style={{ color: alimentosSemana.azucarDia <= 25 ? EN_META : ENCIMA_TINTA }}>
                        {alimentosSemana.azucarDia <= 25 ? 'dentro de la referencia' : `${Math.round((alimentosSemana.azucarDia / 25) * 100)}% de la referencia`}
                      </div>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full mt-2 overflow-hidden" style={{ background: SURFACE_2 }}>
                    <div style={{ width: `${Math.min(100, (alimentosSemana.azucarDia / 25) * 100)}%`, height: '100%', background: alimentosSemana.azucarDia <= 25 ? EN_META : POR_ENCIMA, borderRadius: '999px' }} />
                  </div>
                  {alimentosSemana.topAzucar.length > 0 && (
                    <div className="text-[12px] mt-2" style={{ color: TEXT_LIGHT }}>
                      Viene sobre todo de: <span style={{ color: TEXT_MUTED, fontWeight: 600 }}>{alimentosSemana.topAzucar.map(f => f.nombre).join(' · ')}</span>
                    </div>
                  )}
                  <div className="text-[12px] mt-1.5" style={{ color: TEXT_LIGHT }}>
                    Solo cuenta el azúcar que alguien <em>le agregó</em> a la comida: gaseosa, dulces, postres, salsas. <strong>La fruta entera nunca suma aquí</strong> — su azúcar viene con fibra y agua, y ninguna guía la cuenta. Tampoco el lácteo natural ni la verdura.
                  </div>
                </div>
              )}
            </div>
          )}
          </div>
          )}

          {alimTab === 'dia' && (
            <VistaDia v2={v2p}
              fecha={diaSel} setFecha={setDiaSel} hoy={today}
              historia={combinedHistory} detalle={combinedDetail} goals={goals}
              onBorrarComida={onBorrarComida} onBorrarDia={onBorrarDia}
              onEditar={onEditarComida} onAgregar={onAgregarComida}
            />
          )}

          {alimTab === 'mes' && (
          <div>
            {/* El calendario reemplaza a la gráfica de barras de calorías:
                cuenta la misma historia y además se ve la racha. Los macros
                van abajo en barras, que ahí sí se leen mejor. */}
            {v2p ? <CalendarioV2 /> : <Calendario />}
            <StatBlock label="Proteína" goal={goals.p} unit="g" data={diasDelMes} statKey="p" />
            <StatBlock label="Carbohidratos" goal={goals.c} unit="g" data={diasDelMes} statKey="c" />
            <StatBlock label="Grasas" goal={goals.g} unit="g" data={diasDelMes} statKey="g" />
          </div>
          )}
      </div>

      {/* Con las barras de un solo color, la leyenda vieja —verde "en meta",
          verde "con registro", gris "sin registro"— hablaba de tres colores
          que ya no existen. Lo único que hay que explicar es la línea. */}
      <div className="flex items-center justify-center gap-4 mt-4 pt-3 text-[12px]"
        style={{ color: TEXT_MUTED, borderTop: `1px solid ${BORDER_SOFT}`, display: alimTab === 'dia' || v2p ? 'none' : 'flex' }}>
        <div className="flex items-center gap-1.5">
          <div className="w-5 border-t-[1.5px] border-dashed" style={{ borderColor: TEXT, opacity: 0.45 }} />
          <span>La línea punteada es tu meta</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-sm" style={{ background: NEUTRO }} />
          <span>Sin registro</span>
        </div>
      </div>
    </Marco>
  );
}
const MarcoVentana = ({ children, onClose, fondo }) => <ModalShell onClose={onClose} maxWidth="max-w-xl" fondo={fondo}>{children}</ModalShell>;
const MarcoPagina = ({ children }) => <div data-pagina-calendario-comida>{children}</div>;

// ═══════════════════════════════════════════════════════════════════════
// UN DÍA · lo que comió, con sus macros, y se puede corregir
// ═══════════════════════════════════════════════════════════════════════
// Esto era el botón "Calendario", que vivía aparte. Ahora es la tercera
// ventana de la misma sección: mes → semana → día. Se llega tocando un día
// del mes o una barra de la semana, y desde aquí se navega con ◀ ▶.
//
// Borrar pide DOS toques (el primero arma el botón, el segundo ejecuta) y se
// desarma solo a los 3,5s. Es un borrado sin deshacer: un modal de
// confirmación se cierra en automático a la tercera vez, dos toques no.
// Cómo nombrar un día para el chat. Se usa la forma que el parser resuelve
// mejor y que además es como habla la gente: "ayer", "el miércoles", y para
// lo más viejo la fecha con día y mes.
function fraseFecha(fecha, hoy) {
  const dif = Math.round((Date.parse(hoy + 'T00:00:00') - Date.parse(fecha + 'T00:00:00')) / 86400000);
  if (dif === 1) return 'ayer';
  if (dif === 2) return 'antier';
  const [y, m, d] = fecha.split('-').map(Number);
  const js = new Date(y, m - 1, d);
  if (dif > 2 && dif <= 6) return js.toLocaleDateString('es', { weekday: 'long' });
  return js.toLocaleDateString('es', { day: 'numeric', month: 'long' });
}

function VistaDia({ fecha, setFecha, hoy, historia, detalle, goals, onBorrarComida, onBorrarDia, onEditar, onAgregar, v2 = false }) {
  const [armado, setArmado] = useState(null);   // 'dia' | id de la comida
  const temporizador = useRef(null);
  const armar = (k) => {
    setArmado(k);
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setArmado(null), 3500);
  };
  useEffect(() => () => { if (temporizador.current) clearTimeout(temporizador.current); }, []);
  useEffect(() => { setArmado(null); }, [fecha]);

  const mover = (d) => {
    const [y, m, dd] = fecha.split('-').map(Number);
    const t = new Date(y, m - 1, dd + d);
    const k = getLocalDate(t);
    if (k > hoy) return;              // el futuro no tiene nada que mostrar
    haptic(6);
    setFecha(k);
  };

  const datos = historia[fecha] || null;
  const comidas = detalle[fecha] || [];
  const esHoy = fecha === hoy;
  const pct = datos && goals?.kcal ? Math.round((datos.kcal / goals.kcal) * 100) : null;

  // Visual nueva: tarjetas blancas, letra con jerarquía y los colores de
  // la marca (verde de la sección y los de cada macro). Sin oliva.
  if (v2) {
    const sombra = '0 1px 2px rgba(40,40,30,0.04), 0 6px 16px rgba(60,60,40,0.06)';
    const flecha = { width: 44, height: 44, borderRadius: 99, border: 0, background: '#FFFFFF', boxShadow: sombra, display: 'grid', placeItems: 'center', cursor: 'pointer' };
    const r1 = (x) => fmt1(x ?? 0);
    const MACRO = [
      { k: 'kcal', t: 'Calorías', u: '', color: '#46965A' },
      { k: 'p', t: 'Proteína', u: 'g', color: C_PROTEIN },
      { k: 'c', t: 'Carbos', u: 'g', color: C_CARBS },
      { k: 'g', t: 'Grasa', u: 'g', color: C_FAT },
    ];
    return (
      <div data-vista-dia-v2 style={{ fontFamily: 'inherit' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <button onClick={() => mover(-1)} aria-label="Día anterior" style={flecha}><ChevronLeft size={18} style={{ color: TEXT }} /></button>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.01em', color: TEXT_MUTED }}>{esHoy ? 'Hoy' : 'Día'}</div>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em', color: TEXT }}>{(() => { const f = String(formatDate(fecha) || '').toLowerCase(); return f.charAt(0).toUpperCase() + f.slice(1); })()}</div>
          </div>
          <button onClick={() => mover(1)} disabled={esHoy} aria-label="Día siguiente" style={{ ...flecha, opacity: esHoy ? 0.35 : 1 }}><ChevronRight size={18} style={{ color: TEXT }} /></button>
        </div>
        {!datos ? (
          <div style={{ background: '#FFFFFF', borderRadius: 20, boxShadow: sombra, padding: '26px 18px', textAlign: 'center' }}>
            <div style={{ fontSize: 17, fontWeight: 800, color: TEXT }}>Sin registro este día</div>
            <div style={{ fontSize: 14, color: TEXT_MUTED, marginTop: 4 }}>Si comiste algo, puedes agregarlo ahora.</div>
            {typeof onAgregar === 'function' && (
              <button onClick={() => onAgregar(fecha)} style={{ marginTop: 14, height: 44, padding: '0 20px', borderRadius: 999, border: 0, background: TEXT, color: '#fff', fontFamily: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>Agregar lo que comí</button>
            )}
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {MACRO.map(m => {
                const v = Math.round(datos[m.k] || 0), g = Math.round(goals?.[m.k] || 0);
                return (
                  <div key={m.k} data-dato-dia style={{ background: '#FFFFFF', borderRadius: 20, boxShadow: sombra, padding: '10px 10px 9px' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: TEXT_MUTED }}>{m.t}</div>
                    <div className="num" style={{ fontSize: 18, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em', marginTop: 2 }}>{v.toLocaleString('es-CO')}<span style={{ fontSize: 12, fontWeight: 700, color: TEXT_LIGHT }}>{m.u}</span></div>
                    {g > 0 && <div className="num" style={{ fontSize: 12, color: TEXT_LIGHT }}>de {g.toLocaleString('es-CO')}{m.u}</div>}
                    <div style={{ height: 4, borderRadius: 99, background: '#EEEAE1', marginTop: 6, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${g ? Math.min(100, Math.round((v / g) * 100)) : 0}%`, background: m.color, borderRadius: 99 }} />
                    </div>
                  </div>
                );
              })}
            </div>
            {pct != null && (
              <div style={{ fontSize: 13.5, color: TEXT_MUTED, margin: '10px 2px 0' }}>
                <b style={{ color: '#2A6A3A' }}>{pct} %</b> de tu meta de calorías{datos.water ? ` · ${datos.water} ml de agua` : ''}
              </div>
            )}
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.01em', color: TEXT_MUTED, margin: '18px 2px 8px' }}>Lo que comiste</div>
            {comidas.length > 0 ? (
              <div style={{ display: 'grid', gap: 8 }}>
                {comidas.map((e, i) => (
                  <div key={e.id ?? i} data-comida-dia style={{ background: '#FFFFFF', borderRadius: 20, boxShadow: sombra, padding: '11px 13px 10px', lineHeight: 1.25 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.01em', color: '#2A6A3A', background: '#E3F0E6', padding: '4px 9px', borderRadius: 99 }}>{e.meal}</span>
                      {e.time && <span style={{ fontSize: 12.5, fontWeight: 600, color: TEXT_LIGHT }}>{e.time}</span>}
                      <span style={{ flex: 1 }} />
                      <span className="num" style={{ fontSize: 15, fontWeight: 800, color: TEXT }}>{Math.round(e.kcal ?? 0)} <span style={{ fontSize: 12, color: TEXT_MUTED }}>kcal</span></span>
                      {typeof onEditar === 'function' && e.id != null && (
                        <button onClick={() => onEditar(fecha, e.id)} aria-label={`Editar ${e.meal}`} style={{ border: 0, background: 'none', width: 44, height: 44, margin: '-10px -6px -10px 0', padding: 0, placeItems: 'center', cursor: 'pointer', display: 'grid' }}><Pencil size={20} style={{ color: TEXT_LIGHT }} /></button>
                      )}
                      {typeof onBorrarComida === 'function' && e.id != null && (
                        armado === e.id ? (
                          <button onClick={() => { setArmado(null); onBorrarComida(fecha, e.id); }} style={{ border: 0, background: DANGER, color: '#fff', borderRadius: 99, padding: '4px 10px', fontFamily: 'inherit', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>¿Borrar?</button>
                        ) : (
                          <button onClick={() => armar(e.id)} aria-label={`Borrar ${e.meal}`} style={{ border: 0, background: 'none', width: 44, height: 44, margin: '-10px -6px -10px 0', padding: 0, placeItems: 'center', cursor: 'pointer', display: 'grid' }}><Trash2 size={20} style={{ color: TEXT_LIGHT }} /></button>
                        )
                      )}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      {(e.items || []).map((it, j) => (
                        <div key={j} style={{ display: 'flex', alignItems: 'baseline', gap: 8, padding: '4px 0', borderTop: j ? '1px solid #F2EFE8' : 0 }}>
                          <span style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 600, color: TEXT }}>{it.name}{it.amount ? <span style={{ fontWeight: 500, color: TEXT_MUTED }}> · {it.amount}</span> : null}</span>
                          <span className="num" style={{ fontSize: 13, fontWeight: 700, color: TEXT_MUTED, flex: 'none' }}>{Math.round(it.kcal || 0)} kcal</span>
                        </div>
                      ))}
                    </div>
                    <div className="num" style={{ display: 'flex', gap: 10, fontSize: 12, fontWeight: 700, marginTop: 6 }}>
                      <span style={{ color: C_PROTEIN_TEXTO }}>P {r1(e.p)} g</span><span style={{ color: C_CARBS_TEXTO }}>C {r1(e.c)} g</span><span style={{ color: C_FAT_TEXTO }}>G {r1(e.g)} g</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ background: '#FFFFFF', borderRadius: 20, boxShadow: sombra, padding: '13px 14px', fontSize: 14, color: TEXT_MUTED }}>
                Ese día quedaron los totales, pero no el detalle de cada comida.
              </div>
            )}
            <div style={{ marginTop: 16 }}>
              {typeof onAgregar === 'function' && (
                <button onClick={() => onAgregar(fecha)} style={{ width: '100%', height: 48, borderRadius: 999, border: 0, background: '#1F1F1F', color: '#FFFFFF', fontFamily: 'inherit', fontSize: 16, fontWeight: 700, cursor: 'pointer' }}>+ Agregar comida</button>
              )}
              {/* Lejos y sin peso: antes estaba pegado a «Agregar comida». */}
              {typeof onBorrarDia === 'function' && (
                armado === 'dia' ? (
                  <button onClick={() => { setArmado(null); onBorrarDia(fecha); }} style={{ display: 'block', margin: '36px auto 0', height: 44, padding: '0 18px', borderRadius: 999, border: 0, background: DANGER, color: '#fff', fontFamily: 'inherit', fontSize: 13.5, fontWeight: 700, cursor: 'pointer' }}>¿Seguro? Toca otra vez para borrar el día</button>
                ) : (
                  <button onClick={() => armar('dia')} style={{ margin: '36px auto 0', height: 44, padding: '0 18px', borderRadius: 999, border: 0, background: 'none', color: '#A33A2B', fontFamily: 'inherit', fontSize: 13.5, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}><Trash2 size={16} /> Borrar todo el día</button>
                )
              )}
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div>
      {/* Navegación entre días: el ▶ se apaga en hoy, no hay mañana que ver */}
      <div className="flex items-center justify-between mb-3">
        <button onClick={() => mover(-1)} className="p-2 rounded-full active:scale-90 transition"
          aria-label="Día anterior" style={{ background: SURFACE_2 }}>
          <ChevronLeft size={16} style={{ color: TEXT_MUTED }} />
        </button>
        <div className="text-center">
          <div className="text-[13.5px] font-bold capitalize" style={{ color: TEXT }}>
            {esHoy ? 'Hoy' : formatDate(fecha)}
          </div>
          {esHoy && <div className="text-[12px]" style={{ color: TEXT_LIGHT }}>{formatDate(fecha)}</div>}
        </div>
        <button onClick={() => mover(1)} disabled={esHoy}
          className="p-2 rounded-full active:scale-90 transition" aria-label="Día siguiente"
          style={{ background: SURFACE_2, opacity: esHoy ? 0.3 : 1 }}>
          <ChevronRight size={16} style={{ color: TEXT_MUTED }} />
        </button>
      </div>

      {!datos ? (
        <div className="text-center py-10 rounded-2xl" style={{ background: SURFACE_2 }}>
          <div className="text-[14px] font-semibold" style={{ color: TEXT_MUTED }}>Sin registro este día</div>
          {typeof onAgregar === 'function' && (
            <button onClick={() => onAgregar(fecha)}
              className="mt-3 px-4 py-2 rounded-full text-[13px] font-semibold active:scale-95 transition"
              style={{ background: ACCENT_DARK, color: '#fff' }}>
              Agregar lo que comí
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-2 mb-3">
            <Stat label="kcal" val={datos.kcal} goal={goals?.kcal} color={ACCENT} />
            <Stat label="P" val={datos.p} goal={goals?.p} color={C_PROTEIN} unit="g" />
            <Stat label="C" val={datos.c} goal={goals?.c} color={C_CARBS} unit="g" />
            <Stat label="G" val={datos.g} goal={goals?.g} color={C_FAT} unit="g" />
          </div>
          {pct != null && (
            <div className="text-[12px] mb-3" style={{ color: TEXT_LIGHT }}>
              {pct}% de tu meta de calorías
              {datos.water ? ` · 💧 ${datos.water} ml` : ''}
            </div>
          )}

          {comidas.length > 0 ? (
            <div className="space-y-2">
              <div className="text-[12px] font-semibold" style={{ color: TEXT_LIGHT }}>
                Lo que comiste
              </div>
              {comidas.map((e, i) => (
                <div key={e.id ?? i} className="text-xs p-3 rounded-xl" style={{ background: SURFACE_2 }}>
                  <div className="flex justify-between items-center mb-1.5 gap-2">
                    <span className="text-[12px] font-semibold" style={{ color: ACCENT_DARK }}>
                      {e.meal}{e.time ? ` · ${e.time}` : ''}
                    </span>
                    <span className="flex items-center gap-1.5 flex-shrink-0">
                      {typeof onEditar === 'function' && e.id != null && (
                        <button onClick={() => onEditar(fecha, e.id)} aria-label={`Editar ${e.meal}`}
                          className="p-1.5 -m-0.5 rounded-full active:scale-90 transition">
                          <Pencil size={13} style={{ color: TEXT_LIGHT }} />
                        </button>
                      )}
                      {typeof onBorrarComida === 'function' && e.id != null && (
                        armado === e.id ? (
                          <button onClick={() => { setArmado(null); onBorrarComida(fecha, e.id); }}
                            className="px-2 py-0.5 rounded-full text-[12px] font-semibold active:scale-95 transition"
                            style={{ background: DANGER, color: '#fff' }}>¿Borrar?</button>
                        ) : (
                          <button onClick={() => armar(e.id)} aria-label={`Borrar ${e.meal}`}
                            className="p-1.5 -m-0.5 rounded-full active:scale-90 transition">
                            <Trash2 size={13} style={{ color: TEXT_LIGHT }} />
                          </button>
                        )
                      )}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {(e.items || []).map((it, j) => (
                      <div key={j} className="flex justify-between text-[12px] gap-2">
                        <span style={{ color: TEXT }}>{it.name}{it.amount ? ` · ${it.amount}` : ''}</span>
                        <span className="num flex-shrink-0" style={{ color: TEXT_LIGHT }}>{Math.round(it.kcal || 0)} kcal</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-[12px] num mt-1.5 pt-1.5 border-t flex gap-3" style={{ borderColor: BORDER_SOFT }}>
                    <span style={{ color: ACCENT_DARK, fontWeight: 600 }}>{Math.round(e.kcal ?? 0)} kcal</span>
                    <span style={{ color: C_PROTEIN_TEXTO }}>P{fmt1(e.p)} g</span>
                    <span style={{ color: C_CARBS_TEXTO }}>C{fmt1(e.c)} g</span>
                    <span style={{ color: C_FAT_TEXTO }}>G{fmt1(e.g)} g</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-[12px] p-3 rounded-xl" style={{ background: SURFACE_2, color: TEXT_MUTED }}>
              Ese día quedaron los totales, pero no el detalle de cada comida.
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {typeof onAgregar === 'function' && (
              <button onClick={() => onAgregar(fecha)}
                className="px-3.5 py-1.5 rounded-full text-[12px] font-semibold active:scale-95 transition"
                style={{ background: SURFACE_2, color: TEXT }}>+ Agregar comida</button>
            )}
            {typeof onBorrarDia === 'function' && (
              armado === 'dia' ? (
                <button onClick={() => { setArmado(null); onBorrarDia(fecha); }}
                  className="px-4 py-1.5 rounded-full text-[12px] font-semibold active:scale-95 transition"
                  style={{ background: DANGER, color: '#fff' }}>
                  ¿Seguro? Toca otra vez para borrar todo el día
                </button>
              ) : (
                <button onClick={() => armar('dia')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium active:scale-95 transition"
                  style={{ color: DANGER, background: `${DANGER}12` }}>
                  <Trash2 size={12} /> Borrar todo el día
                </button>
              )
            )}
          </div>
        </>
      )}
    </div>
  );
}

function CapabilitiesModal({ onClose }) {
  const Section = ({ icon, title, items, accent }) => (
    <div className="mb-5">
      <div className="flex items-center gap-2 mb-2">
        <div className="p-1.5 rounded-lg" style={{ background: (accent || ACCENT) + '20', color: accent || ACCENT_DARK }}>
          {icon}
        </div>
        <div className="text-[13px] font-bold" style={{ color: TEXT }}>{title}</div>
      </div>
      <ul className="space-y-1.5 text-[13px]" style={{ color: TEXT_MUTED, lineHeight: 1.55 }}>
        {items.map((it, i) => (
          <li key={i} className="flex gap-2 pl-1">
            <span style={{ color: accent || ACCENT, marginTop: 1 }}>•</span>
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <ModalShell onClose={onClose} maxWidth="max-w-lg">
      <ModalHeader accent={ACCENT_DARK} label="Guía" title="¿Qué puedo hacer aquí?" onClose={onClose} />
      <div className="text-[13px] mb-5" style={{ color: TEXT_MUTED, lineHeight: 1.6 }}>
        Esto no es un coach. Es una herramienta para que registres tu día sin fricción y para que tu coach tenga información real para trabajar contigo.
      </div>

      <Section
        icon={<Utensils size={14} strokeWidth={1.8} />}
        title="Registrar comidas"
        accent={ACCENT_DARK}
        items={[
          'Lo más rápido: toca el micrófono y cuéntame qué comiste, hablando normal. La app transcribe y calcula.',
          'O escribe en lenguaje natural: "2 huevos, avena con plátano y café".',
          'Puedes registrar comida por comida, o contarme TODO tu día de una vez. Si dices "en el desayuno... al almuerzo... en la cena...", lo organizo por comidas. Si solo me das la lista, la registro como tu día.',
          'Si olvidaste un alimento, dime: "se me olvidó, también comí un huevo" y lo sumo a la última comida.',
          'Recuerdo lo que hablamos antes, así que puedes referirte a algo que ya mencionaste.',
          'Si no especificas gramos, estimo con valores estándar (USDA) y te aviso.',
        ]} />

      <Section
        icon={<Info size={14} strokeWidth={1.8} />}
        title="Consultar sin registrar"
        accent={ACCENT}
        items={[
          'Pregunta calorías y macros de cualquier alimento: "¿cuántas calorías tiene una manzana?".',
          'Funciona también con marcas comerciales y porciones: "¿macros de 100g de pollo?".',
          'Si solo es consulta, no lo registro como comida del día.',
        ]} />

      <Section
        icon={<ChefHat size={14} strokeWidth={1.8} />}
        title="Armar tu día con tus ingredientes"
        accent={ACCENT_DARK}
        items={[
          'Guarda en "Mis ingredientes" lo que sueles comprar y comer.',
          'Pide: "armame el día con lo que me gusta" y propongo una distribución en desayuno, almuerzo, snack y cena que llega a tu meta.',
          'No es recetario: solo distribución y macros de alimentos cocidos.',
          'Decides si lo registras, lo guardas como favorito o regeneras otra variante.',
        ]} />

      <Section
        icon={<PieChart size={14} strokeWidth={1.8} />}
        title="Cuadrar macros faltantes"
        accent={C_PROTEIN}
        items={[
          'Si te faltan macros y tienes algunos ingredientes, dime cuáles tienes.',
          'Te devuelvo gramos exactos para cuadrar. Solo matemática, no recetas.',
          'Ejemplo: "tengo pollo, arroz y aceite, qué proporciones uso".',
        ]} />

      <Section
        icon={<Star size={14} strokeWidth={1.8} />}
        title="Favoritos y atajos"
        accent={C_CARBS}
        items={[
          'Toca la estrella en cualquier comida para guardarla como menú favorito y reutilizarla.',
          'Usa "Repetir comida de ayer" desde acciones para clonar el último registro del día anterior.',
          'Arriba del input ves tus alimentos más frecuentes para tocarlos y registrar rápido.',
        ]} />

      <Section
        icon={<FileText size={14} strokeWidth={1.8} />}
        title="Tu coach te ve en vivo"
        accent={ACCENT_DARK}
        items={[
          'Mauro tiene un panel donde ve tu data en tiempo real: macros del día, adherencia semanal y check-ins.',
          'No necesitas mandar nada — basta con que registres. Mientras más completo, mejor criterio puede aportarte.',
          'Si haces el check-in del día (energía, hambre, ánimo), tu coach también lo ve para entender el contexto.',
        ]} />

      <Section
        icon={<X size={14} strokeWidth={2} />}
        title="Lo que NO hago"
        accent={WARN}
        items={[
          'No te doy recetas. Pero si me dices qué ingredientes o alimentos te gustan o tienes disponibles, sí te ayudo a definir cómo distribuirlos para llegar a tu meta.',
          'Si quieres recetas, tienes el Recetario aquí mismo en la app.',
          'No reemplazo el criterio de un profesional de la salud.',
          'Si me preguntas "¿qué dieta hago?" o similar, te remito al coach.',
        ]} />

      <button onClick={onClose}
        className="w-full mt-2 py-3.5 rounded-2xl text-[15px] font-semibold transition active:scale-[0.98] flex items-center justify-center gap-2"
        style={{ background: '#1F1F1F', color: '#fff' }}>
        Entendido, vamos
      </button>
    </ModalShell>
  );
}

function IngredientsModal({ ingredients, onSave, onClose }) {
  const [list, setList] = useState(ingredients);
  const [input, setInput] = useState('');

  const addIng = () => {
    // Los clientes suelen escribir la lista completa en el campo ("pollo,
    // arroz y carne") y darle Añadir: se separa por comas, punto y coma,
    // saltos de línea o " y ", y cada alimento entra como chip propio.
    const parts = splitIngredients(input);
    if (!parts.length) return;
    setList(prev => {
      const merged = [...prev];
      for (const p of parts) if (!merged.includes(p)) merged.push(p);
      return merged;
    });
    setInput('');
    haptic(6);
  };
  const removeIng = (ing) => { setList(list.filter(x => x !== ing)); haptic(6); };

  return (
    <ModalShell onClose={onClose}>
      <ModalHeader accent={ACCENT_DARK} label="Favoritos" title="Mis ingredientes" onClose={onClose} />
      <div className="text-[12px] mb-4" style={{ color: TEXT_MUTED, lineHeight: 1.5 }}>
        Tu lista de alimentos que sueles comprar y comer. La uso cuando me pides "arma mi día" para distribuir kcal y macros sin recetario.
      </div>

      <div className="flex gap-2 mb-4">
        <input value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addIng())}
          placeholder="Ej: pollo, arroz, palta…"
          className="flex-1 bg-transparent border rounded-xl px-3 py-2.5 outline-none text-[14px]"
          style={{ borderColor: BORDER, color: TEXT }} />
        <button onClick={addIng}
          className="px-4 py-2.5 rounded-xl text-[13px] font-semibold transition active:scale-95"
          style={{ background: '#1F1F1F', color: '#fff' }}>
          Añadir
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-5 min-h-[40px]">
        {list.length === 0 && (
          <div className="text-[12px] italic" style={{ color: TEXT_LIGHT }}>Aún no agregaste ingredientes.</div>
        )}
        {list.map(ing => (
          <button key={ing} onClick={() => removeIng(ing)}
            className="px-3 py-1.5 rounded-full text-[12px] font-medium transition active:scale-95 flex items-center gap-1.5"
            style={{ background: SURFACE_2, color: TEXT, border: `1px solid ${BORDER}` }}
            title="Quitar de la lista">
            {ing}
            <X size={11} style={{ color: TEXT_LIGHT }} />
          </button>
        ))}
      </div>

      <button onClick={() => onSave(list)}
        className="w-full py-3.5 rounded-2xl text-[15px] font-semibold transition active:scale-[0.98] flex items-center justify-center gap-2"
        style={{ background: '#1F1F1F', color: '#fff', boxShadow: '0 2px 6px rgba(31,31,31,0.10), 0 12px 30px rgba(31,31,31,0.18)' }}>
        <CheckCircle2 size={15} /> Guardar lista
      </button>
    </ModalShell>
  );
}

// La espera de "Arma mi día" es la más larga de la app (~15-30s: el modelo
// cuadra un día completo al ±5% de la meta). Las frases rotando cuentan QUÉ
// está pasando — una espera explicada se siente la mitad de larga que un
// spinner mudo.
const FRASES_ARMADO = [
  'Leyendo tus ingredientes y menús…',
  'Cuadrando proteína, carbos y grasas…',
  'Ajustando los gramos a tu meta…',
  'Verificando los totales del día…',
  'Puliendo la propuesta…',
];
function PlannerLoading() {
  const [i, setI] = React.useState(0);
  React.useEffect(() => {
    const t = setInterval(() => setI(x => Math.min(x + 1, FRASES_ARMADO.length - 1)), 4000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="py-12 flex flex-col items-center gap-3">
      <Loader2 size={24} className="animate-spin" style={{ color: ACCENT }} />
      <div className="text-[13px] font-medium" style={{ color: TEXT_MUTED }}>{FRASES_ARMADO[i]}</div>
      <div className="text-[12px] px-6 text-center" style={{ color: TEXT_LIGHT, lineHeight: 1.5 }}>
        Estoy cuadrando tu día completo al ±5% de la meta — suele tomar 15 a 30 segundos.
      </div>
    </div>
  );
}

function PlannerModal({ loading, proposal, ingredients, onRegenerate, onRegister, onSaveFavorite, onEditIngredients, onOpenRecetario, onClose }) {
  return (
    <ModalShell onClose={onClose} maxWidth="max-w-lg">
      <ModalHeader accent={ACCENT_DARK} label="Planificador" title="Arma mi día" onClose={onClose} />

      {ingredients.length === 0 && (
        <div className="mb-5 p-4 rounded-2xl text-[13px]" style={{ background: SURFACE_2, border: `1px solid ${BORDER}`, color: TEXT }}>
          Antes necesito tu lista de ingredientes. Agrega los alimentos que te gustan y compras.
          <button onClick={onEditIngredients} className="block mt-3 px-4 py-2 rounded-xl text-[13px] font-semibold"
            style={{ background: '#1F1F1F', color: '#fff' }}>
            Configurar ingredientes
          </button>
        </div>
      )}

      {loading && <PlannerLoading />}

      {proposal && proposal.error && (
        <div className="p-4 rounded-2xl text-[13px] mb-4" style={{ background: '#FBF1E5', color: WARN }}>
          {proposal.error}
        </div>
      )}

      {proposal && proposal.meals && (
        <div>
          <div className="text-[13px] mb-4 leading-relaxed" style={{ color: TEXT }}>
            {proposal.intro}
          </div>

          {proposal.meals.map((m, i) => (
            <div key={i} className="mb-4 p-3 rounded-2xl" style={{ background: SURFACE_2, border: `1px solid ${BORDER}` }}>
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="text-[12px] font-bold" style={{ color: ACCENT_DARK }}>{m.meal}</div>
                {m.from_favorite && (
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-semibold" style={{ background: C_CARBS_PASTEL, color: C_CARBS_TEXTO }}>
                    <Star size={9} strokeWidth={2.2} />
                    De tus favoritos
                  </div>
                )}
              </div>
              <div className="space-y-1 mb-2">
                {m.items.map((it, j) => (
                  <div key={j} className="text-[12px] flex justify-between gap-3">
                    <span style={{ color: TEXT }}>{it.name}{it.amount ? ` · ${it.amount}` : ''}</span>
                    <span className="num" style={{ color: TEXT_LIGHT }}>{it.kcal} kcal</span>
                  </div>
                ))}
              </div>
              {m.subtotal && (
                <div className="text-[12px] pt-2 border-t flex gap-3 num" style={{ borderColor: BORDER_SOFT, color: TEXT_MUTED }}>
                  <span>{m.subtotal.kcal} kcal</span>
                  <span style={{ color: C_PROTEIN_TEXTO }}>P {m.subtotal.p}g</span>
                  <span style={{ color: C_CARBS_TEXTO }}>C {m.subtotal.c}g</span>
                  <span style={{ color: C_FAT_TEXTO }}>G {m.subtotal.g}g</span>
                </div>
              )}
            </div>
          ))}

          {proposal.total && (
            <div className="p-3 rounded-2xl mb-4" style={{ background: ACCENT_PASTEL + '40', border: `1px solid ${ACCENT_PASTEL}` }}>
              <div className="text-[12px] font-bold mb-1" style={{ color: ACCENT_DARK }}>Total del día</div>
              <div className="text-[14px] font-bold num" style={{ color: TEXT }}>
                {proposal.total.kcal} kcal · P {proposal.total.p}g · C {proposal.total.c}g · G {proposal.total.g}g
              </div>
            </div>
          )}

          {proposal.warning && (
            <div className="p-3 rounded-2xl mb-4 text-[12px]" style={{ background: '#FBF1E5', color: WARN }}>
              {proposal.warning}
            </div>
          )}

          <div className="mb-4">
            <NotaRecetario onAbrir={onOpenRecetario} query={queryDeItems(proposal.meals)} />
          </div>

          <div className="space-y-2">
            <button onClick={onRegister}
              className="w-full py-3 rounded-2xl text-[14px] font-semibold transition active:scale-[0.98] flex items-center justify-center gap-2"
              style={{ background: '#1F1F1F', color: '#fff' }}>
              <CheckCircle2 size={14} /> Registrar como comidas del día
            </button>
            <button onClick={onSaveFavorite}
              className="w-full py-3 rounded-2xl text-[14px] font-semibold transition active:scale-[0.98] flex items-center justify-center gap-2"
              style={{ background: SURFACE_2, color: TEXT, border: `1px solid ${BORDER}` }}>
              <Star size={14} /> Guardar como favorito
            </button>
            <button onClick={onRegenerate}
              className="w-full py-3 rounded-2xl text-[14px] font-semibold transition active:scale-[0.98] flex items-center justify-center gap-2"
              style={{ background: SURFACE_2, color: TEXT, border: `1px solid ${BORDER}` }}>
              <RotateCcw size={14} /> Regenerar otra variante
            </button>
          </div>
        </div>
      )}

      {!loading && !proposal && ingredients.length > 0 && (
        <div className="py-8 flex flex-col items-center gap-3">
          <div className="text-[13px]" style={{ color: TEXT_MUTED }}>Genera la propuesta cuando quieras.</div>
          <button onClick={onRegenerate}
            className="px-5 py-2.5 rounded-xl text-[14px] font-semibold transition active:scale-95"
            style={{ background: '#1F1F1F', color: '#fff' }}>
            Generar propuesta
          </button>
        </div>
      )}
    </ModalShell>
  );
}

function WellbeingModal({ name, existing, onSave, onClose }) {
  const [energy, setEnergy] = useState(existing?.energy || 3);
  const [hunger, setHunger] = useState(existing?.hunger || 3);
  const [mood, setMood] = useState(existing?.mood || 3);
  const firstName = name ? name.split(' ')[0] : '';

  const Row = ({ label, hint, value, setValue, color }) => (
    <div className="mb-5">
      <div className="flex justify-between items-baseline mb-1.5">
        <div className="text-[13px] font-semibold" style={{ color: TEXT }}>{label}</div>
        <div className="text-[12px]" style={{ color: TEXT_LIGHT }}>{hint}</div>
      </div>
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map(n => (
          <button key={n} onClick={() => { haptic(8); setValue(n); }}
            className="flex-1 py-3 rounded-xl text-[14px] font-semibold transition active:scale-95"
            style={{
              background: value === n ? color : SURFACE_2,
              color: value === n ? '#fff' : TEXT_MUTED,
              border: `1px solid ${value === n ? color : BORDER_SOFT}`
            }}>
            {n}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <ModalShell onClose={onClose}>
      <ModalHeader accent={ACCENT_DARK} label="Check-in" title={firstName ? `¿Cómo te fue, ${firstName}?` : '¿Cómo te fue hoy?'} onClose={onClose} />
      <div className="text-[12px] mb-5" style={{ color: TEXT_MUTED, lineHeight: 1.5 }}>
        3 toques rápidos. Ayuda a Mauro a entender cómo te sentiste, más allá de los macros.
      </div>

      <Row label="Energía" hint="1 bajón · 5 con todo" value={energy} setValue={setEnergy} color={ACCENT} />
      <Row label="Hambre" hint="1 saciado · 5 con mucha hambre" value={hunger} setValue={setHunger} color={C_PROTEIN} />
      <Row label="Ánimo" hint="1 mal · 5 muy bien" value={mood} setValue={setMood} color={C_FAT} />

      <button onClick={() => onSave(energy, hunger, mood)}
        className="w-full py-3.5 rounded-2xl text-[15px] font-semibold transition active:scale-[0.98] flex items-center justify-center gap-2"
        style={{ background: '#1F1F1F', color: '#fff', boxShadow: '0 2px 6px rgba(31,31,31,0.10), 0 12px 30px rgba(31,31,31,0.18)' }}>
        <CheckCircle2 size={15} /> Guardar check-in
      </button>
    </ModalShell>
  );
}

function PerfectDayModal({ name, totals, goals, onClose }) {
  const firstName = name ? name.split(' ')[0] : '';
  const [showContent, setShowContent] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShowContent(true), 300);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 fade-up" style={{
      background: 'rgba(0,0,0,0.5)'
    }} onClick={onClose}>
      <div className="w-full max-w-sm p-8 rounded-3xl text-center" style={{
        background: SURFACE,
        border: `1px solid ${BORDER}`,
        fontFamily: FONT_UI,
        boxShadow: `0 0 60px ${ACCENT}30, 0 24px 60px rgba(0,0,0,0.18)`
      }} onClick={e => e.stopPropagation()}>
        <div className="inline-flex p-4 rounded-full mb-5 pulse-ring" style={{ background: ACCENT_PASTEL + '60' }}>
          <Trophy size={30} style={{ color: ACCENT_DARK }} />
        </div>
        <div className="text-[12px] font-semibold mb-2" style={{ color: ACCENT }}>
          Día con precisión
        </div>
        <div className="text-2xl font-bold mb-3 tracking-tight" style={{ color: TEXT, letterSpacing: '-0.01em' }}>
          {firstName ? `Bien hecho, ${firstName}` : 'Bien hecho'}
        </div>
        {showContent && (
          <div className="fade-up">
            <div className="text-sm mb-6 leading-relaxed" style={{ color: TEXT_MUTED }}>
              Cerraste las cuatro metas dentro del 5%.<br />
              <span style={{ color: ACCENT_DARK, fontStyle: 'italic' }}>Eso es método.</span>
            </div>
            <div className="grid grid-cols-4 gap-2 mb-6">
              {[
                { l: 'kcal', v: totals.kcal, c: ACCENT },
                { l: 'P', v: `${totals.p}g`, c: C_PROTEIN },
                { l: 'C', v: `${totals.c}g`, c: C_CARBS },
                { l: 'G', v: `${totals.g}g`, c: C_FAT },
              ].map((s, i) => (
                <div key={i} className="p-2 rounded-xl" style={{ background: SURFACE_2 }}>
                  <div className="text-[12px] font-semibold" style={{ color: TEXT_LIGHT }}>{s.l}</div>
                  <div className="text-sm font-semibold num" style={{ color: s.c }}>{s.v}</div>
                </div>
              ))}
            </div>
            <button onClick={onClose} className="w-full py-3 rounded-full text-sm font-medium transition"
              style={{ background: ACCENT, color: '#fff' }}>
              Continuar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function EditEntryModal({ entry, onSave, onDelete, onClose }) {
  const [items, setItems] = useState(entry.items.map(i => ({ ...i })));
  const [meal, setMeal] = useState(entry.meal);
  const [recalculating, setRecalculating] = useState(null);

  const recalculateFromAmount = async (idx, newAmount) => {
    if (!newAmount.trim()) return;
    setRecalculating(idx);
    try {
      const item = items[idx];
      const sys = `Eres un parser nutricional. Devuelves SOLO JSON válido, sin markdown.

Para "${item.name}" con cantidad "${newAmount}", calcula valores REALES (USDA).
Validación: 1g P=4 kcal, 1g C=4 kcal, 1g G=9 kcal. Suma macros entre 85-115% del kcal.

{"kcal": N, "p": N, "c": N, "g": N}`;

      const pedir = (model) => fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          max_tokens: 300,
          system: sys,
          messages: [{ role: "user", content: `${item.name}: ${newAmount}` }],
        })
      });
      // Si el 5.5 falla, el de siempre.
      let response = await pedir(modelos().smart).catch(() => null);
      if ((!response || !response.ok) && RESPALDO[modelos().smart]) response = await pedir(RESPALDO[modelos().smart]);
      const data = await response.json();
      const text = data.content.map(c => c.text || '').join('');
      const clean = text.replace(/```json|```/g, '').trim();
      const result = JSON.parse(clean);

      // Capa determinística también al EDITAR cantidad: si el alimento está
      // en la tabla canónica (src/foods.js), los macros salen de ahí y no de
      // la IA — sin esto, editar "arepa" de 1 a 2 daba números distintos a
      // los de la tabla y volvía la inconsistencia que la tabla elimina.
      const canon = canonicalizeItem({ name: item.name, amount: newAmount, kcal: result.kcal, p: result.p, c: result.c, g: result.g }, { crudo: v2Activa() });

      const newItems = [...items];
      newItems[idx] = { ...newItems[idx], amount: newAmount, kcal: canon.kcal, p: canon.p, c: canon.c, g: canon.g, needs_quantity: false };
      setItems(newItems);
      haptic(10);
    } catch (e) {
      const newItems = [...items];
      newItems[idx] = { ...newItems[idx], amount: newAmount };
      setItems(newItems);
    }
    setRecalculating(null);
  };

  const updateName = (idx, val) => {
    const newItems = [...items];
    newItems[idx] = { ...newItems[idx], name: val };
    setItems(newItems);
  };

  const updateAmount = (idx, val) => {
    const newItems = [...items];
    newItems[idx] = { ...newItems[idx], amount: val };
    setItems(newItems);
  };

  const removeItem = (idx) => setItems(items.filter((_, i) => i !== idx));

  const save = () => {
    if (items.length === 0) { onDelete(); return; }
    const sum = (k) => items.reduce((s, i) => s + (i[k] || 0), 0);
    // Las entradas registradas desde el Recetario traen macros solo a nivel
    // de entrada (los items vienen en 0). Si ningún item tiene macros,
    // conservamos los totales originales en vez de recalcular a 0 — antes
    // guardar la edición de una receta borraba todas sus calorías y macros.
    const itemsHaveMacros = items.some(i => (i.kcal || 0) > 0 || (i.p || 0) > 0 || (i.c || 0) > 0 || (i.g || 0) > 0);
    const updated = {
      ...entry, meal, items,
      hasMissingQuantity: items.some(i => i.needs_quantity),
      ...(itemsHaveMacros
        ? { kcal: sum('kcal'), p: sum('p'), c: sum('c'), g: sum('g') }
        : { kcal: entry.kcal || 0, p: entry.p || 0, c: entry.c || 0, g: entry.g || 0 }),
    };
    onSave(updated);
  };

  // Mismo diseño de las demás ventanas: texto en grafito, campos hundidos de
  // 48 px, la comida elegida en grafito y un solo botón principal.
  const campo = { width: '100%', boxSizing: 'border-box', height: 48, borderRadius: RADIO.campo, border: 0, background: '#F1EFE9', padding: '0 14px', fontFamily: 'inherit', fontSize: 17, fontWeight: 600, color: TEXT, outline: 'none' };
  const macro = (k, v, color) => <span key={k} style={{ color }}>{k} {fmt1(v)} g</span>;
  return (
    <ModalShell onClose={onClose}>
      <div data-ajustar-comida>
      <ModalHeader accent={TEXT_MUTED} label={capFirst(entry.meal || 'Comida')} title="Ajustar comida" onClose={onClose} />

      <div role="group" aria-label="Tipo de comida" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 4, background: '#F1EFE9', borderRadius: RADIO.boton, padding: 4, marginBottom: 8 }}>
        {['desayuno', 'almuerzo', 'cena', 'snack'].map(m => (
          <button key={m} type="button" data-letra-fija onClick={() => setMeal(m)} aria-pressed={meal === m} style={{ height: 40, borderRadius: RADIO.boton, border: 0, padding: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 700,
            background: meal === m ? TEXT : 'transparent', color: meal === m ? '#FFFFFF' : TEXT_MUTED }}>{capFirst(m)}</button>
        ))}
      </div>

      {items.map((it, idx) => (
        <div key={idx} data-ajustar-item style={{ padding: '14px 0 12px', borderTop: idx ? '1px solid rgba(31,31,31,0.08)' : 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <input value={it.name} onChange={e => updateName(idx, e.target.value)} aria-label={`Alimento ${idx + 1}`}
              style={{ flex: 1, minWidth: 0, height: 44, border: 0, background: 'none', padding: 0, outline: 'none', fontFamily: 'inherit', fontSize: 17, fontWeight: 750, color: TEXT }} />
            <span className="num" style={{ fontSize: 15, fontWeight: 700, color: TEXT_MUTED, whiteSpace: 'nowrap' }}>{Math.round(it.kcal || 0).toLocaleString('es-CO')} kcal</span>
            <button type="button" onClick={() => removeItem(idx)} aria-label={`Quitar ${it.name}`} style={{ width: 44, height: 44, marginRight: -12, flex: 'none', border: 0, background: 'none', padding: 0, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><Trash2 size={20} style={{ color: TEXT_MUTED }} /></button>
          </div>
          <div style={{ position: 'relative' }}>
            <input value={it.amount || ''} onChange={e => updateAmount(idx, e.target.value)} aria-label={`Cantidad de ${it.name}`}
              onBlur={e => { if (e.target.value !== entry.items[idx]?.amount && e.target.value.trim()) recalculateFromAmount(idx, e.target.value); }}
              placeholder="Cantidad: 150 g, 2 unidades, 1 taza" className="ajustar-campo"
              style={{ ...campo, boxShadow: it.needs_quantity ? `inset 0 0 0 2px ${WARN}` : 'none' }} />
            {recalculating === idx && <Loader2 size={18} className="animate-spin" style={{ color: TEXT_MUTED, position: 'absolute', right: 14, top: 15 }} />}
          </div>
          {it.needs_quantity && <div style={{ fontSize: 15, fontWeight: 600, color: WARN, marginTop: 6 }}>Escribe cuánto comiste para calcularlo bien.</div>}
          <div className="num" style={{ display: 'flex', gap: 14, fontSize: 15, fontWeight: 700, marginTop: 8 }}>
            {macro('P', it.p ?? 0, C_PROTEIN_TEXTO)}{macro('C', it.c ?? 0, C_CARBS_TEXTO)}{macro('G', it.g ?? 0, C_FAT_TEXTO)}
          </div>
        </div>
      ))}
      <style>{'.ajustar-campo::placeholder{color:#5F5F64;opacity:1;font-weight:500}.ajustar-campo:focus{box-shadow:inset 0 0 0 2px #1F1F1F!important;background:#fff!important}'}</style>
      <p style={{ fontSize: 15, color: TEXT_MUTED, margin: '2px 0 16px' }}>Al cambiar la cantidad, las calorías y los macros se ajustan solos.</p>

      <BotonVentana onClick={save} cargando={recalculating !== null}>Guardar cambios</BotonVentana>
      <button type="button" onClick={onDelete} style={{ display: 'block', margin: '10px auto 0', height: 44, padding: '0 18px', border: 0, background: 'none', color: '#A33A2B', fontFamily: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>Eliminar comida</button>
      </div>
    </ModalShell>
  );
}

function Welcome({ onContinue, onTutorial, tutorialOpen, onCloseTutorial }) {
  return (
    <div className="min-h-screen p-5 flex flex-col relative overflow-hidden" style={{ background: BG, color: TEXT, fontFamily: FONT_UI, paddingTop: 'calc(20px + env(safe-area-inset-top, 0px))', paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}>
      <FontStyles />
      <style>{`
        @keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes ringFill {
          0% { stroke-dashoffset: 1880; }
          50% { stroke-dashoffset: 380; }
          100% { stroke-dashoffset: 1880; }
        }
        .ring-fill { animation: ringFill 8s cubic-bezier(0.4, 0, 0.2, 1) infinite; }
        .fade-up-1 { animation: fadeUp 0.6s ease-out 0.0s both; }
        .fade-up-2 { animation: fadeUp 0.6s ease-out 0.15s both; }
        .fade-up-3 { animation: fadeUp 0.6s ease-out 0.3s both; }
        .fade-up-4 { animation: fadeUp 0.6s ease-out 0.45s both; }
      `}</style>

      {/* Fondo aurora — gradientes radiales puros, sin filter:blur ni animación
          infinita (era carga continua de GPU en la pantalla de bienvenida). */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{
        zIndex: 0,
        background: [
          'radial-gradient(60% 50% at 18% 2%, rgba(255,255,255,0.9), transparent 65%)',
          'radial-gradient(55% 52% at 96% 30%, rgba(180,190,200,0.4), transparent 68%)',
          'radial-gradient(52% 48% at 40% 100%, rgba(245,243,238,0.85), transparent 62%)',
          'radial-gradient(42% 36% at 45% 58%, rgba(120,130,140,0.12), transparent 70%)',
        ].join(', ')
      }}>

        {/* Editorial avocado image — sits to the right, doesn't cover text */}
        <img src="/avocado.webp" alt="" decoding="async"
          onError={(e) => { const el = e.target; if (!el.dataset.fb) { el.dataset.fb = '1'; el.src = '/avocado.png'; return; } el.style.display = 'none'; }}
          style={{
            position: 'absolute',
            top: '8%',
            right: '-6%',
            width: '62%',
            maxWidth: '440px',
            height: 'auto',
            objectFit: 'contain',
            opacity: 1,
            pointerEvents: 'none',
            userSelect: 'none',
            filter: 'drop-shadow(0 12px 24px rgba(0,0,0,0.10))'
        }} />
      </div>

      {/* Content above background */}
      <div className="relative" style={{ zIndex: 1 }}>
        {/* Top: subtle progress indicator */}
        <div className="max-w-md w-full mx-auto pt-2 fade-up-1">
          <div className="flex items-center gap-2 mb-2">
            <div className="text-[12px] font-semibold" style={{ color: TEXT_MUTED }}>Paso 1 de 3</div>
            <div className="flex-1 flex gap-1">
              <div className="flex-1 h-1 rounded-full" style={{ background: TEXT }} />
              <div className="flex-1 h-1 rounded-full" style={{ background: BORDER }} />
              <div className="flex-1 h-1 rounded-full" style={{ background: BORDER }} />
            </div>
          </div>
        </div>
      </div>

      {/* Center: hero with logo + frase */}
      <div className="flex-1 flex flex-col justify-center max-w-md w-full mx-auto py-12 relative" style={{ zIndex: 1 }}>

        <div className="fade-up-2">
          <div className="display" style={{
            fontSize: '64px',
            lineHeight: 0.88,
            letterSpacing: '0.01em',
            color: TEXT
          }}>
            Entrena<br />con Método
          </div>
          {/* Línea Maestra — gesto visual único */}
          <div className="h-[2px] w-14 mt-5 rounded-full" style={{ background: ACCENT }} />
          <div className="text-[19px] font-bold mt-4" style={{ color: ACCENT_DARK, letterSpacing: '0.005em' }}>
            Entrenamiento<br />y alimentación
          </div>
        </div>

        <div className="mt-12 fade-up-3">
          <div className="text-[24px] font-bold leading-tight" style={{ color: TEXT, letterSpacing: '-0.015em' }}>
            Registra natural.<br />
            <span style={{ color: TEXT_MUTED }}>Recibe criterio.</span>
          </div>
          <div className="text-[14px] mt-4" style={{ color: TEXT_MUTED, lineHeight: 1.5 }}>
            <span style={{ color: TEXT, fontWeight: 600 }}>Mauro Morón</span> · ISSA Certified Fitness and Nutrition Coach
          </div>
        </div>
      </div>

      {/* Bottom: actions — lifted up so they don't get cut off on smaller phones */}
      <div className="max-w-md w-full mx-auto pb-28 fade-up-4 relative" style={{ zIndex: 1 }}>

        {/* How it works — prominent secondary action ABOVE Empezar */}
        <button onClick={onTutorial}
          className="w-full py-3.5 mb-3 rounded-2xl text-[14px] font-semibold transition active:scale-[0.98] flex items-center justify-center gap-2"
          style={{
            background: '#FFFFFF',
            border: `1px solid ${BORDER}`,
            color: TEXT,
            boxShadow: '0 1px 0 rgba(255,255,255,0.6) inset, 0 2px 8px rgba(0,0,0,0.04)'
          }}>
          <Info size={15} strokeWidth={2} />
          ¿Cómo funciona? <span style={{ color: TEXT_LIGHT, fontWeight: 500 }}>· 2 min</span>
        </button>

        <button onClick={onContinue}
          className="w-full py-4 rounded-2xl text-base font-semibold transition active:scale-[0.98] flex items-center justify-center gap-2"
          style={{
            background: '#1F1F1F',
            color: '#fff',
            boxShadow: '0 4px 14px rgba(0,0,0,0.18), 0 1px 0 rgba(255,255,255,0.1) inset',
            letterSpacing: '0.01em'
          }}>
          Empezar <ArrowUp size={16} strokeWidth={2.5} style={{ transform: 'rotate(90deg)' }} />
        </button>
      </div>

      {tutorialOpen && <TutorialModal onClose={onCloseTutorial} />}
    </div>
  );
}

function TutorialModal({ onClose }) {
  const [step, setStep] = useState(0);
  const steps = [
    { icon: <Utensils size={28} strokeWidth={1.5} />, title: 'Registra natural', body: 'Escribe lo que comiste como si lo dijeras en voz alta. La app calcula calorías y macros con valores reales (USDA, comerciales).', example: '"Desayuno: 2 huevos revueltos, avena con plátano y café con leche"' },
    { icon: <Star size={28} strokeWidth={1.5} />, title: 'Menús favoritos', body: 'Las comidas que repites se guardan con un tap en la estrella. Reuso instantáneo, cero fricción.', example: 'Desde "Menús favoritos", toca Usar y queda registrado.' },
    { icon: <Info size={28} strokeWidth={1.5} />, title: 'Pregunta antes de comer', body: 'Consulta los macros de cualquier alimento sin registrarlo. Útil para decidir antes de servirte.', example: '"¿Calorías de una manzana?" o "¿Macros de 100g de pollo?"' },
    { icon: <PieChart size={28} strokeWidth={1.5} />, title: 'Cuadra tus macros', body: 'Si te faltan macros y tienes ingredientes, dime cuáles. La app calcula gramos exactos. Solo matemática, no recetas, no recomendación.', example: '"Tengo pollo, arroz integral, brócoli y aceite de oliva"' },
    { icon: <ChefHat size={28} strokeWidth={1.5} />, title: 'Arma tu día con lo que te gusta', body: 'Guarda los ingredientes que sueles comprar y comer. Pide "arma mi día" y te propongo una distribución en desayuno, almuerzo, snack y cena que llega a tu meta. No es recetario: son tus ingredientes cocidos con kcal y macros. Decides si lo registras, lo guardas como favorito o regeneras otra variante.', example: 'Tus ingredientes → "armame el día" → propuesta editable' },
    { icon: <Pencil size={28} strokeWidth={1.5} />, title: 'Edita o elimina', body: 'Toca el lápiz para ajustar cantidades. Los valores se recalculan automáticamente. Toca la papelera para eliminar.', example: 'En cualquier comida: favorito · editar · eliminar' },
    { icon: <FileText size={28} strokeWidth={1.5} />, title: 'Tu coach te ve en vivo', body: 'Mientras registras, Mauro ve tu data en tiempo real desde su panel: macros del día, adherencia semanal, check-ins. No tienes que enviar nada.', example: 'Tú registras · él ve · ajusta criterio en sesión.' },
    { icon: <CheckCircle2 size={28} strokeWidth={1.5} />, title: 'Importante', body: 'Esta herramienta calcula y registra. No recomienda qué comer ni sustituye el criterio de un coach nutricional.', example: 'La app mide. El coach decide.' },
    { icon: <Download size={28} strokeWidth={1.5} />, title: 'Guarda esta app', body: 'Agrega esta página a tus favoritos del navegador. Si la minimizas en lugar de cerrarla, mantienes la conversación abierta.', example: 'iPhone: Compartir → Añadir a inicio · Android: ⋮ → Añadir a pantalla' }
  ];

  const s = steps[step];
  return (
    <ModalShell onClose={onClose}>
      <div className="mb-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="text-[12px] font-semibold" style={{ color: TEXT_MUTED }}>
            {step + 1} de {steps.length}
          </div>
          <div className="flex-1 flex gap-1">
            {steps.map((_, i) => (
              <div key={i} className="flex-1 h-1 rounded-full transition-all duration-500" style={{
                background: i <= step ? TEXT : BORDER
              }} />
            ))}
          </div>
        </div>
      </div>

      <div className="mb-6">
        <div className="mb-4 inline-flex p-3 rounded-2xl" style={{ background: ACCENT_PASTEL + '60', color: ACCENT_DARK }}>
          {s.icon}
        </div>
        <div className="text-[22px] font-bold mb-1 tracking-tight" style={{ color: TEXT, letterSpacing: '-0.015em' }}>{s.title}</div>
        <div className="h-[2px] w-10 mt-2 mb-4 rounded-full" style={{ background: ACCENT }} />
        <div className="text-[15px] leading-relaxed mb-4" style={{ color: TEXT_MUTED }}>{s.body}</div>
        <div className="p-4 rounded-2xl text-[13px] italic" style={{ background: SURFACE_2, color: TEXT, border: `1px solid ${BORDER}` }}>
          {s.example}
        </div>
      </div>

      <div className="flex gap-2">
        {step > 0 && (
          <button onClick={() => setStep(s => s - 1)} className="flex-1 py-3 rounded-2xl text-[14px] font-semibold transition active:scale-[0.98]"
            style={{ background: SURFACE_2, color: TEXT, border: `1px solid ${BORDER}` }}>
            Anterior
          </button>
        )}
        {step < steps.length - 1 ? (
          <button onClick={() => setStep(s => s + 1)} className="flex-1 py-3 rounded-2xl text-[14px] font-semibold transition active:scale-[0.98] flex items-center justify-center gap-2"
            style={{ background: '#1F1F1F', color: '#fff', boxShadow: '0 2px 6px rgba(31,31,31,0.10), 0 12px 30px rgba(31,31,31,0.18)' }}>
            Siguiente <ArrowUp size={14} strokeWidth={2.5} style={{ transform: 'rotate(90deg)' }} />
          </button>
        ) : (
          <button onClick={onClose} className="flex-1 py-3 rounded-2xl text-[14px] font-semibold transition active:scale-[0.98]"
            style={{ background: '#1F1F1F', color: '#fff', boxShadow: '0 2px 6px rgba(31,31,31,0.10), 0 12px 30px rgba(31,31,31,0.18)' }}>
            Entendido
          </button>
        )}
      </div>
    </ModalShell>
  );
}

function ExampleCard({ num, emoji, title, example, className, onClick }) {
  return (
    <button onClick={onClick} className={`w-full p-4 rounded-2xl flex items-start gap-3 text-left transition hover:scale-[1.01] active:scale-[0.99] ${className}`} style={{
      background: SURFACE,
      border: `1px solid ${BORDER}`,
      boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)'
    }}>
      <div className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-xl" style={{
        background: SURFACE_2
      }}>
        {emoji}
      </div>
      <div className="min-w-0 flex-1">
        {num && <div className="text-[12px] font-semibold mb-1" style={{ color: ACCENT }}>{num}</div>}
        <div className="text-[15px] font-bold" style={{ color: TEXT, letterSpacing: '-0.01em' }}>{title}</div>
        <div className="text-[13px] mt-1" style={{ color: TEXT_MUTED, lineHeight: 1.4 }}>{example}</div>
      </div>
      <ChevronRight size={16} style={{ color: TEXT_LIGHT, flexShrink: 0, marginTop: 12 }} />
    </button>
  );
}

function Onboarding({ onComplete, onCancel, existingGoals, existingName }) {
  const [step, setStep] = useState(existingName ? 1 : 0);
  const [name, setName] = useState(existingName || '');
  const [nameError, setNameError] = useState('');
  const [kcal, setKcal] = useState(existingGoals?.kcal || 2200);
  const [pPct, setPPct] = useState(existingGoals ? Math.round((existingGoals.p * 4 / existingGoals.kcal) * 100) : 30);
  const [cPct, setCPct] = useState(existingGoals ? Math.round((existingGoals.c * 4 / existingGoals.kcal) * 100) : 40);
  const [gPct, setGPct] = useState(existingGoals ? Math.round((existingGoals.g * 9 / existingGoals.kcal) * 100) : 30);

  const [checkingName, setCheckingName] = useState(false);

  const validateNameFormat = (n) => {
    const trimmed = n.trim();
    if (trimmed.length < 3) return 'Escribe nombre completo';
    const parts = trimmed.split(/\s+/);
    if (parts.length < 2) return 'Necesito nombre y apellido';
    if (!/^[a-záéíóúñü\s]+$/i.test(trimmed)) return 'Solo letras (sin números ni símbolos)';
    return '';
  };

  const continueFromName = async () => {
    if (checkingName) return;
    const err = validateNameFormat(name);
    if (err) { setNameError(err); return; }
    setCheckingName(true);
    const access = await checkAccess(name.trim());
    setCheckingName(false);
    if (!access.ok) {
      setNameError(access.status === 'pausa'
        ? 'Tu plan está en pausa. Escríbele a Mauro para reactivarlo.'
        : access.status === 'finalizado'
          ? 'Tu plan finalizó. Escríbele a Mauro si quieres retomarlo.'
          : 'Este nombre no está autorizado. Contacta a Mauro para acceso.');
      return;
    }
    const formatted = name.trim().split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
    setName(formatted);
    // La META ya NO la pone el cliente: la define el coach desde el CRM y le
    // llega con anuncio. El onboarding termina aquí, con solo el nombre —
    // goals=null hasta que el coach la cargue (la app lo muestra con calma).
    onComplete(null, formatted);
  };

  // Cada macro se ajusta de forma INDEPENDIENTE (sin auto-rebalance). El cliente
  // mueve las bolitas y abajo se valida que la suma cierre en 100%.
  const updatePct = (which, newVal) => {
    newVal = Math.max(0, Math.min(100, newVal));
    if (which === 'p') setPPct(newVal);
    else if (which === 'c') setCPct(newVal);
    else setGPct(newVal);
  };

  const macroSum = pPct + cPct + gPct;
  const macroSumOk = macroSum === 100;
  const pGrams = Math.round((kcal * pPct / 100) / 4);
  const cGrams = Math.round((kcal * cPct / 100) / 4);
  const gGrams = Math.round((kcal * gPct / 100) / 9);

  const submit = () => {
    onComplete({ kcal: parseInt(kcal), p: pGrams, c: cGrams, g: gGrams }, name.trim() || null);
  };

  return (
    <div className="min-h-screen p-5 flex items-center justify-center" style={{ background: BG, color: TEXT, fontFamily: FONT_UI }}>
      <FontStyles />
      <style>{`
        .num { font-variant-numeric: tabular-nums; }
        input[type="range"] { -webkit-appearance: none; appearance: none; height: 4px; background: ${BORDER}; border-radius: 2px; outline: none; }
        input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 22px; height: 22px; border-radius: 50%; background: white; border: 2px solid currentColor; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,0.12); }
        button { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
      `}</style>
      <div className="max-w-md w-full">

        <div className="mb-5">
          <div className="flex items-center gap-2 mb-2">
            <div className="text-[12px] font-semibold" style={{ color: TEXT_MUTED }}>Paso {step === 0 ? '2' : '3'} de 3</div>
            <div className="flex-1 flex gap-1">
              <div className="flex-1 h-1 rounded-full" style={{ background: TEXT }} />
              <div className="flex-1 h-1 rounded-full" style={{ background: TEXT }} />
              <div className="flex-1 h-1 rounded-full" style={{ background: step === 0 ? BORDER : TEXT }} />
            </div>
          </div>
        </div>

        <div className="p-6 rounded-3xl relative overflow-hidden" style={{
          background: '#FFFFFF',
          border: '1px solid rgba(255,255,255,0.7)',
          boxShadow: '0 1px 0 rgba(255,255,255,0.7) inset, 0 8px 32px rgba(0,0,0,0.06)'
        }}>
          {/* Salir sin guardar — solo cuando es un "Cambiar meta" (ya hay metas);
              en el onboarding inicial no hay a dónde volver. */}
          {onCancel && (
            <button onClick={onCancel}
              className="absolute top-4 right-4 z-10 p-2 rounded-full active:scale-90 transition"
              style={{ background: SURFACE_2, color: TEXT_MUTED }}
              title="Salir sin cambiar la meta"
              aria-label="Salir sin cambiar la meta">
              <X size={16} strokeWidth={2.4} />
            </button>
          )}
          <div className="relative">
          {step === 0 && (
            <div>
              <div className="display mb-3" style={{
                fontSize: '32px',
                lineHeight: 0.95,
                letterSpacing: '0.01em',
                color: TEXT
              }}>
                Hola
              </div>
              <div className="h-[2px] w-12 mt-1 mb-4 rounded-full" style={{ background: ACCENT }} />
              <div className="text-[15px] mb-5 leading-relaxed" style={{ color: TEXT_MUTED }}>
                Soy tu app de Entrena con Método. Antes de arrancar, dime tu <strong style={{ color: TEXT }}>nombre y apellido</strong>.
              </div>
              <input value={name}
                onChange={e => { setName(e.target.value); setNameError(''); }}
                placeholder="Ej: Juan Pérez"
                className="w-full bg-transparent border-b py-2 outline-none mb-2 text-base"
                style={{ borderColor: nameError ? WARN : BORDER, color: TEXT, fontSize: '16px' }} autoFocus
                onKeyDown={e => e.key === 'Enter' && continueFromName()} />
              {nameError && <div className="text-[12px] mb-3" style={{ color: '#FF9B6B' }}>{nameError}</div>}
              <button onClick={continueFromName} disabled={checkingName}
                className="w-full py-3.5 mt-4 rounded-2xl text-base font-semibold transition active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70"
                style={{
                  background: '#1F1F1F',
                  color: '#fff',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.18), 0 1px 0 rgba(255,255,255,0.1) inset',
                  letterSpacing: '0.01em'
                }}>
                {checkingName
                  ? <><Loader2 size={16} className="animate-spin" /> Verificando…</>
                  : <>Continuar <ArrowUp size={16} strokeWidth={2.5} style={{ transform: 'rotate(90deg)' }} /></>}
              </button>
            </div>
          )}

          {step === 1 && (
            <div>
              <div className="display mb-3" style={{
                fontSize: '32px',
                lineHeight: 0.95,
                letterSpacing: '0.01em',
                color: TEXT
              }}>
                Tus Metas
              </div>
              <div className="h-[2px] w-12 mt-1 mb-5 rounded-full" style={{ background: ACCENT }} />

              <div className="mb-7">
                <div className="text-[12.5px] mb-2 font-semibold" style={{ color: TEXT_MUTED }}>Calorías diarias</div>
                <div className="flex items-baseline gap-2">
                  <input type="number" value={kcal} onChange={e => setKcal(e.target.value)}
                    className="display outline-none w-32 num bg-transparent" style={{ color: TEXT, letterSpacing: '0.02em', fontSize: '40px' }} />
                  <span className="text-[15px]" style={{ color: TEXT_LIGHT }}>kcal</span>
                </div>
                <div className="h-px mt-2" style={{ background: BORDER }} />
              </div>

              <div className="mb-2">
                <div className="text-[12.5px] mb-1 font-semibold" style={{ color: TEXT_MUTED }}>Distribución de macros</div>
                <div className="text-[12px] mb-5" style={{ color: TEXT_LIGHT }}>Ajusta cada macro a tu gusto. Los tres deben sumar 100%.</div>
              </div>

              <div className="h-3 rounded-full overflow-hidden flex mb-6" style={{ background: BORDER_SOFT }}>
                <div style={{ width: `${pPct}%`, background: C_PROTEIN, transition: 'width 0.25s cubic-bezier(0.2, 0, 0, 1)' }} />
                <div style={{ width: `${cPct}%`, background: C_CARBS, transition: 'width 0.25s cubic-bezier(0.2, 0, 0, 1)' }} />
                <div style={{ width: `${gPct}%`, background: C_FAT, transition: 'width 0.25s cubic-bezier(0.2, 0, 0, 1)' }} />
              </div>

              <SliderRow label="Proteína" color={C_PROTEIN} pct={pPct} grams={pGrams} onChange={v => updatePct('p', v)} />
              <SliderRow label="Carbohidratos" color={C_CARBS} pct={cPct} grams={cGrams} onChange={v => updatePct('c', v)} />
              <SliderRow label="Grasas" color={C_FAT} pct={gPct} grams={gGrams} onChange={v => updatePct('g', v)} />

              <div className="flex items-center justify-between px-3 py-2.5 rounded-xl mt-1 mb-1" style={{ background: macroSumOk ? ACCENT_LIGHT : '#FBEEE8', border: `1px solid ${macroSumOk ? ACCENT_PASTEL : '#F0D6C8'}` }}>
                <span className="text-[12px] font-semibold" style={{ color: macroSumOk ? ACCENT_DARK : WARN }}>
                  {macroSumOk ? '✓ Suma 100% — listo' : 'Suma debe ser 100%'}
                </span>
                <span className="text-[15px] font-bold num" style={{ color: macroSumOk ? ACCENT_DARK : WARN }}>{macroSum}%</span>
              </div>
              {!macroSumOk && (
                <div className="text-[12px] mb-2" style={{ color: TEXT_MUTED }}>
                  {macroSum > 100 ? `Baja ${macroSum - 100}% en algún macro para poder continuar.` : `Sube ${100 - macroSum}% en algún macro para poder continuar.`}
                </div>
              )}

              <button
                onPointerDown={(e) => {
                  if (!kcal || kcal < 500 || !macroSumOk) return;
                  e.preventDefault();
                  submit();
                }}
                onClick={(e) => e.preventDefault()}
                disabled={!kcal || kcal < 500 || !macroSumOk}
                className="w-full py-3.5 mt-5 rounded-2xl text-base font-semibold transition disabled:opacity-30 active:scale-[0.98] flex items-center justify-center gap-2"
                style={{
                  background: '#1F1F1F',
                  color: '#fff',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.18), 0 1px 0 rgba(255,255,255,0.1) inset',
                  letterSpacing: '0.01em',
                  touchAction: 'manipulation'
                }}>
                {onCancel ? 'Guardar nueva meta' : 'Empezar'} <ArrowUp size={16} strokeWidth={2.5} style={{ transform: 'rotate(90deg)' }} />
              </button>
              {onCancel && (
                <button onClick={onCancel}
                  className="w-full py-3 mt-2 rounded-2xl text-[14px] font-medium transition active:scale-[0.98]"
                  style={{ background: 'transparent', color: TEXT_MUTED }}>
                  Salir sin cambios
                </button>
              )}
            </div>
          )}
          </div>
        </div>

        <div className="text-center mt-6 text-[12px]" style={{ color: TEXT_LIGHT }}>
          Tus datos se guardan localmente. Cada semana se envía un resumen a tu coach.
        </div>
      </div>
    </div>
  );
}

function SliderRow({ label, color, pct, grams, onChange, darkMode }) {
  return (
    <div className="mb-5">
      <div className="flex justify-between items-baseline mb-2">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: color }} />
          <span className="text-xs font-medium" style={{ color: darkMode ? '#FFF' : TEXT }}>{label}</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold num" style={{ color: darkMode ? '#FFF' : TEXT }}>{pct}%</span>
          <span className="text-[12px] num" style={{ color: darkMode ? 'rgba(255,255,255,0.5)' : TEXT_LIGHT }}>{grams}g</span>
        </div>
      </div>
      <input type="range" min="5" max="80" value={pct} onChange={e => onChange(parseInt(e.target.value))}
        className="w-full" style={{ color }} />
    </div>
  );
}

// Lote 25: los avisos largos del chat («La app mejoró», recordatorios) se
// pliegan a 3 líneas con «Saber más». Un muro de 10 líneas no se lee; tres
// líneas y un botón, sí. Lo corto se muestra entero.
function TextoPlegable({ texto, lineas = 3 }) {
  const [abierto, setAbierto] = useState(false);
  const largo = String(texto || '');
  const esLargo = largo.length > 180 || (largo.match(/\n/g) || []).length >= 2;
  if (!esLargo || abierto) return <div className="whitespace-pre-line" style={{ color: TEXT, fontWeight: 500 }}>{largo}</div>;
  return (
    <div data-texto-plegable>
      <div className="whitespace-pre-line" style={{ color: TEXT, fontWeight: 500, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: lineas, overflow: 'hidden' }}>{largo}</div>
      <button type="button" onClick={() => setAbierto(true)} data-saber-mas style={{ border: 'none', background: 'none', padding: '6px 0 0', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: SECCION.comida.ink, cursor: 'pointer', display: 'block' }}>Saber más</button>
    </div>
  );
}
