// La cápsula que llega con la duda: una fila baja en Entreno y en Comida, y su
// resultado en el Dash (qué sale y cuándo: capsulaMomento.js).
import React, { useEffect, useMemo, useState } from 'react';
import { CaretRight } from '@phosphor-icons/react';
import { TEXT, TEXT_MUTED } from './theme.js';
import { IDEAS, portada } from './capsulasIdeas.js';
import { leerAprendizajeConCache, avanceGuardado, leerLecturas, alVerAhora, vistaAhora } from './aprendizaje.js';
import { elegirCapsula, anotarSalida, resultadoDe } from './capsulaMomento.js';

const OCRE = '#A24F0E';
const CAJA = { background: '#fff', borderRadius: 22, boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' };
const clave = (n) => `mt:capMomento:${String(n || '').trim().toLowerCase()}`;
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } };
export const abrirLectura = (destino) => { try { window.dispatchEvent(new CustomEvent('mt:abrirLectura', { detail: destino })); } catch (e) { /* nada */ } };
const Foto = ({ id, lado = 64 }) => <img src={portada(id)} alt="" loading="lazy" onError={(ev) => { ev.currentTarget.style.visibility = 'hidden'; }} style={{ width: lado, height: lado, borderRadius: 14, objectFit: 'cover', display: 'block', background: '#FCEBDD', flex: 'none' }} />;

export default function CapsulaMomento({ name, seccion, motivos, hoy, estilo }) {
  const [avance, setAvance] = useState(() => avanceGuardado(name));
  const [, pinta] = useState(0);
  useEffect(() => { let vivo = true; leerAprendizajeConCache(name).then(r => { if (vivo) setAvance(r); }); return () => { vivo = false; }; }, [name]);
  useEffect(() => alVerAhora(() => pinta(x => x + 1)), []);
  const piezas = avance && avance.bloques ? (avance.bloques.find(b => b.k === 'capsula') || {}).piezas : null;
  const leidas = piezas ? new Set([...piezas.filter(p => p.vista).map(p => p.id), ...piezas.filter(p => vistaAhora(`cap:${p.id}`)).map(p => p.id)]) : null;
  // El que va en los primeros pasos tiene su propia primera cápsula: esta espera.
  const enPasos = leidas && !leidas.size && Object.keys(leer(`mt:primerosPasos:${String(name || '').trim().toLowerCase()}`).vistas || {}).length > 0;
  const c = !leidas || enPasos ? null : elegirCapsula({ seccion, motivos, leidas, hoy, e: leer(clave(name)) });
  const id = c && c.id;
  useEffect(() => { if (id) { try { localStorage.setItem(clave(name), JSON.stringify(anotarSalida(leer(clave(name)), { seccion, id, dice: c.dice }, hoy))); } catch (e) { /* nada */ } } }, [id, hoy]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!c || !IDEAS[id]) return null;
  return (
    <button type="button" data-capsula-momento={id} onClick={() => abrirLectura(`cap:${id}`)} style={{ ...CAJA, border: 0, width: '100%', display: 'flex', alignItems: 'center', gap: 13, padding: '9px 14px 9px 9px', marginTop: 12, textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer', color: TEXT, ...estilo }}>
      <Foto id={id} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: OCRE, lineHeight: 1.25 }}>{c.dice}</span>
        <span style={{ display: 'block', fontSize: 16, fontWeight: 750, letterSpacing: '-0.015em', lineHeight: 1.22, marginTop: 2 }}>{IDEAS[id][0]}</span>
      </span>
      <CaretRight aria-hidden="true" size={16} weight="bold" color="#8A8781" style={{ flex: 'none' }} />
    </button>
  );
}

export function LoQueLeiste({ name, pesos, hoy, nombreDe }) {
  const [lecturas, setLecturas] = useState(null);
  const hay = (pesos || []).length > 0;
  useEffect(() => { if (!hay) return undefined; let vivo = true; leerLecturas(name).then(r => { if (vivo) setLecturas(r); }); return () => { vivo = false; }; }, [name, hay]);
  const r = useMemo(() => resultadoDe({ lecturas, pesos, hoy }), [lecturas, pesos, hoy]);
  const titulo = r && ((avanceGuardado(name) || {}).bloques || []).flatMap(b => b.piezas).find(p => p.id === r.id)?.title;
  if (!r) return null;
  return (
    <section data-lo-que-leiste={r.id} style={{ ...CAJA, borderRadius: 26, padding: 18, marginTop: 12, color: TEXT }}>
      <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.15 }}>Lo que leíste, en tu entreno</h3>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 14 }}>
        <Foto id={r.id} lado={52} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 16, fontWeight: 700, lineHeight: 1.25 }}>{titulo || (IDEAS[r.id] || [])[0]}</span>
          <span style={{ display: 'block', fontSize: 14.5, color: TEXT_MUTED, marginTop: 2 }}>La leíste hace {r.semanas} semanas</span>
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '0 9px', marginTop: 14 }}>
        <b style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.035em', whiteSpace: 'nowrap' }}>+{String(r.sube).replace('.', ',')} kg</b>
        <span style={{ fontSize: 15, color: TEXT_MUTED }}>en {nombreDe(r.ejercicio)} desde entonces</span>
      </div>
    </section>
  );
}
