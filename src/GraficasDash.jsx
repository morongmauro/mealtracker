// ─────────────────────────────────────────────────────────────────────────
// LAS GRÁFICAS DEL DASH Y DE SUS «VER MÁS» (dic 2026)
//
// Cada una contesta una pregunta con su propia forma, y el título es la
// respuesta: línea de peso, aros por día, velocímetro, discos, carros, figura,
// recipientes de bloques, plato, mapa de alimentos, calendario, regla y
// cuadros de un kilo. Fondo blanco siempre; el color va solo en el dato.
//
// Los títulos no inventan: si no subió, si bajó masa magra o si hay pocos
// datos, lo dicen tal cual y sin regaño.
// ─────────────────────────────────────────────────────────────────────────
import { IDEAS } from './capsulasIdeas.js';
import React, { useMemo, useRef, useState, useId, useEffect, createContext, useContext } from 'react';
import { CarProfile, Motorcycle, CaretDown, BookOpenText } from '@phosphor-icons/react';
import { aFecha, sumarDias } from './entrenoDatos.js';
import { nombresEj } from './v2.js';
import { useAncho, curvaSuave } from './GraficasV2.jsx';
import { FIG2_SILUETA, FIG2_CABEZA, FIG2_FRENTE, FIG2_ESPALDA, FIG2_LINEAS_FRENTE, FIG2_LINEAS_ESPALDA, FIG2_PROFUNDOS } from './figura-formas-v2.js';
import { MUSCULO_POR_SLUG } from './musculos.js';

const TXT = '#1F1F1F', MUT = '#5F5F64', LINEA = '#EFECE4', CREMA = '#F3F1EB';
const AMA = '#F2C94C', VERDE = '#46965A', VERDE_T = '#2F7443', AMBAR = '#E9A23B', AMBAR_T = '#8A5A00', AZUL = '#3C7BD6', AZUL_T = '#1E58A6', NAR = '#D9601A', OSC = '#34343A';
const MACRO = { kcal: AZUL, p: NAR, c: '#E0AE2E', g: '#6E9438' };
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const n1 = (v, d = 1) => Number(v).toLocaleString('es-CO', { maximumFractionDigits: d });
const corta = (f) => { const d = aFecha(f); return `${d.getDate()} ${MES[d.getMonth()].slice(0, 3)}`; };
const larga = (f) => { const d = aFecha(f), s = DIA[d.getDay()]; return `${s[0].toUpperCase()}${s.slice(1)} ${corta(f)}`; };
const letra = (f) => 'DLMXJVS'[aFecha(f).getDay()];
const may = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const lunesDe = (f) => sumarDias(f, -((aFecha(f).getDay() + 6) % 7));
const red = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

// ── Piezas ────────────────────────────────────────────────────────────────
// Las gráficas que no son las dos primeras van en una lista: cada fila dice su
// dato y, al tocarla, abre su gráfica ahí mismo, sin otra caja.
const EnLista = createContext(false);
export function ListaGraficas({ filas }) {
  const [abiertas, setAbiertas] = useState([]), l = filas.filter(Boolean);
  if (!l.length) return null;
  return (
    <section data-lista-graficas style={{ background: '#FFFFFF', borderRadius: 28, padding: '4px 18px', marginTop: 12, boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' }}>
      {l.map((x, j) => { const on = abiertas.includes(x.id); return (
        <div key={x.id} style={{ borderTop: j ? `1px solid ${LINEA}` : 0 }}>
          <button type="button" data-fila-grafica={x.id} aria-expanded={on} onClick={() => setAbiertas(a => (on ? a.filter(k => k !== x.id) : [...a, x.id]))} style={{ width: '100%', minHeight: 58, display: 'flex', alignItems: 'center', gap: 10, border: 0, background: 'none', padding: '8px 0', fontFamily: 'inherit', textAlign: 'left', color: TXT, cursor: 'pointer' }}>
            <b style={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: 700, lineHeight: 1.25 }}>{x.titulo}</b>
            {x.valor && <span style={{ fontSize: 15, color: MUT, textAlign: 'right', maxWidth: '48%', lineHeight: 1.25 }}>{x.valor}</span>}
            <svg width="15" height="9" viewBox="0 0 15 9" fill="none" stroke="#8A8781" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', transform: on ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}><path d="M1.5 1.5l6 6 6-6" /></svg>
          </button>
          {on && <EnLista.Provider value={true}><div style={{ paddingBottom: 18 }}>{x.ver}</div></EnLista.Provider>}
        </div>); })}
    </section>
  );
}
export function lineaFuerza(pesos) {
  const l = (pesos || []).filter(e => e.puntos.length >= 2 && e.inicio > 0 && e.actual > e.inicio).sort((a, b) => b.actual / b.inicio - a.actual / a.inicio), e = l[0];
  return e ? { ejercicio: nom(e), sube: red(e.actual - e.inicio), kg: e.puntos.slice(-8).map(p => p.kg) } : null;
}
export const valorVolumen = (semanas) => { const l = (semanas || []).slice(0, -1).filter(x => x.volumen_kg > 0).slice(-4); return l.length ? `${n1(l.reduce((a, x) => a + x.volumen_kg, 0) / l.length / 1000)} toneladas` : null; };
export const valorIntensidad = (dias) => { const l = (dias || []).slice(-8); return l.length ? `${n1(l.reduce((a, x) => a + x.prom, 0) / l.length)} de 10` : null; };
export const valorMusculos = (m) => { const t = Object.entries(m || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => (MUSCULO_POR_SLUG[k]?.corto || k).toLowerCase()); return t.length ? t.join(' y ') : null; };
export function Tarjeta({ etiqueta, id = etiqueta, titulo, accion, children, ...resto }) {
  const enLista = useContext(EnLista);
  if (enLista) return (
    <section data-tarjeta={id} {...resto}>
      {titulo && <h3 data-respuesta style={{ margin: '2px 0 0', fontSize: 19, lineHeight: 1.25, fontWeight: 800, color: TXT, letterSpacing: '-0.02em', textWrap: 'balance' }}>{titulo}</h3>}
      {children}
    </section>
  );
  return (
    <section data-tarjeta={id} {...resto} style={{ background: '#FFFFFF', borderRadius: 28, padding: '18px 18px 16px', marginTop: 12, boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 24 }}>
        <div data-etiqueta style={{ fontSize: 15, fontWeight: 700, color: '#55555B' }}>{etiqueta}</div>
        {accion}
      </div>
      {titulo && <h3 data-respuesta style={{ margin: '3px 0 0', fontSize: 21, lineHeight: 1.2, fontWeight: 800, color: TXT, letterSpacing: '-0.02em', textWrap: 'balance' }}>{titulo}</h3>}
      {children}
    </section>
  );
}
const Nota = ({ children, style, ...p }) => <div {...p} style={{ fontSize: 15, lineHeight: 1.35, color: MUT, marginTop: 10, ...style }}>{children}</div>;
const B = ({ children }) => <b style={{ color: TXT }}>{children}</b>;
const Vacio = ({ children }) => <Nota style={{ marginTop: 8 }}>{children}</Nota>;
const Tick = ({ x, y, c = '#fff', w = 2.6 }) => <path d={`M${x - 5},${y + 0.5}l3.4,3.5l6.4,-7.4`} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
const Texto = ({ children, s = 14, p = 600, c = MUT, a = 'middle', ...r }) => <text textAnchor={a} fontSize={s} fontWeight={p} fill={c} {...r}>{children}</text>;
function GloboSvg({ x, y = 2, w, texto }) {
  const an = texto.length * 7.6 + 22, X = Math.max(0, Math.min(w - an, x - an / 2));
  return <g data-globo style={{ pointerEvents: 'none' }}><rect x={X} y={y} width={an} height="30" rx="15" fill={TXT} /><Texto x={X + an / 2} y={y + 20} c="#fff" p={750}>{texto}</Texto></g>;
}
const Leyenda = ({ items }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', marginTop: 12, fontSize: 14, color: MUT }}>
    {items.map(([c, t]) => <span key={t} style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><i style={{ width: 12, height: 12, borderRadius: 4, background: c }} />{t}</span>)}
  </div>
);
function Chips({ items, sel, alTocar, color = TXT, etiqueta }) {
  if (items.length < 2) return null;
  return (
    <div role="group" aria-label={etiqueta} data-chips style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '12px -18px 0', padding: '0 18px 2px', scrollbarWidth: 'none' }}>
      {items.map((t, i) => (
        <button key={t} type="button" aria-pressed={i === sel} onClick={() => alTocar(i)} style={{ flex: 'none', height: 44, padding: '0 17px', borderRadius: 999, border: i === sel ? '1px solid transparent' : '1px solid rgba(31,31,31,.14)',
          background: i === sel ? color : '#fff', color: i === sel ? '#fff' : TXT, fontFamily: 'inherit', fontSize: 15, fontWeight: 650, cursor: 'pointer' }}>{t}</button>
      ))}
    </div>
  );
}
function Segmento({ items, sel, alTocar, ancho = false }) {
  return (
    <div role="group" style={{ display: ancho ? 'flex' : 'inline-flex', background: 'rgba(118,118,128,.12)', borderRadius: 999, padding: 3, marginTop: 10 }}>
      {items.map((t, i) => <button key={t} type="button" aria-pressed={i === sel} onClick={() => alTocar(i)} style={{ position: 'relative', border: 0, height: 38, ...(ancho ? { flex: '1 1 auto', padding: '0 8px' } : { padding: '0 15px' }), borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14.5,
        fontWeight: i === sel ? 750 : 650, background: i === sel ? '#fff' : 'none', color: i === sel ? TXT : MUT, boxShadow: i === sel ? '0 1px 4px rgba(0,0,0,.1)' : 'none' }}>{t}</button>)}
    </div>
  );
}
// Pasar el dedo por la gráfica elige el punto más cercano; tocarlo otra vez lo suelta.
function useDedo(xs) {
  const [sel, setSel] = useState(null);
  const act = useRef(null);
  const cerca = (ev) => { const x = ev.clientX - ev.currentTarget.getBoundingClientRect().left; let m = 0; xs.forEach((q, i) => { if (Math.abs(q - x) < Math.abs(xs[m] - x)) m = i; }); return m; };
  const soltar = () => { act.current = null; };
  return [sel != null && sel < xs.length ? sel : null, {
    onPointerDown: (ev) => { const m = cerca(ev); act.current = m; setSel(s => (s === m ? null : m)); },
    onPointerMove: (ev) => { if (act.current == null) return; const m = cerca(ev); if (m !== act.current) { act.current = m; setSel(m); } },
    onPointerUp: soltar, onPointerCancel: soltar, onPointerLeave: soltar,
    style: { display: 'block', overflow: 'visible', touchAction: 'pan-y', cursor: 'pointer' },
  }, setSel];
}
const Trazo = () => <style>{'.gd-traza{stroke-dasharray:1;animation:gdTraza .9s cubic-bezier(.3,.7,.2,1) both}@keyframes gdTraza{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@media (prefers-reduced-motion:reduce){.gd-traza{animation:none}}'}</style>;
const pol = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
const arco = (cx, cy, r, a, b) => `M${pol(cx, cy, r, a)}A${r},${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${pol(cx, cy, r, b)}`;
const nom = (e) => nombresEj(e).grande;

// ── DASH · Entrenamiento: la línea del peso ───────────────────────────────
// Una curva que pasa por cada récord, con tres momentos marcados: con cuánto
// empezó, la mitad del camino y dónde va. (Antes era una escalera y confundía:
// había que descifrar qué era cada escalón.)
export const paraEscalera = (pesos) => (pesos || []).filter(e => e.puntos.length >= 4 && Number(e.inicio) > 0 && Number(e.actual) > Number(e.inicio))
  .sort((a, b) => b.actual / b.inicio - a.actual / a.inicio).slice(0, 5);
