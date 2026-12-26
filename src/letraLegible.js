// ─────────────────────────────────────────────────────────────────────────
// LETRA LEGIBLE (16 nov, aprobado con imagen: Dash, Hoy y un ejercicio)
//
// Más de la mitad del texto de la app iba en 12–13,5 px: tamaño de «pie de
// foto» (Apple), no de frase. Se lee entrenando, con el teléfono en el banco:
// la letra chica cuesta. La regla:
//   · FRASES (3 palabras o más): menos de 14 px → 15; de 14 a 15,5 → 16.
//   · Etiquetas cortas (1–2 palabras: «Reps», «Hoy», fechas): igual, nunca
//     por debajo de 13.
//   · Campos donde se escriben las series (reps, peso): 18.
//   · UNA SOLA ESCALA (dic 2026): 13 etiqueta · 15 texto · 16 texto principal ·
//     18 nombre · 22 título · 28 portada · 36 cifra. Había 31 tamaños
//     distintos en pantalla; lo que caiga en medio va al más cercano. Solo las
//     cifras gigantes (más de 44) quedan libres.
//   · Texto de UNA línea: también, pero si no cabe se queda como estaba.
//   · LO DE AL LADO, IGUAL (dic 2026): si en una lista una etiqueta sube, sus
//     hermanas del mismo tamaño también («Arma mi día» a 15 y «Menús
//     favoritos» a 13, juntos, se veía como un error). Y lo que va DENTRO de
//     un párrafo (una negrita) toma el tamaño del párrafo.
//   · LETRA GRANDE DEL TELÉFONO: si la persona la tiene en grande, el texto
//     crece con ella (hasta 1,3 veces). Antes los tamaños eran fijos.
//
// Cada componente lleva su tamaño en sus estilos; en vez de tocar ~1.000
// estilos uno por uno, aquí se mira lo que se pinta y se ajusta antes de que
// se vea (igual que titulosDelgados.js). Lo nuevo que aparece se ajusta al
// momento. LA MISMA REGLA CORRE EN APRENDIZAJE (que es otra página, dentro de
// un iframe): ver estiloCentro.js. `data-letra-fija` en un elemento lo deja como está (y a lo de
// adentro). Apagador de pruebas: localStorage mt:letraVieja = 1.
// ─────────────────────────────────────────────────────────────────────────
// Lo que tiene que caber en un espacio fijo no se agranda: los nombres en las
// casillas del calendario del mes y el aviso «+kcal» (una sola línea).
const FIJO = '[data-letra-fija], [data-barra-v2], svg, [data-vista="mes"] [data-chip], [data-aviso-suma]';
const CAMPO = /^(text|number|tel|search|email|)$/;

// En Aprendizaje los tamaños vienen de hojas de estilo (con !important), no del
// estilo de cada elemento, y hay pantallas escondidas que no se tocan.
let porHojas = false, saltar = null;
// Con !important: una regla vieja de una hoja (el chat, la escala de noviembre)
// no puede devolver el tamaño de antes.
const poner = (el, v) => el.style.setProperty('font-size', v, 'important');

