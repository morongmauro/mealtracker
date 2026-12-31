// ─────────────────────────────────────────────────────────────────────────
// BARRA DE SECCIONES DE VIDRIO (dic 2026, aprobada por el coach)
//
// La misma barra de siempre: mismo sitio, mismo orden, mismos nombres y
// colores. Lo nuevo es cómo se mueve: una gota de vidrio viaja a donde tocas,
// y la sección abierta conserva SIEMPRE su ícono, para saber dónde se está.
//
//   · Tocar otra sección la abre en su inicio (Hoy; en Aprende, Cápsulas).
//   · Tocar el ícono de la sección abierta vuelve a ese inicio.
//   · Se puede dejar el dedo y deslizar: cambia al soltar.
//   · En la vista compacta es la misma barra con sus tres botones de siempre:
//     Entreno, Comida (Chat | Recetas) y Más (`compacta`).
//
// Los botones son de verdad y van encima del dibujo, transparentes. Si el
// teléfono no puede dibujar el vidrio, sale la barra anterior (BarraV2).
// ─────────────────────────────────────────────────────────────────────────
import React, { startTransition, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import BarraV2, { NOMBRE_SECCION } from './BarraV2.jsx';
import { FONDO_MENU, SECCION, DASH_AZUL } from './theme.js';
import { vibrar } from './vibrar.js';
import { ALTO, abrirVidrio, planBarra } from './vidrioBarra.js';

const CORTO = { dash: 'Dash', entreno: 'Entreno', comida: 'Comida', aprende: 'Aprende', mas: 'Más' };
const LARGO = { ...NOMBRE_SECCION, mas: 'Más' };
const COLOR = {
  dash: { tinta: '#2F6CC4', rgb: '60,123,214', punto: '#E0A21A' }, entreno: { tinta: '#2B2F36', rgb: '69,75,84' },
  comida: { tinta: '#2F7A43', rgb: '70,150,90' }, aprende: { tinta: '#A8460B', rgb: '238,132,52' },
  mas: { tinta: '#1F1F1F', rgb: '69,75,84', punto: '#3C7BD6' },
};
const quieto = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const familiaApp = () => { try { return getComputedStyle(document.querySelector('[data-barra-v2]') || document.body).fontFamily || 'sans-serif'; } catch (e) { return 'sans-serif'; } };
let sinVidrio = false;

export default function BarraGota(props) {
  const [respaldo, setRespaldo] = useState(sinVidrio);
  if (respaldo) return props.respaldo || <BarraV2 {...props} />;
  return <Gota {...props} alFallar={() => { sinVidrio = true; setRespaldo(true); }} />;
}

function Gota({ secciones, seccion, sub, alSeccion, alSub, punto = {}, barRef, oculta, compacta = false, alFallar }) {
  const nav = useRef(null), cuerpo = useRef(null), vidrio = useRef(null), estado = useRef(null), dedo = useRef(null), perdidas = useRef(0);
  const [W, setW] = useState(0), [familia, setFamilia] = useState('sans-serif'), [vez, setVez] = useState(0), [letra, setLetra] = useState(0);
  const lista = secciones.map(s => ({
    id: s.id, corto: CORTO[s.id] || LARGO[s.id], ...COLOR[s.id],
    punto: punto[s.id] ? (COLOR[s.id].punto || (SECCION[s.id] || DASH_AZUL).base) : null,
    subs: (s.subs || []).map(o => ({ id: o.id, nombre: o.label || o.aria, aria: o.aria || o.label })),
  }));
  const clave = lista.map(s => `${s.id}:${s.subs.map(o => o.nombre).join(',')}`).join('|');
  const abierta = Math.max(0, lista.findIndex(s => s.id === seccion));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const plan = useMemo(() => (W ? planBarra(lista, abierta, W, familia) : null), [clave, abierta, W, familia, letra]);
  estado.current = { secciones: lista, seccion: lista[abierta].id, sub, plan, familia, quieto: quieto() };
  const puntos = lista.map(s => s.punto || '').join();

  useLayoutEffect(() => {
    const n = nav.current; if (!n) return undefined;
    // El lienzo no tiene la letra de la marca hasta que llega: se vuelve a dibujar.
    const mide = () => { const w = Math.round(n.clientWidth); if (w) setW(w); };
    setFamilia(familiaApp()); mide();
    let vivo = true;
    try { Promise.all([620, 640, 750].map(p => document.fonts.load(`${p} 13px ${familiaApp()}`, 'Entreno'))).then(() => { if (vivo) setLetra(x => x + 1); }, () => {}); } catch (e) { /* nada */ }
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(mide);
    if (ro) ro.observe(n);
    return () => { vivo = false; if (ro) ro.disconnect(); };
  }, []);

  // El vidrio: se abre una vez. Si el teléfono le quita la memoria (pasa al
  // volver de otra app), se abre otro; si insiste, sale la barra anterior.
  const listo = !!plan;
  useLayoutEffect(() => {
    if (!listo || !nav.current) return undefined;
    let v = null;
    const alPerder = () => {
      const otra = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', otra); perdidas.current += 1; if (perdidas.current > 4) alFallar(); else setVez(x => x + 1); };
      document.addEventListener('visibilitychange', otra); setTimeout(otra, 60);
    };
    try { v = abrirVidrio({ cuerpo: cuerpo.current, estado: () => estado.current, alPerder }); } catch (e) { v = null; }
    if (!v) { alFallar(); return undefined; }
    vidrio.current = v; nav.current.insertBefore(v.lienzo, cuerpo.current.nextSibling); v.pon(W, false);
    return () => { vidrio.current = null; v.cierra(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, vez]);
  const pintado = useRef('');
  useLayoutEffect(() => {
    if (!vidrio.current || !plan) return;
    vidrio.current.pon(W, pintado.current === `${letra}`); pintado.current = `${letra}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, sub, seccion, puntos, letra]);
  useEffect(() => { window.__barra = () => vidrio.current && vidrio.current.donde(); return () => { delete window.__barra; }; }, []);

  const inicio = (i) => (lista[i].subs[0] || {}).id;
  const ir = (i, id) => {
    vibrar('tic');
    // La pantalla nueva se arma por partes (startTransition): así la gota no se
    // congela a mitad de camino mientras el teléfono prepara la sección.
    startTransition(() => { if (i !== abierta || id == null) alSeccion(lista[i].id); else alSub(lista[i].id, id); });
  };
  // Qué hay debajo del dedo: [sección, opción]; opción null = la sección.
  const que = (x) => {
    let i = plan.L.findIndex(l => x < l.x + l.w); if (i < 0) i = plan.L.length - 1;
    if (i !== abierta || !plan.abre) return [i, null];
    const r = x - plan.L[i].x; if (r < plan.O[0].x) return [i, inicio(i)];
    let j = plan.O.findIndex(o => r < o.x + o.w); if (j < 0) j = plan.O.length - 1;
    return [i, lista[i].subs[j].id];
  };
  const lx = (e) => e.clientX - nav.current.getBoundingClientRect().left;
  const alBajar = (e) => {
    if (!plan || !vidrio.current || (e.pointerType === 'mouse' && e.button !== 0) || dedo.current) return;
    const x = lx(e); dedo.current = { id: e.pointerId, x0: x, x, desliza: false };
    try { nav.current.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
    const [i, o] = que(x), l = plan.L[i], j = i === abierta && plan.abre ? lista[i].subs.findIndex(q => q.id === o) : -1;
    vidrio.current.sigue(j >= 0 ? l.x + plan.O[j].x + plan.O[j].w / 2 : l.x + l.w / 2);
  };
  const alMover = (e) => {
    const d = dedo.current; if (!d || d.id !== e.pointerId || !vidrio.current) return;
    d.x = lx(e); if (!d.desliza && Math.abs(d.x - d.x0) > 10) d.desliza = true;
    if (d.desliza) vidrio.current.sigue(d.x);
  };
  const alSoltar = (e) => {
    const d = dedo.current; if (!d || d.id !== e.pointerId) return; dedo.current = null;
    if (e.type !== 'pointerup' || !vidrio.current) { if (vidrio.current) vidrio.current.suelta(null); return; }
    const [i, o] = que(d.desliza ? d.x : d.x0), aqui = i === abierta && (o == null || o === sub);
    // Deslizar y volver al mismo sitio es arrepentirse: no hace nada.
    const aSub = o == null ? inicio(i) : o;
    vidrio.current.suelta(aqui ? null : { seccion: lista[i].id, sub: aSub, plan: i === abierta ? plan : planBarra(lista, i, W, familia) });
    if (!(aqui && d.desliza)) ir(i, o);
  };
  // Con teclado o lector de pantalla el clic llega sin dedo (detail 0).
  const clic = (i, id) => (e) => { if (e.detail === 0) ir(i, id); };
  const boton = (x, w, i) => ({
    position: 'absolute', left: x, width: w, top: 0, height: ALTO, padding: 0, border: 'none', background: 'transparent', borderRadius: ALTO / 2,
    fontFamily: 'inherit', fontSize: 13, fontWeight: 650, color: COLOR[lista[i].id].tinta, whiteSpace: 'nowrap', overflow: 'hidden', cursor: 'pointer', touchAction: 'none',
  });

  return (
    <div ref={barRef} data-barra-v2 data-barra-gota data-barra-compacta={compacta ? '' : undefined} className="fixed left-0 right-0 bottom-0" style={{
      zIndex: 45, pointerEvents: 'none', padding: '0 8px calc(14px + env(safe-area-inset-bottom, 0px))', display: oculta ? 'none' : 'block',
    }}>
      <div aria-hidden="true" data-velo-barra style={{
        position: 'absolute', left: 0, right: 0, bottom: 0, height: 'calc(100% + 34px)', pointerEvents: 'none',
        background: `linear-gradient(0deg, ${FONDO_MENU} 0%, ${FONDO_MENU}E6 26%, rgba(246,245,241,0) 100%)`,
      }} />
      <style>{`
        .bg-cuerpo { position: absolute; inset: 0; border-radius: 999px; pointer-events: none; -webkit-backdrop-filter: blur(18px) saturate(1.8); backdrop-filter: blur(18px) saturate(1.8); box-shadow: inset 0 0 0 .7px rgba(255,255,255,.95), 0 0 0 .5px rgba(30,30,40,.10), 0 8px 28px rgba(30,34,44,.14); }
        .bg-btn { -webkit-tap-highlight-color: transparent; -webkit-touch-callout: none; user-select: none; -webkit-user-select: none; }
        .bg-btn > span { opacity: 0; }
        .bg-btn:focus { outline: none; }
        .bg-btn:focus-visible { outline: 3px solid #2F6CC4; outline-offset: -3px; }
      `}</style>
      {/* onMouseDown: que el botón tocado no quede enfocado. Al cambiar de sección
          ese botón se quita, y quitar algo enfocado obliga al teléfono a
          recalcular toda la pantalla ahí mismo. Con teclado funciona igual. */}
      <nav ref={nav} aria-label="Secciones" onPointerDown={alBajar} onPointerMove={alMover} onPointerUp={alSoltar} onPointerCancel={alSoltar} onMouseDown={e => e.preventDefault()} onContextMenu={e => e.preventDefault()}
        style={{ position: 'relative', height: ALTO, maxWidth: 460, margin: '0 auto', pointerEvents: 'auto', touchAction: 'none' }}>
        <div ref={cuerpo} aria-hidden="true" className="bg-cuerpo" />
        {plan && lista.map((s, i) => {
          const l = plan.L[i];
          if (i !== abierta) {
            return (
              <button key={s.id} type="button" className="bg-btn bv2-btn" data-seccion-boton={s.id} data-compacta-boton={compacta ? s.id : undefined} aria-label={s.punto && s.id === 'mas' ? 'Más · hay novedades en la Comunidad' : LARGO[s.id]} onClick={clic(i, null)} style={boton(l.x, l.w, i)}>
                {plan.conNombre && <span data-nombre-seccion={plan.abre ? 'corto' : ''}>{s.corto}</span>}
                {s.punto && <i data-punto={s.id} data-color={s.punto} hidden />}
              </button>
            );
          }
          return (
            <div key={s.id} className="bv2-grupo" role="group" aria-label={LARGO[s.id]}>
              {plan.abre && <button type="button" tabIndex={-1} className="bg-btn" data-icono-seccion={s.id} data-compacta-boton={compacta ? s.id : undefined} data-activo={compacta ? '1' : undefined} aria-label={`Inicio de ${LARGO[s.id]}`} onClick={clic(i, inicio(i))} style={boton(l.x, plan.O[0].x, i)} />}
              {(plan.abre ? s.subs : [{ id: null, nombre: LARGO[s.id], aria: LARGO[s.id] }]).map((o, j) => {
                const activo = !plan.abre || o.id === sub, q = plan.abre ? { x: l.x + plan.O[j].x, w: plan.O[j].w } : l;
                return (
                  <button key={o.id || '_'} type="button" className="bg-btn bv2-btn" data-compacta-boton={compacta && !plan.abre ? s.id : undefined} data-comida-sub={compacta && plan.abre ? o.id : undefined} data-activo={activo ? '1' : '0'} aria-current={activo ? 'page' : undefined} aria-label={o.aria} onClick={clic(i, o.id)} style={boton(q.x, q.w, i)}>
                    <span>{o.nombre}</span>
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
