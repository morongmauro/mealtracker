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
//   · Títulos, números grandes y botones de ícono: igual.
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
// momento. `data-letra-fija` en un elemento lo deja como está (y a lo de
// adentro). Apagador de pruebas: localStorage mt:letraVieja = 1.
// ─────────────────────────────────────────────────────────────────────────
// Lo que tiene que caber en un espacio fijo no se agranda: los nombres en las
// casillas del calendario del mes y el aviso «+kcal» (una sola línea).
const FIJO = '[data-letra-fija], svg, [data-vista="mes"] [data-chip], [data-aviso-suma]';
const CAMPO = /^(text|number|tel|search|email|)$/;

// Lo que define el tamaño «de antes» de un elemento: el suyo, o el del
// elemento del que lo hereda (si ese ya se agrandó, su tamaño original).
function tamOriginal(el) {
  for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
    if (e.dataset.letraOrig) return parseFloat(e.dataset.letraOrig);
    const propio = e.style.fontSize;
    if (propio && propio.endsWith('px')) return parseFloat(propio);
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
export function tamNuevo(px, n) {
  if (n >= 3 && px < 14) return 15;
  if (n >= 3 && px < 16) return 16;
  if (n > 0 && px < 13) return 13;   // la etiqueta más chica de la app
  return null;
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
  if (el.closest(FIJO)) return;
  // React cambió el tamaño (otro estado del componente): ese es el nuevo original.
  if (el.dataset.letraOrig && el.style.fontSize !== el.dataset.letraPuesto) { delete el.dataset.letraOrig; delete el.dataset.letraPuesto; }
  let objetivo;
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
    if (cs.display === 'inline' && !el.style.fontSize && el.parentElement && palabras(el.parentElement) >= 2) return;
    const px = tamOriginal(el);
    objetivo = tamNuevo(px, n);
    if (n < 3 && px >= 12 && px < 16 && hermanaFrase(el, px)) objetivo = tamNuevo(px, 3);
    // Texto hecho para ir en UNA línea (con «…» si no cabe): agrandarlo lo
    // cortaría. Se deja.
    if (unaLinea(cs)) { if (px >= 13 || px < 11.4 || el.closest('nav, [data-badge]')) return; objetivo = 13; }
    else if (escala > 1 && (objetivo || px) < 24) objetivo = Math.round((objetivo || px) * escala * 2) / 2;
  }
  if (!objetivo) return;
  const puesto = objetivo + 'px';
  if (el.style.fontSize === puesto) return;
  if (!el.dataset.letraOrig) el.dataset.letraOrig = String(tamOriginal(el));
  el.dataset.letraPuesto = puesto;
  el.style.fontSize = puesto;
}
function ajustar(raiz) {
  if (!raiz || raiz.nodeType !== 1) return;
  ajustarUno(raiz);
  raiz.querySelectorAll('*').forEach(ajustarUno);
}

export function letraLegible() {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  try { if (localStorage.getItem('mt:letraVieja') === '1') return; } catch (e) { /* sin almacenamiento: va igual */ }
  escala = escalaDelTelefono();
  const pendientes = new Set(), sueltos = new Set();
  let programado = false;
  const correr = () => {
    programado = false;
    const lista = [...pendientes], solos = [...sueltos]; pendientes.clear(); sueltos.clear();
    lista.forEach(n => { if (n.isConnected) ajustar(n); });
    solos.forEach(n => { if (n.isConnected) ajustarUno(n); });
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
      else if (m.target.nodeType === 1) sueltos.add(m.target);
    }
    programar();
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style'] });
  pendientes.add(document.body); programar();
}
