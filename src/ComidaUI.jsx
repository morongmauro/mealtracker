// ─────────────────────────────────────────────────────────────────────────
// UNA COMIDA, SIEMPRE IGUAL (dic 2026)
//
// La respuesta del chat, «Lo que llevas hoy» y el Día del calendario pintaban
// lo mismo de tres maneras: seis tamaños de número y los macros en letra de
// tres colores. Aquí queda una sola: la cifra manda en grafito, lo que la
// explica va en gris y el color del macro es solo su puntico (el mismo de los
// aros de arriba).
// ─────────────────────────────────────────────────────────────────────────
import React, { useState } from 'react';

const TXT = '#1F1F1F', MUT = '#5F5F64', LINEA = '#EFECE4';
const COLOR = { p: '#EE8434', c: '#E0AE2E', g: '#6E9438' };
const NOMBRE = [['p', 'Proteína'], ['c', 'Carbos'], ['g', 'Grasas']];
export const entero = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// El total de la comida, en grande.
export function Total({ kcal, chico = false }) {
  return <span data-total-comida style={{ fontSize: chico ? 17 : 28, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.1, color: TXT, whiteSpace: 'nowrap' }}>{entero(kcal)}<span style={{ fontSize: chico ? 15 : 17, fontWeight: 600, letterSpacing: 0, color: MUT }}> kcal</span></span>;
}

// Proteína, carbos y grasas en tres columnas.
export function Macros({ de, style }) {
  return (
    <div data-macros-comida style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, ...style }}>
      {NOMBRE.map(([k, t]) => (
        <div key={k} style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 600, color: MUT, whiteSpace: 'nowrap' }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 99, background: COLOR[k], flex: 'none' }} />{t}</div>
          <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: '-0.015em', color: TXT, marginTop: 2 }}>{entero(de?.[k])} g</div>
        </div>
      ))}
    </div>
  );
}

// La versión corta, para listas largas («Lo que llevas hoy»): una línea por
// alimento y los macros en una sola fila.
export function Corta({ e }) {
  return (
    <div>
      {(e.items || []).map((it, i) => (
        <div key={i} data-alimento style={{ display: 'flex', alignItems: 'baseline', gap: 10, fontSize: 15, lineHeight: 1.3, color: TXT, padding: '4px 0' }}>
          <span style={{ flex: 1, minWidth: 0, fontWeight: 600, overflowWrap: 'anywhere' }}>{it.name}{it.amount ? <span style={{ fontWeight: 500, color: MUT }}>&ensp;{it.amount}</span> : null}</span>
          <span style={{ flex: 'none', fontWeight: 500, color: MUT }}>{entero(it.kcal)}</span>
        </div>
      ))}
      <div data-macros-comida style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 10px', justifyContent: 'space-between', padding: '7px 0 12px', fontSize: 14, fontWeight: 500, color: MUT }}>
        {NOMBRE.map(([k, t]) => <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}><i aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 99, background: COLOR[k] }} />{t} <b style={{ fontWeight: 700, color: TXT }}>{entero(e[k])} g</b></span>)}
      </div>
    </div>
  );
}

