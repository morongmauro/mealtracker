// ─────────────────────────────────────────────────────────────────────────
// THEME — única fuente de verdad de color, sombra y tipografía.
// Antes cada archivo (MealTracker, Recetario, CoachDashboard) declaraba su
// propia copia de la paleta y los valores fueron derivando: tres cremas de
// fondo distintos, dos verdes ACCENT_DARK, dos SUCCESS… Importar desde aquí
// garantiza que las tres superficies se vean como UNA sola app.
//
// Regla de CTAs: GRAFITO (#1F1F1F) = acción primaria (registrar, enviar,
// continuar). VERDE (ACCENT) = confirmación/éxito y lo de la comida.
//
// EL SISTEMA (auditoría de dic 2026). Lo nuevo sale de aquí:
//   Letra     13 etiqueta · 15 texto · 16 texto principal · 18 nombre · 22 título · 28 portada · 36 cifra
//             (letraLegible.js la aplica sola, aquí y en Aprendizaje)
//   Botones   52 el principal · 44 los demás (nunca se toca menos de 44 × 44)
//   Redondeo  12 campo · 20 tarjeta · 28 ventana · 999 botón   (RADIO)
//   Sombra    tarjeta · flotante · ventana                     (SOMBRA)
//   Espacio   4 · 8 · 12 · 16 · 24 · 32
// ─────────────────────────────────────────────────────────────────────────

// Marca
export const ACCENT = '#2F7F45';   // verde de la marca (el de Comida). Antes, verde oliva: quedaba de un diseño anterior
export const ACCENT_DARK = '#2A6A3A';   // verde profundo para texto sobre claro
export const ACCENT_PASTEL = '#CFE6D4';
export const ACCENT_LIGHT = '#EEF6F0';

// Macros — los tres de la marca, iguales en toda la app (barras, aros,
// chips P · C · G): proteína naranja, carbos amarillo, grasa azul. Ninguno
// rojo (se leía como alerta). Con pasteles para fondos.
export const C_PROTEIN = '#EE8434';      // naranja de marca
export const C_PROTEIN_PASTEL = '#FAD9BF';
export const C_CARBS = '#E3B23C';        // amarillo de marca (un punto más hondo, para que se lea sobre blanco)
// Cuando el macro es LETRA (no barra ni aro): el mismo color, más oscuro, para
// que se lea (mínimo 4,5 a 1 sobre blanco).
export const C_PROTEIN_TEXTO = '#A8460B';
export const C_CARBS_TEXTO = '#8A6A0C';
export const C_CARBS_PASTEL = '#F6E5B5';
// La grasa de la comida, verde aguacate; las calorías, azul (antes la grasa era
// azul y las calorías verdes: el verde queda para «cumpliste»).
export const C_FAT = '#6E9438';
export const C_FAT_TEXTO = '#4F6E22';
export const C_FAT_PASTEL = '#DCE7C6';
export const C_KCAL = '#3C7BD6';
export const C_KCAL_TEXTO = '#2F6CC4';
export const C_WATER = '#5BA3C7';

// Neutros
export const BG = '#EDECE5';             // gris cálido claro — EL fondo, único en toda
                                         // la app. Con gris suficiente para que las
                                         // tarjetas blancas contrasten, un grano más
                                         // claro que la v2 (#EDECE6).

