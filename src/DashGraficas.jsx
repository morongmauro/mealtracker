// ─────────────────────────────────────────────────────────────────────────
// LAS DOS GRÁFICAS DEL DASH. Cada una contesta una pregunta y la respuesta es
// el título; el dibujo la prueba.
//   · Entrenamiento: «¿estoy más fuerte?» — el ejercicio que más ha subido.
//   · Alimentación: «¿cumplo mis calorías?» — la franja de la meta y sus días.
// ─────────────────────────────────────────────────────────────────────────
import React, { useEffect, useRef, useState } from 'react';
import { aFecha, sumarDias } from './entrenoDatos.js';
import { nombresEj } from './v2.js';

const TXT = '#1F1F1F', MUT = '#5F5F64', AMARILLO = '#F2C94C', VERDE = '#46965A', NARANJA = '#C4631C';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const coma = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const mil = (n) => Math.round(n).toLocaleString('es-CO');
const corta = (f) => { const d = aFecha(f); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`; };

function useAncho() {
  const ref = useRef(null), [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const m = () => setW(el.clientWidth); m();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(m); ro.observe(el); return () => ro.disconnect();
  }, []);
  return [ref, w];
}

// El ejercicio que mejor cuenta su avance: con 4 sesiones o más, el que más
// subió en proporción desde la primera. Sin ninguno, null (sale lo de siempre).
export function mejorAvance(pesos) {
  return (pesos || []).filter(e => e.puntos.length >= 4 && Number(e.inicio) > 0 && Number(e.actual) > Number(e.inicio))
    .map(e => ({ ...e, veces: e.actual / e.inicio })).sort((a, b) => b.veces - a.veces)[0] || null;
}
export function fraseAvance(e) {
  const n = nombresEj(e).grande;
  if (e.veces >= 1.95 && e.veces < 2.6) return `Levantas el doble en ${n}`;
  if (e.veces >= 2.6) return `Levantas ${coma(e.veces)} veces más en ${n}`;
  return `Subiste ${coma(e.actual - e.inicio)} kg en ${n}`;
}

// Una marca por semana (lo más pesado): el sube y baja de cada sesión es
// ruido y no deja ver el camino. La primera y la última siempre están.
function porSemana(puntos) {
  if (puntos.length < 9) return puntos;
  const sem = new Map(), n = puntos.length - 1;
  puntos.slice(1, n).forEach(p => { const d = aFecha(p.fecha), k = sumarDias(p.fecha, -((d.getDay() + 6) % 7)); if (!sem.has(k) || sem.get(k).kg < p.kg) sem.set(k, p); });
  return [puntos[0], ...sem.values(), puntos[n]];
}

const suave = (P) => P.map(([x, y], i) => {
  if (!i) return `M${x.toFixed(1)},${y.toFixed(1)}`;
  const [px, py] = P[i - 1], m = (px + x) / 2;
  return `C${m.toFixed(1)},${py.toFixed(1)} ${m.toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
}).join(' ');

