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
import { CabezaMarcaCompacta, CREMA_HOJA, GrupoHoja, pastillaHoja, botonHoja } from './entrenoUI.jsx';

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
// `cuantos`: lo que queda con lo elegido → «Ver 16 ejercicios».
export function HojaFiltros({ abierta, titulo = 'Filtros', grupos = [], alCerrar, alLimpiar = null, listo = 'Listo', tono = 'entreno', ...resto }) {
  if (!abierta) return null;
  const hay = grupos.some(g => g.ops && g.valor !== g.ops[0]?.[0]);
  return createPortal(
    <div data-hoja-filtros {...resto} onClick={(e) => { if (e.target === e.currentTarget) alCerrar(); }} style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(31,31,31,.38)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', fontFamily: 'inherit' }}>
      <div role="dialog" aria-modal="true" aria-label={titulo} style={{ width: '100%', maxWidth: 560, maxHeight: '86vh', overflow: 'hidden', background: CREMA_HOJA, borderRadius: '32px 32px 0 0', display: 'flex', flexDirection: 'column' }}>
        <CabezaMarcaCompacta nombre={titulo} alCerrar={alCerrar} tono={tono} margen="9px 20px 2px" />
        <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: '0 20px 8px' }}>
          {grupos.map(g => (
            <GrupoHoja key={g.titulo} titulo={g.titulo}>
              {g.ops.map(([v, t]) => <button key={String(v)} type="button" aria-pressed={g.alElegir ? g.valor === v : undefined} onClick={() => g.alElegir ? g.alElegir(v) : g.alIr(v)} style={pastillaHoja(!!g.alElegir && g.valor === v)}>{t}</button>)}
            </GrupoHoja>
          ))}
        </div>
        <div style={{ flex: 'none', padding: '14px 20px calc(24px + env(safe-area-inset-bottom, 0px))' }}>
          <button type="button" data-filtros-listo onClick={alCerrar} style={botonHoja}>{listo}</button>
          {hay && alLimpiar && <button type="button" onClick={alLimpiar} style={{ display: 'block', margin: '6px auto -8px', minHeight: 44, border: 0, background: 'none', padding: '0 14px', fontFamily: 'inherit', fontSize: 15.5, fontWeight: 700, color: '#2F6CC4', cursor: 'pointer' }}>Quitar filtros</button>}
        </div>
      </div>
    </div>, document.body,
  );
}
