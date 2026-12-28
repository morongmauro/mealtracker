// ─────────────────────────────────────────────────────────────────────────
// APRENDIZAJE · «Acerca del programa» (visual nueva)
//
// Reemplaza al «Onboarding» del centro. El onboarding de verdad es lo que el
// coach le explica al cliente más el recorrido guiado de la app; esto es la
// referencia del MÉTODO, para leer y volver: la idea, los cuatro pilares, las
// seis fases del trayecto (con la fase en la que va, que el coach lleva en
// su Journey del CRM), las preguntas frecuentes y las aclaraciones.
// Habla de UNA sola app (ya no «la de entrenamiento» y «la de comida»).
//
// Lo que lee cuenta en su avance (y el coach lo ve en el CRM): al pasar por
// los pilares, el trayecto y las preguntas se marca en el centro con las
// mismas claves que usaba el onboarding (programa, journey, faq).
// ─────────────────────────────────────────────────────────────────────────
import { BarraBusca } from './BuscaFiltro.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, CaretDown, CaretRight, CaretLeft, Compass, ArrowRight, X } from '@phosphor-icons/react';
import CabeceraHoy from './CabeceraHoy.jsx';
import FotoCoach from './FotoCoach.jsx';
import { registrarLectura } from './aprendizaje.js';
import { api } from './entrenoDatos.js';
import { TEXT, TEXT_MUTED, TEXT_LIGHT, SECCION } from './theme.js';

const N = SECCION.aprende;
const SOMBRA = '0 1px 2px rgba(40,40,30,0.04), 0 6px 16px rgba(60,60,40,0.06)';

const PILARES = [
  { titulo: 'Entrenamiento', foto: 'entreno', boton: ['Ver mi entreno de hoy', 'entreno'], frase: 'Progresar sin comprometer la recuperación.',
    texto: 'Empezamos con la intensidad adecuada y ajustamos el estímulo según tu desempeño. Entrenas de 3 a 6 días por semana, en sesiones de 45 a 90 minutos. Los primeros días construyen la base: asimilar pesos, mejorar la técnica y preparar el cuerpo.',
    esencia: ['3 a 6 días por semana, de 45 a 90 minutos', 'Bloques de movilidad, fuerza, core y cardio', 'El estímulo se ajusta según tu desempeño'] },
  { titulo: 'Alimentación', foto: 'comida', boton: ['Ver mi comida de hoy', 'comida'], frase: 'No es restricción. Es gestión.',
    texto: 'No sigues menús rígidos: aprendes a tomar decisiones alineadas con tu objetivo. Tienes una meta nutricional diaria y, en la app, el registro de lo que comes, recetas que encajan en tu meta y la guía de alimentación.',
    esencia: ['Una meta diaria, no un menú', 'Consistencia antes que perfección', 'Registro, recetas y guía en la app'] },
  { titulo: 'Seguimiento', foto: 'seguimiento', boton: ['Ver cómo voy', 'dash'], frase: 'Decidir con datos, no con percepción.',
    texto: 'Lo que entrenas y lo que comes queda registrado, y esos datos los usamos los dos: tú para ver tu avance real y yo para ajustar tu proceso con criterio, no a ciegas.',
    esencia: ['Entreno: pesos, repeticiones y esfuerzo', 'Comida: lo que comes frente a tu meta', 'Cada mes: peso, % de grasa y fotos (la app te avisa)'] },
  { titulo: 'Tu entorno', foto: 'entorno', boton: ['Ver el recorrido de la app', 'recorrido'], frase: 'Todo en un solo lugar.',
    texto: 'En la app tienes tu entrenamiento, tu alimentación, tu aprendizaje y tu Dash con tu avance. Y desde el Dash me escribes por WhatsApp cuando tengas una duda o necesites un ajuste.',
    esencia: ['Entrenamiento: rutinas, videos y calendario', 'Alimentación: registro, recetas y tu meta', 'Aprendizaje y Dash: lo que lees y cómo vas'] },
];

