// ─────────────────────────────────────────────────────────────────────────
// FONDO BLANCO (a prueba, ver vistaApp.js)
//
// Predomina el blanco: en cada módulo, manchas degradadas de su color que
// alternan izquierda y derecha al bajar, y un segundo color muy suave para
// que no sea monótono. Además, sin la píldora negra de arriba (la barra de
// abajo ya dice dónde estás) y con la franja curva más corta.
// Se hace con una hoja de estilos encima de lo de siempre: quitarla deja la
// app exactamente como estaba.
// ─────────────────────────────────────────────────────────────────────────
import React from 'react';
import { COLORES_MODULO, INTENSIDAD_FONDO as I, cabecerasPrueba } from './vistaApp.js';

const BLANCO = '#FCFCFD';
// Un solo degradado continuo: el color del módulo arriba, apagándose hacia
// abajo, y un toque del segundo color a la derecha. Antes eran tres manchas
// repartidas en un mosaico de 1500 px que se repetía: en páginas largas
// (galería, calendario) se veían como franjas de color interrumpidas.
// (Las transparencias van por INTENSIDAD_FONDO: el nivel intermedio.)
const a = (v) => (v * I).toFixed(3);
// 6 nov · fondo B (el elegido): crema clara #F7F6F2, una luz blanca arriba
// a la izquierda, el color del módulo arriba a la derecha y el segundo color
// a la izquierda a la altura de la cabecera, más transparentes; un velo muy
// suave del color que se apaga a media pantalla. Igual en las cuatro secciones.
const CREMA_B = '#F7F6F2';
const fondo = ({ p, q }, fuerte = 1) => `radial-gradient(60% 240px at 14% 30px, rgba(255,255,255,0.7), rgba(255,255,255,0) 100%), `
  + `radial-gradient(95% 340px at 100% 0%, rgba(${p},${(0.12 * fuerte).toFixed(3)}), rgba(${p},0) 100%), `
  + `radial-gradient(80% 300px at 0% 120px, rgba(${q},0.11), rgba(${q},0) 100%), `
  + `linear-gradient(180deg, rgba(${p},${(0.04 * fuerte).toFixed(3)}) 0%, rgba(${p},0) 55vh), ${CREMA_B}`;
const capa = (sel, c, fuerte) => `${sel}{background:${fondo(c, fuerte)}!important;background-size:auto!important;background-repeat:no-repeat!important;background-attachment:scroll!important}`;

const CSS = [
  `body{background:${BLANCO}!important}`,
  // 5 nov, «B · mucho más transparente» (Dash, Entrenamiento, Alimentación y
  // Aprendizaje): las manchas fijas de cada sección y las burbujas de color de
  // la cabecera, a 15 %.
  `div.fixed.inset-0.pointer-events-none[style*="radial-gradient"]{opacity:${I}!important}`,
  `[data-cabecera-hoy] .cab-m{opacity:${I}!important}`,
  // El fondo de siempre (#EDECE5) pasa a blanco; sus manchas fijas se van.
  `.min-h-screen.relative[style*="rgb(237, 236, 229)"]{background:${BLANCO}!important}`,
  `.min-h-screen.relative>.fixed.inset-0.pointer-events-none[style*="radial-gradient"],.bg-stains-chat{display:none!important}`,
  // Cada módulo con su color, sobre lo que se desplaza.
  capa('[data-view="dash"]', COLORES_MODULO.dash),
  capa('[data-view="entrena"]', COLORES_MODULO.entreno, 1.15),
  capa('[data-view="aprende"]', COLORES_MODULO.aprende),
  capa('.fixed.inset-0.overflow-y-auto[style*="rgb(237, 236, 229)"]', COLORES_MODULO.comida),
  // El chat de Alimentación, con el mismo fondo que su Hoy (blanco con las
  // manchas verdes), en vez del gris cálido de siempre.
  // El chat no tiene cabecera: sus manchas van en el fondo FIJO de atrás (no
  // en lo que se desplaza), con la fuerza de las de Hoy: verde arriba a la
  // derecha, amarillo a la izquierda, apagándose hacia abajo. Los mensajes
  // pasan por encima y las manchas se quedan.
  `[data-chat-scroller]{background:transparent!important}`,
  `.min-h-screen.relative:has(>[data-chat-scroller]){background:${fondo(COLORES_MODULO.comida)}!important}`,
  // Los desvanecidos de arriba y abajo eran del gris cálido: en blanco.
  `.fixed.pointer-events-none[style*="rgba(237, 236, 229"]{display:none!important}`,
  // Sin la píldora negra; la franja curva más corta y todo sube.
  `[data-pildora-marca]{display:none!important}`,
  // Curva «C + luz»: la ola asimétrica (más baja a la izquierda), con un filo
  // de luz blanca que sigue la curva y un reflejo suave arriba. Se lee como
  // un vidrio de color sin cambiar el color de la sección.
  // Curva C (lote 28): ola con el centro al 18 % y elipse muy ancha (izquierda
  // mínima, bajada que ocupa casi todo el ancho), filo de luz blanco suave y reflejo arriba. Sin sombra
  // ni contorno gris: la curva la dibuja la luz.
  `[data-banda]{height:calc(env(safe-area-inset-top, 0px) + 36px)!important;-webkit-mask-image:radial-gradient(ellipse 85% 26px at 18% 100%, transparent 99.4%, #000 100%)!important;mask-image:radial-gradient(ellipse 85% 26px at 18% 100%, transparent 99.4%, #000 100%)!important;background:linear-gradient(180deg, rgba(255,255,255,.40) 0%, rgba(255,255,255,.12) 50%, rgba(255,255,255,0) 100%), linear-gradient(180deg, var(--banda-tope) 0%, var(--banda-tope) 100%)!important;opacity:.78;-webkit-backdrop-filter:blur(24px) saturate(1.6);backdrop-filter:blur(24px) saturate(1.6)}`,
  `[data-cabecera-hoy]:has(>[data-banda]){padding-top:calc(env(safe-area-inset-top, 0px) + 46px)!important}`,
].map(r => r.replace(/(^|\})\s*([^{}]+)\{/g, (m, a, sel) => `${a}${sel.split(',').map(x => `html[data-fondo-blanco] ${x.trim()}`).join(',')}{`)).join('\n');

