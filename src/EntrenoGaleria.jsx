// ─────────────────────────────────────────────────────────────────────────
// GALERÍA DE EJERCICIOS
//
// Todos los ejercicios de su plan, en rejilla, con la miniatura del video.
// Es la pregunta de la tarde anterior —«¿cómo era el búlgaro?»— y hasta ahora
// había que entrar en la rutina para responderla.
//
// Se filtra por rutina y se toca para abrir la ficha de siempre (video, cómo
// se hace, qué trabaja). Sale de las mismas rutinas que ya ve el cliente: no
// hay una puerta nueva al catálogo del coach.
// ─────────────────────────────────────────────────────────────────────────
import { v2Activa } from './v2.js';
import { Barbell as BarbellVacio } from '@phosphor-icons/react';
import { lote25, DESVANECIDO_BORDE } from './vistaApp.js';
import React, { useEffect, useMemo, useState } from 'react';
import { api, miniatura, useAlVolverRed, guardado } from './entrenoDatos.js';
import { MUSCULO_POR_SLUG } from './musculos.js';
import { FAMILIAS, familiaDe, etiquetaDe } from './familias.js';
import EntrenoFicha from './EntrenoFicha.jsx';
import { nombresEj } from './v2.js';
import { MagnifyingGlass } from '@phosphor-icons/react';
import { BarraBusca, HojaFiltros } from './BuscaFiltro.jsx';
import { Titulo, Cargando, Fallo, Vacio,
         SURFACE, SURFACE_2, BORDER, TEXT, TEXT_MUTED, TEXT_LIGHT, SHADOW_CARD } from './entrenoUI.jsx';

// Un ejercicio aparece una vez aunque esté en tres rutinas; se recuerdan
// todas para el filtro.
export function armarGaleria(rutinas) {
  const porId = new Map();
  rutinas.forEach(r => {
    (r.ejercicios || []).forEach(item => {
      const e = item.ejercicio;
      if (!e || !e.id) return;
      const ya = porId.get(e.id);
      if (ya) { if (!ya.rutinas.includes(r.id)) ya.rutinas.push(r.id); return; }
      porId.set(e.id, { item, rutinas: [r.id] });
    });
  });
  return [...porId.values()];
}

// El tipo de cada ejercicio, con su tono (visual nueva): 5 familias —
// Fuerza (con core), Potencia, Agilidad y velocidad, Resistencia, y
// Movilidad y estiramientos. La fuerza va toda en el mismo color y
// dice además si es empuje o jalón, de tren superior o inferior. Sale del
// tipo, el patrón y el segmento que el coach le puso en la galería.
// El velo de abajo de cada tarjeta (visual nueva): el tono oscuro del tipo,
// para que el texto blanco se lea sobre cualquier cuadro del video. El punto
// de la etiqueta va en el tono vivo.
const VELO = { agilidad: '150,90,18', movilidad: '19,116,121', resistencia: '169,46,102', potencia: '170,50,44', fuerza: '52,57,64' };
const PUNTO = { agilidad: '#E09A3A', movilidad: '#2CA5AA', resistencia: '#D9599A', potencia: '#DA5E55', fuerza: '#9AA1AA' };
// Los estantes, en este orden: lo que prepara, lo principal y lo de cierre.
const ORDEN_FAMILIAS = ['movilidad', 'fuerza', 'potencia', 'agilidad', 'resistencia'];
export { familiaDe, etiquetaDe, FAMILIAS };
// En la fuerza: empuje o jalón, de tren superior o inferior (sentadillas y
// zancadas empujan con la pierna; bisagras y puentes jalan con la cadera).
export function tipoFuerza(e) {
  const patron = e?.patron, inferior = e?.segmento === 'tren_inferior';
  if (patron === 'push') return inferior ? 'Empuje · tren inferior' : 'Empuje · tren superior';
  if (patron === 'pull') return inferior ? 'Jalón · tren inferior' : 'Jalón · tren superior';
  if (patron === 'rodilla') return 'Empuje · tren inferior';
  if (patron === 'cadera') return 'Jalón · tren inferior';
  if (patron === 'core' || e?.tipo === 'core') return 'Core';
  return null;
}