// Los mismos nombres que ve el coach en el Journey del CRM (journey.js).
const FASES = [
  { n: '00', nombre: 'Diagnóstico', idea: 'Entendemos tu contexto y definimos objetivos.',
    haces: 'Participas en la entrevista inicial y compartes tu contexto: trabajo, horarios, hábitos y lo que quieres lograr. Alineamos expectativas y definimos objetivos según tu realidad.',
    resultado: 'Sabes dónde estás y hacia dónde vas.' },
  { n: '01', nombre: 'Activación', idea: 'Entras a la app y entiendes cómo está organizado todo.',
    haces: 'Recibes tu acceso, entras a la app y haces el recorrido guiado. Lees «Acerca del programa» para entender cómo funciona tu proceso.',
    resultado: 'Claridad para empezar. No improvisas.' },
  { n: '02', nombre: 'Aprendizaje', idea: 'Comprendes la lógica del método.',
    haces: 'Registras tu punto de partida (fotos y composición corporal). Revisas la estructura de tus rutinas y los videos de cada ejercicio para entender postura y ejecución. Conoces tu meta del día, el registro de comidas y las recetas.',
    resultado: 'Mejor ejecución, menos errores y más conexión con tu proceso.' },
  { n: '03', nombre: 'Ejecución', idea: 'Aplicas el método en tu entrenamiento, tu alimentación y tus hábitos.',
    haces: 'Inicias el ciclo y registras pesos y repeticiones en cada sesión. Te concentras en postura, ejecución, fuerza y rango de movilidad. Registras lo que comes frente a tu meta, mejoras hábitos y respetas los descansos.',
    resultado: 'Empiezas a notar las primeras mejoras.' },
  { n: '04', nombre: 'Criterio', idea: 'Interpretas tus datos y decides con criterio.',
    haces: 'Me envías videos de tu ejecución para revisión técnica. Participas en los seguimientos con información útil. Actualizas composición corporal y fotos cada mes. Gestionas tu alimentación de forma activa.',
    resultado: 'Mejoras reales: más fuerza, resistencia y movilidad, y cambios en tu composición corporal.' },
  { n: '05', nombre: 'Sostenibilidad', idea: 'El método se vuelve parte natural de tu vida.',
    haces: 'Ajustas entrenamiento y alimentación según trabajo, viajes y eventos, y mantienes la estructura en el día a día.',
    resultado: 'Sabes entrenar, alimentarte y adaptarte a tu realidad sin perder el rumbo.' },
];

const PREGUNTAS = [
  ['Proceso', '¿Qué resultados puedo esperar y en qué orden?', 'Primero mejoras en cómo te mueves y controlas tu cuerpo; después, en rendimiento y consistencia. Los cambios físicos llegan cuando el proceso se sostiene en el tiempo.'],
  ['Proceso', '¿Por qué no cambiamos la rutina todas las semanas?', 'Porque el cuerpo necesita repetir el estímulo para adaptarse y progresar. Es un principio fisiológico.'],
  ['Proceso', '¿Qué es un objetivo bien planteado en este programa?', 'No es solo cambiar tu físico: es mejorar tu composición corporal mientras desarrollas fuerza, movilidad, resistencia, agilidad y control. Si mejora cómo funciona tu cuerpo, el resultado se sostiene.'],
  ['Entrenamiento', '¿Cómo sé si estoy usando bien los videos?', 'Si puedes replicar la posición, el rango y el ritmo del ejercicio sin improvisar. El video no es una referencia: es la instrucción de ejecución.'],
  ['Entrenamiento', '¿Y si un ejercicio no me activa como debería?', 'Antes de cambiarlo, revisemos cómo lo estás haciendo. En la mayoría de casos no es el ejercicio, es la ejecución.'],
  ['Entrenamiento', '¿Qué significa «hacer bien una sesión»?', 'Completarla respetando el orden, la intención y la calidad de cada ejercicio. No es terminar rápido ni sudar más: es ejecutar como está planteado.'],
  ['Entrenamiento', '¿Cuándo subo el peso o la dificultad?', 'Cuando completas las series con control en todas las repeticiones. Si la postura o el control se comprometen, todavía no es el momento.'],
  ['Entrenamiento', '¿Por qué registrar cada sesión?', 'Porque el programa se ajusta con datos, no con percepción. Sin registro no hay criterio para progresar.'],
  ['Alimentación', '¿Qué es cumplir mi meta nutricional del día?', 'No es comer perfecto: es acercarte lo suficiente a tu objetivo para sostener el proceso. La precisión absoluta no hace falta; la consistencia sí.'],
  ['Alimentación', '¿Cómo uso las recetas sin depender de ellas?', 'Como guía, no como obligación. La idea es que aprendas a repetir estructuras, no a seguir platos exactos.'],
  ['Alimentación', 'Como saludable y no veo resultados. ¿Por qué?', 'Porque el progreso lo define el balance de energía: lo que comes frente a lo que gastas. Puedes elegir alimentos saludables en cantidades que no corresponden a tu objetivo. No es solo qué comes: es cuánto y con qué intención.'],
  ['Alimentación', '¿Y si no puedo cumplir la semana completa?', 'Mantienes las sesiones clave y lo mínimo para no romper la continuidad. El plan se adapta, pero no se abandona.'],
  ['Proceso', '¿Qué define que alguien aproveche el programa?', 'Que deje de improvisar. Quien ejecuta la estructura como está planteada, progresa.'],
];

