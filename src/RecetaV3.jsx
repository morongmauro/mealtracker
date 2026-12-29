// ── Una receta por dentro ──────────────────────────────────────────────
// La foto a todo el ancho con el nombre encima (como la portada de la
// rutina), la porción con las tres figuras del Dash, y «Cocinar paso a
// paso»: un paso a la vez en grande, con las cantidades de ese paso y la
// pantalla que no se apaga.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Check, ChevronLeft, RotateCcw } from 'lucide-react';
import { Star } from '@phosphor-icons/react';
import { ArcoApple, rielDe } from './GraficasV2.jsx';
import { TEXT, TEXT_MUTED, FONT_UI, C_KCAL, C_PROTEIN, C_CARBS, C_FAT } from './theme.js';

const VERDE_T = '#2F7A43', CREMA = '#F4F1EB', LINEA = '1px solid rgba(31,31,31,.08)';
const SOMBRA = '0 1px 2px rgba(40,40,30,0.04), 0 8px 22px rgba(60,60,40,0.07)';
const tarjeta = { background: '#fff', borderRadius: 24, boxShadow: SOMBRA, padding: '20px 18px 18px' };
const titulo = { margin: 0, fontSize: 19, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em' };
const r0 = (n) => Math.round(Number(n) || 0);
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const cantidad = (i) => `${String(i.q).replace('.', ',')} ${i.u}`;

// Qué ingredientes toca cada paso: alguna palabra del ingrediente aparece en
// el texto. Cada uno sale una sola vez, en el primer paso que lo nombra; los
// que ningún paso nombra salen en el primero, para tenerlos a mano.
const VACIAS = new Set(['para', 'con', 'sin', 'tipo', 'light', 'polvo', 'agua', 'fresco', 'fresca', 'natural', 'cocido', 'cocida', 'rallado', 'picado', 'grande', 'pequeno', 'bajo', 'baja', 'grasa', 'crudo', 'cruda', 'integral', 'filete', 'mezcla', 'azucar', 'harina', 'aceite', 'leche', 'pechuga', 'lomo', 'clara', 'claras']);
const raiz = (w) => w.replace(/(es|s)$/, '').replace(/[aeo]$/, '');
export function ingredientesPorPaso(steps, main) {
  const palabras = (t) => norm(t).split(/[^a-z0-9ñ]+/).filter(x => x.length > 2);
  const T = steps.map(t => new Set(palabras(t).map(raiz)));
  const donde = main.map(i => {
    const w = palabras(norm(i.n).replace(/\(.*?\)/g, '')), propias = w.filter(x => !VACIAS.has(x) && (x.length > 3 || x === 'pan' || x === 'ajo'));
    const en = (l) => T.findIndex(t => l.some(x => t.has(raiz(x))));
    const a = en(propias.length ? propias : w); return a >= 0 ? a : Math.max(0, en(w.filter(x => x.length > 4)));
  });
  return steps.map((_, k) => main.filter((_i, x) => donde[x] === k));
}

const redondo = { width: 44, height: 44, borderRadius: 999, border: 0, display: 'grid', placeItems: 'center', cursor: 'pointer', fontFamily: 'inherit', padding: 0 };
const cristal = { ...redondo, background: 'rgba(255,255,255,.9)', color: TEXT, boxShadow: '0 4px 14px rgba(31,31,31,.18)' };

export function PortadaReceta({ open, datos, favorita, alternarFav, onVolver }) {
  return (
    <div data-receta-portada style={{ position: 'relative', margin: '0 -16px', background: '#D8CDBB', borderRadius: '0 0 28px 28px', overflow: 'hidden', aspectRatio: '1 / .92' }}>
      <img data-receta-foto src={`/recetas/plato/${open.id}.jpg`} alt="" decoding="async" onError={(e) => { e.currentTarget.style.display = 'none'; }}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(20,17,12,.16) 0%, rgba(20,17,12,0) 24%, rgba(20,17,12,0) 48%, rgba(20,17,12,.52) 74%, rgba(20,17,12,.84) 100%)' }} />
      <button type="button" onClick={onVolver} aria-label="Volver al recetario" className="active:scale-90 transition" style={{ ...cristal, position: 'absolute', right: 16, top: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}><ChevronLeft size={22} /></button>
      <div style={{ position: 'absolute', left: 18, right: 16, bottom: 18, display: 'flex', alignItems: 'flex-end', gap: 14, color: '#fff' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: 31, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05, textWrap: 'balance' }}>{open.name}</h1>
          <div style={{ fontSize: 15.5, fontWeight: 600, marginTop: 7, opacity: .94 }}>{datos}</div>
        </div>
        {alternarFav && <button type="button" data-receta-favorita={favorita ? 'si' : 'no'} aria-pressed={favorita} aria-label={favorita ? 'En tus favoritas' : 'Guardar como favorita'} onClick={alternarFav} className="active:scale-90 transition" style={{ ...cristal, flex: 'none' }}><Star size={22} weight={favorita ? 'fill' : 'regular'} color={favorita ? '#E0A91E' : TEXT} /></button>}
      </div>
    </div>
  );
}

export function DetalleRecetaV3({ open, detail, g, comida, manualK, kSuggested, fitRemaining, hasEatenToday, remaining, menos, mas, sugerida, adaptar, favorita, alternarFav, onVolver, alCocinar }) {
  const t = detail.totals, pct = (v, m) => (m ? Math.round((v / m) * 100) : 0);
  const cambio = manualK == null ? 100 : Math.round((manualK / (kSuggested || 1)) * 100);
  const paso = { ...redondo, background: CREMA, color: TEXT, fontSize: 24, fontWeight: 600, lineHeight: 1 };
  return (
    <div data-receta-v2 data-receta-v3 style={{ display: 'grid', gap: 14 }}>
      <PortadaReceta open={open} favorita={favorita} alternarFav={alternarFav} onVolver={onVolver} datos={[open.time, open.dif, open.costo].filter(Boolean).join(', ')} />

      <div style={tarjeta} data-receta-porcion>
        <h2 style={{ ...titulo, textAlign: 'center' }}>Tu porción</h2>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
          <button type="button" onClick={menos} aria-label="Menos porción" className="active:scale-90 transition" style={paso}>−</button>
          <div style={{ textAlign: 'center' }}>
            <span className="num" style={{ fontSize: 46, fontWeight: 800, letterSpacing: '-0.045em', lineHeight: 1, color: TEXT }}>{r0(t.kcal)}</span><span style={{ fontSize: 17, fontWeight: 600, color: TEXT_MUTED }}> kcal</span>
          </div>
          <button type="button" onClick={mas} aria-label="Más porción" className="active:scale-90 transition" style={paso}>+</button>
        </div>
        {manualK == null
          ? <p style={{ margin: '8px 0 0', fontSize: 15, color: TEXT_MUTED, textAlign: 'center' }}>{fitRemaining ? 'Justo para lo que te queda hoy' : `Calculada para tu ${comida}`}</p>
          : <button type="button" onClick={sugerida} style={{ margin: '2px auto 0', minHeight: 40, border: 0, background: 'none', display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'inherit', fontSize: 15, fontWeight: 650, color: VERDE_T, cursor: 'pointer' }}><RotateCcw size={15} /> Volver a la calculada para ti</button>}
        {/* Los mismos aros de «Hoy»: aquí es una porción contra la meta del
            día. Las figuras quedan para los promedios de las gráficas. */}
        <div data-receta-macros style={{ marginTop: 16, paddingTop: 14, borderTop: LINEA }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: TEXT_MUTED, textAlign: 'center' }}>Lo que llena de tu día</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', marginTop: 11 }}>
            {[['kcal', 'Calorías', C_KCAL], ['p', 'Proteína', C_PROTEIN], ['c', 'Carbos', C_CARBS], ['g', 'Grasas', C_FAT]].map(([k, n, c]) => (
              <div key={k} data-aro={k} style={{ display: 'grid', justifyItems: 'center', textAlign: 'center' }}>
                <div style={{ position: 'relative', width: 60, height: 60 }}>
                  <svg width="60" height="60" aria-hidden="true" style={{ display: 'block', overflow: 'visible' }}><circle cx="30" cy="30" r="27" fill="none" stroke={rielDe(c)} strokeWidth="6" /><ArcoApple m={30} r={27} grosor={6} frac={Math.min(1, g[k] ? t[k] / g[k] : 0)} color={c} transicion="stroke-dashoffset 0.5s cubic-bezier(0.2, 0, 0, 1)" /></svg>
                  <b className="num" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 17, fontWeight: 800, letterSpacing: '-0.03em', color: TEXT }}>{k === 'kcal' ? `${pct(t.kcal, g.kcal)}%` : r0(t[k])}</b>
                </div>
                <b style={{ fontSize: 15, fontWeight: 700, color: TEXT, marginTop: 6 }}>{n}</b>
                {g[k] > 0 && <span className="num" style={{ fontSize: 14, color: TEXT_MUTED, whiteSpace: 'nowrap' }}>de {String(Math.round(g[k])).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}{k === 'kcal' ? '' : ' g'}</span>}
              </div>
            ))}
          </div>
        </div>
        {hasEatenToday && (
          <button type="button" onClick={adaptar} aria-pressed={fitRemaining} className="active:scale-[0.98] transition" style={{ marginTop: 16, width: '100%', minHeight: 46, padding: '10px 14px', lineHeight: 1.25, borderRadius: 999, border: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer', background: fitRemaining ? '#E4F1E7' : CREMA, color: fitRemaining ? VERDE_T : TEXT, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
            {fitRemaining ? <><Check size={17} /> Adaptada a lo que te queda</> : <span>Adaptar a lo que me queda: <span style={{ whiteSpace: 'nowrap' }}>{r0(remaining.kcal)} kcal</span></span>}
          </button>
        )}
      </div>

      <div style={tarjeta} data-receta-ingredientes>
        <h2 style={titulo}>Ingredientes</h2>
        <div style={{ marginTop: 6 }}>
          {detail.main.map((i, k) => (
            <div key={k} style={{ display: 'grid', gridTemplateColumns: '92px 1fr', gap: 12, alignItems: 'baseline', padding: '11px 0', borderTop: k ? LINEA : 0, fontSize: 16, color: TEXT }}>
              <b className="num" style={{ fontWeight: 800 }}>{cantidad(i)}</b><span>{i.n}</span>
            </div>
          ))}
        </div>
        {open.season.length > 0 && <p style={{ margin: '6px 0 0', paddingTop: 13, borderTop: LINEA, fontSize: 15, lineHeight: 1.45, color: TEXT_MUTED }}><b style={{ color: TEXT }}>Para darle sabor: </b>{open.season.join(', ')}</p>}
        {open.allergens.length > 0 && <p style={{ margin: '12px 0 0', display: 'flex', alignItems: 'center', gap: 7, fontSize: 15, color: TEXT }}><AlertTriangle size={16} style={{ color: '#A8460B', flex: 'none' }} /> Contiene {open.allergens.join(', ').toLowerCase()}</p>}
      </div>

      <div style={tarjeta} data-receta-pasos>
        <h2 style={titulo}>Preparación</h2>
        {open.steps.length > 1 && (
          <button type="button" data-cocinar onClick={alCocinar} className="active:scale-[0.98] transition" style={{ marginTop: 13, width: '100%', minHeight: 50, borderRadius: 999, border: 0, background: '#E4F1E7', color: '#24613A', fontFamily: 'inherit', fontSize: 16, fontWeight: 750, cursor: 'pointer' }}>Cocinar paso a paso</button>
        )}
        <ol style={{ listStyle: 'none', margin: '8px 0 0', padding: 0 }}>
          {open.steps.map((s, k) => (
            <li key={k} style={{ display: 'grid', gridTemplateColumns: '26px 1fr', gap: 10, padding: '12px 0', borderTop: k ? LINEA : 0 }}>
              <span className="num" style={{ fontSize: 21, fontWeight: 800, letterSpacing: '-0.03em', color: VERDE_T, lineHeight: 1.15 }}>{k + 1}</span>
              <span style={{ fontSize: 16, lineHeight: 1.5, color: TEXT }}>{s}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

// Un paso a la vez, para leer con las manos ocupadas.
export function CocinarReceta({ open, detail, registrado, onRegistrar, onCerrar }) {
  const [n, setN] = useState(0), total = open.steps.length, ult = n === total - 1;
  const porPaso = ingredientesPorPaso(open.steps, detail.main)[n], cerrar = useRef(onCerrar); cerrar.current = onCerrar;
  useEffect(() => {
    let luz = null, fuera = false;
    const pedir = () => { try { navigator.wakeLock?.request('screen').then(l => { if (fuera) l.release(); else luz = l; }).catch(() => {}); } catch (e) { /* el teléfono no lo permite */ } };
    const ver = () => { if (document.visibilityState === 'visible') pedir(); };
    const tecla = (e) => { if (e.key === 'Escape') cerrar.current(); };
    pedir(); document.addEventListener('visibilitychange', ver); document.addEventListener('keydown', tecla);
    return () => { fuera = true; document.removeEventListener('visibilitychange', ver); document.removeEventListener('keydown', tecla); try { luz?.release(); } catch (e) { /* ya estaba suelta */ } };
  }, []);
  return createPortal(
    <div data-cocinando role="dialog" aria-modal="true" aria-label={`Preparar ${open.name}`} style={{ position: 'fixed', inset: 0, zIndex: 90, background: '#F7F6F2', fontFamily: FONT_UI, color: TEXT, display: 'flex', flexDirection: 'column', padding: 'calc(env(safe-area-inset-top, 0px) + 12px) 20px calc(env(safe-area-inset-bottom, 0px) + 22px)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button type="button" onClick={onCerrar} aria-label="Volver a la receta" style={{ ...cristal, background: '#fff', boxShadow: SOMBRA }}><ChevronLeft size={22} /></button>
        <b style={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{open.name}</b>
        <img src={`/recetas/plato/${open.id}.jpg`} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} style={{ width: 44, height: 44, borderRadius: 14, objectFit: 'cover' }} />
      </div>
      <div aria-hidden="true" style={{ display: 'flex', gap: 5, marginTop: 18 }}>{open.steps.map((_, k) => <i key={k} style={{ flex: 1, height: 5, borderRadius: 9, background: k <= n ? '#46965A' : '#E1DDD2', transition: 'background .3s' }} />)}</div>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        <div key={n} aria-live="polite" style={{ margin: 'auto 0', padding: '22px 0' }}>
          <div style={{ fontSize: 17, fontWeight: 700, color: VERDE_T }}>Paso {n + 1} de {total}</div>
          <p style={{ margin: '10px 0 0', fontSize: open.steps[n].length > 170 ? 23 : 28, fontWeight: 700, lineHeight: 1.28, letterSpacing: '-0.02em' }}>{open.steps[n]}</p>
          {porPaso.length > 0 && (
            <div data-paso-ingredientes style={{ marginTop: 24, borderTop: LINEA }}>
              {porPaso.map((i, k) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 14, padding: '12px 0', borderBottom: LINEA, fontSize: 17 }}><span>{i.n}</span><b className="num" style={{ fontWeight: 800, whiteSpace: 'nowrap' }}>{cantidad(i)}</b></div>)}
            </div>
          )}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        {n > 0 && <button type="button" onClick={() => setN(n - 1)} style={{ minHeight: 58, padding: '0 22px', borderRadius: 999, border: 0, background: '#fff', boxShadow: SOMBRA, fontFamily: 'inherit', fontSize: 16, fontWeight: 700, color: TEXT, cursor: 'pointer' }}>Anterior</button>}
        <button type="button" data-paso-siguiente onClick={() => (ult ? onRegistrar() : setN(n + 1))} disabled={ult && registrado} className="active:scale-[0.98] transition" style={{ flex: 1, minHeight: 58, padding: '0 10px', borderRadius: 999, border: 0, background: '#1F1F1F', color: '#fff', fontFamily: 'inherit', fontSize: 17, fontWeight: 750, cursor: 'pointer' }}>{ult ? (registrado ? 'Registrada en tu día' : 'Registrar en mi día') : 'Siguiente paso'}</button>
      </div>
    </div>, document.body);
}