// ── Tarjeta de la visual nueva ─────────────────────────────────────────────
// El cuadro del video ocupa toda la tarjeta; abajo, un velo del color del
// tipo con el nombre en blanco; arriba, la etiqueta de vidrio con su punto.
function TarjetaV2({ item, alto, alTocar }) {
  const e = item.ejercicio;
  const img = miniatura(e);
  const f = familiaDe(e), fam = FAMILIAS[f];
  const sub = f === 'fuerza' ? tipoFuerza(e) : null;
  const musculos = (e.musculos_primarios || []).map(s => MUSCULO_POR_SLUG[s]?.corto).filter(Boolean);
  const n = nombresEj(e);
  return (
    <button data-familia={f} data-fuerza={sub || undefined} onClick={alTocar} style={{
      position: 'relative', display: 'block', width: '100%', height: alto, padding: 0, border: 'none', borderRadius: 20,
      overflow: 'hidden', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
      background: `linear-gradient(160deg, ${fam.fondo[0]}, ${fam.fondo[1]})`,
      boxShadow: '0 2px 6px rgba(31,31,31,0.10), 0 12px 30px rgba(31,31,31,0.18)',
    }}>
      {img && <img src={img} alt="" loading="lazy" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
      <span aria-hidden="true" data-familia-velo style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        // Lote 28 (solo Mauro): el velo del color mucho más suave; el nombre
        // se sigue leyendo por su sombra de texto.
        background: lote25()
          ? `linear-gradient(180deg, rgba(${VELO[f]},0) 50%, rgba(${VELO[f]},0.16) 74%, rgba(${VELO[f]},0.42) 100%)`
          : `linear-gradient(180deg, rgba(${VELO[f]},0) 40%, rgba(${VELO[f]},0.42) 68%, rgba(${VELO[f]},0.82) 100%)`,
      }} />
      {lote25() ? (
        // Lote 28 (solo Mauro): etiqueta sólida del color del tipo, sin el punto.
        <span data-familia-etiqueta data-solida style={{
          position: 'absolute', left: 10, top: 10, display: 'inline-flex', alignItems: 'center',
          padding: '5px 10px', borderRadius: 99, background: fam.color, boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)',
          fontSize: 12, fontWeight: 750, color: '#FFFFFF', letterSpacing: '0.01em', }}>{etiquetaDe(e)}</span>
      ) : (
      <span data-familia-etiqueta style={{
        position: 'absolute', left: 10, top: 10, display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '5px 10px 5px 8px', borderRadius: 99,
        background: 'linear-gradient(160deg, rgba(255,255,255,0.46) 0%, rgba(255,255,255,0.26) 100%)',
        backdropFilter: 'blur(18px) saturate(1.8)', WebkitBackdropFilter: 'blur(18px) saturate(1.8)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.7), inset 0 0 0 0.8px rgba(255,255,255,0.35), 0 1px 2px rgba(0,0,0,0.10)',
        fontSize: 12, fontWeight: 700, color: '#FFFFFF', letterSpacing: '0.01em', textShadow: '0 1px 1px rgba(0,0,0,0.18)',
      }}>
        <i style={{ width: 7, height: 7, borderRadius: 12, background: PUNTO[f], boxShadow: '0 0 0 2px rgba(255,255,255,0.35)' }} />{etiquetaDe(e)}
      </span>
      )}
      <span style={{ position: 'absolute', left: 12, right: 12, bottom: 12, color: '#FFFFFF', display: 'block', textShadow: lote25() ? '0 1px 3px rgba(0,0,0,0.35)' : undefined }}>
        {sub && <span style={{ display: 'block', fontSize: 12, fontWeight: 700, letterSpacing: '0.04em', opacity: 0.78, marginBottom: 3 }}>{sub}</span>}
        <span style={{ display: 'block', fontSize: 15.5, fontWeight: 750, lineHeight: 1.18, letterSpacing: '-0.01em' }}>{n.grande}</span>
        {n.chico && <span style={{ display: 'block', fontSize: 12, opacity: 0.82, marginTop: 2, lineHeight: 1.25 }}>{n.chico}</span>}
        {musculos.length > 0 && <span style={{ display: 'block', fontSize: 12, fontWeight: 600, opacity: 0.7, marginTop: 5 }}>{musculos.slice(0, 2).join(' · ')}</span>}
      </span>
    </button>
  );
}