const ACLARACIONES = [
  'Cualquier molestia, lesión o cambio en tu salud: avísame de inmediato.',
  'El programa es una suscripción mensual desde tu fecha de inicio.',
  'Si decides retirarte, avísame antes de tu fecha de corte para que no se cobre el mes siguiente.',
  'Puedes pausar por viaje o por una condición médica.',
  'El acceso a la app y al contenido es personal e intransferible.',
];

const INDICE = [['metodo', 'El método'], ['trayecto', 'Tu trayecto'], ['pilares', 'Pilares'], ['preguntas', 'Preguntas'], ['recorrido', 'La app'], ['aclaraciones', 'Aclaraciones']];
// De la pieza que pide el resto de la app (hub:programa…) a su parte aquí.
const PARTE_DE = { programa: 'pilares', journey: 'trayecto', faq: 'preguntas', recorrido: 'recorrido' };

export default function AcercaPrograma({ nombre, parte, alRecorrido, alSeccion, arriba }) {
  const raiz = useRef(null);
  // En qué fase va (0–5) y la que está mirando. Mientras llega, sin marcar.
  const [voy, setVoy] = useState(null);
  const [mira, setMira] = useState(null);
  const [pilar, setPilar] = useState(null);
  const [todas, setTodas] = useState(false);
  useEffect(() => {
    let vivo = true;
    api.trayecto(nombre).then(x => { if (vivo && x && Number.isInteger(x.fase) && FASES[x.fase]) setVoy(x.fase); }).catch(() => {});
    return () => { vivo = false; };
  }, [nombre]);
  const fase = mira != null ? mira : voy != null ? voy : 0;
  const [filtro, setFiltro] = useState('Todas');
  const [abierta, setAbierta] = useState(null);
  // Buscador + filtros (como en Recetas): en vez de la fila de botoncitos.
  const [busca, setBusca] = useState('');
  const [hojaFiltros, setHojaFiltros] = useState(false);

  // Ir a la parte pedida (desde «Hoy» de Aprendizaje o desde el Dash).
  useEffect(() => {
    const id = PARTE_DE[parte] || parte;
    if (!id) return;
    const t = setTimeout(() => {
      const el = raiz.current && raiz.current.querySelector(`[data-parte="${id}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => clearTimeout(t);
  }, [parte]);

  // Lo que pasa por la pantalla cuenta como leído.
  useEffect(() => {
    if (!raiz.current || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver((ents) => ents.forEach(e => {
      if (!e.isIntersecting) return;
      const k = e.target.getAttribute('data-lectura');
      registrarLectura(nombre, 'hub', k, { programa: 'Cómo funciona el programa', journey: 'Tu trayecto', faq: 'Preguntas frecuentes' }[k]);
      obs.unobserve(e.target);
    }), { threshold: 0.25 });
    raiz.current.querySelectorAll('[data-lectura]').forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, [nombre]);

  const ir = (id) => {
    const el = raiz.current && raiz.current.querySelector(`[data-parte="${id}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const preguntas = PREGUNTAS.filter(p => filtro === 'Todas' || p[0] === filtro);
  const aLaVista = todas || filtro !== 'Todas' ? preguntas : preguntas.slice(0, 3);
  const llano = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const q = llano(busca).trim();
  const halladas = q ? PREGUNTAS.filter(([, pq, r]) => llano(pq).includes(q) || llano(r).includes(q)) : [];
  const partesHalladas = q ? INDICE.filter(([, t]) => llano(t).includes(q)) : [];

  return (
    <div ref={raiz} data-acerca-programa style={{ maxWidth: 560, margin: '0 auto', padding: '0 20px', paddingTop: arriba, paddingBottom: 'calc(110px + env(safe-area-inset-bottom, 0px))' }}>
      {/* Sin curva, como Videos: la cabecera curva es de Lecturas. */}
      <CabeceraHoy tema="aprende" fondo={false} tituloComoSeccion voz={{
        etiqueta: 'Acerca del programa', a: 'Tu progreso,', b: 'con método.',
        sub: 'Cómo funciona tu proceso: qué hacemos, en qué orden y qué te toca a ti.',
      }} />

      {/* Buscador y filtros (antes, una fila de botoncitos para saltar a cada parte). */}
      <BarraBusca data-busca-programa valor={busca} alCambiar={setBusca} placeholder="Buscar" nFiltros={filtro !== 'Todas' ? 1 : 0}
        alFiltros={() => setHojaFiltros(true)} acento={N.base} estilo={{ margin: '4px 0 6px' }} />
      {q && (
        <div data-resultados-programa style={{ ...tarjeta, marginTop: 8 }}>
          {!halladas.length && !partesHalladas.length && <div style={{ fontSize: 15, color: TEXT_MUTED }}>Nada con «{busca.trim()}».</div>}
          {partesHalladas.map(([id, t]) => (
            <button key={id} onClick={() => { setBusca(''); ir(id); }} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, border: 0, background: 'transparent', padding: '10px 0', fontFamily: 'inherit', fontSize: 15.5, fontWeight: 700, color: TEXT, cursor: 'pointer', textAlign: 'left' }}>
              <span style={{ flex: 1 }}>{t}</span><ArrowRight size={16} color={TEXT_LIGHT} />
            </button>
          ))}
          {halladas.map(([, pq, r]) => (
            <div key={pq} style={{ padding: '10px 0', borderTop: '1px solid #EFEBE3' }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: TEXT, lineHeight: 1.35 }}>{pq}</div>
              <p style={{ fontSize: 14.5, lineHeight: 1.5, color: TEXT_MUTED, margin: '6px 0 0' }}>{r}</p>
            </div>
          ))}
        </div>
      )}
      {filtro !== 'Todas' && !q && (
        <div style={{ margin: '8px 2px 0', fontSize: 14, color: TEXT_MUTED }}>Preguntas: <b style={{ color: TEXT }}>{filtro}</b>{' '}
          <button onClick={() => setFiltro('Todas')} style={{ border: 0, background: 'none', padding: '0 0 0 6px', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: N.ink, textDecoration: 'underline', cursor: 'pointer' }}>Quitar</button>
        </div>
      )}
      {/* Por encima de todo (también de la barra de abajo): va directo al body. */}
      {hojaFiltros && createPortal(
        <div data-hoja-filtros-programa onClick={(e) => { if (e.target === e.currentTarget) setHojaFiltros(false); }} style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(31,31,31,.38)', fontFamily: 'inherit', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          <div role="dialog" aria-label="Filtros del programa" style={{ width: '100%', maxWidth: 560, maxHeight: '75vh', overflow: 'auto', background: '#F3F1EB', borderRadius: '26px 26px 0 0', padding: '14px 20px calc(24px + env(safe-area-inset-bottom, 0px))' }}>
            <div style={{ width: 40, height: 5, borderRadius: 12, background: '#D6D1C7', margin: '0 auto 12px' }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 18, fontWeight: 800, color: TEXT }}>Ir a y filtrar</span>
              <button onClick={() => setHojaFiltros(false)} aria-label="Cerrar" style={{ border: 0, background: 'rgba(118,118,128,.16)', borderRadius: 99, width: 30, height: 30, display: 'grid', placeItems: 'center', cursor: 'pointer' }}><X size={14} /></button>
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 800, letterSpacing: '.05em', textTransform: 'uppercase', color: TEXT_MUTED, margin: '16px 0 8px' }}>Ir a una parte</div>
            <div style={{ display: 'grid', gap: 8 }}>
              {INDICE.map(([id, t]) => (
                <button key={id} onClick={() => { setHojaFiltros(false); setTimeout(() => ir(id), 60); }} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', border: '1.5px solid #DDD6CA', background: '#fff', borderRadius: 20, padding: '13px 14px', fontFamily: 'inherit', fontSize: 16, fontWeight: 650, color: TEXT, cursor: 'pointer' }}>
                  <span style={{ flex: 1 }}>{t}</span><ArrowRight size={16} color={TEXT_LIGHT} />
                </button>
              ))}
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 800, letterSpacing: '.05em', textTransform: 'uppercase', color: TEXT_MUTED, margin: '18px 0 8px' }}>Preguntas frecuentes · tema</div>
            <div style={{ display: 'grid', gap: 8 }}>
              {['Todas', 'Proceso', 'Entrenamiento', 'Alimentación'].map(f => (
                <button key={f} aria-pressed={filtro === f} onClick={() => { setFiltro(f); setAbierta(null); }} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left', border: `1.5px solid ${filtro === f ? N.base : '#DDD6CA'}`, background: '#fff', borderRadius: 20, padding: '13px 14px', fontFamily: 'inherit', fontSize: 16, fontWeight: 650, color: TEXT, cursor: 'pointer' }}>
                  <i style={{ width: 20, height: 20, borderRadius: '50%', border: `2px solid ${filtro === f ? N.base : '#C9C2B6'}`, background: filtro === f ? N.base : 'transparent', boxShadow: filtro === f ? 'inset 0 0 0 4px #fff' : 'none', flex: 'none', boxSizing: 'border-box' }} />{f}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
              <button onClick={() => setHojaFiltros(false)} style={{ border: 0, background: '#1F1F1F', color: '#fff', borderRadius: 99, fontFamily: 'inherit', fontSize: 16, fontWeight: 800, padding: '12px 26px', cursor: 'pointer' }}>Listo</button>
            </div>
          </div>
        </div>, document.body
      )}

      {/* 1 · La idea: la foto con el lema y la frase del método */}
      <section data-parte="metodo" style={{ marginTop: 16, scrollMarginTop: 80 }}>
        <div style={{ position: 'relative', height: 'clamp(210px, 58vw, 280px)', borderRadius: 26, overflow: 'hidden', background: '#1F1F1F', color: '#fff' }}>
          <img src="/rutinas/upper.webp" alt="" decoding="async" style={fotoLlena} />
          <span aria-hidden="true" style={velo} />
          <div style={{ position: 'absolute', left: 20, right: 20, bottom: 18 }}>
            <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.04 }}>Moverse bien,<br />verse bien.</div>
            <div style={{ fontSize: 15, lineHeight: 1.4, marginTop: 8 }}>Entrenamiento, alimentación y descanso como un solo sistema.</div>
          </div>
        </div>
        <p style={{ fontSize: 16, lineHeight: 1.5, margin: '14px 2px 0', color: TEXT_MUTED }}>
          <b style={{ color: TEXT, fontWeight: 700 }}>Se acabó la improvisación.</b> Cada rutina, cada meta y cada registro responde a esa lógica. Tu parte no es hacerlo perfecto: es entender cómo funciona y ejecutarlo con criterio.
        </p>
      </section>

      {/* 2 · El trayecto: en qué fase va, y qué se hace en cada una */}
      <section data-parte="trayecto" data-lectura="journey" style={parteSt}>
        <h2 style={titulo}>Tu trayecto</h2>
        <div style={{ ...tarjeta, padding: '14px 16px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {FASES.map((f, i) => {
              const hecha = voy != null && i < voy, aqui = i === voy, vista = i === fase;
              return (
                <React.Fragment key={f.n}>
                  {i > 0 && <span aria-hidden="true" style={{ flex: 1, height: 3, background: voy != null && i <= voy ? '#1F1F1F' : '#E4E0D7' }} />}
                  <button type="button" data-fase={i} data-aqui={aqui ? '' : undefined} aria-pressed={vista} aria-label={`Fase ${i + 1}, ${f.nombre}${aqui ? ': vas aquí' : hecha ? ': lista' : ''}`} onClick={() => setMira(i)}
                    style={{ flex: 'none', width: 44, height: 44, margin: '0 -7px', border: 0, padding: 0, background: 'none', display: 'grid', placeItems: 'center', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
                    <span style={{ width: 30, height: 30, borderRadius: 99, display: 'grid', placeItems: 'center', fontSize: 14, fontWeight: 750, boxSizing: 'border-box',
                      background: aqui ? '#F2C94C' : hecha ? '#1F1F1F' : '#EFEBE3', color: hecha ? '#fff' : aqui ? TEXT : '#5F5F64',
                      outline: vista ? '2px solid #1F1F1F' : 'none', outlineOffset: 2 }}>{hecha ? <Check size={14} weight="bold" /> : i + 1}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
          <div data-fase-detalle aria-live="polite" style={{ marginTop: 14 }}>
            <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.022em', color: TEXT }}>{fase === voy ? `Vas en ${FASES[fase].nombre}` : FASES[fase].nombre}</div>
            <p style={{ fontSize: 16, lineHeight: 1.45, color: TEXT, margin: '4px 0 0' }}>{FASES[fase].idea}</p>
            <div style={{ fontSize: 14, fontWeight: 700, color: TEXT_MUTED, marginTop: 14 }}>Lo que haces tú</div>
            <p style={{ fontSize: 16, lineHeight: 1.5, color: '#3A3A3C', margin: '3px 0 0' }}>{FASES[fase].haces}</p>
            <div style={{ fontSize: 14, fontWeight: 700, color: TEXT_MUTED, marginTop: 14 }}>Lo que consigues</div>
            <p style={{ fontSize: 16, lineHeight: 1.45, fontWeight: 650, color: TEXT, margin: '3px 0 0' }}>{FASES[fase].resultado}</p>
          </div>
        </div>
      </section>

      {/* 3 · Los pilares: se tocan y se abren completos */}
      <section data-parte="pilares" data-lectura="programa" style={parteSt}>
        <h2 style={titulo}>Los cuatro pilares</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {PILARES.map((p, i) => (
            <button key={p.titulo} type="button" data-pilar onClick={() => setPilar(i)} style={{ position: 'relative', minHeight: 168, border: 0, padding: '64px 14px 14px', borderRadius: 22, overflow: 'hidden', background: '#1F1F1F', color: '#fff', textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
              <img src={`/programa/${p.foto}.webp`} alt="" loading="lazy" decoding="async" style={fotoLlena} />
              <span aria-hidden="true" style={velo} />
              <span aria-hidden="true" style={{ position: 'absolute', right: 10, top: 10, width: 30, height: 30, borderRadius: 99, background: 'rgba(255,255,255,.94)', color: TEXT, display: 'grid', placeItems: 'center' }}><CaretRight size={14} weight="bold" /></span>
              <span style={{ position: 'relative', fontSize: 17, fontWeight: 800, letterSpacing: '-0.02em' }}>{p.titulo}</span>
              <span style={{ position: 'relative', fontSize: 14, lineHeight: 1.32, marginTop: 3 }}>{p.frase}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 4 · Preguntas frecuentes */}
      <section data-parte="preguntas" data-lectura="faq" style={parteSt}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, marginBottom: 6 }}>
          <h2 style={{ ...titulo, margin: '0 2px' }}>Preguntas frecuentes{filtro !== 'Todas' ? `: ${filtro}` : ''}</h2>
          {filtro === 'Todas' && <button type="button" data-preguntas-todas onClick={() => setTodas(!todas)} style={{ border: 0, background: 'none', padding: '0 2px', minHeight: 44, fontFamily: 'inherit', fontSize: 15, fontWeight: 650, color: '#2F6CC4', cursor: 'pointer', whiteSpace: 'nowrap' }}>{todas ? 'Ver menos' : 'Ver todas'}</button>}
        </div>
        <div style={{ ...tarjeta, padding: '2px 16px' }}>
          {aLaVista.map(([cat, q, r], i) => <Pliegue key={q} q={q} on={abierta === q} ultimo={i === aLaVista.length - 1} alTocar={() => setAbierta(abierta === q ? null : q)}><p style={{ fontSize: 16, lineHeight: 1.5, color: '#3A3A3C', margin: 0 }}>{r}</p></Pliegue>)}
        </div>
      </section>

      {/* 5 · Aclaraciones y el recorrido de la app */}
      <section data-parte="aclaraciones" style={{ marginTop: 12, scrollMarginTop: 80 }}>
        <div style={{ ...tarjeta, padding: '2px 16px' }}>
          <Pliegue q="Aclaraciones" on={abierta === 'Aclaraciones'} ultimo alTocar={() => setAbierta(abierta === 'Aclaraciones' ? null : 'Aclaraciones')}>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 10 }}>
              {ACLARACIONES.map(a => <li key={a} style={{ position: 'relative', paddingLeft: 18, fontSize: 16, lineHeight: 1.45, color: '#3A3A3C' }}><i aria-hidden="true" style={{ position: 'absolute', left: 0, top: 8, width: 7, height: 7, borderRadius: 99, background: '#F2C94C' }} />{a}</li>)}
            </ul>
          </Pliegue>
        </div>
      </section>
      <section data-parte="recorrido" style={{ marginTop: 12, scrollMarginTop: 80 }}>
        <button data-abrir-recorrido onClick={alRecorrido} style={{ ...tarjeta, width: '100%', textAlign: 'left', border: 0, cursor: 'pointer', fontFamily: 'inherit', color: TEXT, display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ width: 44, height: 44, borderRadius: 99, background: '#1F1F1F', color: '#fff', display: 'grid', placeItems: 'center', flex: 'none' }}><Compass size={24} weight="bold" /></span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 17, fontWeight: 750, letterSpacing: '-0.015em', lineHeight: 1.2 }}>Recorrido de la app</span>
            <span style={{ display: 'block', fontSize: 14, color: TEXT_MUTED, marginTop: 3 }}>Qué hay en cada sección, en 2 minutos.</span>
          </span>
          <CaretRight size={18} weight="bold" color="#5F5F64" style={{ flex: 'none' }} />
        </button>
      </section>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '26px 4px 0' }}>
        <FotoCoach lado={60} />
        <div>
          <div style={{ fontSize: 17, fontWeight: 750, letterSpacing: '-0.015em', color: TEXT }}>Mauro Morón, tu coach</div>
          <div style={{ fontSize: 14, color: TEXT_MUTED, marginTop: 2 }}>ISSA Training and Nutrition Coach</div>
        </div>
      </div>

      {pilar != null && <HojaPilar p={PILARES[pilar]} alCerrar={() => setPilar(null)} alIr={() => { const d = PILARES[pilar].boton[1]; setPilar(null); if (d === 'recorrido') alRecorrido(); else if (alSeccion) alSeccion(d); }} />}
    </div>
  );
}

