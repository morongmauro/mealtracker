// ─────────────────────────────────────────────────────────────────────────
// ORGANIZA TU DÍA · Recetas › Un día, La semana, Mis menús (visual nueva)
//
// El menú se ve apenas entra: cuánto suma contra su meta y los platos con su
// foto. Una sola acción principal (la lista de mercado); lo demás va en texto
// azul. Sin tarjetas dentro de tarjetas. La lógica sigue en Recetario.jsx.
// ─────────────────────────────────────────────────────────────────────────
import React from 'react';
import { ArrowsClockwise, CaretDown, Check, Copy, Plus, SlidersHorizontal, X } from '@phosphor-icons/react';
import { TEXT, TEXT_MUTED } from './theme.js';

const AZUL = '#2F6CC4', VERDE = '#2F7F45', RAYA = '1px solid #EAE6DC';
const SOMBRA = '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)';
const COMIDAS = { desayuno: 'Desayuno', almuerzo: 'Almuerzo', cena: 'Cena', snack: 'Snack' };
const NIVEL = { bien: ['Cuadra con tu meta', '#2F7A43'], cerca: ['Cerca de tu meta', '#8A5A00'], lejos: ['Lejos de tu meta', '#A8460B'] };
const n0 = (x) => Math.round(Number(x) || 0).toLocaleString('es-CO');
const foto = (id) => `/recetas/plato/${id}.jpg`;
const sinFoto = (e) => { e.currentTarget.style.display = 'none'; };
const BASE = { border: 0, fontFamily: 'inherit', cursor: 'pointer' };
const PRINCIPAL = { ...BASE, width: '100%', height: 52, borderRadius: 999, background: '#1F1F1F', color: '#fff', fontSize: 16, fontWeight: 750 };
const HOJA = { background: '#fff', borderRadius: 26, boxShadow: SOMBRA, padding: '2px 18px' };
const Enlace = ({ children, ...p }) => <button type="button" {...p} style={{ ...BASE, background: 'none', minHeight: 46, padding: '0 6px', fontSize: 15.5, fontWeight: 700, color: AZUL }}>{children}</button>;

function Foto({ id, lado = 56 }) {
  return <span data-receta-foto style={{ width: lado, height: lado, borderRadius: 14, overflow: 'hidden', background: '#EFE9DF', flex: 'none', position: 'relative' }}>
    <img src={foto(id)} alt="" loading="lazy" decoding="async" onError={sinFoto} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.25)' }} /></span>;
}

// Cuánto suma el menú contra la meta: una cifra grande y los tres macros.
export function Suma({ dia, g, chica = false }) {
  const [t, col] = NIVEL[dia.desvio.nivel] || NIVEL.bien;
  return (
    <div data-menu-suma>
      <div style={{ fontSize: chica ? 21 : 26, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.05, color: TEXT }}>{n0(dia.totals.kcal)} <span style={{ fontSize: 16, fontWeight: 500, letterSpacing: '-0.01em', color: TEXT_MUTED }}>de {n0(g.kcal)} kcal</span></div>
      <div style={{ fontSize: 15.5, fontWeight: 700, color: col, marginTop: 5 }}>{t}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginTop: 12 }}>
        {[['p', 'Proteína'], ['c', 'Carbos'], ['g', 'Grasas']].map(([k, n]) => (
          <span key={k} style={{ fontSize: 14, lineHeight: 1.3, color: TEXT_MUTED }}><b style={{ display: 'block', fontSize: 17, fontWeight: 750, letterSpacing: '-0.02em', color: TEXT }}>{n0(dia.totals[k])} g</b>{n}</span>
        ))}
      </div>
    </div>
  );
}

