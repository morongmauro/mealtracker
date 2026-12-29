// ─────────────────────────────────────────────────────────────────────────
// UNA COMIDA, SIEMPRE IGUAL (dic 2026)
//
// La respuesta del chat, «Lo que llevas hoy» y el Día del calendario pintaban
// lo mismo de tres maneras: seis tamaños de número y los macros en letra de
// tres colores. Aquí queda una sola: la cifra manda en grafito, lo que la
// explica va en gris y el color del macro es solo su puntico (el mismo de los
// aros de arriba).
// ─────────────────────────────────────────────────────────────────────────
import React from 'react';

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

// Cómo va el día después de anotar.
export function VaElDia({ llevas, meta, nota = '', style }) {
  if (!(meta > 0)) return null;
  const pct = Math.min(100, Math.round((llevas / meta) * 100)), pasado = llevas > meta * 1.05;
  return (
    <div data-va-el-dia style={{ paddingTop: 13, borderTop: `1px solid ${LINEA}`, ...style }}>
      <div style={{ height: 6, borderRadius: 99, background: '#EBE8DF', overflow: 'hidden' }}><div style={{ height: '100%', width: `${pct}%`, borderRadius: 99, background: pasado ? '#E9A23B' : '#46965A' }} /></div>
      <div style={{ fontSize: 15, lineHeight: 1.35, color: MUT, marginTop: 8 }}>Llevas <b style={{ color: TXT, fontWeight: 800 }}>{entero(llevas)}</b> de {entero(meta)} kcal{nota ? `. ${nota}${/[.!]$/.test(nota) ? '' : '.'}` : ''}</div>
    </div>
  );
}