// Un estante por tipo: la fuerza (lo principal) en rejilla de dos; el resto
// en fila que se desliza, o a lo ancho si es uno solo.
function EstantesV2({ visibles, alAbrir }) {
  const grupos = ORDEN_FAMILIAS.map(f => ({ f, items: visibles.filter(x => familiaDe(x.item.ejercicio) === f) })).filter(g => g.items.length);
  return grupos.map(({ f, items }) => (
    <section key={f} data-estante={f}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', margin: '22px 0 10px' }}>
        <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', color: TEXT }}>{FAMILIAS[f].texto}</span>
        <span style={{ fontSize: 15, fontWeight: 600, color: TEXT_LIGHT }}>{items.length}</span>
      </div>
      {f === 'fuerza'
        ? <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {items.map(({ item }) => <TarjetaV2 key={item.ejercicio.id} item={item} alto={214} alTocar={() => alAbrir(item)} />)}
          </div>
        : items.length === 1
          ? <TarjetaV2 item={items[0].item} alto={150} alTocar={() => alAbrir(items[0].item)} />
          : <div style={{ display: 'flex', gap: 12, overflowX: 'auto', margin: '0 -20px', padding: '0 20px 6px', scrollbarWidth: 'none', scrollSnapType: 'x mandatory', scrollPaddingInline: 20 }}>
              {items.map(({ item }) => (
                <div key={item.ejercicio.id} style={{ flex: 'none', width: 236, scrollSnapAlign: 'start' }}>
                  <TarjetaV2 item={item} alto={158} alTocar={() => alAbrir(item)} />
                </div>
              ))}
            </div>}
    </section>
  ));
}

// Lo último traído, por cliente: al volver a la Galería se pinta al instante
// y se refresca por detrás.
const cacheGaleria = new Map();

// La galería completa (rutinas + ejercicios con video) se trae en un rato
// libre al abrir la app (ver precargar en Entrenamiento.jsx): el primer
// toque a Galería ya no muestra «cargando».
const traerGaleria = async (nombre) => {
  const lista = await api.rutinas(nombre);
  if (!lista.ok) return null;
  const detalles = await Promise.all((lista.rutinas || []).map(r => api.rutina(nombre, r.id)));
  return (lista.rutinas || []).map((r, i) => ({
    id: r.id, nombre: r.nombre,
    ejercicios: detalles[i] && detalles[i].ok ? detalles[i].rutina.ejercicios : [],
  }));
};
export async function precargarGaleria(nombre) {
  if (!nombre || cacheGaleria.has(nombre)) return;
  try { const r = await traerGaleria(nombre); if (r && !cacheGaleria.has(nombre)) cacheGaleria.set(nombre, r); } catch (e) { /* al abrir se vuelve a pedir */ }
}

// Lo último que se vio (guardado en el teléfono): la galería abre al instante.
function galeriaGuardada(nombre) {
  const lista = guardado('rutinas', nombre);
  if (!lista || !Array.isArray(lista.rutinas) || !lista.rutinas.length) return null;
  const det = lista.rutinas.map(r => guardado('rutina', nombre, r.id));
  if (det.some(d => !d || !d.rutina)) return null;
  return lista.rutinas.map((r, i) => ({ id: r.id, nombre: r.nombre, ejercicios: det[i].rutina.ejercicios || [] }));
}