// Un plato del día, con su foto. Tocarlo abre la receta; «Cambiar» propone
// otro para esa comida y «Ya lo comí» lo suma a su día.
function Plato({ c, alAbrir, alCambiar, alRegistrar, registrada }) {
  const pildora = { ...BASE, position: 'absolute', zIndex: 2, minHeight: 38, padding: '0 14px', borderRadius: 999, background: 'rgba(255,255,255,.95)', color: TEXT, fontSize: 14.5, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 };
  return (
    <div data-menu-comida={c.slot} style={{ position: 'relative', borderRadius: 26, overflow: 'hidden', background: '#5E574B', boxShadow: SOMBRA }}>
      <img src={foto(c.recipe.id)} alt="" loading="lazy" decoding="async" onError={sinFoto} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      <button type="button" data-plato-abrir onClick={() => alAbrir(c.recipe.id)} aria-label={`${COMIDAS[c.slot]}: ${c.recipe.name}. Ver la receta`} style={{ ...BASE, position: 'relative', zIndex: 1, width: '100%', minHeight: 172, textAlign: 'left', color: '#fff', padding: '58px 118px 15px 18px',
        background: 'linear-gradient(180deg, rgba(0,0,0,.10) 20%, rgba(0,0,0,.82))', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>{COMIDAS[c.slot]}</span>
        <span style={{ fontSize: 19, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.14, marginTop: 2, textWrap: 'balance' }}>{c.recipe.name}</span>
        <span style={{ fontSize: 14, marginTop: 4 }}>{n0(c.sc.totals.kcal)} kcal, {c.recipe.time}</span>
      </button>
      {alRegistrar && <button type="button" data-plato-comi aria-pressed={!!registrada} onClick={() => alRegistrar(c)} style={{ ...pildora, top: 12, left: 12, ...(registrada ? { background: VERDE, color: '#fff' } : {}) }}>
        {registrada && <Check size={15} weight="bold" />}{registrada ? 'Anotado' : 'Ya lo comí'}</button>}
      {alCambiar && <button type="button" data-plato-cambiar onClick={() => alCambiar(c.slot)} aria-label={`Cambiar el plato de ${COMIDAS[c.slot].toLowerCase()}`} style={{ ...pildora, right: 12, bottom: 14 }}>Cambiar</button>}
    </div>
  );
}

// El mismo plato en una fila, para la semana y los menús guardados.
function FilaPlato({ c, alAbrir, alRegistrar, registrada, alCambiar, alQuitar }) {
  const redondo = { ...BASE, width: 44, height: 44, margin: '0 -4px', borderRadius: 99, display: 'grid', placeItems: 'center', background: 'none', flex: 'none' };
  const disco = (on) => ({ width: 36, height: 36, borderRadius: 99, display: 'grid', placeItems: 'center', background: on ? VERDE : '#F1EFE9', color: on ? '#fff' : TEXT });
  return (
    <div data-menu-comida={c.slot} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 0', borderTop: RAYA }}>
      <button type="button" data-plato-abrir onClick={() => alAbrir(c.recipe.id)} style={{ ...BASE, flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 12, background: 'none', padding: 0, textAlign: 'left', color: TEXT }}>
        <Foto id={c.recipe.id} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 14, color: TEXT_MUTED }}>{COMIDAS[c.slot]}</span>
          <span style={{ display: 'block', fontSize: 16, fontWeight: 700, letterSpacing: '-0.015em', lineHeight: 1.2, marginTop: 1 }}>{c.recipe.name}</span>
          <span style={{ display: 'block', fontSize: 14, color: TEXT_MUTED, marginTop: 2 }}>{n0(c.sc.totals.kcal)} kcal, {c.recipe.time}</span>
        </span>
      </button>
      {alCambiar && <button type="button" onClick={() => alCambiar(c.slot)} aria-label="Cambiar este plato" style={redondo}><span style={disco(false)}><ArrowsClockwise size={17} /></span></button>}
      {alQuitar && <button type="button" onClick={() => alQuitar(c.slot)} aria-label="Quitar" style={redondo}><span style={disco(false)}><X size={16} weight="bold" /></span></button>}
      {alRegistrar && <button type="button" onClick={() => alRegistrar(c)} aria-pressed={!!registrada} aria-label={registrada ? 'Ya está anotada en tu día' : 'Ya lo comí: anotarlo en mi día'} style={redondo}><span style={disco(registrada)}><Check size={17} weight="bold" /></span></button>}
    </div>
  );
}

