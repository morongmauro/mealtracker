// ─────────────────────────────────────────────────────────────────────────
// NOTA PARA EL COACH · sobre la rutina o sobre un ejercicio
//
// «El press me molesta en el hombro», «el jueves me queda largo». Le llega al
// coach al teléfono y a la Bandeja del CRM, pegada a la rutina o al ejercicio
// del que habla: así no hay que adivinar a qué se refiere.
// ─────────────────────────────────────────────────────────────────────────
import React, { useEffect, useState } from 'react';
import { ChatCircleText, PushPin } from '@phosphor-icons/react';
import { lote25 } from './vistaApp.js';
import { api, miniatura } from './entrenoDatos.js';
import { v2Activa, nombresEj } from './v2.js';
import { Hoja, Boton, TEXT, TEXT_MUTED, TEXT_LIGHT, SURFACE_2 } from './entrenoUI.jsx';

const SUGERENCIAS = {
  ejercicio: ['Me molesta al hacerlo', 'Me quedó muy fácil', 'Me quedó muy pesado', 'No entiendo la técnica', 'No tengo esta máquina'],
  rutina: ['Me quedó larga', 'Me quedó corta', 'Esta semana viajo', 'Me siento muy cansado'],
};

// ── La conversación del ejercicio con el coach (lote 25) ──────────────────
// Arriba, fijo, el «Siempre presente»; debajo, en orden, sus «Para la
// próxima vez» (a la izquierda, en azul) y lo que tú le escribiste (a la
// derecha). Al abrirla, lo puntual queda leído.
const fechaCorta = (iso) => {
  if (!iso) return '';
  const d = new Date(iso), hoy = new Date();
  if (d.toDateString() === hoy.toDateString()) return 'Hoy';
  return d.toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/^./, c => c.toUpperCase());
};
function Conversacion({ coach, siempre, mias }) {
  const hilo = [
    ...(coach.puntuales || []).map(c => ({ de: 'coach', t: c.creado_en, c })),
    ...mias.map(n => ({ de: 'yo', t: n.creado_en, n })),
  ].sort((a, b) => String(a.t).localeCompare(String(b.t)));
  let dia = null;
  return (
    <div data-conversacion-coach style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
      {siempre && (
        <div data-siempre-hilo style={{ padding: '10px 12px', borderRadius: 12, background: 'rgba(60,123,214,0.08)', display: 'flex', gap: 8 }}>
          <PushPin size={15} weight="fill" color="#3C7BD6" style={{ flex: 'none', marginTop: 2 }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 750, color: '#2F68C0' }}>Siempre presente</div>
            <div style={{ fontSize: 14, color: '#2F5FA8', lineHeight: 1.4, marginTop: 1 }}>{siempre}</div>
          </div>
        </div>
      )}
      {hilo.map((it, k) => {
        const f = fechaCorta(it.t), sep = f !== dia; dia = f;
        return (
          <React.Fragment key={k}>
            {sep && <div style={{ textAlign: 'center', fontSize: 12, color: TEXT_LIGHT, margin: '4px 0 0' }}>{f}</div>}
            {it.de === 'coach' ? (
              <div data-puntual-hilo style={{ alignSelf: 'flex-start', maxWidth: '86%', padding: '10px 12px', borderRadius: 20, background: 'rgba(60,123,214,0.08)' }}>
                <span style={{ display: 'inline-block', fontSize: 12, fontWeight: 800, letterSpacing: '0.01em', color: '#fff', background: '#3C7BD6', borderRadius: 99, padding: '2px 8px', marginBottom: 5 }}>Para la próxima vez</span>
                <div style={{ fontSize: 14.5, color: TEXT, lineHeight: 1.4 }}>{it.c.texto}</div>
                <div style={{ fontSize: 12, color: TEXT_LIGHT, marginTop: 4 }}>Tu coach</div>
              </div>
            ) : (
              <div data-mia-hilo style={{ alignSelf: 'flex-end', maxWidth: '86%', padding: '10px 12px', borderRadius: 20, background: SURFACE_2 }}>
                <div style={{ fontSize: 14.5, color: TEXT, lineHeight: 1.4 }}>{it.n.texto}</div>
                <div style={{ fontSize: 12, color: TEXT_LIGHT, marginTop: 4, textAlign: 'right' }}>Tú{it.n.recien ? ' · enviada' : ''}</div>
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function HojaNota({ abierta, nombre, contexto, alCerrar, alLeer, alEnviar }) {
  const [texto, setTexto] = useState('');
  const [estado, setEstado] = useState(null);   // null | 'enviando' | 'ok' | mensaje de error
  // Lo que escribió en esta apertura: aparece en la conversación al instante.
  const [enviadas, setEnviadas] = useState([]);
  useEffect(() => { if (abierta) { setTexto(''); setEstado(null); setEnviadas([]); } }, [abierta]);
  const coach = lote25() && contexto && contexto.coach ? contexto.coach : null;
  // Abrirla es leer lo puntual del coach.
  useEffect(() => {
    if (!abierta || !coach || !alLeer) return;
    const ids = (coach.puntuales || []).filter(p => !p.leido_en).map(p => p.id);
    if (ids.length) alLeer(contexto.ejercicio_id, ids);
  }, [abierta]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!contexto) return null;
  const tipo = contexto.rutina_ejercicio_id ? 'ejercicio' : 'rutina';
  // Lo fijo del coach: su «Siempre presente» o, si no escribió uno, la nota
  // del ejercicio en la rutina. Se lee aquí, no en la tarjeta.
  const siempre = lote25() ? ((coach && coach.siempre && coach.siempre.texto) || contexto.notas_rutina || null) : null;
  const delCoach = !!siempre || (!!coach && (coach.puntuales || []).length > 0);
  // Lote 30: la conversación se ve si hay CUALQUIER cosa: lo del coach o lo
  // que tú le escribiste (aunque aún no te haya contestado).
  const mias = [...((coach && coach.notas) || []), ...enviadas];
  const hayHilo = lote25() && (delCoach || mias.length > 0);

  // Un toque en una respuesta rápida la envía; escribir es opcional.
  const enviar = async (rapida) => {
    const loQue = (typeof rapida === 'string' ? rapida : texto).trim();
    if (!loQue || estado === 'enviando') return;
    setEstado('enviando');
    const r = await api.nota(nombre, {
      texto: loQue, rutina_id: contexto.rutina_id,
      rutina_ejercicio_id: contexto.rutina_ejercicio_id || null, sesion_id: contexto.sesion_id || null,
    });
    if (r && r.ok) {
      // Se queda abierta: tu mensaje aparece en la conversación y el campo
      // queda listo por si quieres añadir algo.
      const n = { id: (r.nota && r.nota.id) || `local-${Date.now()}`, texto: loQue, creado_en: (r.nota && r.nota.creado_en) || new Date().toISOString(), recien: true };
      setEnviadas(v => [...v, n]);
      if (typeof rapida !== 'string') setTexto('');
      setEstado('ok');
      setTimeout(() => setEstado(e => (e === 'ok' ? null : e)), 1600);
      if (alEnviar && contexto.ejercicio_id) alEnviar(contexto.ejercicio_id, n);
      return;
    }
    setEstado(r && r.motivo === 'sin_red'
      ? 'Sin conexión. Tu nota sigue aquí: envíala cuando tengas señal.'
      : 'No se envió. Inténtalo en un momento.');
  };

  return (
    <Hoja abierta={abierta} alCerrar={alCerrar} titulo={`Nota para tu coach · ${contexto.titulo}`} alto="86vh"
      marca={v2Activa() ? { etiqueta: delCoach ? 'Comentario de tu coach' : hayHilo ? 'Conversación con tu coach' : 'Nota a tu coach', nombre: contexto.ejercicio ? nombresEj(contexto.ejercicio).grande : contexto.titulo, foto: contexto.ejercicio ? miniatura(contexto.ejercicio) : null } : null}>
      {hayHilo && <Conversacion coach={coach || { puntuales: [] }} siempre={siempre} mias={mias} />}
      {hayHilo && !delCoach && <div data-espera-coach style={{ fontSize: 12.5, color: TEXT_LIGHT, margin: '-6px 0 12px', textAlign: 'center' }}>Tu coach te responde aquí mismo; te avisamos con un circulito.</div>}
      <div data-respuestas-rapidas style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 14, color: TEXT_MUTED, margin: '0 2px 8px' }}>Un toque y le llega a tu coach</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {SUGERENCIAS[tipo].map(s => {
            const ya = enviadas.some(x => x.texto === s);
            return (
              <button key={s} data-respuesta-rapida={s} disabled={ya || estado === 'enviando'} onClick={() => enviar(s)} style={{
                border: 'none', background: ya ? '#E1F0E4' : '#fff', boxShadow: ya ? 'none' : '0 1px 2px rgba(40,40,30,0.08)', borderRadius: 999, minHeight: 44,
                padding: '0 13px', fontSize: 15, fontWeight: 650, color: ya ? '#24663A' : TEXT, cursor: ya ? 'default' : 'pointer', fontFamily: 'inherit',
              }}>{ya ? `Enviado: ${s}` : s}</button>
            );
          })}
        </div>
      </div>
      <textarea value={texto} onChange={e => setTexto(e.target.value)} rows={2}
        placeholder={hayHilo ? 'O respóndele aquí' : 'O escríbele aquí'}
        style={{
          width: '100%', boxSizing: 'border-box', padding: '15px 17px', borderRadius: 20,
          border: 'none', background: '#fff', boxShadow: '0 1px 2px rgba(40,40,30,0.08)', fontSize: 16, color: TEXT,
          fontFamily: 'inherit', resize: 'none', outline: 'none', lineHeight: 1.45,
        }} />
      {estado && estado !== 'enviando' && estado !== 'ok' && (
        <div role="alert" style={{ marginTop: 10, fontSize: 13, color: '#8A3A2C' }}>{estado}</div>
      )}
      {/* Siempre a la vista, aunque la conversación sea larga o el reloj ocupe abajo. */}
      <div style={{ position: 'sticky', bottom: 0, background: '#F7F6F2', padding: '14px 0 12px', margin: '0 0 -12px' }}>
      <Boton ancho disabled={!texto.trim() || estado === 'enviando'} onClick={enviar}>
        {estado === 'ok' ? 'Enviada' : estado === 'enviando' ? 'Enviando…' : 'Enviar a mi coach'}
      </Boton>
      </div>
    </Hoja>
  );
}
