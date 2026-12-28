// ─────────────────────────────────────────────────────────────────────────
// BARRA DE SECCIONES · visual nueva (v2)
//
// Cuatro secciones: Dash, Entrenamiento, Alimentación y Aprendizaje. La que
// está abierta se despliega de lado y enseña sus opciones; las otras tres se
// quedan en su ícono. Así la barra nunca crece hacia arriba ni tapa más
// pantalla, y la sección en la que estás se ve de un vistazo por su color.
//
// Cristal de verdad: casi transparente, con desenfoque y saturación, para
// que lo que pasa por detrás se adivine. El borde claro de arriba es el que
// separa la barra del contenido; no hace falta sombra pesada.
// ─────────────────────────────────────────────────────────────────────────
import { vibrar } from './vibrar.js';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChartLineUp, ChartBar, Barbell, ForkKnife, GraduationCap, SquaresFour, Brain } from '@phosphor-icons/react';
import { FONDO_MENU, SECCION, DASH_AZUL } from './theme.js';
import { enPrueba, lote25, tinteSuave } from './vistaApp.js';

export const ICONO_SECCION = { dash: ChartLineUp, entreno: Barbell, comida: ForkKnife, aprende: GraduationCap };
// Vista en prueba: los mismos íconos que van dentro del blob de cada cabecera
// (barras, mancuerna, cubiertos y mente): un solo idioma en toda la app.
const ICONO_PRUEBA = { dash: ChartBar, entreno: Barbell, comida: ForkKnife, aprende: Brain };
export const NOMBRE_SECCION = { dash: 'Dash', entreno: 'Entrenamiento', comida: 'Alimentación', aprende: 'Aprendizaje' };
// El nombre corto, debajo del ícono (cuando cabe).
const CORTO_SECCION = { dash: 'Dash', entreno: 'Entreno', comida: 'Comida', aprende: 'Aprende' };

// ¿Sin movimiento? (ajuste del teléfono): el cambio es directo, sin viaje.
const sinMovimiento = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
// Duración del viaje del cristal entre secciones y de la pastilla entre opciones.
const PASTILLA_MS = 320;
const CURVA = 'cubic-bezier(.2,.8,.2,1)';
// El viaje del lente, como un resorte: sale rápido, llega con un rebote
// mínimo y se estira un poco a medio camino. De {x,w,h} a {x,w,h}, en cuadros.
const LENTE_MS = 460;
const cuadrosLente = (a, b, alto, estira = 0.2) => Array.from({ length: 25 }, (_, i) => {
  const t = i / 24, e = i === 24 ? 1 : 1 - Math.exp(-6.4 * t) * (Math.cos(5.2 * t) + 0.55 * Math.sin(5.2 * t));
  const lejos = Math.min(1, Math.abs(b.x + b.w / 2 - a.x - a.w / 2) / 160), g = Math.sin(Math.PI * Math.min(1, t * 1.6)) * lejos * estira;
  const w = (a.w + (b.w - a.w) * e) * (1 + g), c = a.x + a.w / 2 + (b.x + b.w / 2 - a.x - a.w / 2) * e, h = b.h * (1 + g * 0.35);
  return { left: `${c - w / 2}px`, width: `${w}px`, height: `${h}px`, top: `${(alto - h) / 2}px` };
});

