// ─────────────────────────────────────────────────────────────────────────
// CABECERA DE «HOY» · visual nueva · LA VOZ DEL COACH
//
// La personalidad la pone lo que dice, no un dibujo: arriba el día (y la
// semana de la fase o la racha), y una frase grande en dos tiempos, lo que
// pasa hoy en negro y lo que diría el coach en el color de la sección
// (las frases viven en vozCoach.js). Sin firma debajo: se quitó a pedido
// del coach (`firma` la vuelve a poner si algún día se quiere).
//
// Dos capas, mezcla de los dos estilos que se probaron:
//   · una BANDA delgada del color de la sección, solo detrás de la barra de
//     arriba (la del nombre del módulo), con el borde de abajo curvo;
//   · debajo, el mensaje sobre MANCHAS de color de la sección, difuminadas,
//     con una deriva muy lenta, que se apagan hacia abajo sin cortes.
// A la derecha, la ilustración de la sección (IlustracionesCabecera.jsx) en
// línea blanca. Quien pide menos movimiento ve todo quieto.
//
// `sangria` y `arriba` cancelan el relleno del contenedor para que el color
// llegue a los bordes y al techo de la pantalla; `arriba` es también el alto
// de la banda (lo que ocupa la barra de arriba).
// ─────────────────────────────────────────────────────────────────────────
import React, { useEffect, useRef, useState } from 'react';
import { TEXT, TEXT_MUTED } from './theme.js';
import ObjetoCabecera, { CAJA } from './ObjetoCabecera.jsx';
import { AnilloMarca } from './GraficasV2.jsx';
import Blob, { BlobVidrio } from './Blob.jsx';
import { blobVidrio, fondoBlanco, enPrueba, COLORES_MODULO, aclarar, INTENSIDAD_FONDO, desaturar } from './vistaApp.js';
// La franja de arriba, al nivel intermedio de color (como los fondos).
const bandaSuave = (hex) => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return hex;
  const rgb = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)).join(',');
  return '#' + desaturar(rgb).split(',').map(c => Number(c).toString(16).padStart(2, '0')).join('');
};
import NumeroHeroe from './NumeroHeroe.jsx';
import { CapaActiva, useCapaActiva } from './capaActiva.js';
import { ChartBar, Barbell, ForkKnife, Brain } from '@phosphor-icons/react';

// Vista en prueba (A3 + S2): dentro del blob, la cifra grande en grafito y,
// arriba, chico y sólido, el ícono de la sección (barras, mancuerna,
// cubiertos, mente) en vez del objeto 3D.
const ICONO_BLOB = { dash: ChartBar, entreno: Barbell, comida: ForkKnife, aprende: Brain };