export function fraseEscalera(e) {
  const v = e.actual / e.inicio, n = nom(e);
  if (v >= 1.95 && v < 2.1) return `Ya levantas el doble en ${n}`;
  return `Subiste ${n1(e.actual - e.inicio)} kg en ${n}`;
}
// Curva suave que nunca se devuelve ni se pasa de los puntos (cúbica monótona).
export function curvaMonotona(P) {
  const n = P.length;
  if (n < 2) return n ? `M${P[0][0]},${P[0][1]}` : '';
  const h = [], v = [], m = [];
  for (let i = 0; i < n - 1; i++) { h[i] = P[i + 1][0] - P[i][0] || 1; v[i] = (P[i + 1][1] - P[i][1]) / h[i]; }
  m[0] = v[0]; m[n - 1] = v[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = v[i - 1] * v[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / v[i - 1] + (h[i] + 2 * h[i - 1]) / v[i]);
  const r = (x) => Math.round(x * 100) / 100;
  let d = `M${r(P[0][0])},${r(P[0][1])}`;
  for (let i = 0; i < n - 1; i++) d += `C${r(P[i][0] + h[i] / 3)},${r(P[i][1] + m[i] * h[i] / 3)} ${r(P[i + 1][0] - h[i] / 3)},${r(P[i + 1][1] - m[i + 1] * h[i] / 3)} ${r(P[i + 1][0])},${r(P[i + 1][1])}`;
  return d;
}
export function LineaPeso({ pesos, accion }) {
  const lista = paraEscalera(pesos);
  const [k, setK] = useState(0);
  const [ref, w] = useAncho();
  const e = lista[Math.min(k, lista.length - 1)], s = e.puntos;
  const alto = 200, base = alto - 30, t = (f) => aFecha(f).getTime(), t0 = t(s[0].fecha), t1 = t(s[s.length - 1].fecha);
  const X = (f) => 9 + ((t(f) - t0) / (t1 - t0 || 1)) * (w - 24);
  let m = 0; const R = s.filter(x => x.kg > m && ((m = x.kg), true)), ini = s[0].kg, max = m;
  const Y = (v) => base - 24 - ((v - ini) / (max - ini || 1)) * (base - 76);
  const [i, dedo, soltar] = useDedo(s.map(x => X(x.fecha)));
  const tope = (j) => Math.max(...s.slice(0, j + 1).map(x => x.kg)), p = i != null ? s[i] : null, ult = s[s.length - 1];
  // Si el último récord no fue el último día, la línea sigue pareja hasta hoy.
  const pts = R.map(x => [X(x.fecha), Y(x.kg)]), xf = X(ult.fecha), yf = Y(max);
  if (pts[pts.length - 1][0] < xf - 1) pts.push([xf, yf]);
  const d = curvaMonotona(pts);
  // El del medio: el récord más cercano a la mitad del tiempo, si no se monta con los otros dos.
  const medio = R.slice(1, -1).filter(x => X(x.fecha) > w * 0.28 && X(x.fecha) < w * 0.66)
    .sort((a, b) => Math.abs(X(a.fecha) - w / 2) - Math.abs(X(b.fecha) - w / 2))[0];
  const veces = R.length - 1;
  return (
    <Tarjeta etiqueta="Entrenamiento" titulo={fraseEscalera(e)} accion={accion}>
      <div ref={ref} data-linea-peso={e.alias || e.nombre} style={{ marginTop: 8, minHeight: alto }}>
        {w > 0 && <svg key={e.id} width={w} height={alto} role="img" aria-label={`${nom(e)}: de ${n1(ini)} kg a ${n1(max)} kg, ${veces} subidas de peso`} {...dedo}>
          <defs><linearGradient id="gd-lin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={AMA} stopOpacity=".5" /><stop offset="1" stopColor={AMA} stopOpacity="0" /></linearGradient></defs>
          <rect width={w} height={alto} fill="transparent" />
          <path d={`${d}V${base}H${pts[0][0]}Z`} fill="url(#gd-lin)" />
          <path data-curva className="gd-traza" pathLength="1" d={d} fill="none" stroke={TXT} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
          {!p ? <>
            <circle cx={pts[0][0]} cy={Y(ini)} r="6.5" fill={AMA} stroke={TXT} strokeWidth="3" />
            <Texto x={2} y={Y(ini) - 16} a="start" s={18} p={800} c={TXT}>{n1(ini)}</Texto>
            {medio && <><circle cx={X(medio.fecha)} cy={Y(medio.kg)} r="6.5" fill={AMA} stroke={TXT} strokeWidth="3" />
              <Texto x={X(medio.fecha) - 6} y={Y(medio.kg) - 16} s={18} p={800} c={TXT}>{n1(medio.kg)}</Texto></>}
            <circle cx={xf} cy={yf} r="9" fill={AMA} stroke={TXT} strokeWidth="3.5" />
            <Texto x={w - 1} y={yf - 20} a="end" s={ult.kg >= max ? 26 : 20} p={800} c={TXT} letterSpacing="-.02em">{ult.kg >= max ? '' : 'Tu mejor: '}{n1(max)} kg</Texto>
          </> : <>
            <line x1={X(p.fecha)} x2={X(p.fecha)} y1="34" y2={base} stroke={TXT} strokeOpacity=".3" strokeWidth="1.5" />
            <circle cx={X(p.fecha)} cy={Y(tope(i))} r="8" fill="#fff" stroke={TXT} strokeWidth="3" />
            <GloboSvg x={X(p.fecha)} w={w} texto={`${n1(p.kg)} kg · ${corta(p.fecha)}`} />
          </>}
          <Texto x={0} y={alto - 6} a="start" p={500}>{corta(s[0].fecha)}</Texto>
          {medio && <Texto x={X(medio.fecha)} y={alto - 6} p={500}>{corta(medio.fecha)}</Texto>}
          <Texto x={w} y={alto - 6} a="end" p={500}>{corta(ult.fecha)}</Texto>
        </svg>}
      </div>
      <Trazo />
      <Nota data-linea-nota>{p ? <>{larga(p.fecha)}: <B>{n1(p.kg)} kg{p.reps ? ` × ${p.reps}` : ''}</B>.</> : <>Le subiste al peso <B>{veces} {veces === 1 ? 'vez' : 'veces'}</B> desde el {corta(s[0].fecha)}.</>}</Nota>
      <Chips etiqueta="Ejercicio" items={lista.map(nom)} sel={Math.min(k, lista.length - 1)} alTocar={(j) => { setK(j); soltar(null); }} />
    </Tarjeta>
  );
}

// ── DASH · Alimentación: un aro por día ───────────────────────────────────
const estado = (kcal, meta) => (kcal == null ? 'sin' : kcal < meta * 0.9 ? 'bajo' : kcal > meta * 1.1 ? 'alto' : 'ok');
const veredicto = (dias, meta) => {
  const con = dias.filter(d => d.kcal != null), ok = con.filter(d => estado(d.kcal, meta) === 'ok').length;
  if (!con.length) return 'Sin registros en los últimos 7 días';
  if (ok) return `Cumpliste tus calorías ${ok} de ${con.length} ${con.length === 1 ? 'día' : 'días'}`;
  return con.filter(d => estado(d.kcal, meta) === 'bajo').length >= con.length / 2 ? 'Estás comiendo por debajo de tu meta' : 'Te estás pasando de tu meta';
};
const Dicho = ({ d, meta }) => { const x = Math.round(d.kcal - meta), e = estado(d.kcal, meta); return <><B>{n1(d.kcal, 0)} kcal</B>{e === 'ok' ? ', en tu meta' : x > 0 ? `, te pasaste ${n1(x, 0)}` : `, te faltaron ${n1(-x, 0)}`}.</>; };
const Macros = ({ d }) => <><br />Proteína {n1(d.p, 0)} g, carbos {n1(d.c, 0)} g, grasas {n1(d.g, 0)} g.</>;
export function BarrasComida({ dias, meta, promedio = {}, metas = {}, accion }) {
  const [ref, w] = useAncho();
  const [i, setI] = useState(null);
  const alto = 78, max = Math.max(meta * 1.12, ...dias.map(d => d.kcal || 0)), h = (v) => (v / max) * alto, s = w / 7, bw = Math.min(40, s - 8), sel = i != null ? dias[i] : null;
  const M = ['p', 'c', 'g'].filter(k => Number(metas[k]) > 0 && promedio[k]?.valor != null), nom = { p: 'Proteína', c: 'Carbos', g: 'Grasas' };
  return (
    <Tarjeta etiqueta="Alimentación" titulo={veredicto(dias, meta)} accion={accion}>
      <div ref={ref} data-barras-comida style={{ marginTop: 14, minHeight: alto + 46 }}>
        {w > 0 && <svg width={w} height={alto + 46} style={{ display: 'block' }}>
          {dias.map((d, j) => {
            const x = j * s + s / 2, e = estado(d.kcal, meta), dif = Math.round((d.kcal || 0) - meta), a = d.kcal != null ? Math.max(6, h(d.kcal)) : 4;
            return (
              <g key={d.fecha} data-dia-meta={e} role="button" aria-label={`${larga(d.fecha)}: ${d.kcal ? `${n1(d.kcal, 0)} kcal` : 'sin registro'}`} onClick={() => setI(i === j ? null : j)} style={{ cursor: 'pointer', opacity: sel && i !== j ? 0.4 : 1, transition: 'opacity .2s' }}>
                <rect x={j * s} y="0" width={s} height={alto + 46} fill="transparent" />
                <rect className="gd-sube" style={{ animationDelay: `${j * 45}ms`, transformOrigin: `${x}px ${alto}px` }} x={x - bw / 2} y={alto - a} width={bw} height={a} rx={Math.min(10, a / 2)} fill={e === 'sin' ? LINEA : e === 'ok' ? VERDE : AMBAR} />
                {e === 'ok' && a > 34 && <path d={`M${x - 5.5},${alto - 15}l4,4l7,-8`} fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />}
                <Texto x={x} y={alto + 21} p={i === j ? 800 : 600} c={i === j ? TXT : MUT}>{letra(d.fecha)}</Texto>
                {(e === 'alto' || e === 'bajo') && <Texto x={x} y={alto + 41} p={800} c={AMBAR_T}>{dif > 0 ? '+' : '−'}{n1(Math.abs(dif), 0)}</Texto>}
              </g>
            );
          })}
          <line x1="0" x2={w} y1={alto - h(meta)} y2={alto - h(meta)} stroke={TXT} strokeWidth="1.6" strokeDasharray="1.6 5" strokeLinecap="round" pointerEvents="none" />
        </svg>}
        <style>{'.gd-sube{animation:gdSube .5s cubic-bezier(.2,.8,.2,1) both}@keyframes gdSube{from{transform:scaleY(.05)}to{transform:none}}@media (prefers-reduced-motion:reduce){.gd-sube{animation:none}}'}</style>
      </div>
      <Nota data-meta-dia={sel ? '1' : undefined} style={{ marginTop: 2 }}>{sel ? <>{larga(sel.fecha)}: {sel.kcal ? <><Dicho d={sel} meta={meta} /><Macros d={sel} /></> : <B>sin registro.</B>}</> : <>La línea es tu meta: <B>{n1(meta, 0)} kcal</B>.</>}</Nota>
      {M.length > 0 && (
        <div data-macros-dash style={{ borderTop: `1px solid ${LINEA}`, marginTop: 14, paddingTop: 13 }}>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${M.length}, minmax(0,1fr))`, gap: 8, textAlign: 'center', color: TXT }}>
            {M.map(k => { const v = promedio[k].valor, m = Number(metas[k]); return (
              <div key={k} data-macro-dash={k}>
                <FiguraMacro k={k} parte={Math.abs(v - m) <= m * 0.1 ? 1 : v / m} lado={58} />
                <b style={{ display: 'block', fontSize: 15, fontWeight: 750, marginTop: 6 }}>{nom[k]}</b>
                <span style={{ display: 'block', fontSize: 14.5, color: MUT, lineHeight: 1.2 }}><b style={{ color: TXT, fontWeight: 800 }}>{n1(v, 0)}</b> <span style={{ whiteSpace: 'nowrap' }}>de {n1(m, 0)} g</span></span>
              </div>); })}
          </div>
          <Nota style={{ marginTop: 9 }}>Lo que comes al día, en promedio.</Nota>
        </div>
      )}
    </Tarjeta>
  );
}

// ── DASH · Composición: la grasa y la masa magra, desde que empezó ────────
export const conCuerpo = (medidas) => (medidas || []).filter(m => m.peso != null && m.grasa_pct != null)
  .map(m => ({ f: m.fecha, p: Number(m.peso), g: Number(m.grasa_pct), gr: Number(m.peso) * Number(m.grasa_pct) / 100, ma: Number(m.peso) * (1 - Number(m.grasa_pct) / 100) }));
export function fraseCuerpo(a, z) {
  const dg = red(z.gr - a.gr), dm = red(z.ma - a.ma), kg = (v) => `${n1(Math.abs(v))} kg`;
  if (dg <= -0.3) {
    if (dm >= 0.7) return `Perdiste ${kg(dg)} de grasa y ganaste ${kg(dm)} de masa magra`;
    if (dm > -0.7) return `Perdiste ${kg(dg)} de grasa y tu masa magra se mantuvo`;
    return `Bajaste ${kg(dg)} de grasa y ${kg(dm)} de masa magra`;
  }
  if (dg < 0.3) return dm >= 0.7 ? `Ganaste ${kg(dm)} de masa magra sin subir grasa` : dm <= -0.7 ? `Tu grasa sigue igual y tu masa magra bajó ${kg(dm)}` : 'Tu cuerpo se mantiene igual que al empezar';
  return dm >= 0.7 ? `Subiste ${kg(dm)} de masa magra y ${kg(dg)} de grasa` : `Tu grasa subió ${kg(dg)} desde que empezaste`;
}
export function Cambio({ medidas, accion, pie }) {
  const M = conCuerpo(medidas), a = M[0], z = M[M.length - 1];
  const [ref, w] = useAncho();
  const alto = 206, t = (f) => aFecha(f).getTime();
  const vs = M.flatMap(m => [m.gr - a.gr, m.ma - a.ma]), hi = Math.max(1, ...vs), lo = Math.min(-1, ...vs);
  const X = (f) => 6 + ((t(f) - t(a.f)) / (t(z.f) - t(a.f) || 1)) * (w - 14), Y = (v) => 34 + ((hi - v) / (hi - lo)) * (alto - 80), y0 = Y(0);
  const G = M.map(m => [X(m.f), Y(m.gr - a.gr)]), L = M.map(m => [X(m.f), Y(m.ma - a.ma)]);
  const [i, dedo] = useDedo(G.map(p => p[0])), s = i != null ? M[i] : null, fg = G[G.length - 1], fl = L[L.length - 1];
  const sg = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${n1(Math.abs(red(v)))}`;
  // Las dos etiquetas van a lados contrarios de su línea y nunca una sobre otra.
  const arribaL = fl[1] <= fg[1], sep = Math.abs(fl[1] - fg[1]);
  const yl = arribaL ? fl[1] - 13 : fl[1] + 24, yg = arribaL ? fg[1] + 24 : fg[1] - 13;
  return (
    <Tarjeta etiqueta="Composición corporal" titulo={fraseCuerpo(a, z)} accion={accion}>
      <div ref={ref} data-cambio-cuerpo style={{ marginTop: 8, minHeight: alto }}>
        {w > 0 && <svg width={w} height={alto} role="img" aria-label={fraseCuerpo(a, z)} {...dedo}>
          <defs><linearGradient id="gd-gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={AZUL} stopOpacity=".1" /><stop offset="1" stopColor={AZUL} stopOpacity=".5" /></linearGradient></defs>
          <rect width={w} height={alto} fill="transparent" />
          <path d={`${curvaSuave(G)}L${fg[0]},${y0}L${G[0][0]},${y0}Z`} fill="url(#gd-gr)" />
          <line x1="0" x2={w} y1={y0} y2={y0} stroke={TXT} strokeOpacity=".25" strokeWidth="1.5" strokeDasharray="2 5" />
          <path className="gd-traza" pathLength="1" d={curvaSuave(G)} fill="none" stroke={AZUL} strokeWidth="3.2" strokeLinecap="round" />
          <path className="gd-traza" pathLength="1" d={curvaSuave(L)} fill="none" stroke={TXT} strokeWidth="3" strokeLinecap="round" />
          {s ? <>
            <line x1={G[i][0]} x2={G[i][0]} y1="32" y2={alto - 24} stroke={TXT} strokeOpacity=".4" strokeWidth="1.5" />
            <circle cx={G[i][0]} cy={G[i][1]} r="7" fill={AZUL} stroke="#fff" strokeWidth="3" /><circle cx={L[i][0]} cy={L[i][1]} r="6" fill={TXT} stroke="#fff" strokeWidth="3" />
            <GloboSvg x={G[i][0]} y={0} w={w} texto={`${n1(s.p)} kg · ${n1(s.g)} % · ${corta(s.f)}`} />
          </> : <>
            <circle cx={fg[0]} cy={fg[1]} r="7" fill={AZUL} stroke="#fff" strokeWidth="3" /><circle cx={fl[0]} cy={fl[1]} r="6" fill={TXT} stroke="#fff" strokeWidth="3" />
            <Texto x={w - (sep < 10 ? 0 : 4)} y={yl} a="end" s={14.5} p={800} c={TXT}>Masa magra {sg(z.ma - a.ma)} kg</Texto>
            <Texto x={arribaL && sep > 40 ? w - 24 : w - 4} y={arribaL && sep > 40 ? fg[1] + 7 : yg} a="end" s={14.5} p={800} c={AZUL_T}>Grasa {sg(z.gr - a.gr)} kg</Texto>
          </>}
          <Texto x={0} y={alto - 4} a="start" p={500}>{corta(a.f)}</Texto><Texto x={w} y={alto - 4} a="end" p={500}>{corta(z.f)}</Texto>
        </svg>}
      </div>
      <Trazo />
      {s ? <Nota>{larga(s.f)}: <B>{n1(s.gr)} kg de grasa</B> y {n1(s.ma)} kg de masa magra.</Nota> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 12 }}>
          {[[z.p, 'kg', 'Peso', z.p - a.p], [z.g, '%', 'Grasa', z.g - a.g], [z.ma, 'kg', 'Magra', z.ma - a.ma]].map(([v, u, t2, d]) => (
            <div key={t2} data-dato><b style={{ display: 'block', fontSize: 24, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05, color: TXT }}>{n1(v)}<i style={{ fontStyle: 'normal', fontSize: 14, fontWeight: 600, color: MUT, marginLeft: 3, letterSpacing: 0 }}>{u}</i></b><span style={{ fontSize: 14, color: MUT }}>{t2}, {red(d) === 0 ? 'igual' : sg(d)}</span></div>
          ))}
        </div>
      )}
      {pie}
    </Tarjeta>
  );
}

