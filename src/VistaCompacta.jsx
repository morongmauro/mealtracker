// ─────────────────────────────────────────────────────────────────────────
// VISTA COMPACTA · la barra de tres, la hoja «Más» y la cabecera corta
//
// Abajo solo Entrenamiento, Alimentación y «Más». Lo demás (Dash,
// Aprendizaje, Galería, el Hoy de comida, Recetario, Calendario de comidas,
// Comunidad, Configuración) vive en «Más», agrupado por sección, y al final
// de «Más» está el cambio a la vista completa, siempre a mano.
// Ver vistaApp.js para quién la ve y cómo se guarda.
// ─────────────────────────────────────────────────────────────────────────
import React from 'react';
import { Barbell, ForkKnife, SquaresFour, ChartLineUp, GraduationCap, UsersThree, ChatCircle, GearSix, FilmStrip, Sun, BookOpenText, CalendarBlank, WhatsappLogo, ChartBar, Brain } from '@phosphor-icons/react';
import { Hoja } from './entrenoUI.jsx';
import { AnilloMarca } from './GraficasV2.jsx';
import { FONDO_MENU, SECCION, DASH_AZUL, TEXT, TEXT_MUTED, DANGER } from './theme.js';
import { enPrueba } from './vistaApp.js';

const SOMBRA = '0 1px 2px rgba(40,40,30,0.04), 0 6px 16px rgba(60,60,40,0.07)';

