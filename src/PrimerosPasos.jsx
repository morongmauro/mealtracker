// ─────────────────────────────────────────────────────────────────────────
// PRIMEROS PASOS · la ventana de la tarea y su línea en el Dash
//
// Solo clientes nuevos (lo decide el servidor: `ent.primeros`). Se abre como
// una hoja sobre su Dash de siempre: ir a hacerla, «Ahora no» o la X. El botón
// NUNCA la resuelve ahí mismo: lleva a la sección donde se hace siempre, para
// que la persona aprenda dónde queda. Al felicitar se cuenta qué viene. La
// lógica de cuál toca vive en primerosPasos.js.
// ─────────────────────────────────────────────────────────────────────────
import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, CaretRight } from '@phosphor-icons/react';
import { PASOS, decidir, anotar, hechas, loQueViene } from './primerosPasos.js';
import { enVerComo, muestraNueva } from './verComo.js';
import { api } from './entrenoDatos.js';

const TXT = '#1F1F1F', AMARILLO = '#F2C94C';
const FOTO = { peso: '/pasos/peso.webp', comida: '/pasos/comida.webp', entreno: '/rutinas/lower.webp', capsula: '/pasos/capsula.webp', dia: '/pasos/dia.webp', video: '/pasos/video.webp', logro: '/rutinas/upper.webp' };
const TAREA = {
  peso: { t: 'Registra tu peso y tus fotos', p: 'Es tu punto de partida: contra esto comparamos después. Las dos cosas se hacen en tu Dash, en «Composición corporal».', b: 'Ir a mi composición' },
  comida: { t: 'Anota tu primera comida', p: 'Escríbela como la dirías: «pollo con arroz y aguacate». La app calcula lo demás.', b: 'Ir a Comida' },
  entreno: { t: 'Haz tu primer entreno', p: 'La app te lleva ejercicio por ejercicio, con su video. Empieza con un peso cómodo y márcalo.', b: 'Ir a Entreno' },
  capsula: { t: 'Lee tu primera cápsula', p: 'Hoy descansas. En tres minutos entiendes por qué haces lo que haces.', b: 'Ir a Aprende' },
  dia: { t: 'Anota un día completo', p: 'Desayuno, almuerzo y cena del mismo día. Ahí ya veo cómo comes de verdad.', b: 'Ir a Comida' },
  video: { t: 'Graba un video de técnica', p: 'Así reviso cómo te mueves y te corrijo a tiempo. La próxima vez que hagas ese ejercicio, ahí te sale «Grabar video».', b: 'Ir a Entreno' },
};
// Lo que viene, en una línea: qué es y qué tener a mano.
const VIENE = {
  entreno: { t: 'Tu primer entreno', p: 'Ropa cómoda, agua y con calma.' },
  comida: { t: 'Anotar tu primera comida', p: 'Una basta para empezar.' },
  peso: { t: 'Tu peso y tus fotos', p: 'Pésate en ayunas y busca buena luz.' },
  capsula: { t: 'Tu primera cápsula', p: 'Es tu día de descanso: tres minutos de lectura.' },
  dia: { t: 'Anotar un día completo', p: 'Desayuno, almuerzo y cena.' },
  video: { t: 'Grabarte en un ejercicio', p: 'Con el peso de ese día, sin prepararte de más.' },
};
const YA = { t: 'Ya tengo tu punto de partida', p: 'Tu peso ya está cargado, no tienes que hacer nada. Desde aquí medimos todo lo que avances.' };
const LISTO = {
  peso: { t: 'Ya tienes tu punto de partida', p: 'Desde aquí vamos a medir todo lo que avances.' },
  comida: { t: 'Ya anotaste tu primera comida', p: 'Eso era todo. Con esto ya puedo ver cómo comes y ajustar tu plan.' },
  entreno: { t: 'Hiciste tu primer entreno', p: 'La próxima vez vas a ver al lado lo que levantaste hoy, para superarlo.' },
  capsula: { t: 'Leíste tu primera cápsula', p: 'Entender el porqué es lo que hace que esto dure.' },
  dia: { t: 'Anotaste un día completo', p: 'Con un día así ya se ve dónde ajustar. No tiene que ser perfecto.' },
  video: { t: 'Tu video queda pedido', p: 'Te aparece en ese ejercicio con los pasos. Grábalo con el peso de ese día.' },
};
const clave = (name) => `mt:primerosPasos:${String(name || '').trim().toLowerCase()}`;
const leer = (name) => { try { return JSON.parse(localStorage.getItem(clave(name)) || '{}') || {}; } catch (e) { return {}; } };