// ── DASH · Aprendizaje: la pesa que se llena, los temas y lo próximo ──────
const PORTADAS = 'https://centrorecursosentrenametodo.vercel.app/capsulas/portadas/mini/';
const CON_HOMBRE = ['bie-11-muevete-fuera', 'ent-01-capacidades', 'ent-02-crece-musculo', 'ent-12-fases-repeticion', 'ent-13-dolor-bueno-malo', 'ent-14-respirar-al-levantar', 'ent-15-graba-tu-video', 'ent-17-calentamiento', 'ent-18-descanso-series', 'nut-08-grasa-y-musculo'];
const portada = (id) => { let sx = null; try { sx = localStorage.getItem('mt:sexo'); } catch (e) {} return `${PORTADAS}${id}${sx === 'M' && CON_HOMBRE.includes(id) ? '-h' : ''}.jpg?v=20261202b`; };
// La pesa del ícono de la app, maciza: se llena de abajo hacia arriba.
function PesaLlena({ n, total }) {
  const id = `pesa${useId().replace(/[^a-z0-9]/gi, '')}`, [ya, setYa] = useState(false);
  useEffect(() => { const t = setTimeout(() => setYa(true), 120); return () => clearTimeout(t); }, []);
  const alto = !total || !ya ? 0 : n >= total ? 422 : (n / total) * 410 + 4;
  return (
    <svg data-pesa={`${n}/${total}`} width="78" height="94" viewBox="82 28 348 422" fill="none" aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
      <defs><mask id={id}>
        <rect x="82" y="28" width="348" height="422" fill="#000" />
        <path d="M150 226C122.7 96 153.1 61.3 256 61.3C358.9 61.3 389.3 96 362 226" stroke="#fff" strokeWidth="48" strokeLinecap="round" />
        <path d="M256 140A159 159 0 0 0 176 436Q181 446 194 446H318Q331 446 336 436A159 159 0 0 0 256 140Z" fill="#fff" />
      </mask></defs>
      <g mask={`url(#${id})`}>
        <rect x="82" y="28" width="348" height="422" fill="#EAE5D9" />
        <rect data-lleno x="82" y="450" width="348" height="430" fill="#EE8434" style={{ transform: `translateY(${-alto}px)`, transition: 'transform .9s cubic-bezier(.2,.8,.2,1)' }} />
      </g>
      <text x="256" y="346" textAnchor="middle" fontSize="150" fontWeight="800" fill={TXT} letterSpacing="-6" style={{ fontFamily: 'inherit' }}>{n}</text>
    </svg>
  );
}
const TEMA = { 'Bienestar general': 'Bienestar' }, TEMAS = ['Entrenamiento', 'Nutrición', 'Bienestar general'];
const semanaDelAnio = () => Math.floor(Date.now() / 6048e5);
export function Lecturas({ aprende, alAbrir, proximo = null, reciente = null }) {
  const caps = aprende.bloques.find(b => b.k === 'capsula'), n = caps.vistas, total = caps.total, faltan = total - n;
  const foto = (id) => <img src={portada(id)} alt="" onError={(ev) => { ev.currentTarget.style.visibility = 'hidden'; }} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />;
  // Con todas leídas, cada semana vuelve una idea para recordar.
  const repaso = !faltan ? caps.piezas[semanaDelAnio() % total] : null;
  const ultima = !repaso && reciente ? caps.piezas.find(p => p.id === reciente && p.vista && IDEAS[p.id]) : null;
  const sigue = repaso || proximo, esCap = !!sigue && caps.piezas.some(p => p.id === sigue.id), pregunta = !repaso && esCap && IDEAS[sigue.id] ? IDEAS[sigue.id][0] : null;
  const linea = { borderTop: `1px solid ${LINEA}`, marginTop: 16, paddingTop: 14 }, sobre = { fontSize: 15, fontWeight: 700, color: '#A8460B' };
  return (
    <Tarjeta etiqueta="Aprendizaje">
      <div data-aprende>
        <div data-aprende-total style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 12 }}>
          <PesaLlena n={n} total={total} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 data-respuesta style={{ margin: 0, fontSize: 21, lineHeight: 1.2, fontWeight: 800, color: TXT, letterSpacing: '-0.02em', textWrap: 'balance' }}>{!n ? 'Empieza por tu primera cápsula' : !faltan ? `Leíste las ${total} cápsulas` : `Llevas ${n} de ${total} cápsulas`}</h3>
            <div style={{ fontSize: 15, color: MUT, marginTop: 3 }}>{!n ? `Son ${total}, cortas` : !faltan ? 'Tu pesa está llena' : faltan === 1 ? 'Te falta 1' : `Te faltan ${faltan}`}</div>
          </div>
        </div>
        {ultima ? (
          <div data-aprende-idea={ultima.id} style={linea}><div style={sobre}>De la última te llevas</div><div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.3, color: TXT, marginTop: 4 }}>{IDEAS[ultima.id][1]}</div></div>
        ) : n > 0 && faltan > 0 && (
          <div data-aprende-temas style={{ marginTop: 14, display: 'grid', gap: 7 }}>
            {TEMAS.map(t => { const L = caps.piezas.filter(p => p.cat === t), v = L.filter(p => p.vista).length; return L.length > 0 && (
              <div key={t} data-tema={`${v}/${L.length}`} style={{ display: 'grid', gridTemplateColumns: '106px minmax(0,1fr) 56px', alignItems: 'center', gap: 8, fontSize: 15 }}>
                <span style={{ fontWeight: 600, color: TXT }}>{TEMA[t] || t}</span>
                <span aria-hidden="true" style={{ height: 8, borderRadius: 9, background: '#EAE5D9', overflow: 'hidden' }}><i style={{ display: 'block', height: 8, borderRadius: 9, background: '#EE8434', width: `${(v / L.length) * 100}%` }} /></span>
                <span style={{ color: MUT, textAlign: 'right', whiteSpace: 'nowrap' }}>{v} de {L.length}</span>
              </div>); })}
          </div>
        )}
        {sigue && (
          <div data-aprende-sigue={sigue.id} style={linea}>
            <div style={sobre}>{repaso ? 'Para recordar' : proximo.dice}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
              <span style={{ width: 56, height: 56, borderRadius: 15, overflow: 'hidden', background: '#FCEBDD', flex: 'none', display: 'grid', placeItems: 'center' }}>{esCap ? foto(sigue.id) : <BookOpenText size={26} color="#D9601A" />}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <b style={{ display: 'block', fontSize: 17.5, lineHeight: 1.22, fontWeight: 800, letterSpacing: '-0.015em', color: TXT }}>{repaso && IDEAS[repaso.id] ? IDEAS[repaso.id][1] : pregunta || sigue.title}</b>
                {(pregunta || repaso) && <span style={{ display: 'block', fontSize: 14.5, color: MUT, marginTop: 2 }}>{sigue.title}</span>}
              </span>
            </div>
            {alAbrir && <button type="button" data-lo-proximo onClick={() => alAbrir(repaso ? `cap:${repaso.id}` : proximo.destino)} style={{ width: '100%', height: 48, marginTop: 14, border: 0, borderRadius: 999, background: repaso ? '#F1F1F3' : TXT, color: repaso ? TXT : '#fff', fontFamily: 'inherit', fontSize: 16, fontWeight: 700, cursor: 'pointer' }}>{repaso ? 'Volver a leerla' : pregunta ? 'Ver la respuesta' : 'Abrir'}</button>}
          </div>
        )}
      </div>
    </Tarjeta>
  );
}

// ── ENTRENO · Constancia: la semana en tramos y las anteriores ────────────
export function Constancia({ semanas, hoy, plan }) {
  const [ref, w] = useAncho();
  const [i, setI] = useState(null);
  const todas = semanas || [], actual = todas[todas.length - 1] || {};
  const primera = todas.findIndex(x => x.planeados > 0 || x.hechos > 0);
  const pas = primera < 0 ? [] : todas.slice(primera, -1), sel = i != null ? pas[i] : null;
  let racha = 0; for (const x of [...pas].reverse()) { if (!x.planeados) continue; if (x.hechos < x.planeados) break; racha++; }
  const v = sel || actual, n = Math.max(v.planeados || 0, 0), hechos = v.hechos || 0, falta = Math.max(0, n - hechos);
  const tramos = Math.min(7, Math.max(n, 1));
  const dias = (actual.dias_fuerza || []).filter(d => d.plan || d.hecho), nombre = (f) => { const d = plan && Array.isArray(plan.dias) ? plan.dias.find(x => x.fecha === f) : null; return d && d.rutina ? d.rutina.nombre : null; };
  const hoyToca = dias.some(d => d.fecha === hoy && d.plan && !d.hecho);
  const aro = (cx, cy, r, k, tot, gr, on, off, ga) => Array.from({ length: tot }, (_, j) => tot === 1
    ? <circle key={j} cx={cx} cy={cy} r={r} fill="none" stroke={k ? on : off} strokeWidth={gr} />
    : <path key={j} d={arco(cx, cy, r, -Math.PI / 2 + (j / tot) * 2 * Math.PI + ga, -Math.PI / 2 + ((j + 1) / tot) * 2 * Math.PI - ga)} fill="none" stroke={j < k ? on : j === k && !sel && hoyToca && gr > 10 ? AMA : off} strokeWidth={gr} strokeLinecap="round" />);
  const cw = pas.length ? Math.min(44, w / pas.length) : 0, r2 = Math.min(10.5, cw / 2 - 2);
  const titulo = sel ? `Semana del ${corta(sel.desde)}: ${sel.hechos}${sel.planeados ? ` de ${sel.planeados}` : ''}`
    : !n ? (hechos ? `Vas en ${hechos} ${hechos === 1 ? 'entreno' : 'entrenos'} esta semana` : 'Esta semana no tienes rutinas planeadas')
      : falta ? `Te ${falta === 1 ? 'falta 1' : `faltan ${falta}`} para cerrar tu semana` : 'Cerraste tu semana completa';
  return (
    <Tarjeta etiqueta="Constancia" titulo={titulo}>
      {n > 0 && <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 14 }}>
        <svg width="132" height="132" role="img" aria-label={`${hechos} de ${n}`} style={{ flex: 'none' }}>
          {aro(66, 66, 54, hechos, tramos, 15, TXT, '#E9E6DD', tramos > 1 ? 0.17 : 0)}
          <Texto x={66} y={69} s={34} p={800} c={TXT}>{hechos}</Texto><Texto x={66} y={90}>de {n}</Texto>
        </svg>
        <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: 9 }}>
          {sel ? <>
            {sel.rpe_prom != null && <div><b style={{ display: 'block', fontSize: 15, color: TXT }}>Esfuerzo</b><span style={{ fontSize: 14.5, color: MUT }}>{n1(sel.rpe_prom)} de 10</span></div>}
            {sel.volumen_kg > 0 && <div><b style={{ display: 'block', fontSize: 15, color: TXT }}>Kilos movidos</b><span style={{ fontSize: 14.5, color: MUT }}>{n1(sel.volumen_kg, 0)} kg</span></div>}
          </> : dias.slice(0, 7).map(d => {
            const es = d.fecha === hoy, r = nombre(d.fecha);
            return <div key={d.fecha} data-dia-fuerza={d.hecho ? 'hecho' : es ? 'hoy' : 'falta'} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', minWidth: 0 }}>
              <i style={{ width: 20, height: 20, borderRadius: 99, flex: 'none', marginTop: 1, background: d.hecho ? TXT : es ? AMA : '#E9E6DD', display: 'grid', placeItems: 'center' }}>{d.hecho && <svg width="16" height="16"><Tick x={8} y={8} w={2.2} /></svg>}</i>
              <span style={{ minWidth: 0 }}><b style={{ display: 'block', fontSize: 15, lineHeight: 1.2, color: TXT }}>{es ? 'Hoy' : may(DIA[aFecha(d.fecha).getDay()])}</b>{r && <span style={{ fontSize: 14, color: MUT, lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r}</span>}</span>
            </div>;
          })}
        </div>
      </div>}
      {pas.length > 0 && <div style={{ borderTop: `1px solid ${LINEA}`, marginTop: 16, paddingTop: 14 }}>
        <div data-racha-semanas={racha} style={{ fontSize: 16, fontWeight: 750, color: TXT }}>{racha > 1 ? `${racha} semanas seguidas completas` : racha === 1 ? 'La semana pasada la completaste' : 'Tus semanas anteriores'}</div>
        <div ref={ref} style={{ marginTop: 10, minHeight: 58 }}>
          {w > 0 && <svg width={w} height="58" style={{ display: 'block', overflow: 'visible' }}>
            {pas.map((x, j) => {
              const X = j * cw + cw / 2, todo = x.planeados > 0 && x.hechos >= x.planeados;
              return <g key={x.desde} data-semana-pasada={todo ? 'completa' : 'parte'} role="button" aria-label={`Semana del ${corta(x.desde)}: ${x.hechos} de ${x.planeados}`} onClick={() => setI(i === j ? null : j)} style={{ cursor: 'pointer' }}>
                {i === j && <circle cx={X} cy="17" r={r2 + 4.5} fill="none" stroke={TXT} strokeWidth="2.4" />}
                {todo ? <><circle cx={X} cy="17" r={r2} fill={AMA} /><Tick x={X - 0.6} y={17.4} c={TXT} w={2.1} /></> : !x.planeados && !x.hechos ? <circle cx={X} cy="17" r="2.5" fill="#CFCBC0" /> : aro(X, 17, r2 - 2, x.hechos, Math.max(1, Math.min(7, x.planeados)), 3.6, OSC, '#DEDBD1', x.planeados > 1 ? 0.3 : 0)}
                <rect x={j * cw} y="-6" width={cw} height="46" fill="transparent" />
              </g>;
            })}
            <Texto x={2} y={54} a="start" p={500}>{corta(pas[0].desde)}</Texto>{pas.length > 3 && <Texto x={Math.min(w, pas.length * cw) - 2} y={54} a="end" p={500}>semana pasada</Texto>}
          </svg>}
        </div>
      </div>}
    </Tarjeta>
  );
}