// La vista en prueba, además: la paleta solo con los colores de la marca, los
// atajos en una cápsula de vidrio arriba a la derecha y campos blancos.
const AZUL = '#3C7BD6';
const CSS_PRUEBA = [
  // Lo que era morado (peso, fotos, medición) pasa al azul de la marca.
  `[color="#6D4FC2"],[color="#8E5BD8"],[style*="color: rgb(109, 79, 194)"],[style*="color: rgb(142, 91, 216)"]{color:${AZUL}!important}`,
  `[style*="background: rgb(238, 233, 251)"]{background:rgba(60,123,214,.10)!important}`,
  // «Profundiza»: de la crema a blanco con sombra suave.
  `[style*="background: rgb(235, 230, 220)"]{background:#fff!important;box-shadow:0 1px 2px rgba(20,20,30,.04),0 6px 16px rgba(20,30,60,.07)!important}`,
  // Campos de la rutina: se quedan en su gris suave (se pidió volver a él).
  // Atajos (Avisos, Coach, Ajustes…): iguales en Dash, Entreno y Comida, y en
  // Aprende (centro de recursos). Son ayuda, no lo principal: una sola línea a
  // la izquierda, ícono chico y su nombre al lado, en gris. El rojo sale solo
  // si hay algo nuevo, y toca apenas el ícono. Se tocan en 44 px aunque se vean de 20.
  `[data-cabecera-hoy]~[data-fila-cristal],[data-cabecera-hoy] [data-fila-cristal],[data-fila-cristal]{display:flex!important;flex-wrap:wrap;justify-content:flex-start!important;align-items:center!important;margin:0 0 2px!important;gap:0 20px!important;padding:0!important;position:relative;background:transparent!important;box-shadow:none!important;border-radius:0!important}`,
  `[data-fila-cristal]:has(>:nth-child(4)){justify-content:space-between!important;gap:0 6px!important}`,
  `[data-fila-cristal]:has(>:nth-child(5)){justify-content:flex-start!important;gap:0 16px!important}`,
  `[data-fila-cristal] [data-brillo]{display:none}`,
  `[data-fila-cristal] [data-boton-cristal]{position:relative;flex:0 0 auto!important;width:auto!important;min-width:0;flex-direction:row!important;align-items:center!important;gap:5px!important;min-height:44px}`,
  `[data-fila-cristal] [data-boton-cristal]>span:last-child{order:1;font-size:14px!important;font-weight:600!important;letter-spacing:-.01em;color:#5F5F64!important}`,
  `[data-fila-cristal] [data-circulo]{display:grid!important;place-items:center;position:relative;width:17px!important;height:17px!important;flex:none;background:none!important;box-shadow:none!important;border:0!important}`,
  `[data-fila-cristal] [data-boton-cristal]:has([data-badge]){gap:10px!important}`,
  `[data-fila-cristal] [data-circulo] svg{width:17px;height:17px;flex:none;fill:#5F5F64!important}`,
  `[data-fila-cristal] [data-badge]{position:absolute!important;inset:auto!important;left:11px!important;bottom:11px!important;min-width:16px!important;height:16px!important;padding:0 4px!important;font-size:12px!important;line-height:1;box-shadow:0 0 0 1.5px #fff!important}`,
  // La franja curva cubre siempre todo el ancho de la pantalla, sea cual sea
  // el teléfono (centrada en la pantalla, no en la columna del contenido).
  `[data-cabecera-hoy]>[data-banda]{left:calc(50% - 50vw)!important;right:auto!important;width:100vw!important}`,
  `[data-capa-v2]{overflow-x:hidden}`,
  // Sin rebote arriba ni abajo: la franja curva se queda pegada al borde y
  // no se asoma lo de atrás. Y si un teléfono viejo rebota igual, la franja
  // sigue hacia arriba con su mismo color (nunca se ve un hueco).
  `[data-capa-v2],.overflow-y-auto{overscroll-behavior-y:none!important}`,
  `[data-cabecera-hoy]>[data-banda]{top:-100vh!important;border-top:100vh solid var(--banda-tope);box-sizing:content-box}`,
  // Calendario, Galería, Recetas y el calendario de comida (cabeceras sin
  // franja): sin la píldora de arriba sobraba un hueco; empiezan más arriba.
  `[data-cabecera-hoy]:not(:has(>[data-banda])){margin-top:-46px!important}`,
  // Y arriba, detrás del título, un degradado suave del color de la sección
  // (con un toque del segundo color a un lado): la página no queda plana.
  `[data-cabecera-hoy]:not(:has(>[data-banda]))::before{content:'';position:absolute;z-index:-1;pointer-events:none;left:calc(50% - 50vw);width:100vw;top:-60vh;height:calc(60vh + 260px);background:radial-gradient(55% 200px at 100% 60vh,rgba(var(--deg-p),${a(0.16)}),transparent 72%),radial-gradient(40% 150px at 0% calc(60vh + 40px),rgba(var(--deg-q),${a(0.12)}),transparent 72%)}`,
  `[data-cabecera-hoy="dash"]{--deg-p:${COLORES_MODULO.dash.p};--deg-q:${COLORES_MODULO.dash.q}}`,
  `[data-cabecera-hoy="entreno"]{--deg-p:${COLORES_MODULO.entreno.p};--deg-q:${COLORES_MODULO.entreno.q}}`,
  `[data-cabecera-hoy="comida"]{--deg-p:${COLORES_MODULO.comida.p};--deg-q:${COLORES_MODULO.comida.q}}`,
  `[data-cabecera-hoy="aprende"]{--deg-p:${COLORES_MODULO.aprende.p};--deg-q:${COLORES_MODULO.aprende.q}}`,
  // Entreno: «Hoy te toca» con el botón de ancho completo y la foto baja, para
  // que debajo se vea la semana entera y asome lo que sigue.
  `[data-hoy-rutina]{padding:16px 18px!important;border-radius:28px!important}`,
  `[data-hoy-rutina]>div:nth-child(2){font-size:21px!important;letter-spacing:-0.025em!important;text-wrap:balance}`,
  `[data-hoy-empezar]{display:flex!important;justify-content:center;height:46px!important;margin-top:12px!important}`,
].map(r => r.replace(/(^|\})\s*([^{}]+)\{/g, (m, a, sel) => `${a}${sel.split(',').map(x => `html[data-vista-prueba] ${x.trim()}`).join(',')}{`)).join('\n');