export default function OrganizaDia({ tab, alTab, g, dia, semana, diaSemana, alDiaSemana, mios, nFiltros, alFiltros, registradas, acc }) {
  const reg = (c) => !!registradas[`${c.slot}:${c.recipe.id}`];
  const TABS = [['dia', 'Un día'], ['semana', 'La semana'], ['mios', `Mis menús${mios.length ? ` (${mios.length})` : ''}`]];
  const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  return (
    <div data-menus-v2>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div role="tablist" style={{ flex: 1, minWidth: 0, display: 'grid', gridTemplateColumns: 'repeat(3, auto)', justifyContent: 'stretch', background: 'rgba(118,118,128,0.14)', borderRadius: 999, padding: 3 }}>
          {TABS.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => alTab(k)} style={{ ...BASE, height: 42, padding: '0 6px', borderRadius: 999, fontSize: 15, whiteSpace: 'nowrap', letterSpacing: '-0.01em',
            background: tab === k ? '#fff' : 'transparent', color: tab === k ? TEXT : TEXT_MUTED, fontWeight: tab === k ? 750 : 600, boxShadow: tab === k ? '0 2px 6px rgba(0,0,0,.08)' : 'none' }}>{t}</button>)}
        </div>
        {tab !== 'mios' && <button type="button" data-boton-filtros onClick={alFiltros} aria-label={nFiltros ? `Filtros (${nFiltros} activos)` : 'Filtros'} style={{ ...BASE, position: 'relative', width: 46, height: 46, borderRadius: 99, background: '#fff', color: TEXT, boxShadow: SOMBRA, display: 'grid', placeItems: 'center', flex: 'none', padding: 0 }}>
          <SlidersHorizontal size={22} />
          {nFiltros > 0 && <i style={{ position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 99, background: '#46965A', color: '#fff', fontStyle: 'normal', fontSize: 12, fontWeight: 700, display: 'grid', placeItems: 'center' }}>{nFiltros}</i>}
        </button>}
      </div>

      {tab === 'dia' && (
        <div data-menu-dia style={{ marginTop: 18 }}>
          {dia.comidas.length ? <>
            <div style={{ padding: '0 2px' }}><Suma dia={dia} g={g} /></div>
            <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
              {dia.comidas.map(c => <Plato key={c.slot} c={c} alAbrir={acc.abrir} alCambiar={acc.cambiar} alRegistrar={acc.registrar} registrada={reg(c)} />)}
            </div>
            <button type="button" onClick={() => acc.mercado('Mercado del día', [dia])} style={{ ...PRINCIPAL, marginTop: 14 }}>Ver lista de mercado</button>
            <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: 4 }}>
              <Enlace onClick={acc.otra}>Otro día</Enlace>
              <Enlace onClick={() => acc.guardar(dia)}>Guardar</Enlace>
              <Enlace onClick={() => acc.armar(dia)}>Ajustarlo yo</Enlace>
            </div>
          </> : <p style={{ fontSize: 16, lineHeight: 1.45, color: TEXT_MUTED, textAlign: 'center', padding: '28px 16px' }}>Con esos filtros no queda ninguna receta. Quita alguno para volver a ver propuestas.</p>}
        </div>
      )}

      {tab === 'semana' && (
        <div data-menu-semana style={{ marginTop: 14 }}>
          <button type="button" onClick={() => acc.mercado('Mercado de la semana', semana)} style={PRINCIPAL}>Lista de mercado de los 7 días</button>
          <div style={{ ...HOJA, marginTop: 14 }}>
            {semana.map((d, i) => {
              const abierto = diaSemana === i;
              return (
                <div key={i} data-dia-semana={i} style={{ borderTop: i ? RAYA : 0 }}>
                  <button type="button" aria-expanded={abierto} onClick={() => alDiaSemana(abierto ? -1 : i)} style={{ ...BASE, width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0', minHeight: 62, background: 'none', textAlign: 'left', color: TEXT }}>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em' }}>{DIAS[i]}</span>
                      <span style={{ display: 'block', fontSize: 14.5, color: TEXT_MUTED, marginTop: 1 }}>{n0(d.totals.kcal)} kcal</span>
                    </span>
                    {!abierto && <span aria-hidden="true" style={{ display: 'flex', gap: 5, flex: 'none' }}>{d.comidas.slice(0, 3).map(c => <Foto key={c.slot} id={c.recipe.id} lado={40} />)}</span>}
                    <CaretDown aria-hidden="true" size={16} weight="bold" color="#8A8781" style={{ flex: 'none', transform: abierto ? 'rotate(180deg)' : 'none', transition: 'transform .2s ease' }} />
                  </button>
                  {abierto && <div>
                    {d.comidas.map(c => <FilaPlato key={c.slot} c={c} alAbrir={acc.abrir} alRegistrar={acc.registrar} registrada={reg(c)} />)}
                    <div style={{ display: 'flex', gap: 18, borderTop: RAYA }}>
                      <Enlace onClick={() => acc.guardar(d)} style={undefined}>Guardar</Enlace>
                      <Enlace onClick={() => acc.armar(d)}>Ajustarlo yo</Enlace>
                    </div>
                  </div>}
                </div>
              );
            })}
          </div>
          <div style={{ display: 'grid', placeItems: 'center', marginTop: 4 }}><Enlace onClick={acc.otra}>Otra semana</Enlace></div>
        </div>
      )}

      {tab === 'mios' && (
        <div data-menu-mios style={{ marginTop: 14 }}>
          <button type="button" onClick={() => acc.armar(null)} style={{ ...PRINCIPAL, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Plus size={17} weight="bold" />Armar un menú</button>
          {!mios.length && <p style={{ fontSize: 16, lineHeight: 1.45, color: TEXT_MUTED, textAlign: 'center', padding: '22px 14px', margin: 0 }}>Aquí quedan los menús que guardes. Puedes armar uno o guardar una propuesta de «Un día».</p>}
          {mios.map(({ m, d }) => (
            <div key={m.id} style={{ ...HOJA, padding: '16px 18px 6px', marginTop: 12 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em', color: TEXT }}>{m.nombre}</span>
                  <span style={{ display: 'block', fontSize: 14.5, color: TEXT_MUTED, margin: '1px 0 10px' }}>{n0(d.totals.kcal)} de {n0(g.kcal)} kcal</span>
                </span>
                <button type="button" onClick={() => acc.borrar(m.id, m.nombre)} aria-label={`Borrar ${m.nombre}`} style={{ ...BASE, width: 44, height: 44, margin: '-8px -10px 0 0', background: 'none', color: TEXT_MUTED, display: 'grid', placeItems: 'center' }}><X size={18} /></button>
              </div>
              {d.comidas.map(c => <FilaPlato key={c.slot} c={c} alAbrir={acc.abrir} alRegistrar={acc.registrar} registrada={reg(c)} />)}
              <div style={{ display: 'flex', gap: 18, borderTop: RAYA }}>
                <Enlace onClick={() => acc.mercado(`Mercado de ${m.nombre}`, [d])}>Lista de mercado</Enlace>
                <Enlace onClick={() => acc.armar(d)}>Editar</Enlace>
              </div>
            </div>
          ))}
          {mios.length > 0 && <p style={{ fontSize: 14, lineHeight: 1.45, color: TEXT_MUTED, textAlign: 'center', padding: '0 12px' }}>Se guardan en este teléfono. Las porciones se ajustan solas si tu coach cambia tu meta.</p>}
        </div>
      )}

      {tab !== 'mios' && <p data-menu-nota style={{ fontSize: 14.5, lineHeight: 1.45, color: TEXT_MUTED, margin: '8px 4px 0' }}>Es una guía, no una regla. Si te falta un ingrediente, usa los principales y mantén la porción.</p>}
    </div>
  );
}

// ── Las dos páginas de adentro: la lista de mercado y armar un menú ──
function Pagina({ etiqueta, titulo, sub, alCerrar, z, children }) {
  return (
    <div data-pagina-menu className="fixed inset-0 overflow-y-auto rec-slide-in" style={{ zIndex: z, background: '#F7F6F2' }}>
      <div className="max-w-xl mx-auto" style={{ padding: 'calc(env(safe-area-inset-top, 0px) + 22px) 16px calc(120px + env(safe-area-inset-bottom, 0px))' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
          <div style={{ flex: 1, minWidth: 0, padding: '0 2px' }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: TEXT_MUTED }}>{etiqueta}</div>
            <h2 style={{ margin: '4px 0 0', fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, color: TEXT }}>{titulo}</h2>
            {sub && <div style={{ fontSize: 15, color: TEXT_MUTED, marginTop: 5 }}>{sub}</div>}
          </div>
          <button type="button" onClick={alCerrar} aria-label="Cerrar" style={{ ...BASE, width: 44, height: 44, borderRadius: 99, background: '#fff', color: TEXT, boxShadow: SOMBRA, display: 'grid', placeItems: 'center', flex: 'none' }}><X size={18} weight="bold" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function PaginaMercado({ titulo, items, despensa, unidad, copiado, alCopiar, alCerrar }) {
  return (
    <Pagina etiqueta="Lista de mercado" titulo={titulo} sub={`${items.length} ingrediente${items.length === 1 ? '' : 's'}, ya sumados`} alCerrar={alCerrar} z={42}>
      <button type="button" data-copiar-mercado onClick={alCopiar} style={{ ...PRINCIPAL, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, ...(copiado ? { background: VERDE } : {}) }}>{copiado ? <><Check size={18} weight="bold" />Copiada</> : <><Copy size={18} />Copiar la lista</>}</button>
      <div style={{ ...HOJA, marginTop: 14 }}>
        {items.map((i, k) => <div key={i.n + i.u} style={{ display: 'flex', alignItems: 'baseline', gap: 10, padding: '12px 0', borderTop: k ? RAYA : 0 }}>
          <span style={{ flex: 1, minWidth: 0, fontSize: 16, color: TEXT }}>{i.n}</span>
          <span style={{ fontSize: 16, fontWeight: 700, color: TEXT, whiteSpace: 'nowrap' }}>{i.q} {unidad(i)}</span>
        </div>)}
        {!items.length && <div style={{ padding: '16px 0', fontSize: 16, color: TEXT_MUTED }}>Este menú aún no tiene comidas.</div>}
      </div>
      {despensa.length > 0 && <div style={{ padding: '18px 4px 0' }}>
        <div style={{ fontSize: 17, fontWeight: 750, letterSpacing: '-0.015em', color: TEXT }}>Revisa si te queda</div>
        <div style={{ fontSize: 15.5, lineHeight: 1.5, color: TEXT_MUTED, marginTop: 3 }}>{despensa.join(', ')}</div>
      </div>}
      <p style={{ fontSize: 14, lineHeight: 1.45, color: TEXT_MUTED, margin: '14px 4px 0' }}>Las cantidades van redondeadas para comprar. Si cambias un plato, vuelve a abrir la lista.</p>
    </Pagina>
  );
}

export function PaginaArmar({ dia, g, orden, alAbrir, alElegir, alQuitar, alGuardar, alCerrar }) {
  const listo = dia.comidas.length > 0;
  return (
    <Pagina etiqueta="Armar un menú" titulo="Tu día, a tu manera" alCerrar={alCerrar} z={40}>
      {listo && <div style={{ padding: '0 2px 14px' }}><Suma dia={dia} g={g} chica /></div>}
      <div style={{ ...HOJA, paddingTop: 0, overflow: 'hidden' }}>
        <div style={{ marginTop: -1 }}>
          {orden.map(slot => {
            const c = dia.comidas.find(x => x.slot === slot);
            return c ? <FilaPlato key={slot} c={c} alAbrir={alAbrir} alCambiar={() => alElegir(slot)} alQuitar={alQuitar} /> : (
              <button key={slot} type="button" data-elegir-plato={slot} onClick={() => alElegir(slot)} style={{ ...BASE, width: '100%', minHeight: 66, display: 'flex', alignItems: 'center', gap: 10, background: 'none', padding: 0, borderTop: RAYA, textAlign: 'left' }}>
                <span style={{ flex: 1, fontSize: 17, fontWeight: 700, color: TEXT }}>{COMIDAS[slot]}</span>
                <span style={{ fontSize: 15.5, fontWeight: 700, color: AZUL }}>Elegir receta</span>
              </button>
            );
          })}
        </div>
      </div>
      <button type="button" disabled={!listo} onClick={alGuardar} style={{ ...PRINCIPAL, marginTop: 14, ...(listo ? {} : { background: '#D9D5CA', color: '#5F5F64', cursor: 'default' }) }}>Guardar menú</button>
      <p style={{ fontSize: 14, lineHeight: 1.45, color: TEXT_MUTED, textAlign: 'center' }}>Cada receta se ajusta sola a tu meta.</p>
    </Pagina>
  );
}