// ── ENTRENO · Intensidad: el velocímetro ──────────────────────────────────
// La zona de progreso es la misma del cierre de la rutina: del 6 al 9.
export function Velocimetro({ dias }) {
  const l = (dias || []).slice(-8), [i, setI] = useState(null), [ref, w] = useAncho();
  const o = i != null ? l[i] : null, pr = l.reduce((a, x) => a + x.prom, 0) / l.length, v = o ? o.prom : red(pr);
  const zona = (x) => (x >= 9.5 ? ['Al límite', '#A84A08'] : x >= 5.5 ? ['Zona de progreso', VERDE_T] : ['Suave', MUT]);
  const cx = w / 2, cy = 142, R = 112, an = (x) => Math.PI + ((x - 1) / 9) * Math.PI, z = zona(v), k = pol(cx, cy, R, an(v)), s = Math.min(48, w / l.length);
  const tramo = (a, b, c, cap) => <path d={arco(cx, cy, R, an(a), an(b))} fill="none" stroke={c} strokeWidth="24" strokeLinecap={cap ? 'round' : 'butt'} />;
  return (
    <Tarjeta etiqueta="Intensidad" titulo={pr >= 9.5 ? 'Vienes entrenando al límite' : pr >= 5.5 ? 'Entrenas en tu zona de progreso' : 'Vienes entrenando suave'}>
      <div ref={ref} data-intensidad style={{ marginTop: 14, minHeight: 184 }}>
        {w > 0 && <svg width={w} height="184" role="img" aria-label={`${n1(v)} de 10: ${z[0]}`} style={{ display: 'block' }}>
          {tramo(1, 3, '#E6E1D3', 1)}{tramo(9.6, 10, '#DF7424', 1)}{tramo(1, 5.45, '#E6E1D3')}{tramo(5.55, 9.4, VERDE)}{tramo(9.5, 9.9, '#DF7424')}
          <circle data-aguja cx={k[0]} cy={k[1]} r="17" fill="#fff" stroke={TXT} strokeWidth="5" />
          <Texto x={cx} y={cy - 18} s={58} p={800} c={TXT} letterSpacing="-2">{n1(v)}</Texto><Texto x={cx} y={cy + 6} s={15} p={500}>de 10</Texto>
          <Texto x={cx - R} y={cy + 36} p={500}>Suave</Texto><Texto x={cx + R - 4} y={cy + 36} p={500}>Al límite</Texto><Texto x={cx} y={cy + 36} s={16} p={800} c={z[1]}>{z[0] === 'Zona de progreso' ? z[0] : ''}</Texto>
        </svg>}
      </div>
      <Nota style={{ borderTop: `1px solid ${LINEA}`, marginTop: 8, paddingTop: 12 }}>{o ? <><B>{larga(o.fecha)}</B>: le pusiste {n1(o.prom)} de 10.</> : <>{l.length === 1 ? 'Tu último entreno.' : `Promedio de tus últimos ${l.length} entrenos.`} Toca uno:</>}</Nota>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${l.length}, ${s ? `${Math.floor(s)}px` : '1fr'})`, justifyContent: l.length > 5 ? 'space-between' : 'start', gap: 0, marginTop: 6 }}>
        {l.map((x, j) => <button key={x.fecha} type="button" aria-pressed={i === j} aria-label={`${larga(x.fecha)}: ${n1(x.prom)} de 10`} onClick={() => setI(i === j ? null : j)} style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit', color: MUT, fontSize: 14, minHeight: 58 }}>
          <span style={{ display: 'grid', placeItems: 'center', width: 34, height: 34, borderRadius: 99, margin: '0 auto 3px', fontSize: 16, fontWeight: 800, background: i === j ? TXT : CREMA, color: i === j ? '#fff' : TXT }}>{n1(x.prom)}</span>{aFecha(x.fecha).getDate()}</button>)}
      </div>
    </Tarjeta>
  );
}

// ── ENTRENO · Progreso de pesos: el disco de antes y el de hoy ────────────
export function Discos({ pesos }) {
  const l = (pesos || []).filter(e => e.puntos.length >= 2 && e.inicio > 0 && e.actual > 0).map(e => ({ ...e, q: e.actual / e.inicio })).sort((a, b) => b.q - a.q);
  const [todos, setTodos] = useState(false), [i, setI] = useState(null);
  if (!l.length) return <Tarjeta etiqueta="Progreso de pesos" titulo="Aquí vas a ver crecer tus discos"><Vacio>Sale cuando repitas un mismo ejercicio en dos entrenos.</Vacio></Tarjeta>;
  const sub = l.filter(e => e.actual > e.inicio).length, ver = todos ? l : l.slice(0, 4), R = 35;
  const disco = (x, r, c, v) => <><circle cx={x} cy="37" r={r} fill={c} /><circle cx={x} cy="37" r={r - 4} fill="none" stroke={TXT} strokeOpacity=".2" strokeWidth="1.5" /><Texto x={x} y={42.5} s={r < 23 ? 14 : 16} p={800} c={TXT}>{n1(v)}</Texto></>;
  return (
    <Tarjeta etiqueta="Progreso de pesos" titulo={sub === l.length ? (l.length === 1 ? `Tu disco creció en ${nom(l[0])}` : 'Tus discos crecieron en todos los ejercicios') : sub ? `Tus discos crecieron en ${sub} de ${l.length} ejercicios` : 'Tus discos se mantienen igual'}>
      <div data-progreso-pesos-dash style={{ marginTop: 6 }}>
        {ver.map((e, j) => {
          const g = Math.max(e.inicio, e.actual), ra = Math.max(17, R * Math.sqrt(e.inicio / g)), rb = Math.max(17, R * Math.sqrt(e.actual / g)), W = 146, d = red(e.actual - e.inicio), abierto = i === j;
          const mejor = e.puntos.reduce((a, x) => (x.kg > a.kg ? x : a), e.puntos[0]), ult = e.puntos[e.puntos.length - 1];
          return (
            <button key={e.id} type="button" data-peso-ej={e.alias || e.nombre} aria-expanded={abierto} onClick={() => setI(abierto ? null : j)} style={{ display: 'block', width: '100%', border: 0, borderTop: j ? `1px solid ${LINEA}` : 0, background: 'none', padding: '10px 0', textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer', color: TXT }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ flex: 1, minWidth: 0 }}><b style={{ display: 'block', fontSize: 16, lineHeight: 1.2 }}>{nom(e)}</b><b style={{ display: 'block', fontSize: 16, marginTop: 4, color: d > 0 ? VERDE_T : MUT }}>{d > 0 ? `+${n1(d)} kg` : d < 0 ? `−${n1(-d)} kg` : 'Igual'}</b></span>
                <svg width={W} height="74" style={{ flex: 'none' }}>{disco(ra + 1, ra, '#E3DFD4', e.inicio)}<path d={`M${2 * ra + 7},37H${W - 2 * rb - 9}m-5,-5l5,5l-5,5`} fill="none" stroke="#8A8A90" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />{disco(W - rb - 1, rb, AMA, e.actual)}</svg>
              </span>
              {abierto && <Nota style={{ marginTop: 4 }}>La última vez: <B>{n1(ult.kg)} kg{ult.reps ? ` × ${ult.reps}` : ''}</B>, el {corta(ult.fecha)}.<br />Tu récord: <B>{n1(mejor.kg)} kg{mejor.reps ? ` × ${mejor.reps}` : ''}</B>, el {corta(mejor.fecha)}.</Nota>}
            </button>
          );
        })}
      </div>
      <Leyenda items={[['#E3DFD4', 'Al empezar, en kg'], [AMA, 'La última vez']]} />
      {l.length > 4 && <button type="button" data-pesos-ver-mas aria-expanded={todos} onClick={() => setTodos(!todos)} style={{ width: '100%', height: 44, marginTop: 12, border: 0, borderRadius: 999, background: CREMA, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: TXT, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>{todos ? 'Ver menos' : `Ver todos (${l.length - 4} más)`}<CaretDown size={15} weight="bold" style={{ transform: todos ? 'rotate(180deg)' : 'none' }} /></button>}
    </Tarjeta>
  );
}

// ── ENTRENO · Fuerza (1RM) y COMPOSICIÓN · peso: la misma línea ───────────
function Linea({ puntos, color, u, desdeCero = false }) {
  const [ref, w] = useAncho();
  const alto = 180, t = (f) => aFecha(f).getTime(), a = puntos[0], z = puntos[puntos.length - 1];
  const vs = puntos.map(p => p.v), hi = Math.max(...vs), lo = desdeCero ? 0 : Math.min(...vs), rr = hi - lo || 1;
  const P = puntos.map(p => [10 + ((t(p.fecha) - t(a.fecha)) / (t(z.fecha) - t(a.fecha) || 1)) * (w - 24), hi === lo ? 96 : 54 + ((hi - p.v) / rr) * 84]);
  const [i, dedo] = useDedo(P.map(p => p[0])), id = `gd-l${color.slice(1)}`, f = P[P.length - 1];
  const baja = z.v < a.v;
  return (
    <div ref={ref} style={{ marginTop: 6, minHeight: alto }}>
      {w > 0 && <svg width={w} height={alto} role="img" aria-label={`De ${n1(a.v)} a ${n1(z.v)} ${u}`} {...dedo}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".34" /><stop offset="1" stopColor={color} stopOpacity=".02" /></linearGradient></defs>
        <rect width={w} height={alto} fill="transparent" />
        <path d={`${curvaSuave(P)}L${f[0]},${alto - 26}L${P[0][0]},${alto - 26}Z`} fill={`url(#${id})`} />
        <path className="gd-traza" pathLength="1" d={curvaSuave(P)} fill="none" stroke={color === AMA ? TXT : color} strokeWidth="3.2" strokeLinecap="round" />
        {P.length <= 14 && P.map((p, j) => <circle key={j} cx={p[0]} cy={p[1]} r={i === j ? 8 : 4.6} fill={i === j || j === P.length - 1 ? color : '#fff'} stroke={i === j || color === AMA ? TXT : color} strokeWidth={i === j ? 3 : 2.4} />)}
        {P.length > 14 && [0, i ?? P.length - 1].map((j, q) => <circle key={q} cx={P[j][0]} cy={P[j][1]} r={q ? 8 : 5} fill={q ? color : '#fff'} stroke={TXT} strokeWidth="2.6" />)}
        {i != null ? <GloboSvg x={P[i][0]} w={w} texto={`${n1(puntos[i].v)} ${u} · ${corta(puntos[i].fecha)}`} /> : <>
          <Texto x={2} y={P[0][1] - (baja ? 14 : 16)} a="start" s={15} p={700}>{n1(a.v)} {u}</Texto>
          <Texto x={w} y={f[1] - (baja ? 24 : 18)} a="end" s={baja ? 15 : 19} p={800} c={TXT}>{n1(z.v)} {u}</Texto>
        </>}
        <Texto x={0} y={alto - 4} a="start" p={500}>{corta(a.fecha)}</Texto><Texto x={w} y={alto - 4} a="end" p={500}>{corta(z.fecha)}</Texto>
      </svg>}
      <Trazo />
    </div>
  );
}
export function Fuerza({ ejercicios }) {
  const l = ejercicios || [], [k, setK] = useState(0), e = l[k] || l[0];
  if (!e) return <Tarjeta etiqueta="Fuerza · tu 1RM estimado" titulo="Aquí ves cuánto podrías levantar"><Vacio>Aparece cuando repitas un mismo ejercicio en dos sesiones.</Vacio></Tarjeta>;
  return (
    <Tarjeta etiqueta="Fuerza · tu 1RM estimado" titulo={`Podrías levantar ${n1(e.actual, 0)} kg una vez en ${nom(e)}`}>
      <Linea key={e.id} puntos={e.puntos.map(p => ({ v: p.e1rm, fecha: p.fecha }))} color={AMA} u="kg" />
      <Nota>Es un cálculo con tu mejor serie de cada día. No tienes que intentarlo.</Nota>
      <Chips etiqueta="Ejercicio" items={l.map(nom)} sel={Math.min(k, l.length - 1)} alTocar={setK} />
    </Tarjeta>
  );
}

