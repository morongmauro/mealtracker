// ─────────────────────────────────────────────────────────────────────────
// EL ESTILO DE LA APP, DENTRO DE APRENDIZAJE
//
// El centro de recursos (cápsulas, videos, guía) es otra página que se ve
// dentro de la app. Por eso no se ajustaba como lo demás: las reglas de la app
// no cruzan un iframe. Este archivo se publica como /estilo-app.js
// (vite.config.js, estiloAppPlugin) y el centro lo carga: usa el MISMO código
// de la letra y de los títulos, y los mismos colores y medidas de theme.js.
// Aquí no van reglas propias del centro: solo las que son de toda la app.
// ─────────────────────────────────────────────────────────────────────────
import { letraLegible } from './letraLegible.js';
import { titulosDelgados } from './titulosDelgados.js';
import { SECCION, RADIO, C_PROTEIN_TEXTO, TEXT, TEXT_LIGHT } from './theme.js';

const variables = {
  '--app-acento': SECCION.aprende.ink || C_PROTEIN_TEXTO,
  '--app-texto': TEXT,
  '--app-texto-suave': TEXT_LIGHT,
  '--app-r-campo': `${RADIO.campo}px`,
  '--app-r-tarjeta': `${RADIO.tarjeta}px`,
  '--app-r-ventana': `${RADIO.ventana}px`,
  '--app-toque': '44px',
};

function arrancar() {
  if (window.__estiloApp) return;
  window.__estiloApp = 1;
  const raiz = document.documentElement;
  Object.entries(variables).forEach(([k, v]) => raiz.style.setProperty(k, v));
  raiz.classList.add('con-estilo-app');
  titulosDelgados({ clases: true });
  letraLegible({ hojas: true, escondidas: '.screen:not(.active), .login-screen, script, style' });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