// Lo que define el tamaño «de antes» de un elemento: el suyo, o el del
// elemento del que lo hereda (si ese ya se agrandó, su tamaño original).
function tamOriginal(el) {
  if (porHojas) {
    if (el.dataset.letraOrig) return parseFloat(el.dataset.letraOrig);
    const px = parseFloat(getComputedStyle(el).fontSize);
    const de = el.parentElement && el.parentElement.closest('[data-letra-orig]');
    return de && Math.abs(px - parseFloat(de.dataset.letraPuesto)) < 0.1 ? parseFloat(de.dataset.letraOrig) : px;
  }
  for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
    if (e.dataset.letraOrig) return parseFloat(e.dataset.letraOrig);
    const propio = e.style.fontSize;
    // Lo que se ve de verdad (una hoja con !important le gana al estilo propio).
    if (propio && propio.endsWith('px')) return parseFloat(getComputedStyle(e).fontSize) || parseFloat(propio);
    if (propio || /\btext-(xs|sm|base|lg|xl|\[)/.test(typeof e.className === 'string' ? e.className : '')) return parseFloat(getComputedStyle(e).fontSize);
  }
  return parseFloat(getComputedStyle(el).fontSize);
}
function palabras(el) {
  let t = '';
  for (const n of el.childNodes) if (n.nodeType === 3) t += ' ' + n.textContent;
  t = t.trim();
  return t ? t.split(/\s+/).length : 0;
}
export const ESCALA = [13, 15, 16, 18, 22, 28, 36];
const enEscala = (px) => (px < 13.6 ? 13 : px < 15.6 ? 15 : px < 16.9 ? 16 : px < 20.6 ? 18 : px < 25.1 ? 22 : px < 32.1 ? 28 : px <= 44 ? 36 : px);
export function tamNuevo(px, n) {
  if (!(n > 0)) return null;
  const v = n >= 3 && px < 14 ? 15 : n >= 3 && px < 16 ? 16 : enEscala(px);
  return Math.abs(v - px) < 0.05 ? null : v;
}

// Cuánto más grande quiere la letra: en iPhone, el tamaño del texto del
// sistema (17 de fábrica); en los demás, el del navegador (16 de fábrica).
export function escalaDelTelefono() {
  try {
    const m = document.createElement('div');
    m.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;font:-apple-system-body';
    m.textContent = 'x'; document.body.appendChild(m);
    const apple = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('font', '-apple-system-body');
    if (!apple) m.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;font-size:medium';
    const px = parseFloat(getComputedStyle(m).fontSize) || 0;
    m.remove();
    const k = px / (apple ? 17 : 16);
    return k > 1.04 ? Math.min(1.3, k) : 1;
  } catch (e) { return 1; }
}
let escala = 1;

const unaLinea = (cs) => cs.whiteSpace === 'nowrap' || cs.textOverflow === 'ellipsis';
// ¿Alguna hermana (o prima: la misma pieza en la tarjeta de al lado) del mismo
// tamaño y tipo es una frase? Entonces esta crece con ella.
function hermanaFrase(el, px) {
  const p = el.parentElement, g = p && p.parentElement;
  const cand = [...(p ? p.children : [])];
  if (g && g.children.length <= 24) for (const c of g.children) { if (c.tagName === el.tagName) cand.push(c); if (c !== p && c.children.length <= 12) cand.push(...c.children); }
  return cand.some(x => x !== el && x.tagName === el.tagName && palabras(x) >= 3 && !x.closest(FIJO) && Math.abs(tamOriginal(x) - px) < 0.6 && !unaLinea(getComputedStyle(x)));
}