export default function PrimerosPasos({ name, primeros, hoy, history, detalle, medidas, plan, aprende, libre, alComposicion, alIr }) {
  const [e, setE] = useState(() => leer(name));
  const [abierta, setAbierta] = useState(null);   // { tipo: 'tarea' | 'listo', k }
  const guardar = (x) => { setE(x); try { localStorage.setItem(clave(name), JSON.stringify(x)); } catch (err) { /* nada */ } };
  const caps = aprende && aprende.bloques ? aprende.bloques.find(b => b.k === 'capsula') : null;
  const d = useMemo(() => {
    const dias = Object.keys(detalle || {}).map(f => { const x = detalle[f]; return Array.isArray(x) ? x.length : Array.isArray(x && x.entries) ? x.entries.length : 0; });
    const dp = plan && Array.isArray(plan.dias) ? plan.dias : [];
    const dia = dp.find(x => x.es_hoy || x.fecha === hoy) || null;
    const m = new Date(`${hoy}T12:00:00Z`); m.setUTCDate(m.getUTCDate() + 1);
    const man = dp.find(x => x.fecha === m.toISOString().slice(0, 10)) || null;
    const ult = [...(medidas || [])].filter(x => x.peso != null).sort((a, b) => (a.fecha < b.fecha ? -1 : 1)).pop() || null;
    return {
      esNuevo: !!primeros && !(primeros.desde > hoy) && (!enVerComo() || muestraNueva()), muestra: muestraNueva(), hora: new Date().getHours(),
      dia: primeros && primeros.desde ? Math.round((Date.parse(hoy) - Date.parse(primeros.desde)) / 86400000) : 0,
      manana: man ? { rutina: man.rutina ? man.rutina.nombre : '' } : null, rutinaHoy: dia && dia.rutina ? dia.rutina.nombre : '',
      peso: ult ? Number(ult.peso) : null, fotos: primeros ? primeros.fotos : undefined,
      medidas: (medidas || []).length, comidas: dias.reduce((a, b) => a + b, 0) || Object.values(history || {}).filter(h => Number(h && h.kcal) > 0).length,
      diaCompleto: dias.some(n => n >= 3), entrenos: (primeros && primeros.entrenos) || 0, tocaRutina: !!(dia && dia.rutina && !dia.hecha), entrenoHoy: !!(dia && dia.hecha),
      capsulas: caps ? caps.piezas.filter(p => p.vista).length : 0, video: !!(primeros && primeros.video), puedeVideo: !!(primeros && primeros.ejercicio),
    };
  }, [primeros, hoy, history, detalle, medidas, plan, caps]);
  // Mientras no se sepa todo (medidas, aprendizaje, plan), no se propone nada:
  // pediría algo que ya hizo.
  const sabe = !!primeros && medidas != null && aprende !== undefined && plan != null;
  const q = sabe ? decidir(d, e, hoy) : null;
  useEffect(() => {
    if (!q || !libre || abierta) return undefined;
    const t = setTimeout(() => {
      if (document.querySelector('[role="dialog"]')) return;   // nunca encima de otra ventana
      if (q.ya) { guardar(anotar(e, 'ya', q.ya, hoy)); setAbierta({ tipo: 'ya', k: q.ya }); }
      else if (q.listo) setAbierta({ tipo: 'listo', k: q.listo });
      else if (q.ventana) { guardar(anotar(e, 'vista', q.ventana, hoy)); setAbierta({ tipo: 'tarea', k: q.ventana }); }
    }, 1400);
    return () => clearTimeout(t);
  }, [q && q.ya, q && q.listo, q && q.ventana, libre, abierta]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!q && !abierta) return null;

  const h = hechas(d, e);
  // En la muestra las siete van en orden, aunque no las haga de verdad.
  const n = d.muestra && abierta ? PASOS.indexOf(abierta.k) : PASOS.filter(k => h[k]).length;
  const cerrar = (no) => {
    const { tipo, k } = abierta;
    if (tipo === 'ya') { /* ya quedó anotada al abrirse */ }
    else if (tipo === 'listo') guardar(anotar(e, 'celebrada', k, hoy));
    else if (k === 'logro') guardar(anotar(e, 'hecha', k, hoy));
    else if (no) guardar(anotar(e, 'no', k, hoy));
    setAbierta(null);
  };
  const hacer = () => {
    const { tipo, k } = abierta;
    if (tipo === 'ya' || tipo === 'listo' || k === 'logro') return cerrar(false);
    setAbierta(null);
    // En la muestra no la hace de verdad: se da por vista y la línea pasa a la siguiente.
    if (d.muestra && k !== 'video') guardar(anotar(anotar(e, 'hecha', k, hoy), 'celebrada', k, hoy));
    if (k === 'peso') return alComposicion && alComposicion();
    if (k === 'comida' || k === 'dia') return alIr && alIr('comida', 'chat');
    if (k === 'entreno') return alIr && alIr('entreno', 'hoy');
    if (k === 'capsula') return alIr && alIr('aprende', 'lecturas');
    if (k === 'video') { if (alIr) alIr('entreno', 'hoy'); return api.primerVideo(name).then(r => { if (d.muestra || (r && r.ok)) guardar(anotar(e, 'hecha', 'video', hoy)); }).catch(() => {}); }
    return undefined;
  };
  const deLinea = q && q.linea && !q.listo && !q.ya ? q.linea : null;
  return (
    <>
      {deLinea && !abierta && (
        <button data-primeros-linea={deLinea} onClick={() => setAbierta({ tipo: 'tarea', k: deLinea })} style={{ width: '100%', minHeight: 56, marginTop: 12, border: 0, borderRadius: 20, background: '#fff', boxShadow: '0 1px 2px rgba(40,40,30,.05), 0 8px 24px rgba(60,60,40,.07)', padding: '10px 14px 10px 16px', display: 'flex', alignItems: 'center', gap: 12, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer', color: TXT }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 14, color: '#5F5F64' }}>Primeros pasos, van {d.muestra ? PASOS.indexOf(deLinea) : n} de 7</span>
            <span style={{ display: 'block', fontSize: 16, fontWeight: 700 }}>{deLinea === 'logro' ? 'Mira lo que lograste' : TAREA[deLinea].t}</span>
          </span>
          <CaretRight size={17} weight="bold" color="#8A857A" />
        </button>
      )}
      {abierta && createPortal(<Ventana {...abierta} n={n} d={d} viene={abierta.tipo === 'tarea' ? null : loQueViene(d, e)} ejercicio={primeros && primeros.ejercicio} alHacer={hacer} alCerrar={cerrar}
        alFotos={abierta.tipo !== 'tarea' && abierta.k === 'peso' && d.fotos === 0 && alComposicion ? () => { cerrar(false); alComposicion(); } : null}
        alVer={abierta.tipo === 'listo' && abierta.k === 'comida' && alIr ? () => { cerrar(false); alIr('comida', 'hoy'); } : null} />, document.body)}
    </>
  );
}

export function Ventana({ tipo, k, n, d, ejercicio, viene, alHacer, alCerrar, alVer, alFotos }) {
  const logro = k === 'logro', ya = tipo === 'ya', listo = ya || tipo === 'listo';
  const x = logro ? { t: 'Mira lo que lograste', p: 'Ya sabes usar todo. De aquí en adelante, tu semana y yo te vamos guiando.', b: 'Seguir' } : ya ? { ...YA, b: 'Listo' } : listo ? { ...LISTO[k], b: 'Listo' } : TAREA[k];
  const p = k === 'video' && ejercicio && !listo ? x.p.replace('ese ejercicio', `«${ejercicio.nombre}»`) : k === 'capsula' && !listo && d.tocaRutina ? x.p.replace('Hoy descansas. ', '') : x.p;
  const boton = (primario) => ({ width: '100%', height: 54, borderRadius: 999, marginTop: 10, border: primario ? 0 : '1.5px solid #DAD6CB', background: primario ? AMARILLO : '#fff', color: TXT, fontFamily: 'inherit', fontSize: 16.5, fontWeight: primario ? 750 : 650, cursor: 'pointer' });
  return (
    <div data-primeros-ventana={k} data-tipo={tipo} role="dialog" aria-modal="true" aria-label={x.t} onClick={(ev) => { if (ev.target === ev.currentTarget) alCerrar(true); }}
      style={{ position: 'fixed', inset: 0, zIndex: 8900, background: 'rgba(24,24,26,.42)', WebkitBackdropFilter: 'blur(6px)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', animation: 'ppFondo .25s ease both' }}>
      <style>{'@keyframes ppFondo{from{opacity:0}to{opacity:1}}@keyframes ppSube{from{transform:translateY(48px);opacity:0}to{transform:none;opacity:1}}@media (prefers-reduced-motion:reduce){[data-primeros-ventana],[data-primeros-ventana]>*{animation:none!important}}'}</style>
      <div style={{ width: '100%', maxWidth: 480, maxHeight: '92vh', overflowY: 'auto', background: '#fff', borderRadius: '32px 32px 0 0', padding: '18px 20px calc(20px + env(safe-area-inset-bottom, 0px))', color: TXT, animation: 'ppSube .35s cubic-bezier(.2,.8,.2,1) both' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div data-primeros-van style={{ fontSize: 14.5, fontWeight: 600, color: '#5F5F64' }}>Van {n} de 7</div>
            <h2 style={{ margin: '2px 0 0', fontSize: 24, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.12 }}>{x.t}</h2>
          </div>
          <button aria-label="Cerrar" onClick={() => alCerrar(true)} style={{ width: 44, height: 44, flex: 'none', border: 0, borderRadius: 99, background: '#F3F1EB', display: 'grid', placeItems: 'center', cursor: 'pointer', color: TXT }}><X size={18} weight="bold" /></button>
        </div>
        <div aria-hidden="true" style={{ display: 'flex', gap: 5, margin: '14px 0' }}>{PASOS.map((q, i) => <i key={q} style={{ flex: 1, height: 5, borderRadius: 5, background: i < n ? TXT : '#E6E2D7' }} />)}</div>
        <img src={FOTO[k]} alt="" style={{ display: 'block', width: '100%', height: 'min(210px, 26vh)', objectFit: 'cover', borderRadius: 22, background: '#EFECE5' }} />
        {logro && <div data-primeros-logro style={{ display: 'flex', gap: 10, marginTop: 16 }}>{[[d.muestra ? Math.max(3, d.entrenos) : d.entrenos, 'entrenos'], [d.muestra ? Math.max(12, d.comidas) : d.comidas, 'comidas anotadas'], [d.muestra ? Math.max(1, d.capsulas) : d.capsulas, d.capsulas === 1 || (d.muestra && !d.capsulas) ? 'cápsula' : 'cápsulas']].map(([v, r]) => (
          <div key={r} style={{ flex: 1 }}><b style={{ display: 'block', fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em' }}>{v}</b><span style={{ fontSize: 14.5, color: '#5F5F64' }}>{r}</span></div>))}</div>}
        <p style={{ margin: '14px 0 6px', fontSize: 16.5, lineHeight: 1.45 }}>{p}</p>
        {ya && d.peso != null && <p data-primeros-dato style={{ margin: '0 0 6px', fontSize: 16.5 }}><b style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em' }}>{d.peso.toLocaleString('es-CO', { maximumFractionDigits: 1 })} kg</b><span style={{ color: '#5F5F64' }}> para empezar</span></p>}
        {listo && viene && <div data-primeros-viene={viene.k} style={{ borderTop: '1px solid #E6E2D7', marginTop: 10, padding: '12px 0 6px' }}>
          <div style={{ fontSize: 14.5, fontWeight: 650, color: '#5F5F64' }}>{viene.cuando}</div>
          <div style={{ fontSize: 18, fontWeight: 750, letterSpacing: '-0.015em', marginTop: 1 }}>{VIENE[viene.k].t}{viene.k === 'entreno' && viene.rutina ? `: ${viene.rutina}` : ''}</div>
          <div style={{ fontSize: 15.5, color: '#3A3A3C', lineHeight: 1.4, marginTop: 1 }}>{VIENE[viene.k].p}</div>
        </div>}
        <button data-primeros-hacer onClick={alHacer} style={boton(true)}>{x.b}</button>
        {!listo && !logro && <button data-primeros-no onClick={() => alCerrar(true)} style={boton(false)}>Ahora no</button>}
        {alFotos && <button data-primeros-fotos onClick={alFotos} style={boton(false)}>Ir a subir mis fotos</button>}
        {alVer && <button onClick={alVer} style={boton(false)}>Ver mi comida</button>}
      </div>
    </div>
  );
}