export function GraficaAvance({ e, hoy }) {
  const [ref, w] = useAncho();
  const [sel, setSel] = useState(null);
  const alto = 92, pad = 10, pts = porSemana(e.puntos);
  const t0 = aFecha(pts[0].fecha).getTime(), t1 = aFecha(pts[pts.length - 1].fecha).getTime();
  const min = Math.min(...pts.map(p => p.kg)), max = Math.max(...pts.map(p => p.kg)), r = max - min || 1;
  const P = pts.map(p => [4 + ((aFecha(p.fecha).getTime() - t0) / (t1 - t0 || 1)) * (w - 14), pad + (1 - (p.kg - min) / r) * (alto - pad * 2)]);
  const ult = P[P.length - 1], fin = pts[pts.length - 1];
  const d = w ? suave(P) : '';
  const tocar = (ev) => {
    const x = ev.clientX - ev.currentTarget.getBoundingClientRect().left;
    let m = 0; P.forEach((q, i) => { if (Math.abs(q[0] - x) < Math.abs(P[m][0] - x)) m = i; });
    setSel(s => (s === m ? null : m));
  };
  const s = sel != null ? pts[sel] : null;
  return (
    <div ref={ref} data-grafica-avance={e.alias || e.nombre} style={{ marginTop: 10 }}>
      {w > 0 && <svg width={w} height={alto} onClick={tocar} role="img" aria-label={`${nombresEj(e).grande}: de ${coma(e.inicio)} kg a ${coma(e.actual)} kg`} style={{ display: 'block', overflow: 'visible', cursor: 'pointer' }}>
        <defs><linearGradient id="dg-av" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={AMARILLO} stopOpacity=".55" /><stop offset="1" stopColor={AMARILLO} stopOpacity="0" /></linearGradient></defs>
        <path d={`${d} L${ult[0]},${alto} L${P[0][0]},${alto} Z`} fill="url(#dg-av)" />
        <path className="dg-traza" pathLength="1" d={d} fill="none" stroke={TXT} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {s && <line x1={P[sel][0]} x2={P[sel][0]} y1={0} y2={alto} stroke="#D9D5CA" strokeWidth="1.5" />}
        <circle cx={P[0][0]} cy={P[0][1]} r="4" fill="#fff" stroke={TXT} strokeWidth="2" />
        <circle cx={(s ? P[sel] : ult)[0]} cy={(s ? P[sel] : ult)[1]} r="7" fill={TXT} stroke="#fff" strokeWidth="3" />
      </svg>}
      <style>{'.dg-traza{stroke-dasharray:1;animation:dgTraza .8s cubic-bezier(.3,.7,.2,1) both}@keyframes dgTraza{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@media (prefers-reduced-motion:reduce){.dg-traza{animation:none}}'}</style>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 6, fontSize: 14.5, color: MUT, fontVariantNumeric: 'tabular-nums' }}>
        {s ? <span data-avance-dia><b style={{ color: TXT }}>{coma(s.kg)} kg</b>{s.reps ? ` × ${s.reps}` : ''}, {corta(s.fecha)}</span>
          : <span>{coma(e.inicio)} kg en {MESES[aFecha(pts[0].fecha).getMonth()]}</span>}
        <b style={{ color: TXT, fontWeight: 750 }}>{coma(e.actual)} kg {fin.fecha === hoy ? 'hoy' : `el ${corta(fin.fecha)}`}</b>
      </div>
    </div>
  );
}

// Una medida del cuerpo en el tiempo (peso, % de grasa): la misma curva que el
// avance, con su color. De → a, y al tocarla, el dato de esa fecha.
export function GraficaMedida({ puntos, color, texto }) {
  const [ref, w] = useAncho();
  const [sel, setSel] = useState(null);
  const alto = 76, pad = 10, n = puntos.length;
  const t = puntos.map(p => aFecha(p.fecha).getTime());
  const v = puntos.map(p => p.v), min = Math.min(...v), r = Math.max(...v) - min || 1;
  const P = puntos.map((p, i) => [4 + ((t[i] - t[0]) / (t[n - 1] - t[0] || 1)) * (w - 14), pad + (1 - (p.v - min) / r) * (alto - pad * 2)]);
  const ult = P[n - 1], d = w ? suave(P) : '', id = `dg-${color.slice(1)}`;
  const tocar = (ev) => {
    const x = ev.clientX - ev.currentTarget.getBoundingClientRect().left;
    let m = 0; P.forEach((q, i) => { if (Math.abs(q[0] - x) < Math.abs(P[m][0] - x)) m = i; });
    setSel(s => (s === m ? null : m));
  };
  const s = sel != null ? puntos[sel] : null;
  return (
    <div ref={ref} style={{ marginTop: 8 }}>
      {w > 0 && <svg width={w} height={alto} onClick={tocar} role="img" aria-label={`De ${texto(puntos[0].v)} a ${texto(puntos[n - 1].v)}`} style={{ display: 'block', overflow: 'visible', cursor: 'pointer' }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".3" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
        <path d={`${d} L${ult[0]},${alto} L${P[0][0]},${alto} Z`} fill={`url(#${id})`} />
        <path className="dg-traza" pathLength="1" d={d} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {s && <line x1={P[sel][0]} x2={P[sel][0]} y1={0} y2={alto} stroke="#D9D5CA" strokeWidth="1.5" />}
        <circle cx={P[0][0]} cy={P[0][1]} r="4" fill="#fff" stroke={color} strokeWidth="2" />
        <circle cx={(s ? P[sel] : ult)[0]} cy={(s ? P[sel] : ult)[1]} r="7" fill={color} stroke="#fff" strokeWidth="3" />
      </svg>}
      <style>{'.dg-traza{stroke-dasharray:1;animation:dgTraza .8s cubic-bezier(.3,.7,.2,1) both}@keyframes dgTraza{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@media (prefers-reduced-motion:reduce){.dg-traza{animation:none}}'}</style>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginTop: 6, fontSize: 14.5, color: MUT, fontVariantNumeric: 'tabular-nums' }}>
        <span>{s ? <><b data-medida-dia style={{ color: TXT }}>{texto(s.v)}</b>, {corta(s.fecha)}</> : <>{texto(puntos[0].v)}, {corta(puntos[0].fecha)}</>}</span>
        <b style={{ color: TXT, fontWeight: 750 }}>{texto(puntos[n - 1].v)}, {corta(puntos[n - 1].fecha)}</b>
      </div>
    </div>
  );
}