function ajustarUno(el) {
  if (el.closest(FIJO) || (saltar && el.closest(saltar))) return;
  // React cambió el tamaño (otro estado del componente): ese es el nuevo original.
  if (el.dataset.letraOrig && el.style.fontSize !== el.dataset.letraPuesto) { delete el.dataset.letraOrig; delete el.dataset.letraPuesto; delete el.dataset.letraJusta; }
  let objetivo;
  if (el.dataset.letraJusta) return;
  if (el.tagName === 'INPUT') {
    if (!CAMPO.test(el.type || '')) return;
    const px = tamOriginal(el);
    objetivo = px < 18 && px >= 13 ? 18 : null;
  } else {
    const n = palabras(el);
    if (!n) return;
    const cs = getComputedStyle(el);
    // Dentro de una frase (negrita, cursiva, enlace en la línea) y sin tamaño
    // propio: el del párrafo.
    if (cs.display === 'inline' && (porHojas ? Math.abs(tamOriginal(el) - tamOriginal(el.parentElement || el)) < 0.1 : !el.style.fontSize) && el.parentElement && palabras(el.parentElement) >= 2) return;
    const px = tamOriginal(el);
    objetivo = tamNuevo(px, n);
    if (n < 3 && px >= 12 && px < 16 && hermanaFrase(el, px)) objetivo = tamNuevo(px, 3);
    // Texto hecho para ir en UNA línea (con «…» si no cabe): va a la escala, y
    // si así no cabe vuelve a como estaba (se mira al final, todos juntos).
    if (unaLinea(cs)) { objetivo = tamNuevo(px, Math.min(n, 2)); if (objetivo && objetivo > px) justos.push(el); }
    else if (escala > 1 && (objetivo || px) < 24) objetivo = Math.round((objetivo || px) * escala * 2) / 2;
  }
  if (!objetivo) return;
  const puesto = objetivo + 'px';
  if (el.style.fontSize === puesto) return;
  if (!el.dataset.letraOrig) el.dataset.letraOrig = String(tamOriginal(el));
  el.dataset.letraPuesto = puesto;
  poner(el, puesto);
}
const justos = [];
// ¿Se corta con «…» o empuja a su caja? Primero se miran todos y después se corrigen.
function devolverLosQueNoCaben() {
  if (!justos.length) return;
  const lista = justos.splice(0);
  lista.filter(el => el.isConnected && el.dataset.letraOrig && ((el.clientWidth && el.scrollWidth > el.clientWidth + 1) || (el.parentElement && el.parentElement.clientWidth && el.parentElement.scrollWidth > el.parentElement.clientWidth + 1)))
    .forEach(el => {
      const v = el.dataset.letraOrig + 'px', enEsc = el.dataset.letraPuesto;
      el.dataset.letraPuesto = v; el.dataset.letraJusta = '1'; poner(el, v);
      // Si ya se cortaba con «…» de todos modos, se queda en la escala.
      if (el.clientWidth && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).textOverflow === 'ellipsis') { el.dataset.letraPuesto = enEsc; poner(el, enEsc); }
    });
}
function ajustar(raiz) {
  if (!raiz || raiz.nodeType !== 1) return;
  ajustarUno(raiz);
  raiz.querySelectorAll('*').forEach(ajustarUno);
}

// `hojas`: los tamaños vienen de hojas de estilo. `escondidas`: lo que no se
// está viendo (se ajusta cuando se abre: su clase cambia).
export function letraLegible({ hojas = false, escondidas = null } = {}) {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  try { if (localStorage.getItem('mt:letraVieja') === '1') return; } catch (e) { /* sin almacenamiento: va igual */ }
  porHojas = hojas; saltar = escondidas;
  escala = escalaDelTelefono();
  const pendientes = new Set(), sueltos = new Set();
  let programado = false;
  const correr = () => {
    programado = false;
    const lista = [...pendientes], solos = [...sueltos]; pendientes.clear(); sueltos.clear();
    lista.forEach(n => { if (n.isConnected) ajustar(n); });
    solos.forEach(n => { if (n.isConnected) ajustarUno(n); });
    devolverLosQueNoCaben();
  };
  // Al final de cada tanda de cambios, antes de que se pinte: el texto nunca
  // alcanza a verse chico.
  const programar = () => { if (!programado) { programado = true; queueMicrotask(correr); } };
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'childList') {
        m.addedNodes.forEach(n => { if (n.nodeType === 1) pendientes.add(n); else if (n.parentElement) sueltos.add(n.parentElement); });
        if (m.target.nodeType === 1) sueltos.add(m.target);
      } else if (m.type === 'characterData') { if (m.target.parentElement) sueltos.add(m.target.parentElement); }
      else if (m.attributeName === 'class') pendientes.add(m.target);
      else if (m.target.nodeType === 1) sueltos.add(m.target);
    }
    programar();
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: hojas ? ['style', 'class'] : ['style'] });
  pendientes.add(document.body); programar();
}
