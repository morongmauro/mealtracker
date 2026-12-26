// ─────────────────────────────────────────────────────────────────────────
// BUSCADOR + FILTROS · el mismo en todas las secciones
//
// Una píldora gris para buscar por palabra y, a su lado, el botón redondo de
// filtros (con el número de filtros activos). Los filtros se eligen en una
// hoja desde abajo, por grupos. Es lo mismo que usan Cápsulas, Videos y la
// Guía en el centro (emBotonFiltros / emHojaFiltros), aquí para la Galería
// y Recetas.
// ─────────────────────────────────────────────────────────────────────────
import React from 'react';
import { createPortal } from 'react-dom';
import { MagnifyingGlass, SlidersHorizontal, X } from '@phosphor-icons/react';

const TEXT = '#1F1F1F', MUTED = '#6E6E73';

// `acento`: el color de la sección (el número y el borde cuando hay filtros).
export function BarraBusca({ valor, alCambiar, placeholder = 'Buscar', nFiltros = 0, alFiltros = null, acento = '#EE8434', estilo = {}, ...resto }) {
  return (
    <div data-barra-busca style={{ display: 'flex', alignItems: 'center', gap: 10, ...estilo }} {...resto}>
      <label style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, height: 42, padding: '0 14px', borderRadius: 999, background: 'rgba(118,118,128,0.12)', color: MUTED }}>
        <MagnifyingGlass size={17} aria-hidden="true" />
        <input type="text" inputMode="search" enterKeyHint="search" value={valor} onChange={(e) => alCambiar(e.target.value)} placeholder={placeholder} aria-label={placeholder}
          style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', background: 'transparent', fontFamily: 'inherit', fontSize: 16, color: TEXT }} />
        {valor && (
          <button type="button" onClick={() => alCambiar('')} aria-label="Borrar búsqueda" style={{ border: 0, background: 'rgba(118,118,128,0.24)', color: TEXT, borderRadius: 99, width: 22, height: 22, display: 'grid', placeItems: 'center', cursor: 'pointer', padding: 0, flex: 'none' }}>
            <X size={12} weight="bold" />
          </button>
        )}
      </label>
      {alFiltros && (
        <button type="button" data-boton-filtros onClick={alFiltros} aria-label={nFiltros ? `Filtros (${nFiltros} activo${nFiltros === 1 ? '' : 's'})` : 'Filtros'} style={{
          position: 'relative', flex: 'none', width: 46, height: 46, borderRadius: '50%', border: `1.5px solid ${nFiltros ? acento : '#DDD6CA'}`, background: '#fff',
          color: TEXT, display: 'grid', placeItems: 'center', cursor: 'pointer', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)', fontFamily: 'inherit', padding: 0,
        }}>
          <SlidersHorizontal size={22} />
          {nFiltros > 0 && <i style={{ position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, padding: '0 4px', boxSizing: 'border-box', borderRadius: 99, background: acento, color: '#fff', fontStyle: 'normal', fontSize: 11, fontWeight: 800, display: 'grid', placeItems: 'center' }}>{nFiltros}</i>}
        </button>
      )}
    </div>
  );
}

// grupos: [{ titulo, valor, ops: [[valor, texto]], alElegir(valor) }]
export function HojaFiltros({ abierta, titulo = 'Filtros', grupos = [], alCerrar, alLimpiar = null, acento = '#EE8434' }) {
  if (!abierta) return null;
  const hay = grupos.some(g => g.valor !== g.ops[0]?.[0]);
  return createPortal(
    <div data-hoja-filtros onClick={(e) => { if (e.target === e.currentTarget) alCerrar(); }} style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(31,31,31,.38)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', fontFamily: 'inherit' }}>
      <div role="dialog" aria-label={titulo} style={{ width: '100%', maxWidth: 560, maxHeight: '80vh', overflow: 'auto', background: '#F3F1EB', borderRadius: '26px 26px 0 0', padding: '14px 20px calc(112px + env(safe-area-inset-bottom, 0px))', boxSizing: 'border-box' }}>
        <div style={{ width: 40, height: 5, borderRadius: 12, background: '#D6D1C7', margin: '0 auto 12px' }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 18, fontWeight: 800, color: TEXT }}>{titulo}</span>
          <button type="button" onClick={alCerrar} aria-label="Cerrar" style={{ border: 0, background: 'rgba(118,118,128,.16)', borderRadius: 99, width: 30, height: 30, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><X size={14} /></button>
        </div>
        {grupos.map(g => (
          <div key={g.titulo} data-grupo-filtro={g.titulo}>
            <div style={{ fontSize: 12.5, fontWeight: 800, letterSpacing: '.05em', textTransform: 'uppercase', color: MUTED, margin: '16px 0 8px' }}>{g.titulo}</div>
            <div style={{ display: 'grid', gap: 8 }}>
              {g.ops.map(([v, t]) => {
                const on = g.valor === v;
                return (
                  <button key={String(v)} type="button" aria-pressed={on} onClick={() => g.alElegir(v)} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left', border: `1.5px solid ${on ? acento : '#DDD6CA'}`, background: '#fff', borderRadius: 20, padding: '13px 14px', fontFamily: 'inherit', fontSize: 16, fontWeight: 650, color: TEXT, cursor: 'pointer' }}>
                    <i style={{ width: 20, height: 20, borderRadius: '50%', border: `2px solid ${on ? acento : '#C9C2B6'}`, background: on ? acento : 'transparent', boxShadow: on ? 'inset 0 0 0 4px #fff' : 'none', flex: 'none', boxSizing: 'border-box' }} />{t}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 }}>
          {hay && alLimpiar ? <button type="button" onClick={alLimpiar} style={{ border: 0, background: 'none', padding: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: TEXT, textDecoration: 'underline', cursor: 'pointer' }}>Quitar filtros</button> : <span />}
          <button type="button" onClick={alCerrar} style={{ border: 0, background: TEXT, color: '#fff', borderRadius: 999, padding: '12px 22px', fontFamily: 'inherit', fontSize: 15.5, fontWeight: 750, cursor: 'pointer' }}>Listo</button>
        </div>
      </div>
    </div>, document.body,
  );
}