// Manchas orgánicas del fondo (Hoy, Chat y Recetario) — CINCO tonalidades:
// verde azulado, rosado anaranjado, amarillo suave, gris y blanco luminoso,
// dos manchas de cada una repartidas por toda la pantalla incluido el centro. Es una capa
// fixed: al hacer scroll siempre están presentes. Definida aquí para que
// las tres vistas usen byte a byte el mismo fondo.
export const BG_STAINS = `radial-gradient(48% 34% at 90% 0%, rgba(126,188,168,0.50), transparent 70%),
  radial-gradient(42% 30% at -4% 14%, rgba(238,168,138,0.42), transparent 70%),
  radial-gradient(40% 30% at 34% 10%, rgba(246,218,156,0.30), transparent 70%),
  radial-gradient(50% 36% at 55% 36%, rgba(255,255,255,0.85), transparent 70%),
  radial-gradient(44% 32% at 0% 66%, rgba(146,151,144,0.42), transparent 72%),
  radial-gradient(48% 36% at 103% 54%, rgba(126,188,168,0.36), transparent 70%),
  radial-gradient(42% 30% at 100% 84%, rgba(246,218,156,0.26), transparent 72%),
  radial-gradient(44% 32% at 26% 100%, rgba(238,168,138,0.36), transparent 72%),
  radial-gradient(42% 32% at 74% 96%, rgba(255,255,255,0.75), transparent 72%),
  radial-gradient(38% 28% at 100% 26%, rgba(146,151,144,0.30), transparent 72%)`;

// Capas EXTRA de "pensando" (solo chat): mientras el modelo responde se
// encienden encima del fondo y derivan en direcciones opuestas — los tonos
// cálidos y fríos se cruzan e iluminan (efecto Gemini). Al terminar se
// apagan con un fade y queda solo BG_STAINS estático.
// Visual nueva: el fondo de manchas en los tonos de la sección. El Dash,
// todo en azules; Entrenamiento, grises con un toque de amarillo suave.
export const BG_STAINS_DASH = `radial-gradient(48% 34% at 90% 0%, rgba(143,179,232,0.55), transparent 70%),
  radial-gradient(42% 30% at -4% 14%, rgba(110,158,224,0.32), transparent 70%),
  radial-gradient(40% 30% at 34% 10%, rgba(198,218,246,0.50), transparent 70%),
  radial-gradient(50% 36% at 55% 36%, rgba(255,255,255,0.85), transparent 70%),
  radial-gradient(44% 32% at 0% 66%, rgba(143,179,232,0.40), transparent 72%),
  radial-gradient(48% 36% at 103% 54%, rgba(110,158,224,0.28), transparent 70%),
  radial-gradient(42% 30% at 100% 84%, rgba(198,218,246,0.45), transparent 72%),
  radial-gradient(44% 32% at 26% 100%, rgba(143,179,232,0.34), transparent 72%),
  radial-gradient(42% 32% at 74% 96%, rgba(255,255,255,0.75), transparent 72%)`;
export const BG_STAINS_ENTRENO = `radial-gradient(48% 34% at 90% 0%, rgba(169,175,184,0.50), transparent 70%),
  radial-gradient(42% 30% at -4% 14%, rgba(244,220,147,0.40), transparent 70%),
  radial-gradient(40% 30% at 34% 10%, rgba(205,210,216,0.45), transparent 70%),
  radial-gradient(50% 36% at 55% 36%, rgba(255,255,255,0.85), transparent 70%),
  radial-gradient(44% 32% at 0% 66%, rgba(169,175,184,0.40), transparent 72%),
  radial-gradient(48% 36% at 103% 54%, rgba(244,220,147,0.30), transparent 70%),
  radial-gradient(42% 30% at 100% 84%, rgba(205,210,216,0.40), transparent 72%),
  radial-gradient(44% 32% at 26% 100%, rgba(244,220,147,0.28), transparent 72%),
  radial-gradient(42% 32% at 74% 96%, rgba(255,255,255,0.75), transparent 72%)`;
export const BG_STAINS_WARM = `radial-gradient(56% 44% at 78% 12%, rgba(248,196,96,0.85), transparent 68%),
  radial-gradient(52% 42% at 14% 42%, rgba(244,146,104,0.78), transparent 68%),
  radial-gradient(50% 40% at 62% 88%, rgba(248,206,120,0.70), transparent 70%)`;
