// ─────────────────────────────────────────────────────────────────────────
// LA ENTRADA CON FOTO (a prueba): el final
//
// index.html (html.intro-foto) muestra la foto atenuada, dibuja la pesa rusa
// y el lema. Aquí va lo último: el círculo de la pesa sube y se vuelve el aro
// de progreso del Dash. Si no hay aro a la vista (entrar por primera vez, otra
// sección, movimiento reducido), solo se desvanece.
//
// El vuelo son dos piezas con transform y opacity (Web Animations): las mueve
// la tarjeta gráfica, así que no se traba aunque la app se esté armando debajo.
// Antes se movía cuadro por cuadro desde el código y en el iPhone se quedaba
// quieto un cuarto de segundo y luego brincaba (grabación del 27 dic 2026).
// ─────────────────────────────────────────────────────────────────────────
export const conFoto = () => document.documentElement.classList.contains('intro-foto');

const NS = 'http://www.w3.org/2000/svg';
const DURA = 640, CURVA = 'cubic-bezier(.5,0,.16,1)';

// Un aro centrado en (x, y), de radio exterior r y borde g.
function aro(x, y, r, g, borde, relleno) {
  const s = document.createElementNS(NS, 'svg'), c = document.createElementNS(NS, 'circle');
  s.setAttribute('viewBox', `${-r} ${-r} ${2 * r} ${2 * r}`);
  s.style.cssText = `position:absolute;left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;overflow:visible;will-change:transform,opacity`;
  c.setAttribute('r', r - g / 2); c.setAttribute('fill', relleno); c.setAttribute('stroke', borde); c.setAttribute('stroke-width', g);
  s.appendChild(c); return s;
}

// `abrir` desvanece la entrada y muestra la app (main.jsx › cerrarEntrada).
export function salirConFoto(abrir) {
  const splash = document.getElementById('splash2');
  const cuerpo = splash && splash.querySelector('.f-cuerpo');
  if (!cuerpo || document.body.classList.contains('app-ready')) return abrir();
  splash.classList.add('f-sale');               // el lema y el asa se van
  let disco = null;
  try {
    disco = [...document.querySelectorAll('[data-aro-disco]')].find(d => { const c = d.getBoundingClientRect(); return c.width > 20 && c.top >= 0 && c.bottom < window.innerHeight && c.left >= 0 && c.right <= window.innerWidth; });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) disco = null;
  } catch (e) { disco = null; }
  if (!disco) return abrir();
  const de = cuerpo.getBoundingClientRect(), a = disco.getBoundingClientRect();
  const k0 = cuerpo.ownerSVGElement.getBoundingClientRect().width / 512;
  const x0 = de.left + de.width / 2, y0 = de.top + de.height / 2, r0 = (136 + 23) * k0;
  const x1 = a.left + a.width / 2, y1 = a.top + a.height / 2, r1 = (a.width + 8) / 2, k = r1 / r0;
  const capa = document.createElement('div');
  capa.setAttribute('data-entrada-aro', '1'); capa.setAttribute('aria-hidden', 'true');
  capa.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:10000;pointer-events:none;transition:opacity .24s ease-out';
  // El de la pesa (blanco y grueso) y el del Dash van uno sobre otro, siempre
  // del mismo tamaño: por el camino el primero se vuelve el segundo.
  const pesa = aro(x0, y0, r0, 46 * k0, '#FFFFFF', 'none'), dash = aro(x1, y1, r1, 7, 'rgb(226,234,245)', '#FFFFFF');
  dash.setAttribute('data-aro-llega', '1');
  capa.append(pesa, dash); document.body.appendChild(capa);
  document.body.classList.add('f-vuelo'); splash.classList.add('f-vuela');
  const mover = (el, desde, hasta, op) => {
    const v = el.animate([{ transform: desde }, { transform: hasta }], { duration: DURA, easing: CURVA, fill: 'both' });
    el.animate(op, { duration: DURA, fill: 'both' }); return v;
  };
  const vuelo = mover(pesa, 'translate(0px,0px) scale(1)', `translate(${x1 - x0}px,${y1 - y0}px) scale(${k})`, [{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0, offset: 0.72 }, { opacity: 0 }]);
  mover(dash, `translate(${x0 - x1}px,${y0 - y1}px) scale(${1 / k})`, 'translate(0px,0px) scale(1)', [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 0.62 }, { opacity: 1 }]);
  let abierta = false, listo = false;
  const abre = () => { if (!abierta) { abierta = true; abrir(); } };
  const fin = () => { if (listo) return; listo = true; abre(); document.body.classList.remove('f-vuelo'); capa.style.opacity = '0'; setTimeout(() => capa.remove(), 300); };
  setTimeout(abre, 150);
  // El relevo, con el círculo ya puesto (el último tramo casi no se mueve).
  vuelo.onfinish = fin; setTimeout(fin, DURA * 0.84);
  setTimeout(fin, DURA + 500);   // pase lo que pase, la app queda abierta y con su aro
}