// ── La barra ───────────────────────────────────────────────────────────────
// activa: 'entreno' | 'comida' | 'mas'. Estando en Comida, el botón se abre
// en «Chat | Recetas» (como en la vista completa): `comidaSub` dice cuál.
export function BarraCompacta({ activa, alEntreno, alComida, alMas, barRef, oculta, entrenoOn = true, comidaSub = 'chat', alChat, alRecetas, puntoMas = false }) {
  const items = [
    ...(entrenoOn ? [{ id: 'entreno', label: 'Entreno', Icono: Barbell, tinta: SECCION.entreno.tint, color: SECCION.entreno.ink, alTocar: alEntreno }] : []),
    { id: 'comida', label: 'Comida', Icono: ForkKnife, tinta: SECCION.comida.tint, color: SECCION.comida.ink, alTocar: alComida },
    { id: 'mas', label: 'Más', Icono: SquaresFour, tinta: 'rgba(118,118,128,0.14)', color: TEXT, alTocar: alMas },
  ];
  // Vista en prueba: la misma barra flotante de la app en prueba (más alta,
  // con margen a los lados y lo de atrás desvanecido hacia blanco).
  const P = enPrueba();
  return (
    <div ref={barRef} data-barra-compacta className="fixed left-0 right-0 bottom-0" style={{
      zIndex: 45, pointerEvents: 'none', display: oculta ? 'none' : 'block',
      padding: P ? '0 18px calc(14px + env(safe-area-inset-bottom, 0px))' : '0 10px calc(10px + env(safe-area-inset-bottom, 0px))',
    }}>
      {P && <div aria-hidden="true" data-velo-barra style={{
        // Fondo sólido detrás de la barra: nada se lee por debajo ni por los
        // lados. Se funde en los 22 px de arriba, para que no corte en seco.
        position: 'absolute', left: 0, right: 0, bottom: 0, height: 'calc(100% + 22px)', pointerEvents: 'none',
        background: `linear-gradient(0deg, ${FONDO_MENU} 0%, ${FONDO_MENU} calc(100% - 30px), rgba(246,245,241,0) 100%)`,
      }} />}
      <style>{`
        .vc-cristal {
          position: relative;
          background: linear-gradient(160deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0.12) 100%);
          -webkit-backdrop-filter: blur(36px) saturate(2) contrast(1.05);
          backdrop-filter: blur(36px) saturate(2) contrast(1.05);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.7), inset 0 -1px 0 rgba(255,255,255,0.35), inset 0 0 0 0.8px rgba(255,255,255,0.28), inset 0 0 30px rgba(255,255,255,0.35), inset 0 -16px 24px rgba(30,30,40,0.10), 0 0 0 0.5px rgba(30,30,40,0.045), 0 1px 2px rgba(30,30,40,0.06), 0 18px 44px rgba(40,44,30,0.18);
        }
        .vc-cristal::before {
          content: ''; position: absolute; inset: 0; border-radius: 999px; pointer-events: none;
          background: radial-gradient(55% 55% at 16% 10%, rgba(255,255,255,0.8), rgba(255,255,255,0) 68%), radial-gradient(40% 40% at 86% 92%, rgba(255,255,255,0.4), rgba(255,255,255,0) 70%);
        }
        @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
          .vc-cristal { background: rgba(250,250,246,0.94); }
        }
      `}</style>
      <nav aria-label="Secciones" className="vc-cristal" style={{
        pointerEvents: 'auto', maxWidth: 460, margin: '0 auto', borderRadius: 999, padding: P ? 6 : 5, position: 'relative',
        display: 'flex', gap: 4, alignItems: 'center',
      }}>
        {items.map(({ id, label, Icono, tinta, color, alTocar }) => {
          const on = activa === id;
          if (id === 'comida' && on && alChat && alRecetas) {
            const pill = (k, t, fn) => (
              <button key={k} type="button" data-comida-sub={k} data-activo={comidaSub === k ? '1' : '0'} aria-current={comidaSub === k ? 'page' : undefined} onClick={fn}
                style={{ border: 'none', cursor: 'pointer', fontFamily: 'inherit', borderRadius: 999, padding: '0 13px', height: P ? 44 : 42,
                  fontSize: 15, fontWeight: 800, color, background: comidaSub === k ? '#FFFFFF' : 'transparent',
                  boxShadow: comidaSub === k ? '0 2px 8px rgba(0,0,0,0.08)' : 'none', WebkitTapHighlightColor: 'transparent', touchAction: 'manipulation' }}>{t}</button>
            );
            return (
              <div key={id} data-compacta-boton="comida" data-activo="1" style={{ flex: 1.7, height: P ? 54 : 52, borderRadius: 999, background: tinta, color,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, padding: '0 5px' }}>
                <Icono size={20} weight="fill" style={{ flex: 'none', margin: '0 3px 0 4px' }} />
                {pill('chat', 'Chat', alChat)}
                {pill('recetas', 'Recetas', alRecetas)}
              </div>
            );
          }
          return (
            <button key={id} data-compacta-boton={id} data-activo={on ? '1' : '0'} onClick={alTocar} aria-label={id === 'mas' && puntoMas ? `${label} · hay novedades en la Comunidad` : label} aria-current={on ? 'page' : undefined}
              style={{
                flex: 1, height: P ? 54 : 52, borderRadius: 999, border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                background: on ? tinta : 'transparent', color: on ? color : '#6A6860',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
                WebkitTapHighlightColor: 'transparent', touchAction: 'manipulation',
              }}>
              <span style={{ position: 'relative', display: 'grid' }}>
                <Icono size={22} weight={on ? 'fill' : 'regular'} />
                {/* Lo nuevo de la Comunidad sin ver: un punto en «Más». */}
                {id === 'mas' && puntoMas && <i data-punto-mas aria-hidden="true" style={{ position: 'absolute', top: -2, right: -4, width: 9, height: 9, borderRadius: 99, background: '#3C7BD6', border: '2px solid #fff' }} />}
              </span>
              <span style={{ fontSize: 12, fontWeight: 750 }}>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

// ── La hoja «Más» ──────────────────────────────────────────────────────────
// grupos: [{ titulo, items: [{ id, label, Icono, tinta, color, alTocar | href }] }]
export function HojaMas({ abierta, alCerrar, grupos, alVerCompleta }) {
  return (
    <Hoja abierta={abierta} alCerrar={alCerrar} titulo="Más" alto="82vh">
      <div data-hoja-mas>
        {grupos.filter(g => g.items.length).map(g => (
          <div key={g.titulo} style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.01em', color: TEXT_MUTED, margin: '2px 2px 8px' }}>{g.titulo}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 9 }}>
              {g.items.map(it => {
                const Tag = it.href ? 'a' : 'button';
                return (
                  <Tag key={it.id} data-mas={it.id}
                    {...(it.href ? { href: it.href, target: '_blank', rel: 'noopener noreferrer', onClick: alCerrar } : { onClick: () => { alCerrar(); it.alTocar(); } })}
                    style={{
                      background: '#FFFFFF', borderRadius: 18, padding: '12px 10px 11px', border: 'none', boxShadow: SOMBRA,
                      display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8, minHeight: 82,
                      fontFamily: 'inherit', fontSize: 13.5, fontWeight: 700, lineHeight: 1.15, color: TEXT, textAlign: 'left',
                      cursor: 'pointer', textDecoration: 'none', WebkitTapHighlightColor: 'transparent',
                    }}>
                    <span style={{ position: 'relative', width: 34, height: 34, borderRadius: 12, background: it.tinta, color: it.color, display: 'grid', placeItems: 'center' }}>
                      <it.Icono size={20} />
                      {it.badge > 0 && <b data-mas-badge style={{ position: 'absolute', top: -6, right: -8, minWidth: 18, height: 18, padding: '0 5px', borderRadius: 99, background: DANGER, color: '#fff', fontSize: 11, fontWeight: 800, display: 'grid', placeItems: 'center', border: '2px solid #fff' }}>{it.badge > 9 ? '9+' : it.badge}</b>}
                    </span>
                    {it.label}
                  </Tag>
                );
              })}
            </div>
          </div>
        ))}
        <button data-ver-completa onClick={() => { alCerrar(); alVerCompleta(); }} style={{
          width: '100%', marginTop: 4, background: '#FFFFFF', borderRadius: 16, padding: '14px 16px', border: 'none', boxShadow: SOMBRA,
          display: 'flex', alignItems: 'center', fontFamily: 'inherit', fontSize: 14.5, fontWeight: 700, color: TEXT, cursor: 'pointer',
        }}>
          Vista compacta
          <span style={{ marginLeft: 'auto', color: DASH_AZUL.base }}>Ver la completa</span>
        </button>
      </div>
    </Hoja>
  );
}

// Los grupos de «Más» con sus colores, a partir de lo que hay disponible.
export function gruposMas({ entrenoOn, aprendeOn, whatsapp, ir, comunidadNuevas = 0 }) {
  const T = (s) => ({ tinta: SECCION[s].tint, color: SECCION[s].ink });
  const azul = { tinta: DASH_AZUL.tint, color: DASH_AZUL.ink };
  const gris = { tinta: '#F1F1F3', color: TEXT };
  return [
    { titulo: 'Entrenamiento', items: entrenoOn ? [{ id: 'galeria', label: 'Galería de ejercicios', Icono: FilmStrip, ...T('entreno'), alTocar: () => ir('galeria') }] : [] },
    { titulo: 'Alimentación', items: [
      { id: 'comida-hoy', label: 'Tu día', Icono: Sun, ...T('comida'), alTocar: () => ir('comida-hoy') },
      { id: 'recetas', label: 'Recetario', Icono: BookOpenText, ...T('comida'), alTocar: () => ir('recetas') },
      { id: 'comida-calendario', label: 'Calendario', Icono: CalendarBlank, ...T('comida'), alTocar: () => ir('comida-calendario') },
    ] },
    { titulo: 'Tú', items: [
      { id: 'dash', label: 'Tu progreso', Icono: ChartLineUp, ...azul, alTocar: () => ir('dash') },
      ...(aprendeOn ? [{ id: 'aprende', label: 'Aprendizaje', Icono: GraduationCap, ...T('aprende'), alTocar: () => ir('aprende') }] : []),
      { id: 'comunidad', label: 'Comunidad', Icono: UsersThree, ...azul, alTocar: () => ir('comunidad'), badge: comunidadNuevas },
      ...(whatsapp ? [{ id: 'coach', label: 'Escríbele a tu coach', Icono: enPrueba() ? WhatsappLogo : ChatCircle, ...gris, href: whatsapp }] : []),
      { id: 'config', label: 'Configuración', Icono: GearSix, ...gris, alTocar: () => ir('config') },
    ] },
  ];
}

// ── La cabecera corta (Entrenamiento compacto) ─────────────────────────────
// Título, el aro chico de la semana y el cambio entre las opciones.
// Vista compacta: el aro con su ícono y la cifra en grafito (sin blob), y
// arriba un degradado suave del color de la sección en una esquina.
const ICONO_TEMA = { entreno: Barbell, comida: ForkKnife, dash: ChartBar, aprende: Brain };
const COLOR_TEMA = { entreno: '#5F6670', comida: '#46965A', dash: '#3C7BD6', aprende: '#EE8434' };
function AroBlob({ aro, tema, alTocar }) {
  const Ic = ICONO_TEMA[tema] || Barbell, c = COLOR_TEMA[tema] || TEXT;
  return (
    <button onClick={alTocar} aria-label="Tu semana" data-aro-blob-compacta style={{ position: 'relative', width: 78, height: 78, border: 'none', background: 'transparent', padding: 0, cursor: alTocar ? 'pointer' : 'default', flex: 'none' }}>
      {/* Vista compacta: el aro solo, sin el blob (el estilo nuevo, más liviano). */}
      <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
        <AnilloMarca frac={aro.frac} color={c} tam={60} grosor={5} plano riel={`${c}22`}>
          <span style={{ display: 'grid', placeItems: 'center', gap: 1 }}>
            <Ic size={13} weight="fill" color={c} />
            <span style={{ fontSize: 15, fontWeight: 800, color: TEXT, letterSpacing: '-0.03em', lineHeight: 1 }}>{aro.centro}</span>
          </span>
        </AnilloMarca>
      </span>
    </button>
  );
}

export function CabezaCompacta({ titulo, aro, alTocarAro, opciones, activa, alElegir, tema = 'entreno' }) {
  const P = enPrueba();
  return (
    <div data-cabeza-compacta style={{ margin: '4px 0 16px', position: 'relative' }}>
      {P && <div aria-hidden="true" style={{ position: 'absolute', zIndex: -1, pointerEvents: 'none', left: 'calc(50% - 50vw)', width: '100vw', top: '-50vh', height: 'calc(50vh + 220px)',
        background: `radial-gradient(55% 180px at 100% 50vh, ${COLOR_TEMA[tema]}24, transparent 72%), radial-gradient(40% 130px at 0% calc(50vh + 30px), rgba(242,201,76,.10), transparent 72%)` }} />}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 30, fontWeight: 800, letterSpacing: '-0.025em', color: TEXT, lineHeight: 1.1 }}>{titulo}</h1>
        {aro && P && <AroBlob aro={aro} tema={tema} alTocar={alTocarAro} />}
        {aro && !P && (
          <button onClick={alTocarAro} aria-label="Tu semana" style={{ border: 'none', background: 'transparent', padding: 0, cursor: alTocarAro ? 'pointer' : 'default', flex: 'none' }}>
            <AnilloMarca frac={aro.frac} color={SECCION.entreno.base} tam={50} grosor={6} plano>
              <span style={{ fontSize: 12.5, fontWeight: 800, color: SECCION.entreno.ink }}>{aro.centro}</span>
            </AnilloMarca>
          </button>
        )}
      </div>
      {opciones && (
        <div role="tablist" style={{ display: 'flex', background: 'rgba(118,118,128,0.14)', borderRadius: 999, padding: 3, marginTop: 14 }}>
          {opciones.map(([id, label]) => {
            const on = id === activa;
            return (
              <button key={id} role="tab" aria-selected={on} data-compacta-opcion={id} onClick={() => alElegir(id)} style={{
                flex: 1, border: 'none', borderRadius: 999, padding: '9px 0', fontFamily: 'inherit', fontSize: 14.5, fontWeight: 700, cursor: 'pointer',
                background: on ? '#FFFFFF' : 'transparent', color: on ? TEXT : '#5B5B61', boxShadow: on ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
              }}>{label}</button>
            );
          })}
        </div>
      )}
    </div>
  );
}