// ── ENTRENO · Volumen: lo que movió, en carros ────────────────────────────
// Con poco volumen un carro no dice nada: se cuenta en motos.
export function Volumen({ semanas }) {
  const l = (semanas || []).slice(0, -1).filter(x => x.volumen_kg > 0), G = {};
  l.forEach(x => { const m = x.desde.slice(0, 7); (G[m] = G[m] || []).push(x.volumen_kg); });
  const ks = Object.keys(G).slice(-4), [i, setI] = useState(null);
  if (!ks.length) return <Tarjeta etiqueta="Volumen" titulo="Aquí ves cuánto peso mueves"><Vacio>Sale al cerrar tu primera semana con pesos anotados.</Vacio></Tarjeta>;
  const pr = (k) => G[k].reduce((a, x) => a + x, 0) / G[k].length, may1 = Math.max(...ks.map(pr));
  const [uno, varios, kg, Icono] = may1 >= 5200 ? ['carro', 'carros', 1300, CarProfile] : ['moto', 'motos', 150, Motorcycle];
  const C = (k) => Math.max(1, Math.round(pr(k) / kg)), j = i == null ? ks.length - 1 : Math.min(i, ks.length - 1), n = C(ks[j]), n0 = C(ks[0]), tot = Math.min(40, Math.max(...ks.map(C)));
  const mes = (k) => MES[Number(k.slice(5)) - 1];
  return (
    <Tarjeta etiqueta="Volumen" titulo={`En ${mes(ks[j])} moviste ${n} ${n === 1 ? uno : varios} por semana`}>
      <div data-volumen={n} aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: `repeat(${tot > 20 ? 8 : 5}, 1fr)`, justifyItems: 'center', gap: '2px 0', marginTop: 14 }}>
        {Array.from({ length: tot }, (_, q) => <Icono key={q} size={tot > 20 ? 34 : 50} weight="fill" color={q >= n ? '#E9E6DD' : q < n0 ? OSC : '#E0A21A'} />)}
      </div>
      <Nota>Son <B>{n1(pr(ks[j]) / 1000)} toneladas</B> por semana, sumando el peso de cada repetición.{j > 0 && n !== n0 ? ` En ${mes(ks[0])} ${n0 === 1 ? 'era' : 'eran'} ${n0} ${n0 === 1 ? uno : varios}.` : ''}</Nota>
      <Chips etiqueta="Mes" items={ks.map(k => may(mes(k)))} sel={j} alTocar={setI} />
      <Nota style={{ fontSize: 14, marginTop: 12 }}>Un {uno === 'moto' ? 'peso de moto' : 'carro'}: {n1(kg, 0)} kg.</Nota>
    </Tarjeta>
  );
}

// ── ENTRENO · Tu cuerpo esta semana ───────────────────────────────────────
const NIVEL = ['#F6DD8E', '#EDB72F', '#C07E0B'];
function CaraCuerpo({ formas, lineas, nivel, hoy, id, titulo, sel, alTocar }) {
  return (
    <figure style={{ margin: 0, textAlign: 'center' }}>
      <svg viewBox="0 0 100 205" height="230" role="img" aria-label={titulo} style={{ display: 'block', margin: '0 auto' }}>
        <defs><clipPath id={id}><path d={FIG2_SILUETA} /></clipPath><pattern id={`${id}r`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.5" height="4" fill={TXT} /></pattern></defs>
        <path d={FIG2_SILUETA} fill="#EFECE4" /><path d={FIG2_CABEZA} fill="#EFECE4" />
        <g clipPath={`url(#${id})`}>
          {Object.entries(formas).map(([m, ps]) => {
            const nv = nivel[m], h = hoy.has(m);
            if (FIG2_PROFUNDOS.includes(m) && nv == null && !h) return null;
            return <g key={m} data-musculo={m} data-nivel={nv ?? undefined} data-hoy={h ? '1' : undefined} onClick={() => alTocar(m)} style={{ cursor: 'pointer' }}>{ps.map((d, q) => <React.Fragment key={q}><path d={d} fill={nv == null ? '#E1DDD2' : NIVEL[nv]} stroke={sel === m ? TXT : '#EFECE4'} strokeWidth={sel === m ? 1.8 : 1.1} />{h && <path d={d} fill={`url(#${id}r)`} />}</React.Fragment>)}</g>;
          })}
          {lineas.map((d, q) => <path key={q} d={d} fill="none" stroke="#EFECE4" strokeWidth=".9" strokeLinecap="round" style={{ pointerEvents: 'none' }} />)}
        </g>
      </svg>
      <figcaption style={{ fontSize: 14, color: MUT, marginTop: 6 }}>{titulo}</figcaption>
    </figure>
  );
}
export function CuerpoSemana({ musculos, deHoy = [] }) {
  const [sel, setSel] = useState(null);
  const s = musculos || {}, max = Math.max(0, ...Object.values(s)), corto = (m) => (MUSCULO_POR_SLUG[m]?.corto || m).toLowerCase();
  const nivel = Object.fromEntries(Object.entries(s).filter(([, v]) => v > 0).map(([m, v]) => [m, v > max * 0.66 ? 2 : v > max * 0.33 ? 1 : 0]));
  const hoy = new Set(deHoy), dos = (l) => l.slice(0, 2).map(corto).join(' y ');
  const top = Object.keys(nivel).sort((a, b) => s[b] - s[a]);
  const titulo = deHoy.length ? `Hoy trabajas ${dos(deHoy)}` : top.length ? `Lo que más trabajaste: ${dos(top)}` : 'Tu primer entreno de la semana se pinta aquí';
  return (
    <Tarjeta etiqueta="Tu cuerpo esta semana" titulo={titulo}>
      <div data-cuerpo-semana style={{ display: 'flex', justifyContent: 'space-evenly', marginTop: 16 }}>
        <CaraCuerpo formas={FIG2_FRENTE} lineas={FIG2_LINEAS_FRENTE} nivel={nivel} hoy={hoy} id="gd-fr" titulo="Frente" sel={sel} alTocar={(m) => setSel(sel === m ? null : m)} />
        <CaraCuerpo formas={FIG2_ESPALDA} lineas={FIG2_LINEAS_ESPALDA} nivel={nivel} hoy={hoy} id="gd-es" titulo="Espalda" sel={sel} alTocar={(m) => setSel(sel === m ? null : m)} />
      </div>
      <Nota data-musculo-dicho style={{ textAlign: 'center' }}>{sel ? <><B>{MUSCULO_POR_SLUG[sel]?.corto || sel}:</B> {s[sel] ? `${n1(s[sel], 0)} ${Math.round(s[sel]) === 1 ? 'serie' : 'series'} esta semana` : hoy.has(sel) ? 'le toca hoy' : 'sin series esta semana'}.</> : 'Toca un músculo para ver sus series.'}</Nota>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '6px 6px', marginTop: 12, fontSize: 14, color: MUT }}>Menos series{NIVEL.map(c => <i key={c} style={{ width: 20, height: 12, borderRadius: 4, background: c }} />)}Más series
        {deHoy.length > 0 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginLeft: 12 }}><i style={{ width: 20, height: 12, borderRadius: 4, border: `1.5px solid ${TXT}`, boxSizing: 'border-box', background: `repeating-linear-gradient(135deg, ${TXT} 0 1.5px, transparent 1.5px 4px)` }} />Hoy</span>}</div>
    </Tarjeta>
  );
}

// ── COMIDA · Qué tan cerca: recipientes que se llenan de bloques ──────────
export function Recipientes({ comida, cumple }) {
  const [ref, w] = useAncho(), [i, setI] = useState(null);
  const L = [['kcal', 'Calorías', 'Calorías', ''], ['p', 'Proteína', 'Proteína', ' g'], ['c', 'Carbos', 'Carbohidratos', ' g'], ['g', 'Grasas', 'Grasas', ' g']].filter(([k]) => comida.meta[k] && comida.promedio[k])
    .map(([k, n, l, u]) => ({ k, n, l, u, v: comida.promedio[k].valor, m: comida.meta[k], ok: cumple[k](comida.promedio[k].valor, comida.meta[k]) }));
  const en = L.filter(x => x.ok).length, cw = w / L.length, b = 22, g = 4, bw = 2 * b + g, top = 34, H = 5 * (b + g) - g, s = i != null ? L[i] : null;
  return (
    <Tarjeta etiqueta="Qué tan cerca estuviste" titulo={en === L.length ? (L.length === 4 ? 'Los cuatro están en tu meta' : 'Todo está en tu meta') : en ? `${en} de ${L.length} ${en === 1 ? 'está' : 'están'} en tu meta` : 'Todavía no llegas a tus metas'}>
      <div ref={ref} data-cercania style={{ marginTop: 8, minHeight: top + H + 82 }}>
        {w > 0 && <svg width={w} height={top + H + 82} style={{ display: 'block' }}>
          {L.map((x, j) => {
            const X = j * cw + (cw - bw) / 2, n = Math.max(0, Math.min(12, Math.round((x.v / x.m) * 10))), t = X + bw / 2;
            return <g key={x.k} data-recipiente={x.k} data-bloques={n} role="button" aria-label={`${x.l}: ${n1(x.v, 0)} de ${n1(x.m, 0)}${x.u}`} onClick={() => setI(i === j ? null : j)} style={{ cursor: 'pointer', opacity: s && i !== j ? 0.4 : 1, transition: 'opacity .2s' }}>
              <rect x={j * cw} y="0" width={cw} height={top + H + 82} fill="transparent" />
              <path d={`M${X - 7},${top - 2}V${top + H + 1}q0,6 6,6H${X + bw + 1}q6,0 6,-6V${top - 2}`} fill="none" stroke="#CFCABD" strokeWidth="3" strokeLinecap="round" />
              {Array.from({ length: Math.max(10, n) }, (_, q) => <rect key={q} className={q < n ? 'gd-blq' : undefined} style={q < n ? { animationDelay: `${q * 35 + j * 60}ms` } : undefined} x={X + (q % 2) * (b + g)} y={top + H - b - Math.floor(q / 2) * (b + g) - (q >= 10 ? 5 : 0)} width={b} height={b} rx="6" fill={q < n ? MACRO[x.k] : '#F1EEE6'} />)}
              <Texto x={t} y={top + H + 32} s={15} p={800} c={TXT}>{x.n}</Texto><Texto x={t} y={top + H + 54} s={15} p={700} c={TXT}>{n1(x.v, 0)}</Texto><Texto x={t} y={top + H + 73} p={500}>de {n1(x.m, 0)}{x.u}</Texto>
            </g>;
          })}
        </svg>}
        <style>{'.gd-blq{animation:gdBlq .32s cubic-bezier(.2,.8,.3,1) both}@keyframes gdBlq{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.gd-blq{animation:none}}'}</style>
      </div>
      <Nota>{s ? <><B>{s.l}:</B> {comida.cumplidos[s.k]} de {comida.registrados7} {comida.registrados7 === 1 ? 'día' : 'días'} en tu meta.</> : `Caja llena es tu meta del día. Cada bloque es el 10 %. ${comida.registrados7 === 1 ? 'Es de 1 día.' : `Es tu promedio de ${comida.registrados7} días.`}`}</Nota>
    </Tarjeta>
  );
}

// ── COMIDA · El plato ─────────────────────────────────────────────────────
export function Plato({ siete, meta }) {
  const [i, setI] = useState(null);
  const con = siete.filter(d => d.kcal != null), d = i != null && siete[i].kcal != null ? siete[i] : null;
  const G = ['p', 'c', 'g'].map(k => (d ? d[k] : con.reduce((a, x) => a + (x[k] || 0), 0) / (con.length || 1))), K = [G[0] * 4, G[1] * 4, G[2] * 9], T = K[0] + K[1] + K[2];
  if (!con.length || !T) return null;
  const p = K.map(x => Math.round((x / T) * 100)), c = 76, r = 50, N = ['Proteína', 'Carbos', 'Grasas'], C = [MACRO.p, MACRO.c, MACRO.g], M = [meta.p, meta.c, meta.g];
  let a = -Math.PI / 2;
  return (
    <Tarjeta etiqueta="Proteína, carbohidratos y grasas" titulo={d ? `Tu plato del ${DIA[aFecha(d.fecha).getDay()]}` : p[0] >= 31 && p[0] <= 36 ? 'Un tercio de tu plato es proteína' : `Tu plato tiene ${p[0]} % de proteína`}>
      <div data-plato style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 14 }}>
        <svg width="152" height="152" role="img" aria-label={N.map((n, j) => `${n} ${p[j]} %`).join(', ')} style={{ flex: 'none' }}>
          <circle cx={c} cy={c} r="74" fill={CREMA} /><circle cx={c} cy={c} r="60" fill="#fff" stroke="#E3DFD4" strokeWidth="1.5" />
          {K.map((x, j) => { if (!x) return null; const b = a + (x / T) * 2 * Math.PI * 0.9999, q = pol(c, c, r, a), z = pol(c, c, r, b), m = pol(c, c, r * 0.62, (a + b) / 2), lg = b - a > Math.PI ? 1 : 0; a = b;
            return <g key={j}><path d={`M${c},${c}L${q}A${r},${r} 0 ${lg} 1 ${z}Z`} fill={C[j]} stroke="#fff" strokeWidth="3" strokeLinejoin="round" />{p[j] >= 10 && <Texto x={m[0]} y={m[1] + 5} s={15} p={800} c={j === 1 ? TXT : '#fff'}>{p[j]}%</Texto>}</g>; })}
        </svg>
        <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: 10 }}>{N.map((n, j) => <div key={n} style={{ display: 'flex', gap: 9 }}><i style={{ width: 12, height: 12, borderRadius: 4, background: C[j], marginTop: 4, flex: 'none' }} /><span style={{ fontSize: 15, lineHeight: 1.25, color: MUT }}><b style={{ color: TXT, display: 'block' }}>{n}</b><B>{n1(G[j], 0)}</B>{M[j] ? ` de ${n1(M[j], 0)} g` : ' g'}</span></div>)}</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginTop: 14 }}>
        {siete.map((x, j) => <button key={x.fecha} type="button" disabled={x.kcal == null} aria-pressed={i === j} aria-label={larga(x.fecha)} onClick={() => setI(i === j ? null : j)} style={{ border: 0, background: 'none', padding: 0, height: 44, cursor: x.kcal == null ? 'default' : 'pointer', fontFamily: 'inherit' }}><span style={{ display: 'grid', placeItems: 'center', width: 36, height: 36, margin: '0 auto', borderRadius: 99, fontSize: 15, fontWeight: 700, background: d && i === j ? TXT : x.kcal == null ? 'none' : CREMA, color: d && i === j ? '#fff' : x.kcal == null ? '#A5A299' : TXT }}>{letra(x.fecha)}</span></button>)}
      </div>
      <Nota>{d ? 'Tócalo otra vez para ver tu promedio.' : `${con.length === 1 ? 'De 1 día registrado.' : `Promedio de ${con.length} días.`} Toca un día para ver su plato.`}</Nota>
    </Tarjeta>
  );
}