export const BG_STAINS_COOL = `radial-gradient(54% 44% at 18% 14%, rgba(104,196,172,0.82), transparent 68%),
  radial-gradient(50% 40% at 86% 56%, rgba(132,182,240,0.68), transparent 68%),
  radial-gradient(56% 44% at 46% 96%, rgba(255,255,255,1), transparent 70%)`;
export const SURFACE = '#FFFFFF';
export const SURFACE_2 = '#F1EFE9';
export const BORDER = '#E6E3DA';
export const BORDER_SOFT = '#EFECE5';
export const TEXT = '#1F1F1F';           // grafito, nunca negro puro
export const TEXT_MUTED = '#5F5F64';
export const TEXT_LIGHT = '#68686D';   // 5,5:1 sobre blanco y 4,6:1 sobre el fondo crema

// Estados
export const SUCCESS = '#7A9579';
export const WARN = '#A8460B';
export const DANGER = '#B4442F';
export const DANGER_SOFT = '#D08A7D';    // rojo pastel para textos de exceso —
                                         // avisa sin castigar (los aros nunca
                                         // cambian de color, solo el texto).

// Sombras — escala de 3 niveles. No inventar más variantes inline.
export const SHADOW_CARD = '0 1px 0 rgba(255,255,255,0.7) inset, 0 8px 30px rgba(60,70,50,0.10), 0 2px 8px rgba(60,70,50,0.05)';
export const SHADOW_RAISED = '0 6px 20px rgba(0,0,0,0.22), 0 2px 4px rgba(0,0,0,0.10)';
export const SHADOW_OVERLAY = '0 -8px 40px rgba(0,0,0,0.18)';

// Tipografía
// Con la visual nueva (v2.js) las variables apuntan a Archivo; sin ella, el
// respaldo es Inter y Bebas de siempre.
export const FONT_UI = "var(--f-ui, 'Inter'), ui-sans-serif, system-ui, -apple-system, sans-serif";
export const FONT_DISPLAY = "var(--f-display, 'Bebas Neue'), 'Inter', sans-serif";

// ── Visual nueva (v2): un color por sección de la barra ──────────────────
// Suaves a propósito: la barra no grita, solo dice dónde estás.
//   Dash          azul      el resumen de todo (su amarillo, para recordatorios)
//   Entrenamiento gris      foco, constancia; sobrio para empujar
//   Alimentación  verde     salud, lo natural
//   Aprendizaje   naranja   curiosidad, calidez
// `base` pinta iconos y marcas; `ink` es la letra de la opción activa (sobre
// blanco pasa 4.5:1); `tint` es el cristal teñido del grupo abierto.
// El Dash en la barra, su cabecera y sus pilares: azul. (SECCION.dash, el
// amarillo, queda para los recordatorios.)
export const DASH_AZUL = { base: '#3C7BD6', ink: '#1E58A6', tint: 'rgba(60,123,214,0.14)' };
export const SECCION = {
  dash:    { base: '#E0A21A', ink: '#7A5500', tint: 'rgba(240,184,40,0.20)' },
  entreno: { base: '#5F6670', ink: '#454B54', tint: 'rgba(95,102,112,0.14)' },
  comida:  { base: '#46965A', ink: '#2A6A3A', tint: 'rgba(70,150,90,0.15)' },
  aprende: { base: '#EE8434', ink: '#A24F0E', tint: 'rgba(238,132,52,0.16)' },
};

// Los únicos redondeos y sombras (antes: 21 redondeos y 49 sombras sueltas).
export const RADIO = { campo: 12, tarjeta: 20, ventana: 28, boton: 999 };
export const SOMBRA = {
  tarjeta: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)',
  flotante: '0 2px 6px rgba(31,31,31,0.10), 0 12px 30px rgba(31,31,31,0.18)',
  ventana: '0 16px 44px rgba(31,31,31,0.20)',
};

// Detrás de la barra de abajo (sólido, para que no se mezcle el texto).
export const FONDO_MENU = '#F6F5F1';