// «#454B54» → «rgba(69,75,84,a)»: el borde de la sección abierta, en su color.
const rgbaDe = (hex, a) => { const n = parseInt(String(hex).slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
// Cuánto mide un texto (para saber si los nombres caben antes de pintarlos).
let lienzo = null;
const anchoTexto = (t, px, peso, familia) => {
  try {
    lienzo = lienzo || document.createElement('canvas').getContext('2d');
    lienzo.font = `${peso} ${px}px ${familia}`;
    return lienzo.measureText(String(t)).width;
  } catch (e) { return String(t).length * px * 0.62; }
};
// Cuánto agranda la letra el teléfono (ajuste «Tamaño de letra»): el lienzo
// mide sin ese aumento, y por eso la barra calculaba que todo cabía y
// «Programa» quedaba cortado. Se compara un texto real con el del lienzo.
const aumentoLetra = (familia) => {
  try {
    const s = document.createElement('span');
    s.textContent = 'Cápsulas Videos Guía Programa';
    s.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:600 13px ${familia}`;
    document.body.appendChild(s);
    const k = s.getBoundingClientRect().width / anchoTexto(s.textContent, 13, 600, familia);
    s.remove();
    return k > 1.03 && k < 4 ? k : 1;
  } catch (e) { return 1; }
};
// Los nombres de las secciones cerradas (13 px, la letra mínima de la app).
const NOMBRE_PX = 13;
const ANCHO_CERRADA = 30;
// Las opciones, a 13: la misma etiqueta de toda la app.
const OPCION_PX = 13;

// secciones: [{ id, subs: [{ id, label, icono? }] }] en el orden de la barra.
// punto: { [seccionId]: true } para el aviso de novedad.
export default function BarraV2({ secciones, seccion, sub, alSeccion, alSub, punto = {}, barRef, oculta }) {
  const grupoRef = useRef(null);
  const navRef = useRef(null);
  // Dónde estaba el cristal de la sección abierta (relativo a la barra) la
  // última vez que se pintó, y qué sección era: con eso el cristal VIAJA de
  // ahí a la nueva en vez de cambiar de golpe.
  const antes = useRef(null);
  // El lente (dónde está la persona) y la cápsula de color de la sección.
  const lenteRef = useRef(null);
  const capsulaRef = useRef(null);
  const lenteEn = useRef(null);

  // ── Al cambiar de sección: nada viaja. El grupo nuevo aparece con un
  // fundido suave (CSS, ver .bv2-grupo) y los botones cerrados se deslizan a
  // su sitio nuevo en vez de saltar (solo transform: compositor). ──
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return undefined;
    const nr = nav.getBoundingClientRect();
    const botones = {};
    nav.querySelectorAll('[data-seccion-boton]').forEach(b => { botones[b.getAttribute('data-seccion-boton')] = b.getBoundingClientRect().left - nr.left; });
    const prev = antes.current;
    antes.current = { seccion, botones };
    if (!prev || prev.seccion === seccion || sinMovimiento()) return undefined;
    Object.keys(botones).forEach(id => {
      const b = nav.querySelector(`[data-seccion-boton="${id}"]`);
      const antesX = prev.botones && prev.botones[id];
      if (!b || antesX == null || !b.animate || id === prev.seccion) return;
      const dx = antesX - botones[id];
      if (Math.abs(dx) > 0.5) b.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: PASTILLA_MS, easing: CURVA });
    });
    return undefined;
  }, [seccion]);

  // ── El lente de vidrio: siempre encima de donde está la persona. Se
  // desliza de una opción a otra y de una sección a otra; la cápsula de color
  // va con él. Nada cambia de lugar ni de tamaño: solo se mueve el lente. ──
  const ponerLente = (conViaje) => {
    const nav = navRef.current, g = grupoRef.current, lente = lenteRef.current, capsula = capsulaRef.current;
    const act = g && g.querySelector('[data-activo="1"]');
    if (!nav || !act || !lente || !capsula) return;
    const n = nav.getBoundingClientRect(), r = act.getBoundingClientRect(), gr = g.getBoundingClientRect();
    if (!n.width || !r.width) { lenteEn.current = null; return; }
    // Dónde va dibujado ahora mismo (si lo pillan a medio viaje, sale de ahí).
    const deQue = (e) => { const q = e.getBoundingClientRect(); return { x: q.left - n.left, w: q.width }; };
    const deLente = deQue(lente), deCapsula = deQue(capsula);
    // Un poco más ancho que el nombre, sin tocar el ícono ni el nombre de al lado.
    const relleno = parseFloat(getComputedStyle(act).paddingLeft) || 5, texto = r.width - 2 * relleno;
    const w = Math.max(46, Math.min(texto + 22, r.width + 2 * Math.max(2, relleno)));
    const alto = n.height, h = alto - 8, x = Math.max(4, Math.min(n.width - w - 4, r.left - n.left + r.width / 2 - w / 2));
    const b = { x, w, h }, c = { x: gr.left - n.left, w: gr.width, h: gr.height };
    const clave = `${seccion}|${sub}`, viaja = conViaje && lenteEn.current && lenteEn.current !== clave && !sinMovimiento() && typeof lente.animate === 'function';
    lenteEn.current = clave;
    [[lente, b], [capsula, c]].forEach(([e, q]) => { e.getAnimations && e.getAnimations().forEach(z => z.cancel()); Object.assign(e.style, { left: `${q.x}px`, width: `${q.w}px`, height: `${q.h}px`, top: `${(alto - q.h) / 2}px`, opacity: 1 }); });
    if (!viaja) return;
    lente.animate(cuadrosLente(deLente, b, alto), { duration: LENTE_MS, easing: 'linear' });
    if (Math.abs(deCapsula.x - c.x) + Math.abs(deCapsula.w - c.w) > 1) capsula.animate(cuadrosLente(deCapsula, c, alto, 0), { duration: LENTE_MS, easing: 'linear' });
  };
  const ponerAhora = useRef(ponerLente);
  ponerAhora.current = ponerLente;
  useLayoutEffect(() => { ponerAhora.current(true); });
  // Al girar el teléfono, cambiar la letra o volver a mostrarse la barra: a su sitio, sin viaje.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => ponerAhora.current(false));
    ro.observe(nav); if (grupoRef.current) ro.observe(grupoRef.current);
    return () => ro.disconnect();
  }, [seccion]);

  // Si el grupo abierto no cabe (teléfonos angostos), se asegura que la
  // opción activa quede a la vista.
  useEffect(() => {
    const g = grupoRef.current;
    if (!g) return;
    const act = g.querySelector('[data-activo="1"]');
    if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [seccion, sub]);

  // Con cuatro opciones abiertas (Alimentación) o con textos largos
  // (Aprendizaje: Hoy · Onboarding · Cápsulas), las secciones cerradas se
  // quedan solo en su ícono para dejarles sitio.
  const subsAbiertas = (secciones.find(x => x.id === seccion) || {}).subs || [];
  const apretada = subsAbiertas.length >= 4 || subsAbiertas.reduce((n, x) => n + String(x.label || '').length, 0) > 20;
  // Cuatro opciones con texto (Aprendizaje): todavía más compacta y sin el
  // ícono de la sección, para que quepan enteras en un teléfono de 375 px.
  const muyApretada = subsAbiertas.filter(x => x.label).length >= 4;
  // Con cuatro nombres (Aprendizaje) el ícono de la sección cabe desde 385 px;
  // en teléfonos más angostos, «Programa» se salía del borde: van solo los nombres.
  const conIconoSeccion = !muyApretada || (typeof window !== 'undefined' && window.innerWidth >= 385);
  // Vista en prueba: la barra flota más separada de los bordes del teléfono
  // y es un poco más alta; detrás, lo que pasa se desvanece hacia blanco
  // para que el texto de abajo nunca se mezcle con el de la barra.
  const P = enPrueba();
  const conNombres = !subsAbiertas.length;
  const colorAbierta = seccion === 'dash' ? DASH_AZUL : (SECCION[seccion] || DASH_AZUL);

  // ── Nombres en las secciones cerradas también con una sección abierta ──
  // Solo si caben EN TODAS las secciones de este teléfono (para que no
  // aparezcan en una y falten en otra): se mide el texto y se prueba con las
  // opciones un poco más juntas. Si no caben (teléfonos angostos), la barra
  // queda como siempre: las cerradas en su ícono.
  const [anchoVentana, setAnchoVentana] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 390));
  const [letraLista, setLetraLista] = useState(0);
  useEffect(() => {
    const f = () => setAnchoVentana(window.innerWidth);
    window.addEventListener('resize', f);
    // La letra de la marca puede llegar después del primer pintado: se vuelve a medir.
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => setLetraLista(1)); } catch (e) { /* nada */ }
    return () => window.removeEventListener('resize', f);
  }, []);
  // La barra conserva su tamaño: sus nombres ya son lo mínimo que cabe.
  const aumento = useMemo(() => {
    if (typeof document === 'undefined') return 1;
    let f = 'sans-serif'; try { f = getComputedStyle(document.body).fontFamily || f; } catch (e) { /* nada */ }
    return aumentoLetra(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letraLista, anchoVentana]);
  const claveSecciones = secciones.map(x => `${x.id}:${(x.subs || []).map(o => o.label || '·').join(',')}`).join('|');
  const nombres = useMemo(() => {
    if (typeof document === 'undefined') return null;
    let familia = 'sans-serif';
    try { familia = getComputedStyle(document.body).fontFamily || familia; } catch (e) { /* nada */ }
    const disponible = Math.min(460, anchoVentana - 2 * 10) - 2 * (P ? 6 : 5);
    const anchos = {};
    secciones.forEach(x => { anchos[x.id] = Math.max(ANCHO_CERRADA, Math.ceil(anchoTexto(CORTO_SECCION[x.id] || NOMBRE_SECCION[x.id], NOMBRE_PX, 650, familia)) + 2); });
    // El relleno de las opciones, por sección: el más holgado que quepa
    // (7 → 4). Si en alguna sección no cabe ni con 4, no hay nombres en ninguna.
    const grupoDe = (x, r) => {
      const subs = x.subs || [];
      const icono = subs.filter(o => o.label).length >= 4 ? 0 : 25;
      return 2 * (P ? 5 : 4) + icono + 2 * (subs.length - (icono ? 0 : 1))
        + subs.reduce((n, o) => n + (o.label ? Math.ceil(anchoTexto(o.label, OPCION_PX, 700, familia)) + 2 * r : 18 + 2 * r), 0);
    };
    const huecos = 4 * (secciones.length - 1);
    const conSubs = secciones.filter(x => (x.subs || []).length);
    const relleno = {};
    const todasCaben = conSubs.every(x => {
      const cerradas = secciones.filter(y => y.id !== x.id).reduce((n, y) => n + anchos[y.id], 0);
      relleno[x.id] = [7, 6, 5, 4].find(r => grupoDe(x, r) + cerradas + huecos <= disponible);
      return !!relleno[x.id];
    });
    if (todasCaben) return { conNombres: true, relleno, anchos };
    // Teléfono angosto: sin nombres, pero las opciones de la sección abierta
    // se juntan lo justo para que ninguna quede cortada contra el borde.
    const sin = {}; const cerrada = {}; const achica = {};
    conSubs.forEach(x => {
      for (const c of [36, 32]) {
        const r = [9, 7, 6, 5, 4].find(k => grupoDe(x, k) + c * (secciones.length - 1) + huecos <= disponible);
        if (r) { sin[x.id] = r; cerrada[x.id] = c; return; }
      }
      // Ni así (360 px con cuatro nombres): lo que falte, en la letra.
      const c = 32, r = 4, fijo = c * (secciones.length - 1) + huecos + 2 * (P ? 5 : 4) + 2 * (x.subs.length - 1) + x.subs.length * 2 * r;
      const texto = x.subs.reduce((n, o) => n + (o.label ? anchoTexto(o.label, OPCION_PX, 700, familia) : 18), 0);
      sin[x.id] = r; cerrada[x.id] = c; achica[x.id] = Math.max(0.86, Math.min(1, (disponible - fijo - 2) / texto));
    });
    return { conNombres: false, relleno: sin, cerrada, achica };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveSecciones, anchoVentana, letraLista, P]);
  return (
    <div ref={barRef} data-barra-v2 className="fixed left-0 right-0 bottom-0" style={{
      zIndex: 45, pointerEvents: 'none',
      // 12 px a los lados (antes 18): esos 12 px de más son los que dejan
      // caber los nombres de las secciones en un teléfono de 390.
      padding: P ? '0 10px calc(14px + env(safe-area-inset-bottom, 0px))' : '0 10px calc(10px + env(safe-area-inset-bottom, 0px))',
      display: oculta ? 'none' : 'block',
    }}>
      {P && <div aria-hidden="true" data-velo-barra style={{
        // Fondo sólido detrás de la barra: nada se lee por debajo ni por los
        // lados. Se funde en los 22 px de arriba, para que no corte en seco.
        position: 'absolute', left: 0, right: 0, bottom: 0, height: 'calc(100% + 22px)', pointerEvents: 'none',
        background: `linear-gradient(0deg, ${FONDO_MENU} 0%, ${FONDO_MENU} calc(100% - 30px), rgba(246,245,241,0) 100%)`,
      }} />}
      <style>{`
        .bv2-cristal {
          /* Liquid Glass «lente» (opción B, afinada como Apple): casi sin
             blanco (16→5→12 %), desenfoque de 36 px con más color, filos de
             luz en los cuatro lados, banda interior, sombra interior abajo,
             contorno gris finísimo y dos reflejos (::before). El velo de
             atrás es leve para que de verdad se vea lo que pasa por debajo. */
          position: relative;
          background: linear-gradient(160deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0.12) 100%);
          -webkit-backdrop-filter: blur(36px) saturate(2) contrast(1.05);
          backdrop-filter: blur(36px) saturate(2) contrast(1.05);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.7), inset 0 -1px 0 rgba(255,255,255,0.35), inset 0 0 0 0.8px rgba(255,255,255,0.28), inset 0 0 30px rgba(255,255,255,0.35), inset 0 -16px 24px rgba(30,30,40,0.10), 0 0 0 0.5px rgba(30,30,40,0.045), 0 1px 2px rgba(30,30,40,0.06), 0 18px 44px rgba(40,44,30,0.18);
        }
        .bv2-cristal::before {
          content: ''; position: absolute; inset: 0; border-radius: 999px; pointer-events: none;
          background: radial-gradient(55% 55% at 16% 10%, rgba(255,255,255,0.8), rgba(255,255,255,0) 68%), radial-gradient(40% 40% at 86% 92%, rgba(255,255,255,0.4), rgba(255,255,255,0) 70%);
        }
        @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
          .bv2-cristal { background: rgba(250,250,246,0.94); }
        }
        .bv2-grupo { scrollbar-width: none; }
        .bv2-grupo::-webkit-scrollbar { display: none; }
        .bv2-btn { position: relative; -webkit-tap-highlight-color: transparent; touch-action: manipulation; transition: transform .12s ease, background-color .2s ease, color .2s ease; }
        .bv2-btn::after { content: ''; position: absolute; inset: -6px -2px; }
        .bv2-btn:active { transform: scale(.94); }
        @keyframes bv2Aparece { from { opacity: 0; } to { opacity: 1; } }
        /* Los nombres salen en su sitio cuando el lente está llegando. */
        .bv2-grupo > button { animation: bv2Aparece .2s ease-out .1s both; }
        .bv2-capsula { position: absolute; z-index: 0; border-radius: 999px; pointer-events: none; opacity: 0; transition: background-color .3s ease, box-shadow .3s ease; }
        .bv2-lente {
          position: absolute; z-index: 0; border-radius: 999px; pointer-events: none; opacity: 0;
          background: linear-gradient(165deg, rgba(255,255,255,.98), rgba(255,255,255,.74) 55%, rgba(255,255,255,.93));
          box-shadow: inset 0 0 0 1px rgba(255,255,255,.95), inset 0 2px 5px #fff, inset 0 -5px 10px rgba(90,100,120,.10), 0 1px 2px rgba(30,30,40,.10), 0 7px 18px rgba(30,34,44,.17);
        }
        /* Lo que queda debajo del lente se agranda un poco, como una lupa. */
        .bv2-lupa { display: inline-flex; align-items: center; transition: transform .28s cubic-bezier(.2,.8,.2,1); }
        [data-activo="1"] > .bv2-lupa { transform: scale(1.07); }
        @media (prefers-reduced-motion: reduce) { .bv2-grupo > button { animation: none; } .bv2-lupa, .bv2-capsula { transition: none; } }
        .bv2-op { font-size: ${OPCION_PX / aumento * ((nombres && nombres.achica && nombres.achica[seccion]) || 1)}px; }
        .bv2-nombre { font-size: ${NOMBRE_PX / aumento}px; font-weight: 650; line-height: 1; letter-spacing: -0.02em; margin-top: 2px; white-space: nowrap; }
      `}</style>
      <nav ref={navRef} aria-label="Secciones" className="bv2-cristal" style={{
        pointerEvents: 'auto', maxWidth: 460, margin: '0 auto', borderRadius: 999, position: 'relative',
        display: 'flex', alignItems: 'center', gap: 4, padding: P ? 6 : 5, transformOrigin: '50% 100%',
      }}>
        <span ref={capsulaRef} aria-hidden="true" data-capsula-barra className="bv2-capsula" style={{
          // El color de la sección, transparente, y un halo suave por dentro:
          // se ve dónde empieza y termina la sección abierta sin encerrarla.
          background: P ? colorAbierta.tint.replace(/[\d.]+\)$/, '0.13)') : tinteSuave(colorAbierta.tint),
          boxShadow: P ? `inset 0 0 14px ${rgbaDe(colorAbierta.ink, 0.13)}` : 'none',
        }} />
        <span ref={lenteRef} aria-hidden="true" data-lente-barra className="bv2-lente" />
        {secciones.map(s => {
          // El Dash en la barra va en azul, como su cabecera (el amarillo
          // de SECCION.dash queda para los recordatorios).
          const c = s.id === 'dash' ? DASH_AZUL : SECCION[s.id];
          const Icono = (enPrueba() ? ICONO_PRUEBA : ICONO_SECCION)[s.id];
          const abierta = s.id === seccion;
          if (!abierta) {
            return (
              <button key={s.id} className="bv2-btn" data-seccion-boton={s.id} onClick={() => { vibrar('tic'); alSeccion(s.id); }}
                aria-label={NOMBRE_SECCION[s.id]} title={NOMBRE_SECCION[s.id]}
                style={{
                  // Se encogen antes que el grupo abierto: en un teléfono
                  // angosto ceden espacio a las opciones, que son las que
                  // tienen texto.
                  ...(nombres && nombres.conNombres && !conNombres
                    ? { flex: `1 1 ${nombres.anchos[s.id]}px`, minWidth: nombres.anchos[s.id] }
                    : nombres && !nombres.conNombres && nombres.cerrada[seccion]
                    ? { flex: `1 1 ${nombres.cerrada[seccion]}px`, minWidth: nombres.cerrada[seccion] }
                    : { flex: muyApretada ? '1 1 34px' : apretada ? '1 1 38px' : '1 1 42px', minWidth: muyApretada ? (conIconoSeccion ? 30 : 34) : apretada ? 36 : 40 }),
                  height: P ? 54 : 48, borderRadius: 999, border: 'none',
                  background: 'transparent', color: '#6A6860', position: 'relative',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  gap: 1, cursor: 'pointer', padding: 0, fontFamily: 'inherit',
                }}>
                {/* Una sola regla en todas las secciones: la abierta enseña sus
                    opciones con nombre; las cerradas, solo su ícono (con nombre
                    no cabían y «Galería» se cortaba). */}
                <Icono size={22} weight="regular" />
                {/* Con el Dash abierto sobra ancho: cada ícono lleva su nombre
                    corto debajo. Con las opciones de otra sección abiertas los
                    botones miden ~36 px y el nombre no cabe. */}
                {conNombres && <span data-nombre-seccion style={{ fontSize: 13 / aumento, fontWeight: 650, lineHeight: 1, letterSpacing: '-0.01em', marginTop: 2 }}>{CORTO_SECCION[s.id] || NOMBRE_SECCION[s.id]}</span>}
                {/* Con otra sección abierta: el nombre también, si cabe en este
                    teléfono (se midió arriba). Así nunca hay que adivinar el ícono. */}
                {!conNombres && nombres && nombres.conNombres && <span data-nombre-seccion="corto" className="bv2-nombre">{CORTO_SECCION[s.id] || NOMBRE_SECCION[s.id]}</span>}
                {punto[s.id] && (
                  // El puntito de novedad, en el color de la sección: se queda
                  // hasta que la persona entra a ver qué hay.
                  <span aria-hidden="true" data-punto={s.id} style={{
                    position: 'absolute', top: 5, right: '50%', marginRight: -15, width: 9, height: 9, borderRadius: 99,
                    background: s.id === 'dash' ? '#E0A21A' : c.base, boxShadow: '0 0 0 2px rgba(255,255,255,0.95)',
                  }} />
                )}
              </button>
            );
          }
          // La sección abierta: sus opciones sobre el cristal teñido de su
          // color. Si no tiene opciones (el Dash) va su ícono con su nombre.
          const sinSubs = !(s.subs && s.subs.length);
          // Vista en prueba: el Dash se arma igual que las demás (su ícono
          // sobre el color y la pastilla blanca con el nombre); antes la
          // pastilla tapaba todo el color y quedaba solo un aro azul alrededor.
          const comoLasDemas = sinSubs && enPrueba();
          const subs = sinSubs ? [{ id: '_', label: NOMBRE_SECCION[s.id], icono: comoLasDemas ? null : Icono }] : s.subs;
          return (
            <div key={s.id} ref={grupoRef} className="bv2-grupo" role="group" aria-label={NOMBRE_SECCION[s.id]}
              style={{
                flex: '0 1 auto', minWidth: 0, display: 'flex', alignItems: 'center', gap: muyApretada ? 0 : 2,
                borderRadius: 999, padding: P ? 5 : 4, overflowX: 'auto',
              }} onScroll={() => ponerAhora.current(false)}>
              {/* El ícono de la sección se queda a la vista con sus opciones
                  abiertas: se sabe en qué parte de la app se está. */}
              {(!sinSubs || comoLasDemas) && conIconoSeccion && (
                <span aria-hidden="true" data-icono-seccion={s.id} style={{
                  flex: 'none', display: 'grid', placeItems: 'center', width: muyApretada ? 18 : 22, height: P ? 44 : 38, marginLeft: muyApretada ? 1 : 3, color: c.ink, position: 'relative', left: muyApretada ? -2 : -3,
                }}><Icono size={muyApretada ? 18 : 20} weight="fill" /></span>
              )}
              {subs.map(o => {
                const activo = o.id === sub || sinSubs;
                const SubIcono = o.icono;
                return (
                  <button key={o.id} className={nombres && nombres.relleno[s.id] && !sinSubs ? 'bv2-btn bv2-op' : 'bv2-btn'} data-activo={activo ? '1' : '0'}
                    onClick={() => { vibrar('tic'); alSub(s.id, o.id); }}
                    aria-current={activo ? 'page' : undefined}
                    aria-label={o.aria || o.label}
                    style={{
                      flex: 'none', height: P ? 44 : 38, borderRadius: 999, border: 'none', cursor: 'pointer',
                      padding: nombres && nombres.relleno[s.id] && !sinSubs ? `0 ${nombres.relleno[s.id]}px`
                        : SubIcono && !o.label ? '0 9px' : SubIcono ? '0 12px 0 10px' : muyApretada ? (conIconoSeccion ? '0 3.5px' : '0 5px') : apretada ? '0 7px' : '0 9px',
                      // La activa no lleva fondo propio: el lente está debajo.
                      background: 'transparent',
                      color: c.ink, opacity: activo ? 1 : 0.8,
                      fontFamily: 'inherit', ...(nombres && nombres.relleno[s.id] && !sinSubs ? {} : { fontSize: 13 / aumento }), fontWeight: activo ? 700 : 600,
                      letterSpacing: '-0.01em', whiteSpace: 'nowrap',
                      display: 'flex', alignItems: 'center', gap: 5,
                    }}>
                    <span className="bv2-lupa" style={{ gap: 5 }}>{SubIcono && <SubIcono size={18} weight={activo ? 'fill' : 'regular'} />}{o.label}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>
    </div>
  );
}

export { SquaresFour };