// ── COMIDA · Calorías: 7 días o 12 semanas ────────────────────────────────
const kcalDe = (h, f) => { const t = h && h[f], k = t && typeof t === 'object' ? Number(t.kcal) : 0; return k > 0 ? { fecha: f, kcal: k, p: Number(t.p) || 0, c: Number(t.c) || 0, g: Number(t.g) || 0 } : { fecha: f, kcal: null }; };
export function Calorias({ history, meta, hoy }) {
  const [sem, setSem] = useState(0), [ref, w] = useAncho();
  const U = useMemo(() => {
    if (!sem) return Array.from({ length: 7 }, (_, i) => kcalDe(history, sumarDias(hoy, i - 7)));
    const l = lunesDe(hoy);
    return Array.from({ length: 12 }, (_, i) => { const f = sumarDias(l, (i - 11) * 7), ds = Array.from({ length: 7 }, (_2, j) => sumarDias(f, j)).filter(x => x < hoy).map(x => kcalDe(history, x)).filter(x => x.kcal); return { fecha: f, kcal: ds.length ? ds.reduce((a, x) => a + x.kcal, 0) / ds.length : null }; });
  }, [sem, history, hoy]);
  const alto = 206, base = alto - 30, max = Math.max(meta * 1.22, ...U.map(u => u.kcal || 0)), h = (v) => (v / max) * (base - 26), s = w / U.length, bw = Math.min(sem ? 22 : 40, s - 6), X = (j) => j * s + s / 2;
  const [i, dedo, soltar] = useDedo(U.map((_, j) => X(j))), sel = i != null ? U[i] : null, reg = U.filter(u => u.kcal), en = reg.filter(u => estado(u.kcal, meta) === 'ok').length, ym = base - h(meta);
  return (
    <Tarjeta etiqueta="Calorías" titulo={sem ? (reg.length ? `${en} de ${reg.length} ${reg.length === 1 ? 'semana' : 'semanas'} en tu meta` : 'Sin registros en estas semanas') : veredicto(U, meta)}>
      <Segmento items={['7 días', '12 semanas']} sel={sem} alTocar={(j) => { setSem(j); soltar(null); }} />
      <div ref={ref} data-calorias style={{ marginTop: 6, minHeight: alto }}>
        {w > 0 && <svg width={w} height={alto} {...dedo}><rect width={w} height={alto} fill="transparent" />
          {U.map((u, j) => { const x = X(j), e = estado(u.kcal, meta), on = i === j, dif = Math.round((u.kcal || 0) - meta);
            return <g key={u.fecha} data-barra={e}>{u.kcal ? <rect x={x - bw / 2} y={base - h(u.kcal)} width={bw} height={h(u.kcal)} rx={sem ? 6 : 9} fill={e === 'ok' ? VERDE : AMBAR} opacity={sel && !on ? 0.38 : 1} /> : <rect x={x - bw / 2} y={base - 10} width={bw} height="10" rx="5" fill={LINEA} />}
              {!sem && u.kcal && (e === 'ok' ? <Tick x={x} y={base - 20} w={2.4} /> : <Texto x={x} y={base - 15} s={bw < 38 ? 13 : 14} p={800} c={TXT}>{dif > 0 ? '+' : '−'}{Math.abs(dif)}</Texto>)}
              <Texto x={x} y={alto - 8} p={on ? 800 : 600} c={on ? TXT : MUT}>{sem ? (j % 3 === 1 ? corta(u.fecha) : '') : letra(u.fecha)}</Texto></g>; })}
          <line x1="0" x2={w} y1={ym} y2={ym} stroke={TXT} strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" /></svg>}
      </div>
      <Nota>{sel ? <>{sem ? `Semana del ${corta(sel.fecha)}` : larga(sel.fecha)}: {sel.kcal ? <><Dicho d={sel} meta={meta} />{!sem && <Macros d={sel} />}</> : 'sin registro.'}</> : <>La línea es tu meta: <B>{n1(meta, 0)} kcal</B>{sem ? ' al día' : ''}.</>}</Nota>
      <Leyenda items={[[VERDE, 'En tu meta'], [AMBAR, 'De más o de menos']]} />
    </Tarjeta>
  );
}

// ── COMIDA · Tus alimentos: el bloque más grande es el que más aporta ─────
const GRUPOS = [
  ['proteina', 'Proteína', 'p', ['#A8460B', '#C2540F', '#E98343', '#F2A673', '#F7C6A3'], (n) => `${n}: tu mayor fuente de proteína`],
  ['carbos', 'Carbos', 'c', ['#7A5A0C', '#93700F', '#E0AE2E', '#EBC768', '#F5E1A8'], (n) => `${n}: de donde más carbos sacas`],
  ['grasa', 'Grasas', 'g', ['#46611F', '#57782A', '#93B363', '#B5CC8F', '#D6E3BE'], (n) => `${n}: tu mayor fuente de grasa`],
  ['repetido', 'Más repetidos', 'veces', ['#2E2E33', '#4A4A50', '#B9B5A9', '#CFCBC0', '#E3DFD5'], (n) => `${n}: lo que más repites`],
];
const reparte = (l, min) => { const t = l.reduce((a, x) => a + x, 0) || 1, q = l.map(x => Math.max(min, x / t)), s = q.reduce((a, x) => a + x, 0); return q.map(x => x / s); };
export function MapaAlimentos({ d }) {
  const grupos = GRUPOS.filter(([k]) => (d[k] || []).length), [k, setK] = useState(0), [i, setI] = useState(0);
  if (!grupos.length) return null;
  const [id, , campo, C, tit] = grupos[Math.min(k, grupos.length - 1)], L = d[id], v = (x) => x[campo], total = d.totales?.[campo] || L.reduce((a, x) => a + v(x), 0), veces = campo === 'veces';
  const filas = L.length > 2 ? [L.slice(0, 2), L.slice(2)] : [L], hs = reparte(filas.map(f => f.reduce((a, x) => a + v(x), 0)), 0.4), H = filas.length > 1 ? 230 : 120;
  const s = L[Math.min(i, L.length - 1)], pc = (x) => { const q = Math.round((v(x) / total) * 100); return q < 1 ? '<1 %' : `${q} %`; };
  return (
    <Tarjeta etiqueta="Tus alimentos" titulo={tit(may(L[0].nombre))}>
      <Chips etiqueta="Qué aporta" color={C[0]} items={grupos.map(x => x[1])} sel={Math.min(k, grupos.length - 1)} alTocar={(j) => { setK(j); setI(0); }} />
      <div data-tus-alimentos data-grupo={id} style={{ display: 'grid', gridTemplateRows: hs.map(x => `${Math.round(x * H)}px`).join(' '), gap: 4, marginTop: 14 }}>
        {filas.map((f, r) => <div key={r} style={{ display: 'grid', gap: 4, gridTemplateColumns: reparte(f.map(v), 0.26).map(x => `${x.toFixed(3)}fr`).join(' ') }}>
          {f.map((x, q) => { const j = r * 2 + q, on = L.indexOf(s) === j; return <button key={x.nombre} type="button" data-alimento={x.nombre} aria-pressed={on} onClick={() => setI(j)} style={{ minWidth: 0, overflow: 'hidden', border: 0, borderRadius: 14, padding: '10px 11px', textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', background: C[j], color: j < 2 ? '#fff' : TXT, boxShadow: on ? `inset 0 0 0 3px ${TXT}, inset 0 0 0 5px #fff` : 'none' }}>
            <b style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>{veces ? x.veces : pc(x)}</b><span style={{ fontSize: 14, lineHeight: 1.2, marginTop: 2, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere' }}>{may(x.nombre)}</span></button>; })}
        </div>)}
      </div>
      <Nota><B>{may(s.nombre)}:</B> {veces ? `lo registraste ${s.veces} veces en ${d.dias} días.` : `${n1(v(s), 0)} g en ${d.dias} días, ${pc(s)} ${{ p: 'de tu proteína', c: 'de tus carbos', g: 'de tu grasa' }[campo]}.`}</Nota>
    </Tarjeta>
  );
}

// ── COMIDA · Días registrados: el calendario ──────────────────────────────
export function DiasRegistrados({ history, meta, hoy }) {
  const [ref, w] = useAncho(), [i, setI] = useState(null);
  const U = useMemo(() => {
    const min = sumarDias(lunesDe(hoy), -84), prim = Object.keys(history || {}).filter(f => f >= min && f <= hoy && kcalDe(history, f).kcal).sort()[0] || hoy, out = [];
    for (let f = lunesDe(prim); f <= hoy; f = sumarDias(f, 1)) out.push({ ...kcalDe(history, f), antes: f < prim });
    return out;
  }, [history, hoy]);
  const pas = U.filter(d => d.fecha < hoy && !d.antes), reg = pas.filter(d => d.kcal).length, n = Math.ceil(U.length / 7), s = Math.min(30, (w - 26) / n), q = s - 4, sel = i != null ? U[i] : null;
  const col = (d) => (d.antes ? 'transparent' : !d.kcal ? (d.fecha === hoy ? '#fff' : '#EEEBE3') : meta && estado(d.kcal, meta) === 'ok' ? '#2F7341' : '#A5CFAF');
  return (
    <Tarjeta etiqueta="Días registrados" titulo={pas.length ? `Registraste ${reg} de ${pas.length} ${pas.length === 1 ? 'día' : 'días'}` : 'Tu primer día empieza hoy'}>
      <div ref={ref} data-dias-registrados={reg} style={{ marginTop: 14 }}>
        {w > 0 && <svg width={w} height={7 * s + 24} style={{ display: 'block', overflow: 'visible' }}>
          {'LMXJVSD'.split('').map((l, j) => <Texto key={j} x={0} y={j * s + q / 2 + 5} a="start" p={500}>{l}</Texto>)}
          {U.map((d, j) => <rect key={d.fecha} x={26 + Math.floor(j / 7) * s} y={(j % 7) * s} width={q} height={q} rx="6" fill={col(d)} stroke={i === j || d.fecha === hoy ? TXT : 'none'} strokeWidth={i === j ? 3 : 2} onClick={d.antes ? undefined : () => setI(i === j ? null : j)} style={{ cursor: 'pointer' }} />)}
          <Texto x={26} y={7 * s + 18} a="start" p={500}>{corta(U[0].fecha)}</Texto>{n > 4 && <Texto x={26 + n * s - 4} y={7 * s + 18} a="end" p={500}>hoy</Texto>}
        </svg>}
      </div>
      <Leyenda items={[...(meta ? [['#2F7341', 'En tu meta']] : []), ['#A5CFAF', 'Registrado'], ['#EEEBE3', 'Sin registro']]} />
      {sel && <Nota>{larga(sel.fecha)}: {sel.kcal ? (meta ? <Dicho d={sel} meta={meta} /> : <B>{n1(sel.kcal, 0)} kcal.</B>) : <B>sin registro.</B>}</Nota>}
    </Tarjeta>
  );
}

// ── COMPOSICIÓN · La regla del % de grasa ─────────────────────────────────
export function Regla({ filas, tope, medidas, sexo }) {
  const con = (medidas || []).filter(m => m.grasa_pct != null), a = con[0], z = con[con.length - 1], v = Number(z.grasa_pct), v0 = Number(a.grasa_pct);
  const cat = (x) => { let c = 0; filas.forEach((f, i) => { if (x >= f.desde) c = i; }); return c; }, mia = cat(v);
  const [toca, setToca] = useState(null), [ref, w] = useAncho();
  const s = w / filas.length, pos = (x) => { const i = cat(x), ini = filas[i].desde, fin = filas[i + 1] ? filas[i + 1].desde : tope; return Math.max(8, Math.min(w - 8, (i + Math.min(0.94, Math.max(0.06, (x - ini) / (fin - ini)))) * s)); };
  const x = pos(v), xa = pos(v0), i = toca ?? mia, y = 78, izq = xa > x, cabe = izq ? x > 104 : x < w - 104, movio = con.length > 1 && Math.abs(v - v0) >= 1 && Math.abs(xa - x) > 14 && cabe;
  const f = filas[i], n = (q) => q.nombre.split(' ')[0];
  return (
    <Tarjeta etiqueta="Tu % de grasa, en referencia" titulo={mia >= 3 ? `Estás a ${n1(red(v - (filas[mia].desde - 0.1)))} puntos de «${n(filas[mia - 1])}»` : `Estás en «${n(filas[mia])}»`}>
      <div ref={ref} data-referencia-grasa data-tabla-issa={sexo} style={{ marginTop: 4, minHeight: 124 }}>
        {w > 0 && <svg width={w} height="126" style={{ display: 'block', overflow: 'visible' }}>
          {movio && <><path d={`M${xa},${y - 14}C${xa},${y - 54} ${x + (izq ? 6 : -6)},${y - 54} ${x + (izq ? 6 : -6)},${y - 20}`} fill="none" stroke="#8A8A90" strokeWidth="2" strokeDasharray="3 5" strokeLinecap="round" />
            <Texto x={Math.max(80, Math.min(w - 80, (x + xa) / 2))} y={y - 54} p={500}>{n1(v0)} % en {MES[aFecha(a.fecha).getMonth()]}</Texto></>}
          {filas.map((q, j) => <g key={q.k} data-fila-issa={q.k} data-tu-fila={j === mia ? '1' : undefined} role="button" aria-label={`${q.nombre}: ${q.rango}`} onClick={() => setToca(j)} style={{ cursor: 'pointer' }}><rect x={j * s} y={y - 14} width={s} height="62" fill="transparent" /><rect x={j * s + 1.5} y={y - (j === i ? 4 : 0)} width={s - 3} height={j === i ? 28 : 20} rx="8" fill={q.color} fillOpacity={j === i ? 1 : 0.45} />
            <Texto x={j * s + s / 2} y={y + 44} p={j === i ? 800 : 500} c={j === i ? TXT : MUT}>{n(q)}</Texto></g>)}
          {movio && <circle cx={xa} cy={y + 10} r="6" fill="#fff" stroke="#66666C" strokeWidth="2.4" />}
          <circle data-marca-issa cx={x} cy={y + 10} r="11" fill={TXT} stroke="#fff" strokeWidth="3.4" />
          <Texto x={movio ? x + (izq ? -10 : 10) : Math.max(46, Math.min(w - 46, x))} y={y - 22} a={movio ? (izq ? 'end' : 'start') : 'middle'} s={15} p={800} c={TXT}>Hoy {n1(v)} %</Texto>
        </svg>}
      </div>
      <Nota><B>{f.nombre}: {f.rango}.</B> {i === mia ? 'Aquí estás hoy.' : con.length > 1 && i === cat(v0) ? 'Aquí empezaste.' : ''} Toca una franja para ver su rango.</Nota>
      <Nota data-fuente-issa style={{ fontSize: 14, marginTop: 6 }}>Rangos para {sexo === 'F' ? 'mujeres' : 'hombres'}. Fuente: International Sports Sciences Association (ISSA).</Nota>
    </Tarjeta>
  );
}

// ── COMPOSICIÓN · Cada cuadro es un kilo ──────────────────────────────────
export function Kilos({ medidas }) {
  const M = conCuerpo(medidas), [sel, setSel] = useState(null);
  if (!M.length) return null;
  const a = M[0], z = M[M.length - 1], dp = red(a.p - z.p), dg = red(a.gr - z.gr), dm = red(z.ma - a.ma), hoyT = Math.round(z.p), ma = Math.round(z.ma), gr = hoyT - ma, pe = Math.max(0, Math.round(a.p) - hoyT);
  const titulo = M.length < 2 ? 'Así está repartido tu peso' : pe >= 1 ? (dg >= dp - 0.25 ? (pe === 1 ? 'El kilo que bajaste es de grasa' : `Los ${pe} kilos que bajaste son de grasa`) : dg > 0 ? `Bajaste ${n1(dp)} kg, ${n1(dg)} de grasa` : `Bajaste ${n1(dp)} kg de peso`)
    : dp > -1 ? (dg >= 0.5 ? `Pesas casi lo mismo, con ${n1(dg)} kg menos de grasa` : 'Tu peso se mantiene') : dm >= -dg && dm > 0 ? `Subiste ${n1(-dp)} kg, ${n1(Math.min(dm, -dp))} de masa magra` : `Subiste ${n1(-dp)} kg desde que empezaste`;
  const COL = [OSC, AZUL, '#fff'], filas = [[OSC, 'Masa magra', 'músculo, agua y hueso', ma], [AZUL, 'Grasa', 'la que tienes hoy', gr], ...(pe ? [[null, 'Ya no están', `desde el ${corta(a.f)}`, pe]] : [])];
  return (
    <Tarjeta etiqueta="Qué cambió en tu cuerpo" titulo={titulo}>
      <div data-kilos={hoyT} data-kilos-menos={pe} role="img" aria-label={filas.map(q => `${q[1]} ${q[3]} kg`).join(', ')} style={{ display: 'grid', gridTemplateColumns: 'repeat(14, 1fr)', gap: 3, marginTop: 14, maxWidth: 440 }}>
        {Array.from({ length: hoyT + pe }, (_, j) => { const k = j < ma ? 0 : j < hoyT ? 1 : 2; return <i key={j} onClick={() => setSel(sel === k ? null : k)} style={{ aspectRatio: '1', borderRadius: 5, boxSizing: 'border-box', cursor: 'pointer', background: COL[k], border: k === 2 ? `1.8px dashed ${AZUL}` : 0, opacity: sel == null || sel === k ? 1 : 0.25, transition: 'opacity .2s' }} />; })}
      </div>
      <Nota><B>Cada cuadro es un kilo de tu cuerpo.</B></Nota>
      <div style={{ marginTop: 4 }}>
        {filas.map(([c, n, d, v], k) => <button key={n} type="button" aria-pressed={sel === k} onClick={() => setSel(sel === k ? null : k)} style={{ width: '100%', minHeight: 44, display: 'flex', alignItems: 'center', gap: 10, border: 0, background: 'none', padding: '5px 0', fontFamily: 'inherit', fontSize: 15, textAlign: 'left', cursor: 'pointer', color: TXT, opacity: sel == null || sel === k ? 1 : 0.45 }}>
          <i style={{ width: 14, height: 14, borderRadius: 4, boxSizing: 'border-box', flex: 'none', ...(c ? { background: c } : { border: `1.8px dashed ${AZUL}` }) }} /><span style={{ flex: 1, minWidth: 0 }}><b style={{ display: 'block', lineHeight: 1.2 }}>{n}</b><span style={{ fontSize: 14, color: MUT }}>{d}</span></span><b>{v} kg</b></button>)}
      </div>
    </Tarjeta>
  );
}

// ── COMPOSICIÓN · Peso y % de grasa en el tiempo ──────────────────────────
export function PesoGrasa({ medidas, pie, etiqueta = null, accion = null }) {
  const P = (medidas || []).filter(m => m.peso != null).map(m => ({ v: Number(m.peso), fecha: m.fecha })), G = (medidas || []).filter(m => m.grasa_pct != null).map(m => ({ v: Number(m.grasa_pct), fecha: m.fecha }));
  const ops = [['Peso', P, NAR, 'kg'], ['% de grasa', G, AZUL, '%']].filter(o => o[1].length), [k, setK] = useState(0);
  if (!ops.length) return <Tarjeta etiqueta={etiqueta || 'Peso y % de grasa'} accion={accion} titulo={etiqueta ? 'Aquí ves cómo cambia tu cuerpo' : 'Aquí ves cómo cambian'}><Vacio>Registra tu peso y tu % de grasa cuando te midas.</Vacio>{pie}</Tarjeta>;
  const [n, L, c, u] = ops[Math.min(k, ops.length - 1)], a = L[0], z = L[L.length - 1], d = red(z.v - a.v), un = u === 'kg' ? 'kg' : 'puntos';
  const sem = (aFecha(z.fecha) - aFecha(a.fecha)) / 6048e5;
  const titulo = L.length < 2 ? `${n1(z.v)} ${u}, el ${corta(z.fecha)}` : d === 0 ? `Tu ${n === 'Peso' ? 'peso' : '% de grasa'} se mantiene igual` : `${d < 0 ? 'Bajaste' : 'Subiste'} ${n1(Math.abs(d))} ${un}${n === 'Peso' ? '' : ' de grasa'}`;
  return (
    <Tarjeta etiqueta={etiqueta || n} id={etiqueta || 'Peso y % de grasa'} accion={accion} titulo={titulo}>
      {ops.length > 1 && <Segmento items={ops.map(o => o[0])} sel={Math.min(k, ops.length - 1)} alTocar={setK} />}
      <div {...(n === 'Peso' ? { 'data-linea-peso': '' } : { 'data-linea-grasa': '' })}>{L.length >= 2 && <Linea key={n} puntos={L} color={c} u={u} />}</div>
      <Nota>{L.length < 2 ? 'La línea sale con tu segunda medición.' : <>Cada punto es una medición.{sem >= 2 && d !== 0 && Math.abs(d / sem) >= 0.01 ? <> Vas a un ritmo de <B>{n1(Math.abs(d / sem), 2)} {un}</B> por semana.</> : ''}</>}</Nota>
      {pie}
    </Tarjeta>
  );
}

// ── COMIDA · Calendario del mes ───────────────────────────────────────────
// Cada día se pinta con qué tan cerca quedó de SU meta de calorías (la que
// regía ese día), igual que lo ve el coach en el CRM: ±10 % en meta, ±20 %
// cerca, y de ahí para arriba o para abajo. Hoy va aparte: todavía no termina.
const TONO_MES = { meta: ['#3B8350', '#FFFFFF'], cerca: ['#F6DD8F', TXT], encima: ['#F0924A', TXT], debajo: ['#A9C6EF', TXT] };
export const tonoMes = (pct) => (pct == null ? null : Math.abs(pct - 100) <= 10 ? 'meta' : Math.abs(pct - 100) <= 20 ? 'cerca' : pct > 100 ? 'encima' : 'debajo');
export function MesComida({ nombre, celdas, hoy, metaDe, metaHoy, mesAtras, alMes, alTocar }) {
  const D = celdas.map(c => {
    if (!c) return null;
    const kcal = Math.round(c.data?.kcal || 0), m = Number(metaDe(c.date)) || 0, pct = kcal > 0 && m > 0 ? Math.round((kcal / m) * 100) : null;
    const esHoy = c.date === hoy, t = tonoMes(pct);
    return { ...c, kcal, pct, esHoy, futuro: c.date > hoy, tono: esHoy && t !== 'meta' ? null : t };
  });
  const cuentan = D.filter(d => d && d.kcal > 0 && (!d.esHoy || d.tono === 'meta')), en = cuentan.filter(d => d.tono === 'meta').length, conMeta = cuentan.some(d => d.pct != null);
  const titulo = !cuentan.length ? (mesAtras ? 'Sin registros este mes' : 'Aquí vas a ver tu mes') : !conMeta ? `Registraste ${cuentan.length} ${cuentan.length === 1 ? 'día' : 'días'}` : `En tu meta ${en} de ${cuentan.length} ${cuentan.length === 1 ? 'día' : 'días'}`;
  const flecha = (dir, apagada, f, txt) => <button type="button" aria-label={txt} disabled={apagada} onClick={f} style={{ width: 44, height: 44, border: 0, borderRadius: 999, background: CREMA, display: 'grid', placeItems: 'center', cursor: apagada ? 'default' : 'pointer', opacity: apagada ? 0.4 : 1, color: TXT }}><CaretDown size={17} weight="bold" style={{ transform: `rotate(${dir}deg)` }} /></button>;
  return (
    <section data-calendario-comidas style={{ background: '#FFFFFF', borderRadius: 28, padding: '12px 14px 16px', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {flecha(90, false, () => alMes(1), 'Mes anterior')}
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: TXT }}>{may(nombre.replace(' de ', ' '))}</div>
          {mesAtras > 0 && <button type="button" onClick={() => alMes(0)} style={{ border: 0, background: 'none', padding: '4px 8px', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: VERDE_T, cursor: 'pointer' }}>Volver a hoy</button>}
        </div>
        {flecha(-90, mesAtras === 0, () => alMes(-1), 'Mes siguiente')}
      </div>
      <h3 data-mes-respuesta style={{ margin: '10px 4px 0', fontSize: 21, lineHeight: 1.2, fontWeight: 800, color: TXT, letterSpacing: '-0.02em' }}>{titulo}</h3>
      {metaHoy > 0 && <div style={{ margin: '2px 4px 0', fontSize: 15, color: MUT }}>Tu meta: {n1(metaHoy, 0)} kcal al día</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4, marginTop: 14 }}>
        {'LMXJVSD'.split('').map((l, i) => <div key={i} style={{ fontSize: 13, fontWeight: 700, color: MUT, textAlign: 'center', paddingBottom: 2 }}>{l}</div>)}
        {D.map((d, i) => {
          if (!d) return <div key={i} />;
          const [fondo, tinta] = TONO_MES[d.tono] || [d.futuro ? 'transparent' : '#FFFFFF', d.futuro ? '#8C887D' : MUT];
          const dice = { meta: 'en tu meta', cerca: 'cerca de tu meta', encima: 'por encima', debajo: 'por debajo' }[d.tono];
          return (
            <button key={i} type="button" disabled={d.futuro} onClick={() => alTocar(d.date)} data-dia-comida={d.tono || (d.kcal ? (d.esHoy ? 'hoy' : 'sin_meta') : 'sin_registro')}
              aria-label={`${larga(d.date)}: ${d.kcal ? `${n1(d.kcal, 0)} kcal${d.pct != null ? `, ${d.pct} % de tu meta` : ''}${dice ? `, ${dice}` : ''}` : d.futuro ? 'aún no llega' : 'sin registro'}`}
              style={{ height: 50, minWidth: 0, border: 0, padding: 0, borderRadius: 13, background: fondo, color: tinta, fontFamily: 'inherit', cursor: d.futuro ? 'default' : 'pointer',
                boxShadow: d.esHoy ? `inset 0 0 0 2px ${TXT}` : !d.tono && !d.futuro ? 'inset 0 0 0 1.5px #E2DED4' : 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
              <span data-letra-fija style={{ fontSize: 13, fontWeight: d.esHoy ? 800 : 600, lineHeight: 1.15, color: d.esHoy && !d.tono ? TXT : 'inherit' }}>{d.dia}</span>
              {d.kcal > 0 && <span data-letra-fija style={{ fontSize: 13, fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.03em', color: d.esHoy && !d.tono ? TXT : 'inherit' }}>{d.pct != null ? `${d.pct}%` : n1(d.kcal, 0)}</span>}
            </button>
          );
        })}
      </div>
      {conMeta && <div data-leyenda-comida style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', margin: '13px 4px 0', fontSize: 14, color: MUT }}>
        {[['meta', 'En meta'], ['cerca', 'Cerca'], ['encima', 'Por encima'], ['debajo', 'Por debajo']].map(([k, t]) => <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><i style={{ width: 12, height: 12, borderRadius: 4, background: TONO_MES[k][0] }} />{t}</span>)}
      </div>}
    </section>
  );
}

// ── COMIDA · Tus macros: tres figuras que se llenan y de qué alimentos salió ─
const DE_MACRO = { kcal: ['Calorías', 'Calorías', ' kcal'], p: ['Proteína', 'Proteína', ' g'], c: ['Carbos', 'Carbos', ' g'], g: ['Grasas', 'Grasas', ' g'] };
function DiaPorDia({ dias, metas, hoy, cuales, macro, alMacro }) {
  const ks = cuales.filter(k => Number(metas?.[k]) > 0), j = Math.max(0, ks.indexOf(macro)), [ref, w] = useAncho();
  const k = ks[Math.min(j, ks.length - 1)], meta = Number(metas?.[k]) || 0, U = dias.map(d => ({ fecha: d.date, v: Number(d.data?.[k]) || 0 }));
  const mes = U.length > 14, alto = 176, base = alto - 26, s = w / Math.max(1, U.length), bw = mes ? Math.max(4, s * 0.62) : Math.min(36, s - 10), X = (i) => i * s + s / 2;
  const [i, dedo, soltar] = useDedo(U.map((_, q) => X(q)));
  if (!ks.length) return null;
  const [, nom, u] = DE_MACRO[k], ok = (v) => Math.abs(v - meta) <= meta * 0.1;
  const reg = U.filter(d => d.v > 0), cuenta = reg.filter(d => d.fecha !== hoy || ok(d.v)), en = cuenta.filter(d => ok(d.v)).length, deProm = diasParaPromedio(reg, hoy), prom = deProm.length ? deProm.reduce((a, d) => a + d.v, 0) / deProm.length : 0;
  const max = Math.max(meta * 1.25, ...U.map(d => d.v)), h = (v) => (v / max) * (base - 8), sel = i != null ? U[i] : null, col = COLOR_FIGURA[k] || MACRO[k];
  return (
    <div data-dia-por-dia style={{ marginTop: 12 }}>
      {cuales.includes('kcal') && <Segmento ancho items={ks.map(q => DE_MACRO[q][0])} sel={j} alTocar={(q) => { alMacro(ks[q]); soltar(null); }} />}
      <h3 style={{ margin: '14px 0 0', fontSize: 18, lineHeight: 1.2, fontWeight: 800, color: TXT, letterSpacing: '-0.02em' }}>{cuenta.length ? `${nom} en meta ${en} de ${cuenta.length} ${cuenta.length === 1 ? 'día' : 'días'}` : 'Aún sin registros'}</h3>
      <Nota style={{ marginTop: 3 }}>{sel ? <>{larga(sel.fecha)}: {sel.v ? <B>{n1(sel.v, 0)}{u}</B> : 'sin registro'}</> : reg.length ? <>Promedio: <B>{n1(prom, 0)}{u} al día</B>. La franja es tu meta: {n1(meta, 0)}{u}.</> : <>Tu meta es {n1(meta, 0)}{u} al día.</>}</Nota>
      <div ref={ref} data-macros-periodo={k} style={{ marginTop: 8, minHeight: alto }}>
        {w > 0 && <svg width={w} height={alto} {...dedo}><rect width={w} height={alto} fill="transparent" />
          <rect x="0" y={base - h(meta * 1.1)} width={w} height={h(meta * 1.1) - h(meta * 0.9)} rx="6" fill={col} opacity="0.16" />
          {U.map((d, q) => <rect key={d.fecha} data-barra={d.v ? (ok(d.v) ? 'ok' : 'fuera') : 'sin'} x={X(q) - bw / 2} y={base - Math.max(d.v ? 5 : 3, h(d.v))} width={bw} height={Math.max(d.v ? 5 : 3, h(d.v))} rx={Math.min(bw / 2, 8)} fill={!d.v ? LINEA : ok(d.v) || d.fecha === hoy ? col : '#CFCABD'} opacity={(sel && i !== q ? 0.45 : 1) * (d.fecha === hoy && !ok(d.v) ? 0.45 : 1)} />)}
          {U.map((d, q) => { const esHoy = d.fecha === hoy, n = aFecha(d.fecha).getDate(), va = mes ? esHoy || (q % 7 === 0 && !(U[U.length - 1].fecha === hoy && U.length - 1 - q < 4)) : true; if (!va) return null;
            return <Texto key={d.fecha} x={q === 0 && mes ? 0 : q === U.length - 1 && mes ? w : X(q)} y={alto - 6} a={q === 0 && mes ? 'start' : q === U.length - 1 && mes ? 'end' : 'middle'} p={esHoy ? 800 : 600} c={esHoy ? TXT : MUT}>{mes ? (esHoy ? 'Hoy' : n) : letra(d.fecha)}</Texto>; })}
        </svg>}
      </div>
      {reg.length > 0 && <Leyenda items={[[col, 'En tu meta'], ['#CFCABD', 'De más o de menos']]} />}
    </div>
  );
}
// Las tres figuras: huevo frito, bowl de arroz y aguacate. Se llenan de abajo
// hacia arriba hasta la meta. La grasa va en el verde del aguacate.
const COLOR_FIGURA = { p: '#D9601A', c: '#E0AE2E', g: '#6E9438' };
const FIGURA = {
  p: (C) => <>
    <path d="M58 12C76 8 88 20 96 32C108 38 114 52 108 66C110 84 98 100 80 100C68 110 50 112 38 102C20 102 8 88 13 70C4 56 10 38 26 34C32 22 44 13 58 12Z" fill={C ? '#FCE6D8' : '#EDE8DC'} stroke={C ? '#D9601A' : '#D5CFC0'} strokeWidth="6" strokeLinejoin="round" />
    <circle cx="61" cy="59" r="24" fill={C ? '#EE8A2E' : '#D9D3C5'} /><path d="M48 54C50 46 56 42 63 42" fill="none" stroke="#fff" strokeOpacity={C ? 0.75 : 0.6} strokeWidth="5" strokeLinecap="round" />
  </>,
  c: (C) => <>
    <path d="M17 58C16 34 36 18 60 18C84 18 104 34 103 58Z" fill={C ? '#FBF1D5' : '#EDE8DC'} stroke={C ? '#E0AE2E' : '#D5CFC0'} strokeWidth="6" strokeLinejoin="round" />
    <g stroke={C ? '#D9A928' : '#CFC8B7'} strokeWidth="5" strokeLinecap="round"><path d="M41 38l6-3M60 31l6 3M78 40l5-4M50 49l6 2M69 50l6-3M33 50l5-2M86 50l4 1" /></g>
    <path d="M9 58H111C111 82 98 98 82 104V110H38V104C22 98 9 82 9 58Z" fill={C ? '#E0AE2E' : '#D9D3C5'} /><path d="M22 72C25 82 31 89 39 94" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="5" strokeLinecap="round" />
  </>,
  g: (C) => <>
    <path d="M60 7C76 7 80 24 85 41C91 55 101 64 101 79C101 99 83 112 60 112C37 112 19 99 19 79C19 64 29 55 35 41C40 24 44 7 60 7Z" fill={C ? '#CBDCA9' : '#EDE8DC'} stroke={C ? '#6E9438' : '#D5CFC0'} strokeWidth="8" strokeLinejoin="round" />
    <circle cx="60" cy="78" r="19" fill={C ? '#8A5A33' : '#D9D3C5'} /><path d="M50 74C52 68 56 65 61 65" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="4.5" strokeLinecap="round" />
  </>,
};
function FiguraMacro({ k, parte, lado = 76 }) {
  const id = `fig${useId().replace(/[^a-z0-9]/gi, '')}`, [ya, setYa] = useState(false);
  useEffect(() => { const t = setTimeout(() => setYa(true), 120); return () => clearTimeout(t); }, []);
  const f = !ya ? 0 : Math.max(0, Math.min(1, parte));
  return (
    <svg data-figura={k} data-parte={parte.toFixed(2)} width={lado} height={lado} viewBox="0 0 120 120" aria-hidden="true" style={{ display: 'block', margin: '0 auto', maxWidth: '100%' }}>
      <defs><clipPath id={id}><rect x="0" y="120" width="120" height="124" style={{ transform: `translateY(${-(f >= 1 ? 122 : f ? 6 + f * 106 : 0)}px)`, transition: 'transform .9s cubic-bezier(.2,.8,.2,1)' }} /></clipPath></defs>
      {FIGURA[k](false)}<g clipPath={`url(#${id})`}>{FIGURA[k](true)}</g>
    </svg>
  );
}
// Hoy todavía va a medias: solo cuenta si no hay otro día registrado.
const diasParaPromedio = (reg, hoy) => { const L = reg.filter(d => d.fecha !== hoy); return L.length ? L : reg; };
// De qué alimentos salió cada macro en esos días: gramos al día, de mayor a
// menor, con lo que ese mismo alimento dio de los otros dos.
export function fuentesDe(detalle, fechas, k) {
  const m = new Map();
  fechas.forEach(f => (Array.isArray(detalle?.[f]) ? detalle[f] : []).forEach(en => (Array.isArray(en?.items) ? en.items : []).forEach(it => {
    const nombre = String(it?.name || '').trim(); if (!nombre) return;
    const q = nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), a = m.get(q) || { nombre, p: 0, c: 0, g: 0 };
    ['p', 'c', 'g'].forEach(z => { a[z] += (Number(it[z]) || 0) / fechas.length; }); m.set(q, a);
  })));
  return [...m.values()].filter(x => x[k] >= 0.5).sort((a, b) => b[k] - a[k]);
}
export function MacrosPeriodo({ dias, metas, hoy, detalle = null, cuales = ['p', 'c', 'g'] }) {
  const conKcal = cuales.includes('kcal'), ks = ['p', 'c', 'g'].filter(q => Number(metas?.[q]) > 0);
  const [k0, setK] = useState(conKcal ? 'kcal' : null), [abierto, setAbierto] = useState(conKcal);
  const reg = dias.map(d => ({ fecha: d.date, d: d.data || {} })).filter(x => ['kcal', 'p', 'c', 'g'].some(q => Number(x.d[q]) > 0)), usa = diasParaPromedio(reg, hoy);
  const M = ks.map(q => { const v = usa.length ? usa.reduce((a, x) => a + (Number(x.d[q]) || 0), 0) / usa.length : 0, meta = Number(metas[q]); return { q, v, meta, dif: v - meta, ok: usa.length > 0 && Math.abs(v - meta) <= meta * 0.1 }; });
  const peor = [...M].filter(x => !x.ok).sort((a, b) => Math.abs(b.dif) / b.meta - Math.abs(a.dif) / a.meta)[0];
  const [figura, setFigura] = useState(null), sel = M.find(x => x.q === figura) || peor || M[0];
  if (!ks.length) return null;
  const nom = { p: 'proteína', c: 'carbos', g: 'grasas' };
  const titulo = !usa.length ? 'Aún sin registros' : !peor ? 'Tus macros están en tu meta' : peor.dif < 0 ? `Lo que más te falta es ${peor.q === 'p' ? 'proteína' : `comer ${nom[peor.q]}`}` : `Lo que más se te pasa: ${nom[peor.q]}`;
  const todas = usa.length && detalle ? fuentesDe(detalle, usa.map(x => x.fecha), sel.q) : [], F = todas.slice(0, 5), mayor = Math.max(1, ...F.map(x => x[sel.q])), otros = todas.length - F.length;
  // Casi ningún alimento es de un solo macro: se dice con el que más lo muestra.
  const doble = F.flatMap(x => ['p', 'c', 'g'].filter(q => q !== sel.q).map(q => ({ x, q, v: x[q] }))).filter(y => y.v >= 2).sort((a, b) => b.v - a.v)[0];
  return (
    <Tarjeta etiqueta={conKcal ? 'Calorías y macros' : 'Tus macros'} id="Tus macros" titulo={titulo}>
      {usa.length > 0 && <Nota style={{ marginTop: 3 }}>{usa.length === 1 ? (usa[0].fecha === hoy ? 'Lo que llevas hoy' : 'De tu único día registrado') : `Promedio al día, de ${usa.length} días registrados`}</Nota>}
      <div role="group" aria-label="Macros" data-figuras style={{ display: 'grid', gridTemplateColumns: `repeat(${M.length}, minmax(0,1fr))`, gap: 4, margin: '12px -8px 0' }}>
        {M.map(x => (
          <button key={x.q} type="button" data-macro={x.q} aria-pressed={x === sel} onClick={() => { setFigura(x.q); setK(x.q); }} style={{ border: 0, borderRadius: 20, padding: '10px 2px 11px', background: x === sel ? '#F5F3ED' : 'transparent', fontFamily: 'inherit', color: TXT, cursor: 'pointer', textAlign: 'center' }}>
            <FiguraMacro k={x.q} parte={x.ok ? 1 : x.v / x.meta} />
            <b style={{ display: 'block', fontSize: 16, fontWeight: 800, marginTop: 7 }}>{DE_MACRO[x.q][0]}</b>
            <span style={{ display: 'block', fontSize: 14.5, color: MUT, whiteSpace: 'nowrap' }}><b style={{ color: TXT, fontWeight: 800 }}>{n1(x.v, 0)}</b> de {n1(x.meta, 0)} g</span>
            <span style={{ display: 'block', fontSize: 14, fontWeight: 700, marginTop: 2, color: x.ok ? VERDE_T : TXT }}>{!usa.length ? 'Tu meta' : x.ok ? 'En tu meta' : x.dif < 0 ? `Faltan ${n1(-x.dif, 0)} g` : `${n1(x.dif, 0)} g de más`}</span>
          </button>
        ))}
      </div>
      {F.length > 0 && (
        <div data-fuentes={sel.q} style={{ borderTop: `1px solid ${LINEA}`, marginTop: 12, paddingTop: 13 }}>
          <b style={{ display: 'block', fontSize: 16, fontWeight: 800, color: TXT }}>{sel.q === 'p' ? 'De dónde salió tu proteína' : `De dónde salieron tus ${nom[sel.q]}`}</b>
          {F.map((x) => (
            <div key={x.nombre} data-fuente={x.nombre} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.15fr) minmax(0,1fr) 40px', alignItems: 'center', gap: 10, marginTop: 9, fontSize: 15, color: TXT }}>
              <span style={{ fontWeight: 600, lineHeight: 1.2, overflowWrap: 'anywhere' }}>{may(x.nombre)}</span>
              <span aria-hidden="true" style={{ height: 9, borderRadius: 9, background: '#F1EEE6', overflow: 'hidden' }}><i style={{ display: 'block', height: 9, borderRadius: 9, width: `${Math.max(4, (x[sel.q] / mayor) * 100)}%`, background: COLOR_FIGURA[sel.q], transition: 'width .5s cubic-bezier(.2,.8,.2,1)' }} /></span>
              <b style={{ textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 700 }}>{n1(x[sel.q], 0)} g</b>
            </div>
          ))}
          {(otros > 0 || doble) && <Nota data-fuentes-nota style={{ marginTop: 11 }}>{otros > 0 && <>El resto, de {otros === 1 ? 'otro alimento' : `otros ${otros} alimentos`}. </>}{doble && <><B>{may(doble.x.nombre)}</B> también te dio {n1(doble.v, 0)} g de {nom[doble.q]}.</>}</Nota>}
        </div>
      )}
      {(reg.length > 0 || conKcal) && <button type="button" data-ver-dias aria-expanded={abierto} onClick={() => setAbierto(!abierto)} style={{ display: 'flex', width: '100%', minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 10, marginBottom: abierto ? 0 : -6, border: 0, background: 'none', fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: VERDE_T, cursor: 'pointer' }}>{abierto ? 'Ocultar día por día' : 'Ver día por día'}</button>}
      {abierto && <DiaPorDia dias={dias} metas={metas} hoy={hoy} cuales={cuales} macro={k0 || sel.q} alMacro={setK} />}
    </Tarjeta>
  );
}