// Los alimentos: nombre y calorías arriba; cantidad y macros abajo, en gris.
export function Alimentos({ items, style, aviso = null }) {
  if (!items || !items.length) return null;
  return (
    <div style={style}>
      {items.map((it, i) => {
        const conMacros = it.p != null || it.c != null || it.g != null;
        return (
          <div key={i} data-alimento style={{ padding: '10px 0', borderTop: `1px solid ${LINEA}` }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, fontSize: 16, fontWeight: 700, lineHeight: 1.25, color: TXT }}>
              <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{it.name}{aviso ? aviso(it) : null}</span>
              <span style={{ flex: 'none' }}>{entero(it.kcal)}<span style={{ fontSize: 14, fontWeight: 600, color: MUT }}> kcal</span></span>
            </div>
            {(it.amount || conMacros) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0 12px', fontSize: 14, fontWeight: 500, lineHeight: 1.35, color: MUT, marginTop: 2 }}>
                <span>{it.amount || ''}</span>
                {conMacros && <span style={{ whiteSpace: 'nowrap' }}>P {entero(it.p)}&ensp;C {entero(it.c)}&ensp;G {entero(it.g)}</span>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// La respuesta del chat: un alimento por línea y sus macros al tocarlo (antes,
// «P 13 C 1 G 11» en cada uno: se veía lleno y costaba leerlo).
export function AlimentosChat({ items, aviso = null }) {
  const [abierto, setAbierto] = useState(-1);
  if (!items || !items.length) return null;
  return (
    <div>
      {items.map((it, i) => {
        const conMacros = it.p != null || it.c != null || it.g != null, abre = abierto === i;
        const fila = (
          <span style={{ display: 'flex', alignItems: 'baseline', gap: 10, lineHeight: 1.3 }}>
            <span style={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: 650, color: TXT, overflowWrap: 'anywhere' }}>{it.name}{it.amount ? <span style={{ fontSize: 15, fontWeight: 500, color: MUT }}>&ensp;{it.amount}</span> : null}{aviso ? aviso(it) : null}</span>
            <span style={{ flex: 'none', fontSize: 16, fontWeight: 700, color: TXT, whiteSpace: 'nowrap' }}>{entero(it.kcal)}<span style={{ fontSize: 15, fontWeight: 500, color: MUT }}> kcal</span></span>
          </span>);
        return (
          <div key={i} data-alimento style={{ borderTop: `1px solid ${LINEA}` }}>
            {conMacros
              ? <button type="button" onClick={() => setAbierto(abre ? -1 : i)} aria-expanded={abre} aria-label={`${it.name}: ver sus macros`} style={{ display: 'block', width: '100%', minHeight: 44, padding: '11px 0', border: 0, background: 'none', textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer' }}>{fila}</button>
              : <div style={{ padding: '11px 0' }}>{fila}</div>}
            {abre && (
              <div data-macros-alimento className="fade-up" role="group" aria-label={`Proteína ${entero(it.p)} g, carbos ${entero(it.c)} g, grasas ${entero(it.g)} g`} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, padding: '0 0 12px', marginTop: -4, fontSize: 15, fontWeight: 600, color: MUT }}>
                {NOMBRE.map(([k]) => <span key={k} aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><i style={{ width: 8, height: 8, borderRadius: 99, background: COLOR[k], flex: 'none' }} />{entero(it[k])} g</span>)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Lo que queda del día, que es lo que sirve para la próxima comida.
export function QuedaDelDia({ llevas, meta, proteina = 0, metaProteina = 0, nota = '' }) {
  if (!(meta > 0)) return null;
  const pct = Math.min(100, Math.round((llevas / meta) * 100)), queda = Math.round(meta - llevas), pasado = llevas > meta * 1.05;
  const fp = metaProteina > 0 ? Math.round(metaProteina - proteina) : null;
  const n = nota ? `${nota}${/[.!]$/.test(nota) ? '' : '.'}` : '';
  return (
    <div data-va-el-dia style={{ paddingTop: 13, borderTop: `1px solid ${LINEA}` }}>
      <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.25, color: TXT }}>{queda > 0 ? `Hoy te quedan ${entero(queda)} kcal` : queda === 0 ? 'Llegaste a tus calorías de hoy' : `Hoy vas ${entero(-queda)} kcal por encima`}</div>
      <div style={{ fontSize: 15, lineHeight: 1.35, color: MUT, marginTop: 2 }}>{fp == null ? n : fp > 0 ? `${queda > 0 ? 'y' : 'Te faltan'} ${entero(fp)} g de proteína. ${n}` : `Tu proteína ya está. ${n}`}</div>
      <div style={{ height: 8, borderRadius: 99, background: '#EBE8DF', overflow: 'hidden', marginTop: 10 }}><div style={{ height: '100%', width: `${pct}%`, borderRadius: 99, background: pasado ? '#E9A23B' : '#46965A' }} /></div>
    </div>
  );
}