// Los cuatro del Dash en un teléfono angosto: primero más juntos y, en los de
// 320, sin el dibujo (el nombre es lo que se entiende). Va aparte porque el
// prefijo de arriba no entiende de @media.
const CUATRO = 'html[data-vista-prueba] [data-fila-cristal]:has(>:nth-child(4))';
const CSS_ANGOSTO = `
@media (max-width:379px){${CUATRO} [data-boton-cristal]:not(:has([data-badge])){gap:3px!important}${CUATRO} [data-boton-cristal]>span:last-child{font-size:13px!important}${CUATRO} [data-circulo] svg{width:15px;height:15px}}
@media (max-width:345px){${CUATRO} [data-circulo]:not(:has([data-badge])){display:none!important}${CUATRO} [data-boton-cristal]:has([data-badge]){gap:7px!important}${CUATRO} [data-circulo] svg{width:14px;height:14px}}`;

// Cambio de sección (vista en prueba): la franja curva y la cabecera quedan
// en el mismo sitio en todas, así que el cambio es directo, en el mismo
// cuadro: la que entra ya está pintada y la que sale se va a la vez. Con el
// fundido, por un instante se veían las dos páginas mezcladas (los textos
// encima de otros, todo más pálido) y eso se leía como un pestañeo.
const CSS_CAMBIO = `
html[data-vista-prueba], html[data-vista-prueba] body { overscroll-behavior: none; }
html[data-vista-prueba] [data-capa-v2][data-activa] { animation: none !important; }
html[data-vista-prueba] [data-capa-v2],
html[data-vista-prueba] [data-capa-v2]:not([data-activa]) iframe,
html[data-vista-prueba] [data-capa-v2]:not([data-activa]) video { transition: none !important; }`;

