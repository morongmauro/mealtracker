// ─────────────────────────────────────────────────────────────────────────
// LA ENTRADA CON FOTO (a prueba): el final
//
// index.html (html.intro-foto) muestra la foto atenuada, dibuja la pesa rusa
// y el lema. Aquí va lo último: el asa se recoge, el círculo de la pesa sube
// y se vuelve el aro de progreso del Dash. Si no hay aro a la vista (entrar
// por primera vez, otra sección, movimiento reducido), solo se desvanece.
// ─────────────────────────────────────────────────────────────────────────
const lim = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const vaven = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - ((-2 * x + 2) ** 3) / 2);
const mez = (a, b, x) => a + (b - a) * x;

export const conFoto = () => document.documentElement.classList.contains('intro-foto');

// `abrir` desvanece la entrada y muestra la app (main.jsx › cerrarEntrada).
export function salirConFoto(abrir) {
  const splash = document.getElementById('splash2');
  const cuerpo = splash && splash.querySelector('.f-cuerpo');
  if (!cuerpo || document.body.classList.contains('app-ready')) return abrir();
  splash.classList.add('f-sale');               // el lema se va y el asa se recoge
  setTimeout(() => {
    let disco = null;
    try {
      disco = [...document.querySelectorAll('[data-aro-disco]')].find(d => { const c = d.getBoundingClientRect(); return c.width > 20 && c.top >= 0 && c.bottom < window.innerHeight && c.left >= 0 && c.right <= window.innerWidth; });
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) disco = null;
    } catch (e) { disco = null; }
    if (!disco) return abrir();
    const de = cuerpo.getBoundingClientRect(), a = disco.getBoundingClientRect();
    const k0 = cuerpo.ownerSVGElement.getBoundingClientRect().width / 512, g0 = 46 * k0, r0 = 136 * k0, g1 = 7, r1 = (a.width + 1 - g1) / 2;
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), c = document.createElementNS(NS, 'circle');
    svg.setAttribute('data-entrada-aro', '1'); svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:10000;pointer-events:none;overflow:visible;transition:opacity .22s';
    c.setAttribute('fill', '#FFFFFF'); svg.appendChild(c);
    const pon = (t) => {
      const s = vaven(t), k = lim(t, 0.45, 1), m = (x, y) => Math.round(mez(x, y, k));
      c.setAttribute('cx', mez(de.left + de.width / 2, a.left + a.width / 2, s)); c.setAttribute('cy', mez(de.top + de.height / 2, a.top + a.height / 2, s));
      c.setAttribute('r', mez(r0, r1, s)); c.setAttribute('stroke-width', mez(g0, g1, s));
      c.setAttribute('stroke', `rgb(${m(255, 226)},${m(255, 234)},${m(255, 245)})`); c.setAttribute('fill-opacity', k);
    };
    let listo = false;
    const fin = () => { if (listo) return; listo = true; document.body.classList.remove('f-vuelo'); svg.style.opacity = '0'; setTimeout(() => svg.remove(), 260); };
    pon(0); document.body.appendChild(svg); document.body.classList.add('f-vuelo'); splash.classList.add('f-vuela');
    const t0 = performance.now(), DURA = 520;
    let abierta = false;
    const paso = (ahora) => {
      const t = lim(ahora - t0, 0, DURA); pon(t);
      if (!abierta && t > 0.3) { abierta = true; abrir(); }
      if (t < 1) requestAnimationFrame(paso); else fin();
    };
    requestAnimationFrame(paso);
    // Pase lo que pase, la app se abre y su aro queda a la vista.
    setTimeout(() => { if (!abierta) { abierta = true; abrir(); } fin(); }, DURA + 500);
  }, 230);
}