export default function Galeria({ nombre }) {
  const [rutinas, setRutinasEstado] = useState(() => cacheGaleria.get(nombre) || galeriaGuardada(nombre) || null);
  const setRutinas = (v) => { cacheGaleria.set(nombre, v); setRutinasEstado(v); };
  const [error, setError] = useState(null);
  const [filtro, setFiltro] = useState('todas');
  const [busca, setBusca] = useState('');
  const [abierto, setAbierto] = useState(null);
  // Búsqueda avanzada: además de la rutina, el tipo y el músculo.
  const [tipo, setTipo] = useState('');
  const [musculo, setMusculo] = useState('');
  const [hojaFiltros, setHojaFiltros] = useState(false);

  const cargar = async () => {
    setError(null);
    const lista = await api.rutinas(nombre);
    if (!lista.ok) { if (!cacheGaleria.has(nombre) && !rutinas) setError(lista.motivo || 'error'); return; }
    // Cada rutina trae sus ejercicios completos (con video). Son pocas —de
    // dos a seis—, así que van en paralelo.
    const detalles = await Promise.all((lista.rutinas || []).map(r => api.rutina(nombre, r.id)));
    setRutinas((lista.rutinas || []).map((r, i) => ({
      id: r.id, nombre: r.nombre,
      ejercicios: detalles[i] && detalles[i].ok ? detalles[i].rutina.ejercicios : [],
    })));
  };
  useEffect(() => { cargar(); /* eslint-disable-next-line */ }, [nombre]);
  useAlVolverRed(cargar);

  const v2 = v2Activa();
  const todos = useMemo(() => (rutinas ? armarGaleria(rutinas) : []), [rutinas]);
  const porRutina = (filtro === 'todas' ? todos : todos.filter(x => x.rutinas.includes(filtro)))
    .filter(x => !tipo || familiaDe(x.item.ejercicio) === tipo)
    .filter(x => !musculo || (x.item.ejercicio.musculos_primarios || []).includes(musculo));
  // Los tipos y músculos que hay en su plan (solo esos se ofrecen).
  const tiposHay = ['movilidad', 'fuerza', 'potencia', 'agilidad', 'resistencia'].filter(f => todos.some(x => familiaDe(x.item.ejercicio) === f));
  const musculosHay = [...new Set(todos.flatMap(x => x.item.ejercicio.musculos_primarios || []))].filter(m => MUSCULO_POR_SLUG[m])
    .sort((a, b) => (MUSCULO_POR_SLUG[a].corto || a).localeCompare(MUSCULO_POR_SLUG[b].corto || b));
  const nFiltros = (filtro !== 'todas' ? 1 : 0) + (tipo ? 1 : 0) + (musculo ? 1 : 0);
  const textoFiltros = [filtro !== 'todas' ? (rutinas || []).find(r => r.id === filtro)?.nombre : null, tipo ? FAMILIAS[tipo].texto : null, musculo ? MUSCULO_POR_SLUG[musculo]?.corto : null].filter(Boolean);
  // Buscador: por el nombre en inglés o en español, sin tildes ni mayúsculas.
  const llano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const q = llano(busca).trim();
  const visibles = q ? porRutina.filter(x => { const n = nombresEj(x.item.ejercicio); return llano(n.grande).includes(q) || llano(n.chico).includes(q); }) : porRutina;

  if (error) return <Fallo motivo={error} alReintentar={cargar} />;
  if (!rutinas) return <Cargando />;
  if (!todos.length) {
    return (
      <div>
        {!v2Activa() && <Titulo>Galería</Titulo>}
        <div style={{ marginTop: 14 }}>
          <Vacio icono="🎬" Icono={BarbellVacio} titulo="Aún no hay ejercicios"
            texto="Cuando tu coach te envíe el plan, aquí tienes cada ejercicio con su video." />
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Lo que pasa detrás de la barra se aclara: las tarjetas oscuras de
          los videos no se confunden con el texto y los íconos de la barra
          (la barra sigue de vidrio). */}
      {v2 && <div aria-hidden="true" data-velo-galeria style={{
        position: 'fixed', left: 0, right: 0, bottom: 0, height: 140, zIndex: 2, pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(252,252,253,0) 0%, rgba(252,252,253,0.55) 55%, rgba(252,252,253,0.8) 100%)',
      }} />}
      {!v2Activa() && <Titulo>Galería</Titulo>}
      <div style={{ color: v2 ? TEXT_LIGHT : TEXT_MUTED, fontSize: v2 ? 14 : 13.5 }}>
        {todos.length} ejercicio{todos.length === 1 ? '' : 's'} de tu plan{v2 ? '' : ' · toca uno para ver su video y lo que trabaja'}
      </div>

      {/* Buscador y filtros como en todas las secciones: la píldora gris y,
          al lado, el botón de filtros (rutina, tipo y músculo). */}
      {v2 && (
        <BarraBusca data-buscador-galeria valor={busca} alCambiar={setBusca} placeholder="Buscar ejercicio" nFiltros={nFiltros}
          alFiltros={() => setHojaFiltros(true)} acento="#3C7BD6" estilo={{ marginTop: 12 }} />
      )}
      {v2 && textoFiltros.length > 0 && (
        <div data-filtro-activo style={{ margin: '10px 2px 0', fontSize: 14, color: TEXT_MUTED }}>Filtrando: <b style={{ color: TEXT }}>{textoFiltros.join(' · ')}</b>{' '}
          <button onClick={() => { setFiltro('todas'); setTipo(''); setMusculo(''); }} style={{ border: 0, background: 'none', padding: '0 0 0 6px', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: '#2F6CC4', textDecoration: 'underline', cursor: 'pointer' }}>Quitar</button>
        </div>
      )}
      {v2 && (q || nFiltros > 0) && !visibles.length && (
        <div data-busqueda-vacia style={{ marginTop: 18, fontSize: 15, color: TEXT_MUTED }}>{q ? `Nada con «${busca.trim()}» en tu plan.` : 'Ningún ejercicio con esos filtros.'}</div>
      )}
      {v2 && (
        <HojaFiltros abierta={hojaFiltros} titulo="Filtrar ejercicios" acento="#3C7BD6" alCerrar={() => setHojaFiltros(false)}
          alLimpiar={() => { setFiltro('todas'); setTipo(''); setMusculo(''); }}
          grupos={[
            ...(rutinas.length > 1 ? [{ titulo: 'Rutina', valor: filtro, ops: [['todas', 'Todas'], ...rutinas.map(r => [r.id, r.nombre])], alElegir: setFiltro }] : []),
            ...(tiposHay.length > 1 ? [{ titulo: 'Tipo', valor: tipo, ops: [['', 'Todos'], ...tiposHay.map(f => [f, FAMILIAS[f].texto])], alElegir: setTipo }] : []),
            ...(musculosHay.length > 1 ? [{ titulo: 'Músculo', valor: musculo, ops: [['', 'Todos'], ...musculosHay.map(m => [m, MUSCULO_POR_SLUG[m].corto || m])], alElegir: setMusculo }] : []),
          ]} />
      )}
      {!v2 && rutinas.length > 1 && (
        <div data-filtros-galeria style={{ display: 'flex', gap: 6, overflowX: 'auto', margin: '14px -20px 2px', padding: '0 20px 4px', scrollbarWidth: 'none', ...(lote25() ? DESVANECIDO_BORDE : {}) }}>
          {[{ id: 'todas', nombre: 'Todas' }, ...rutinas].map(r => {
            const activo = filtro === r.id;
            return (
              <button key={r.id} onClick={() => setFiltro(r.id)} style={{
                flex: 'none', border: v2 ? 'none' : `1px solid ${activo ? TEXT : BORDER}`, borderRadius: 999,
                background: activo ? TEXT : (v2 ? 'rgba(118,118,128,0.12)' : 'rgba(255,255,255,0.7)'), color: activo ? '#fff' : (v2 ? TEXT : TEXT_MUTED),
                padding: v2 ? '9px 16px' : '7px 13px', fontSize: v2 ? 14 : 13, fontWeight: v2 ? 650 : 700, fontFamily: 'inherit', cursor: 'pointer',
                boxShadow: activo && v2 ? '0 6px 16px rgba(31,31,31,0.22), 0 1px 2px rgba(31,31,31,0.10)' : 'none', transition: 'background .18s, color .18s, box-shadow .18s',
              }}>{r.nombre}</button>
            );
          })}
        </div>
      )}

      {v2 ? <EstantesV2 visibles={visibles} alAbrir={setAbierto} /> : <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
        gap: 10, marginTop: 12,
      }}>
        {visibles.map(({ item }) => {
          const e = item.ejercicio;
          const img = miniatura(e);
          const musculos = (e.musculos_primarios || []).map(s => MUSCULO_POR_SLUG[s]?.corto).filter(Boolean);
          const fam = v2 ? FAMILIAS[familiaDe(e)] : null;
          const sub = fam && familiaDe(e) === 'fuerza' ? tipoFuerza(e) : null;
          return (
            <button key={e.id} data-familia={fam ? familiaDe(e) : undefined} data-fuerza={sub || undefined} onClick={() => setAbierto(item)} style={{
              // Visual nueva: sin borde; abajo del video, el color del tipo
              // (como las tarjetas de las cápsulas).
              textAlign: 'left', padding: 0, border: fam ? 'none' : `1px solid ${BORDER}`, borderRadius: 20,
              background: fam ? `linear-gradient(160deg, ${fam.fondo[0]}, ${fam.fondo[1]})` : SURFACE, boxShadow: SHADOW_CARD, overflow: 'hidden', cursor: 'pointer',
              fontFamily: 'inherit', display: 'flex', flexDirection: 'column',
            }}>
              <div style={{ position: 'relative', aspectRatio: '16 / 10', background: SURFACE_2 }}>
                {img
                  ? <img src={img} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  : <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: TEXT_LIGHT, fontSize: 12 }}>Sin video</div>}
                {img && (
                  <span aria-hidden="true" style={{
                    position: 'absolute', right: 7, bottom: 7, width: 26, height: 26, borderRadius: 99,
                    background: 'rgba(255,255,255,0.92)', display: 'grid', placeItems: 'center',
                    fontSize: 12, color: TEXT, paddingLeft: 2,
                  }}>▶</span>
                )}
              </div>
              <div style={{ position: 'relative', overflow: 'hidden', flex: 1, padding: '9px 10px 11px' }}>
                {/* El circulito de tono más suave, en la esquina de abajo a la izquierda */}
                {fam && <span aria-hidden="true" data-familia-circulo style={{ position: 'absolute', left: -34, bottom: -44, width: 112, height: 112, borderRadius: 99, background: 'rgba(255,255,255,0.13)', pointerEvents: 'none' }} />}
                <div style={{ position: 'relative' }}>
                  {fam && (
                    <div style={{ marginBottom: 5 }}>
                      <span data-familia-etiqueta style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 99, background: 'rgba(255,255,255,0.22)', color: '#FFFFFF', fontSize: 12, fontWeight: 700, letterSpacing: '0.02em' }}>{etiquetaDe(e)}</span>
                      {sub && <div style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.86)', marginTop: 3, marginLeft: 2 }}>{sub}</div>}
                    </div>
                  )}
                  <div style={{ fontSize: 13.5, fontWeight: 750, color: fam ? '#FFFFFF' : TEXT, lineHeight: 1.25 }}>{nombresEj(e).grande}</div>
                  {nombresEj(e).chico && <div style={{ fontSize: 12, color: fam ? 'rgba(255,255,255,0.8)' : TEXT_LIGHT, marginTop: 1, lineHeight: 1.25 }}>{nombresEj(e).chico}</div>}
                  {musculos.length > 0 && (
                    <div style={{ fontSize: 12, color: fam ? 'rgba(255,255,255,0.8)' : TEXT_LIGHT, marginTop: 3 }}>{musculos.slice(0, 2).join(' · ')}</div>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>}

      <EntrenoFicha item={abierto} abierto={!!abierto} alCerrar={() => setAbierto(null)} />
    </div>
  );
}
