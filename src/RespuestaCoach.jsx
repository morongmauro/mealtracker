// ─────────────────────────────────────────────────────────────────────────
// «TE RESPONDIÓ» · la respuesta del coach a una nota de sesión
//
// El coach la escribe en la Bandeja del CRM («Responder» → «A su app»): le
// llega un aviso al teléfono y aquí, arriba en el Dash, sale su nota y la
// respuesta hasta que toca «Entendido». «Escribirle» abre WhatsApp.
// Datos: api/_respuestas.js (tabla respuestas_coach del CRM).
// ─────────────────────────────────────────────────────────────────────────
import React, { useEffect, useState } from 'react';
import { api } from './entrenoDatos.js';
import { TEXT } from './theme.js';
import { enVerComo } from './verComo.js';
import { ChatCircle } from '@phosphor-icons/react';
import { publicarAvisos } from './avisosCoach.js';
import FotoCoach from './FotoCoach.jsx';

const SOMBRA = '0 1px 2px rgba(40,40,30,.04), 0 8px 22px rgba(60,60,40,.06)';
const AZUL = '#2F6CC4';
// La nota que el coach le deja cada semana (CRM › Seguimiento › «Nota de la
// semana»): llega por la misma tabla, sin nota suya que responder. Vale 7 días.
const esSemanal = (x) => /^Nota de la semana/.test(String((x && x.contexto) || ''));
// Un mensaje suelto que el coach le escribe desde la Bandeja del CRM.
const esMensaje = (x) => /^Mensaje/.test(String((x && x.contexto) || '')) || !!(x && !x.nota && !x.contexto);
const esNota = (x) => esSemanal(x) || esMensaje(x);
const vigente = (x) => !esSemanal(x) || !x.created_at || Date.now() - Date.parse(x.created_at) < 7 * 864e5;

export default function RespuestaCoach({ name, whatsapp }) {
  const [lista, setLista] = useState([]);
  const [cerrando, setCerrando] = useState(false);
  useEffect(() => {
    let vivo = true;
    if (name) api.respuestas(name).then(r => { if (vivo && r && r.ok && Array.isArray(r.respuestas)) setLista(r.respuestas.filter(vigente)); }).catch(() => {});
    return () => { vivo = false; };
  }, [name]);
  // También en la campanita («Avisos de tu coach»): ahí queda a la mano
  // hasta que toque «Entendido». Al tocarlo allá, vuelve a esta tarjeta.
  const firma = lista.map(x => x.id).join(',');
  useEffect(() => {
    const corto = (t) => { const x = String(t || '').replace(/\s+/g, ' ').trim(); return x.length > 70 ? `${x.slice(0, 68).trim()}…` : x; };
    publicarAvisos('respuesta', lista.map(x => ({
      id: `resp:${x.id}`, texto: esSemanal(x) ? 'Tu nota de la semana' : esMensaje(x) ? 'Te escribió' : 'Te respondió una nota', sub: x.texto ? `«${corto(x.texto)}»` : null,
      Icono: ChatCircle, color: '#3C7BD6', enDash: true,
      ir: () => { try { const el = document.querySelector('[data-view="dash"]'); if (el) el.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { /* sin scroll */ } },
    })));
    // eslint-disable-next-line
  }, [firma]);
  const r = lista[0];
  if (!r) return null;
  const entendido = async () => {
    setCerrando(true);
    if (!enVerComo()) await api.respuestaVista(name, r.id).catch(() => null);
    setLista(l => l.slice(1)); setCerrando(false);
  };
  if (esNota(r)) return (
    <section data-nota-semana style={{ background: '#fff', borderRadius: 28, padding: '16px 18px 8px', margin: '14px 0 4px', boxShadow: SOMBRA }}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
        <FotoCoach lado={56} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 500, color: '#6B6862' }}>Mauro, tu coach</div>
          <div data-nota-semana-texto style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.38, color: TEXT, marginTop: 3, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{r.texto}</div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4, marginTop: 6 }}>
        {whatsapp && <a data-nota-escribir href={whatsapp} target="_blank" rel="noopener noreferrer" style={{ minHeight: 44, padding: '0 12px', display: 'inline-flex', alignItems: 'center', fontSize: 15, fontWeight: 650, color: AZUL, textDecoration: 'none' }}>Escribirle</a>}
        <button type="button" data-nota-entendido disabled={cerrando} onClick={entendido} style={{ minHeight: 44, border: 'none', background: 'none', padding: '0 12px', fontFamily: 'inherit', fontSize: 15, fontWeight: 650, color: AZUL, cursor: 'pointer' }}>Entendido</button>
      </div>
    </section>
  );
  return (
    <section data-respuesta-coach style={{ background: '#fff', borderRadius: 28, padding: '16px 16px 12px', margin: '14px 0 4px', boxShadow: SOMBRA }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: AZUL }}>De tu coach</div>
      <div style={{ fontWeight: 800, fontSize: 21, color: TEXT, letterSpacing: '-.02em', marginTop: 2 }}>Te respondió</div>
      {r.nota && (
        <div data-respuesta-nota style={{ background: '#F2F1EC', borderRadius: 20, padding: '10px 12px', marginTop: 12, fontSize: 14, color: '#55565B', lineHeight: 1.4 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: '#8A8F98', marginBottom: 2 }}>Tú{r.contexto ? `, ${r.contexto.charAt(0).toLowerCase()}${r.contexto.slice(1)}` : ''}</div>
          {r.nota}
        </div>
      )}
      <div style={{ display: 'flex', gap: 9, marginTop: 10, alignItems: 'flex-start' }}>
        <FotoCoach lado={40} />
        <div data-respuesta-texto style={{ background: '#EAF1FB', borderRadius: '4px 16px 16px 16px', padding: '10px 12px', fontSize: 15, lineHeight: 1.42, color: TEXT, whiteSpace: 'pre-wrap', minWidth: 0 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: AZUL, marginBottom: 2 }}>Mauro · coach</div>
          {r.texto}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        <button type="button" data-respuesta-entendido disabled={cerrando} onClick={entendido} style={{ flex: 1, border: 'none', borderRadius: 999, padding: 12, fontFamily: 'inherit', fontWeight: 800, fontSize: 15, background: '#1F1F1F', color: '#fff', cursor: 'pointer', opacity: cerrando ? 0.6 : 1 }}>Entendido</button>
        {whatsapp && <a data-respuesta-escribir href={whatsapp} target="_blank" rel="noopener noreferrer" style={{ flex: 1, borderRadius: 999, padding: 12, fontWeight: 800, fontSize: 15, background: '#F2F1EC', color: '#1F1F1F', textAlign: 'center', textDecoration: 'none' }}>Escribirle</a>}
      </div>
      {whatsapp && <div style={{ fontSize: 12, color: '#8A8F98', textAlign: 'center', marginTop: 8 }}>«Escribirle» abre WhatsApp con tu coach</div>}
    </section>
  );
}