// Los últimos 7 días contra la franja de su meta (±10 %).
export function diasDeMeta(history, metaK, hoy) {
  return Array.from({ length: 7 }, (_, i) => {
    const f = sumarDias(hoy, i - 7), t = history && history[f], k = t && Number(t.kcal) > 0 ? Number(t.kcal) : null;
    return { fecha: f, kcal: k, estado: k == null ? 'sin' : k < metaK * 0.9 ? 'bajo' : k > metaK * 1.1 ? 'alto' : 'ok' };
  });
}
export function fraseMeta(dias) {
  const con = dias.filter(d => d.kcal != null), ok = con.filter(d => d.estado === 'ok').length;
  if (!con.length) return null;
  if (ok) return `${ok} de ${con.length} ${con.length === 1 ? 'día' : 'días'} cerca de tu meta`;
  const bajo = con.filter(d => d.estado === 'bajo').length;
  return bajo >= con.length / 2 ? 'Estás comiendo por debajo de tu meta' : 'Te estás pasando de tu meta';
}
export function GraficaMeta({ dias, metaK }) {
  const [ref, w] = useAncho();
  const [sel, setSel] = useState(null);
  const alto = 112, base = 0;
  const max = Math.max(metaK * 1.3, ...dias.map(d => d.kcal || 0)) * 1.04, min = Math.min(metaK * 0.6, ...dias.filter(d => d.kcal).map(d => d.kcal)) * 0.94;
  const y = (v) => base + (1 - (v - min) / (max - min)) * alto;
  const paso = w / 7, y1 = y(metaK * 1.1), y2 = y(metaK * 0.9);
  const elegido = sel != null ? dias[sel] : null;
  const dif = (d) => { const x = Math.round((d.kcal - metaK) / 10) * 10; return `${x > 0 ? '+' : '−'}${mil(Math.abs(x))}`; };
  return (
    <div ref={ref} data-grafica-meta style={{ marginTop: 12 }}>
      {w > 0 && <svg width={w} height={alto + 26} role="img" aria-label={dias.map(d => `${corta(d.fecha)}: ${d.kcal ? `${mil(d.kcal)} kcal` : 'sin registro'}`).join(', ')} style={{ display: 'block', overflow: 'visible' }}>
        <rect x="0" y={y1} width={w} height={y2 - y1} rx="12" fill={VERDE} opacity=".16" />
        {dias.map((d, i) => {
          const x = paso * i + paso / 2, act = sel === i;
          return (
            <g key={d.fecha} data-dia-meta={d.estado} onClick={() => setSel(s => (s === i ? null : i))} style={{ cursor: 'pointer' }}>
              <rect x={paso * i} y="0" width={paso} height={alto + 26} fill="transparent" />
              {d.kcal == null ? <circle cx={x} cy={(y1 + y2) / 2} r="3" fill="#BDB8AC" />
                : <circle className="dg-pto" style={{ animationDelay: `${i * 45}ms` }} cx={x} cy={y(d.kcal)} r={act ? 10 : 8} fill={d.estado === 'ok' ? VERDE : '#fff'} stroke={d.estado === 'ok' ? '#fff' : NARANJA} strokeWidth={d.estado === 'ok' ? 2 : 3} />}
              {d.kcal != null && d.estado !== 'ok' && <text x={x} y={d.estado === 'alto' ? y(d.kcal) - 14 : y(d.kcal) + 25} textAnchor="middle" fontSize="13" fontWeight="700" fill={NARANJA}>{dif(d)}</text>}
              <text x={x} y={alto + 22} textAnchor="middle" fontSize="13.5" fontWeight={act ? 800 : 600} fill={act ? TXT : MUT}>{'DLMXJVS'[aFecha(d.fecha).getDay()]}</text>
            </g>
          );
        })}
      </svg>}
      <style>{'.dg-pto{animation:dgPto .3s ease-out both}@keyframes dgPto{from{opacity:0}to{opacity:1}}@media (prefers-reduced-motion:reduce){.dg-pto{animation:none}}'}</style>
      <div style={{ marginTop: 8, fontSize: 14.5, color: MUT }}>{elegido
        ? <span data-meta-dia><b style={{ color: TXT }}>{elegido.kcal ? `${mil(elegido.kcal)} kcal` : 'Sin registro'}</b>, {corta(elegido.fecha)}</span>
        : <>La franja verde es tu meta: <b style={{ color: TXT, fontWeight: 700 }}>{mil(metaK)} kcal</b></>}</div>
    </div>
  );
}