// El aro de la gráfica más importante de cada sección, en su color.
const COLOR_ARO = { dash: '#3C7BD6', entreno: '#5F6670', comida: '#46965A', aprende: '#EE8434' };
// La mancha del blob de vidrio: el color de la sección; con el fondo blanco,
// también el segundo color, muy suave (vistaApp.js).
const MANCHA_VIDRIO = { dash: '#3C7BD6', entreno: '#F2C94C', comida: '#46965A', aprende: '#EE8434' };
const hexDe = (rgb) => aclarar(rgb, 1);
const rielVidrio = (h) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},0.13)`; };
// El blob en tinte suave: el color del módulo mezclado con blanco (un pastel
// que no grita), y el aro encima en el color pleno.
const pastel = (hex, f = 0.24) => {
  const n = parseInt(hex.slice(1), 16), m = (c) => Math.round(255 - (255 - c) * f);
  return '#' + [m(n >> 16), m((n >> 8) & 255), m(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
};

// banda: degradado de la banda · m1/m2/m3: manchas · base: fondo detrás de
// las manchas · tinta: la segunda línea de la frase (contraste para letra
// grande sobre claro).
export const TEMAS = {
  // Entrenamiento: grises con un toque de amarillo suave (mancha y frase).
  entreno: { banda: ['#888E97', '#90969E'], m1: '#A3AAB3', m2: '#D5D9DE', m3: '#F4DC93', base: '#EFF0F2', tinta: '#8A6A0C' },
  comida:  { banda: ['#7EB98D', '#87BD94'], m1: '#9CCFA8', m2: '#D7EEDC', m3: '#F7E1A0', base: '#F0F8F1', tinta: '#2F7F45' },
  aprende: { banda: ['#F2A66B', '#F3AD78'], m1: '#F6B98C', m2: '#FBE0CB', m3: '#A9C6EE', base: '#FDF3EA', tinta: '#A8460B' },
  // El Dash, todo en azules: banda más intensa y manchas de varios tonos
  // de azul; la segunda línea de la frase, en el azul de la sección.
  dash:    { banda: ['#5D92DD', '#6A9BE1'], m1: '#7FA6E2', m2: '#B9D0F3', m3: '#5E92DA', m4: '#D0DFF6', base: '#E3ECF9', tinta: '#2F6CC4' },
};

const CSS = `
@keyframes cab-deriva-1 { from { transform: translate3d(0,0,0) scale(1) } to { transform: translate3d(-7%, 6%, 0) scale(1.08) } }
@keyframes cab-deriva-2 { from { transform: translate3d(0,0,0) scale(1) } to { transform: translate3d(9%, -5%, 0) scale(1.12) } }
@keyframes cab-deriva-3 { from { transform: translate3d(0,0,0) } to { transform: translate3d(-10%, -8%, 0) } }
[data-cabecera-hoy] .cab-m { position: absolute; border-radius: 50%; will-change: transform; }
[data-cabecera-hoy] .cab-m1 { animation: cab-deriva-1 16s ease-in-out infinite alternate; }
[data-cabecera-hoy] .cab-m2 { animation: cab-deriva-2 19s ease-in-out infinite alternate; }
[data-cabecera-hoy] .cab-m3 { animation: cab-deriva-3 23s ease-in-out infinite alternate; }
[data-cabecera-hoy] .cab-m4 { animation: cab-deriva-1 21s ease-in-out infinite alternate-reverse; }
@keyframes cab-entra { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: none } }
[data-cabecera-hoy] .cab-texto > * { animation: cab-entra .5s cubic-bezier(.2,.8,.2,1) both; }
[data-cabecera-hoy] .cab-texto > *:nth-child(2) { animation-delay: .06s }
[data-cabecera-hoy] .cab-texto > *:nth-child(3) { animation-delay: .12s }
@keyframes cab-ilus { from { opacity: 0; transform: translate3d(14px, 6px, 0) rotate(-3deg) } to { opacity: 1; transform: none } }
[data-cabecera-hoy] .cab-ilus { animation: cab-ilus .7s cubic-bezier(.2,.8,.2,1) both .08s; }
[data-cabecera-hoy] [data-aro-grande] .cab-ilus { animation: none; }
@media (prefers-reduced-motion: reduce) {
  [data-cabecera-hoy] .cab-m, [data-cabecera-hoy] .cab-texto > *, [data-cabecera-hoy] .cab-ilus { animation: none !important; }
}`;

// Una mancha: un degradado radial que se apaga solo (sin filtros de
// desenfoque, que en teléfonos viejos pesan).
const mancha = (color, extra) => ({ background: `radial-gradient(closest-side, ${color} 0%, ${color}00 100%)`, ...extra });

// La firma: el monograma del coach en grafito y su nombre.
export function FirmaCoach({ claro = false, compacta = false }) {
  return (
    <div data-firma-coach style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: compacta ? 10 : 14 }}>
      <span aria-hidden="true" style={{
        width: compacta ? 22 : 26, height: compacta ? 22 : 26, borderRadius: 99, background: TEXT, color: '#FFFFFF', flex: 'none',
        display: 'grid', placeItems: 'center', fontSize: compacta ? 12 : 12, fontWeight: 800, letterSpacing: '0.02em',
        boxShadow: '0 0 0 2px rgba(255,255,255,0.7)',
      }}>MM</span>
      <span style={{ fontSize: compacta ? 12.5 : 13.5, fontWeight: 600, color: claro ? '#FFFFFF' : '#4A4A48' }}>— Mauro, tu coach</span>
    </div>
  );
}

// `fondo={false}`: solo la letra (el Dash ya tiene sus manchas detrás).
// `voz.sub`: una línea de texto normal debajo de la frase.
// `voz.enLinea`: la frase en UNA línea (calendarios y galería), para que lo
// de abajo suba y se note que hay más.
// `aro`: { frac (0–1), centro, pie } — la gráfica clave de la sección, en un
// aro como los del Dash, al lado de la kettlebell; se llena al entrar.
// El espacio del objeto 3D, igual en todas las cabeceras: del mismo alto que
// el aro (60 px) y a su derecha, con la misma separación. Cada objeto se
// agranda hasta llenarlo sin pasarse (la kettlebell y la brújula, por alto;
// el plato y el libro, por ancho) y queda centrado en él.
const ESPACIO = { margen: 32, ancho: 68, alto: 54, separacion: 16, centro: 66 };
function lugarDelObjeto(caja) {
  const [l, t, r, b] = caja;
  const lado = Math.min(ESPACIO.ancho / (r - l), ESPACIO.alto / (b - t));
  return {
    lado,
    derecha: ESPACIO.margen + ESPACIO.ancho / 2 - lado * (1 - (l + r) / 2),
    arriba: ESPACIO.centro - lado * (t + b) / 2,
  };
}

// Con gráfica (las cabeceras de la visual nueva): el blob del módulo es el
// protagonista, con el aro en blanco encima, el objeto a dos colores y el
// número adentro, y el pie debajo.
const ARO_G = { blob: 122, tam: 92, grosor: 7, objAncho: 46, objAlto: 34 };
const DISCO = ARO_G.tam; // el círculo blanco completo; el avance va encima, en su borde
function lugarEnCaja(caja, ancho, alto) {
  const [l, t, r, b] = caja;
  const lado = Math.min(ancho / (r - l), alto / (b - t));
  return { lado, left: ancho / 2 - lado * (l + r) / 2, top: alto / 2 - lado * (t + b) / 2 };
}

export default function CabeceraHoy({ tema = 'entreno', voz, titulo, firma = false, fondo = true, sangria = '20px', arriba = '0px', ilustracion = true, aro = null, activo: activoProp = true, tituloComoSeccion = false, children }) {
  // `activo`: la sección está al frente. Todas las secciones quedan montadas
  // aunque no se vean (Alimentación por debajo; Dash, Entrenamiento y
  // Aprendizaje en su capa); cada vez que una vuelve al frente, el objeto y
  // el aro se vuelven a animar (se montan de nuevo).
  const enCapa = useCapaActiva();
  const activo = activoProp && enCapa;
  // Cuántas veces ha estado al frente. El objeto entra con su animación SOLO
  // la primera vez que se ve (después se queda quieto: repetirla en cada
  // cambio de módulo cansaba); el blob nunca se mueve. El aro sí se vuelve a
  // llenar cada vez (lo hace solo: ver useDesdeCero con la capa activa).
  const veces = useRef(activo ? 1 : 0);
  const [vez, setVez] = useState(0);
  const antes = useRef(activo);
  useEffect(() => { if (activo && !antes.current) { veces.current += 1; setVez(v => v + 1); } antes.current = activo; }, [activo]);
  const objetoAnima = activo && veces.current <= 1;
  const t = TEMAS[tema] || TEMAS.entreno;
  // La ilustración de la sección va a la derecha, cortada por el borde de la
  // pantalla; el texto deja su espacio para no pasar por encima.
  // El objeto de la sección, en 3D: la kettlebell, el plato, el libro o la
  // brújula, con su movimiento al entrar.
  const Ilus = fondo && ilustracion;
  const conAro = !!(Ilus && aro);
  const lugar = lugarDelObjeto(CAJA[tema] || CAJA.entreno);
  const grande = conAro;
  // Vista en prueba (A3): cifra en grafito e ícono de línea dentro del blob.
  const prueba = grande && enPrueba();
  const texto = (
    <div className="cab-texto" style={{ position: 'relative', paddingRight: Ilus && !grande ? (conAro ? 'min(46vw, 168px)' : 'min(30vw, 104px)') : 0, minHeight: !grande && conAro ? 118 : undefined, flex: grande ? 1 : undefined, minWidth: 0 }}>
      {voz?.etiqueta && (
        <div data-etiqueta style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.01em', color: TEXT_MUTED }}>{voz.etiqueta}</div>
      )}
      {voz ? (
        <h1 data-frase style={{
          // `tituloComoSeccion`: el mismo tamaño que el título de Dash, Entreno y
          // Comida (lo usa «Sobre el programa», para que Aprendizaje no se vea distinto).
          margin: voz.etiqueta ? '8px 0 0' : 0, fontSize: voz.enLinea ? 'clamp(18px, 5.6vw, 24px)' : (fondo && conAro) || tituloComoSeccion ? 'clamp(20px, 5.5vw, 24px)' : fondo ? 'clamp(24px, 6.8vw, 29px)' : 'clamp(27px, 7.6vw, 34px)', fontWeight: 800, lineHeight: 1.08,
          letterSpacing: '-0.03em', color: TEXT, textWrap: 'balance', maxWidth: 460,
        }}>
          {voz.a}{voz.b && <>{voz.enLinea ? ' ' : <br />}<span style={{ color: t.tinta }}>{voz.b}</span></>}
        </h1>
      ) : titulo && (
        <h1 style={{ margin: '8px 0 0', fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em', color: TEXT }}>{titulo}</h1>
      )}
      {/* `voz.tag`: Indispensable o Sugerido, pastilla ovalada debajo del título. */}
      {voz?.tag && <span data-tag={voz.tag.toLowerCase()} style={{ display: 'inline-block', margin: '8px 0 0', padding: '4px 11px', borderRadius: 999, fontSize: 12.5, fontWeight: 800, letterSpacing: '.01em', lineHeight: 1.2,
        ...(voz.tag === 'Indispensable' ? { background: '#FDE3CC', color: '#A94F12' } : { background: '#F3EEE6', color: '#C95F17' }) }}>{voz.tag}</span>}
      {voz?.sub && <p data-sub style={{ margin: '10px 0 0', fontSize: 16, lineHeight: 1.45, color: TEXT_MUTED, maxWidth: 460 }}>{voz.sub}</p>}
      {/* Sin la barra que aparecía al bajar con la sección y el % (se pidió quitarla). */}
      {prueba && <NumeroHeroe chico tema={tema} centro={aro.centro} pie={aro.pie} titulo={aro.titulo} alTocar={aro.alTocar} activo={false} />}
      {firma && <FirmaCoach compacta={fondo} />}
      {children}
    </div>
  );

  // La gráfica grande va EN LA MISMA FILA que el texto (antes iba encima,
  // posicionada aparte, y lo de abajo no sabía cuánto medía: en algunos
  // teléfonos el porcentaje chocaba con los botones). El texto queda
  // centrado a la altura de la gráfica, sin hueco debajo.
  const aroGrande = grande ? (() => {
    const dentro = lugarEnCaja(CAJA[tema] || CAJA.entreno, ARO_G.objAncho, ARO_G.objAlto);
    const color = COLOR_ARO[tema] || TEXT;
    const vidrio = blobVidrio();
    const blanco = fondoBlanco();
    return (
      // El blob del módulo (cuadrado curvo girado), y encima el aro en blanco
      // con el objeto de la sección a dos colores y el número adentro; el pie
      // queda debajo del blob, en gris. Va arriba de la fila (no centrado con
      // la frase): así queda siempre en el mismo sitio, cruzando un poco la
      // banda de arriba, tenga la frase dos líneas o cuatro.
      <div data-vez={vez} aria-hidden={aro.alTocar ? undefined : 'true'} data-ilus-cabecera={tema} data-aro-grande style={{ flex: 'none', alignSelf: 'flex-start', width: 138, marginTop: prueba ? -34 : -18, marginRight: `calc(15px - ${sangria})`, pointerEvents: 'none' }}>
        {/* Con `alTocar`, la gráfica es un botón: abre qué la compone. */}
        <div className="cab-ilus" data-aro-cabecera={tema} data-aro-tocar={aro.alTocar ? '1' : undefined}
          role={aro.alTocar ? 'button' : undefined} tabIndex={aro.alTocar ? 0 : undefined} aria-label={aro.alTocar ? `${aro.pie || aro.titulo || 'Tu semana'}: ${aro.centro}. Ver cómo se calcula` : undefined}
          onClick={aro.alTocar} onKeyDown={aro.alTocar ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aro.alTocar(); } } : undefined}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', animationDelay: '.1s', pointerEvents: aro.alTocar ? 'auto' : undefined, cursor: aro.alTocar ? 'pointer' : undefined }}>
          <div data-blob-cabecera style={{ position: 'relative', width: ARO_G.blob, height: ARO_G.blob }}>
            {/* Misma forma de siempre; el tono es un pastel del módulo y la
                sombra, suave, de su color. */}
            {/* Sin el cuadro de vidrio detrás del aro (dic 2026): no decía nada y le
                quitaba fuerza al dato. El blob queda para la marca: la entrada y
                los reconocimientos. */}
            {prueba ? null : vidrio
              ? <BlobVidrio tam={ARO_G.blob}
                  color={blanco && COLORES_MODULO[tema] ? hexDe(COLORES_MODULO[tema].p) : (MANCHA_VIDRIO[tema] || color)}
                  segundo={blanco && COLORES_MODULO[tema] ? hexDe(COLORES_MODULO[tema].q) : null} />
              : <Blob color={pastel(color)} sombraColor={color} tam={ARO_G.blob} />}
            {/* El relleno del aro: blanco sólido por dentro. Sin borde, sin sombra,
                sin blob ni vidrio. */}
            {prueba && <div data-aro-disco aria-hidden="true" style={{ position: 'absolute', left: (ARO_G.blob - DISCO) / 2, top: (ARO_G.blob - DISCO) / 2, width: DISCO, height: DISCO, borderRadius: '50%', background: '#FFFFFF' }} />}
            <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
              <CapaActiva.Provider value={activo}>
              <AnilloMarca plano limpio={prueba} frac={aro.frac} color={color} tam={ARO_G.tam} grosor={ARO_G.grosor} riel={vidrio ? rielVidrio(color) : 'rgba(255,255,255,0.85)'} etiqueta={aro.pie || aro.titulo}>
                {prueba ? (() => { const Ic = ICONO_BLOB[tema] || ChartBar; return (
                  <div data-icono-blob={tema} style={{ display: 'grid', placeItems: 'center', gap: 3 }}>
                    <Ic size={18} weight="fill" color={color} />
                    <div data-aro-centro style={{ fontSize: 30, fontWeight: 800, color: TEXT, letterSpacing: '-0.045em', fontVariantNumeric: 'normal', lineHeight: 0.9 }}>{aro.centro}</div>
                  </div>); })() : (
                <div style={{ display: 'grid', placeItems: 'center' }}>
                  <div style={{ position: 'relative', width: ARO_G.objAncho, height: ARO_G.objAlto }}>
                    <div style={{ position: 'absolute', left: dentro.left, top: dentro.top, width: dentro.lado, height: dentro.lado }}><ObjetoCabecera tema={tema} activo={objetoAnima} tono="dos" /></div>
                  </div>
                  <div data-aro-centro style={{ marginTop: 1, fontSize: 18, fontWeight: 800, color, letterSpacing: '-0.02em', fontVariantNumeric: 'normal', lineHeight: 1 }}>{aro.centro}</div>
                </div>)}
              </AnilloMarca>
              </CapaActiva.Provider>
            </div>
          </div>
          {aro.pie && !prueba && <div data-aro-pie style={{ marginTop: 8, fontSize: 12, fontWeight: 600, color: TEXT_MUTED, textAlign: 'center', lineHeight: 1.25 }}>{aro.pie}</div>}
        </div>
      </div>
    );
  })() : null;

  if (!fondo) {
    return (
      <div data-cabecera-hoy={tema} style={{ position: 'relative', margin: '0 0 18px', padding: '16px 0 4px' }}>
        <style>{CSS}</style>
        {texto}
      </div>
    );
  }
  const cm = fondoBlanco() && COLORES_MODULO[tema];
  const tm = cm ? { ...t, base: 'transparent', m1: aclarar(cm.p, (tema === 'entreno' ? 0.42 : 0.36) * INTENSIDAD_FONDO), m2: aclarar(cm.q, 0.22 * INTENSIDAD_FONDO), m3: null, m4: null } : t;
  return (
    <div data-cabecera-hoy={tema} style={{
      position: 'relative',
      margin: `calc(-1 * ${arriba}) calc(-1 * ${sangria}) ${grande ? 2 : 14}px`,
      padding: `calc(${arriba} + ${grande ? 16 : 26}px) ${sangria} ${grande ? 0 : 6}px`,
    }}>
      <style>{CSS}</style>
      {/* Las manchas: detrás del mensaje, se apagan hacia abajo. Con el fondo
          blanco (a prueba): sobre blanco, solo el color del módulo y el
          segundo, muy suave. */}
      <div aria-hidden="true" style={{
        position: 'absolute', inset: '0 0 -48px 0', overflow: 'hidden', pointerEvents: 'none', background: tm.base,
        WebkitMaskImage: 'linear-gradient(180deg, #000 0%, #000 55%, transparent 100%)',
        maskImage: 'linear-gradient(180deg, #000 0%, #000 55%, transparent 100%)',
      }}>
        <div className="cab-m cab-m1" style={mancha(tm.m1, { width: '95vw', height: '95vw', maxWidth: 520, maxHeight: 520, top: '-10%', right: '-32%' })} />
        <div className="cab-m cab-m2" style={mancha(tm.m2, { width: '80vw', height: '80vw', maxWidth: 440, maxHeight: 440, bottom: '-22%', left: '-34%' })} />
        {tm.m3 && <div className="cab-m cab-m3" style={mancha(tm.m3, { width: '58vw', height: '58vw', maxWidth: 320, maxHeight: 320, bottom: '-6%', right: '-20%', opacity: 0.75 })} />}
        {tm.m4 && <div className="cab-m cab-m4" style={mancha(tm.m4, { width: '62vw', height: '62vw', maxWidth: 340, maxHeight: 340, top: '-18%', left: '18%', opacity: 0.8 })} />}
      </div>
      {/* La banda delgada: solo detrás de la barra de arriba, borde curvo. */}
      {t.banda && <div aria-hidden="true" data-banda style={{
        '--banda-tope': bandaSuave(t.banda[0]), position: 'absolute', top: 0, left: 0, right: 0, height: `calc(${arriba} + 14px)`, pointerEvents: 'none',
        background: `linear-gradient(180deg, ${bandaSuave(t.banda[0])} 0%, ${bandaSuave(t.banda[1])} 100%)`,
        WebkitMaskImage: 'radial-gradient(ellipse 60% 18px at 50% 100%, transparent 97%, #000 100%)',
        maskImage: 'radial-gradient(ellipse 60% 18px at 50% 100%, transparent 97%, #000 100%)',
      }} />}
      {Ilus && !grande && (
        <div key={vez} aria-hidden="true" data-ilus-cabecera={tema} style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
          <div style={{
            // El objeto, metido en su espacio (mismo alto que el aro) y
            // centrado en él: igual en todas las cabeceras.
            position: 'absolute', right: lugar.derecha, top: `calc(${arriba} + ${lugar.arriba}px)`, width: lugar.lado, height: lugar.lado,
          }}><ObjetoCabecera tema={tema} activo={objetoAnima} /></div>
          {conAro && (
            <div className="cab-ilus" data-aro-cabecera={tema} data-aro-tocar={aro.alTocar ? '1' : undefined}
              role={aro.alTocar ? 'button' : undefined} onClick={aro.alTocar} style={{
              // A su izquierda, a la misma altura y con la misma separación en
              // todas las cabeceras. Plano: un color, riel casi blanco.
              position: 'absolute', right: ESPACIO.margen + ESPACIO.ancho + ESPACIO.separacion - 12,
              top: `calc(${arriba} + ${ESPACIO.centro - 30}px)`, width: 84,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, animationDelay: '.16s',
              pointerEvents: aro.alTocar ? 'auto' : undefined, cursor: aro.alTocar ? 'pointer' : undefined,
            }}>
              <AnilloMarca plano frac={aro.frac} color={COLOR_ARO[tema] || TEXT} tam={60} grosor={7} riel="rgba(255,255,255,0.9)" etiqueta={aro.pie || aro.titulo}>
                <div style={{ fontSize: 15, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em', fontVariantNumeric: 'normal' }}>{aro.centro}</div>
              </AnilloMarca>
              {aro.pie && <div data-aro-pie style={{ fontSize: 12, fontWeight: 500, color: TEXT_MUTED, textAlign: 'center', lineHeight: 1.2 }}>{aro.pie}</div>}
            </div>
          )}
        </div>
      )}
      {prueba ? (
        // A3: la frase y su pie a la izquierda; el blob, con la cifra, arriba a
        // la derecha tocando la franja. Los botones van debajo, en su barrita.
        <div data-fila-cabecera data-fila-heroe style={{ position: 'relative', display: 'flex', alignItems: 'flex-start', gap: 10 }}>{texto}{aroGrande}</div>
      ) : grande ? <div data-fila-cabecera style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 10 }}>{texto}{aroGrande}</div> : texto}
    </div>
  );
}