// Lote 25 (a prueba, solo Mauro) · al cambiar de sección, el CONTENIDO de la
// que entra aparece subiendo 8 px en 180 ms. Solo el contenido: el fondo de la
// capa ya está pintado desde el primer cuadro, así que nunca se ve la página
// de atrás mezclada (eso era el pestañeo). La barra de abajo no se mueve.
const CSS_L25 = `
@keyframes l25entra { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
html[data-lote25] [data-capa-v2][data-activa] > *:not([data-velo-arriba]) { animation: l25entra .18s cubic-bezier(.2,.8,.2,1) backwards; }
@media (prefers-reduced-motion: reduce) { html[data-lote25] [data-capa-v2][data-activa] > * { animation: none; } }`;

export function entrarContenido(el) {
  if (!el || typeof el.animate !== 'function' || !document.documentElement.hasAttribute('data-lote25')) return;
  try { el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' }); } catch (e) { /* sin animación */ }
}

// ── Cabeceras a prueba (solo cabecerasPrueba()): cada módulo con su
// propuesta, encima de la de siempre, para compararlas.
//   Opción elegida (1): fondo A + banda con luz y vidrio al 85 % de
//   transparencia, en los cuatro módulos.
const VELO = (x) => `linear-gradient(180deg, rgba(252,252,253,${x}) 0%, rgba(252,252,253,${x}) 60%, rgba(252,252,253,0) 100%)`;
// Con html[data-fondo-blanco] delante: así gana a las reglas de la banda de
// siempre (que llevan ese mismo prefijo).
const cab = (m) => `html[data-fondo-blanco] [data-cabecera-hoy="${m}"]`;
const CSS_CABECERAS = [
  ...Object.entries(COLORES_MODULO).map(([m, c]) => `${cab(m)}{--hp:${c.p};--hq:${c.q};isolation:isolate}`),
  `html[data-fondo-blanco] [data-cabecera-hoy]::after{content:'';position:absolute;z-index:-1;pointer-events:none;left:calc(50% - 50vw);width:100vw;top:-140px;height:calc(100% + 220px);-webkit-mask-image:linear-gradient(180deg,#000 0,#000 52%,transparent 100%);mask-image:linear-gradient(180deg,#000 0,#000 52%,transparent 100%)}`,
  // Todos los módulos · fondo A (luz suave) + la banda de arriba con luz y
  // vidrio, su color al 85 % de transparencia (opción 1).
  `html[data-fondo-blanco] [data-cabecera-hoy]>[data-banda]{opacity:1!important;border-top-color:rgba(var(--hp),.15)!important;background:linear-gradient(180deg, rgba(255,255,255,.62) 0%, rgba(255,255,255,.22) 70%, rgba(255,255,255,.35) 100%), linear-gradient(180deg, rgba(var(--hp),.15) 0%, rgba(var(--hp),.15) 100%)!important;-webkit-backdrop-filter:blur(18px) saturate(1.5)!important;backdrop-filter:blur(18px) saturate(1.5)!important;box-shadow:inset 0 -1.5px 0 rgba(255,255,255,.9), inset 0 -10px 18px rgba(255,255,255,.35)}`,
  `html[data-fondo-blanco] [data-cabecera-hoy]::after{background:radial-gradient(75% 260px at 12% 60px, rgba(255,255,255,.95), rgba(255,255,255,0) 72%),radial-gradient(70% 260px at 100% 40px, rgba(var(--hp),.20), rgba(var(--hp),0) 72%),${VELO(0.5)}}`,
].join('\n');

export default function EstiloFondoBlanco({ activo, prueba = false, l25 = false }) {
  React.useEffect(() => {
    const h = document.documentElement;
    if (activo) h.setAttribute('data-fondo-blanco', ''); else h.removeAttribute('data-fondo-blanco');
    if (prueba) h.setAttribute('data-vista-prueba', ''); else h.removeAttribute('data-vista-prueba');
    if (prueba && l25) h.setAttribute('data-lote25', ''); else h.removeAttribute('data-lote25');
    return () => { h.removeAttribute('data-fondo-blanco'); h.removeAttribute('data-vista-prueba'); h.removeAttribute('data-lote25'); };
  }, [activo, prueba, l25]);
  return activo ? <style data-estilo-fondo-blanco>{CSS}{prueba ? '\n' + CSS_PRUEBA + CSS_ANGOSTO + CSS_CAMBIO + (l25 ? CSS_L25 : '') : ''}{cabecerasPrueba() ? '\n' + CSS_CABECERAS : ''}</style> : null;
}