// Una pregunta que se abre en su sitio.
function Pliegue({ q, on, ultimo, alTocar, children }) {
  return (
    <div style={{ borderBottom: ultimo ? 0 : '1px solid #E8E4DA' }}>
      <button type="button" onClick={alTocar} aria-expanded={on} style={{ width: '100%', minHeight: 54, display: 'flex', alignItems: 'center', gap: 10, padding: '13px 0', border: 0, background: 'transparent', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
        <span style={{ flex: 1, fontSize: 16, fontWeight: 650, color: TEXT, lineHeight: 1.35 }}>{q}</span>
        <CaretDown size={17} weight="bold" color="#5F5F64" style={{ flex: 'none', transform: on ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
      </button>
      {on && <div className="fade-up" style={{ padding: '0 0 16px' }}>{children}</div>}
    </div>
  );
}

// Un pilar abierto: la foto, el texto completo, lo esencial y el botón que
// lleva a usarlo. Se cierra con «Programa», con Escape o con Atrás del lector.
function HojaPilar({ p, alCerrar, alIr }) {
  const caja = useRef(null);
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') alCerrar(); };
    document.addEventListener('keydown', k);
    if (caja.current) caja.current.focus({ preventScroll: true });
    return () => document.removeEventListener('keydown', k);
    /* eslint-disable-next-line */
  }, []);
  return createPortal(
    <div ref={caja} tabIndex={-1} data-hoja-pilar role="dialog" aria-modal="true" aria-label={p.titulo} className="fade-up" style={{ position: 'fixed', inset: 0, zIndex: 200, overflowY: 'auto', background: '#F7F6F2', color: TEXT, fontFamily: 'inherit', outline: 'none' }}>
      <div style={{ maxWidth: 560, margin: '0 auto', paddingBottom: 'calc(32px + env(safe-area-inset-bottom, 0px))' }}>
        <div style={{ position: 'relative', height: 'clamp(280px, 80vw, 380px)', background: '#1F1F1F', color: '#fff', overflow: 'hidden' }}>
          <img src={`/programa/${p.foto}.webp`} alt="" style={fotoLlena} />
          <span aria-hidden="true" style={velo} />
          <button type="button" data-cerrar-pilar onClick={alCerrar} style={{ position: 'absolute', left: 16, top: 'calc(14px + env(safe-area-inset-top, 0px))', minHeight: 44, border: 0, borderRadius: 99, padding: '0 17px 0 12px', background: '#fff', color: TEXT, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}><CaretLeft size={16} weight="bold" />Programa</button>
          <div style={{ position: 'absolute', left: 20, right: 20, bottom: 20 }}>
            <div style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.05 }}>{p.titulo}</div>
            <div style={{ fontSize: 16, lineHeight: 1.4, marginTop: 5 }}>{p.frase}</div>
          </div>
        </div>
        <div style={{ padding: '22px 20px 0' }}>
          <p style={{ fontSize: 17, lineHeight: 1.55, margin: 0, color: '#3A3A3C' }}>{p.texto}</p>
          <ul style={{ listStyle: 'none', padding: 0, margin: '22px 0 0', display: 'grid', gap: 14 }}>
            {p.esencia.map(e => (
              <li key={e} style={{ display: 'flex', gap: 12, fontSize: 16.5, fontWeight: 600, lineHeight: 1.4 }}>
                <span style={{ flex: 'none', width: 24, height: 24, borderRadius: 99, background: '#1F1F1F', color: '#fff', display: 'grid', placeItems: 'center' }}><Check size={13} weight="bold" /></span>{e}
              </li>
            ))}
          </ul>
          <button type="button" data-pilar-ir onClick={alIr} style={{ width: '100%', minHeight: 54, marginTop: 28, border: 0, borderRadius: 99, background: '#1F1F1F', color: '#fff', fontFamily: 'inherit', fontSize: 17, fontWeight: 700, cursor: 'pointer' }}>{p.boton[0]}</button>
        </div>
      </div>
    </div>, document.body);
}

const fotoLlena = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' };
const velo = { position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(18,16,14,.04) 20%, rgba(18,16,14,.86) 88%)' };
const parteSt = { marginTop: 30, scrollMarginTop: 80 };
const titulo = { fontSize: 22, fontWeight: 800, letterSpacing: '-0.022em', color: TEXT, margin: '0 2px 10px' };
const tarjeta = { background: '#FFFFFF', borderRadius: 22, padding: '16px 16px', boxShadow: SOMBRA };
