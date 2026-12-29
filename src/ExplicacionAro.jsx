// ─────────────────────────────────────────────────────────────────────────
// ¿QUÉ MIDE ESTE ARO? La hoja que abre cualquier aro de la app al tocarlo:
// el número grande, qué es, y las partes que lo componen (si las hay).
// ─────────────────────────────────────────────────────────────────────────
import React, { useState } from 'react';
import { Hoja, ListaHoja, CREMA_HOJA } from './entrenoUI.jsx';
import { TEXT, TEXT_MUTED } from './theme.js';

const COLOR = [[/entren|rutina|fuerza|actividad/i, '#F2C94C'], [/aliment|comida|registr/i, '#46965A'], [/aprend|c[aá]psula|lectura/i, '#EE8434']];
const colorDe = (n) => (COLOR.find(([r]) => r.test(n || '')) || [])[1];
// «46%», «3/7» o «2 de 5» → cuánto se llena. Si no es una proporción, null.
export const proporcion = (v) => {
  const t = String(v ?? ''), p = /(\d+(?:[.,]\d+)?)\s*%/.exec(t), f = /(\d+)\s*(?:\/|de)\s*(\d+)/.exec(t);
  const x = p ? Number(p[1].replace(',', '.')) / 100 : f && Number(f[2]) ? Number(f[1]) / Number(f[2]) : null;
  return x == null ? null : Math.max(0, Math.min(1, x));
};
const may = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// titulo: el de la hoja · grande: el número · que: qué es ese número ·
// partes: [{ nombre, valor, detalle, atras }] · nota: guardada en «Cómo se calcula».
export default function ExplicacionAro({ titulo, grande, que, partes = [], nota, alCerrar, color = '#3C7BD6' }) {
  const [verNota, setVerNota] = useState(false);
  const t = String(titulo || '').split(' · ').pop();
  const trozos = String(que || '').split(' · ').filter(Boolean);
  const estado = trozos.length > 1 ? may(trozos.pop()) : null;
  const lleno = proporcion(grande), L = 2 * Math.PI * 62;
  return (
    <Hoja abierta alCerrar={alCerrar} titulo={`Qué mide · ${t}`} marca={{ nombre: t }} segunda={estado ? `${estado}.` : null} tono="dash" alto="84vh">
      <div data-explicacion-aro style={{ fontSize: 15.5, color: TEXT, lineHeight: 1.4 }}>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 6, margin: '2px 0 18px', textAlign: 'center' }}>
          {lleno != null ? (
            <span style={{ position: 'relative', display: 'grid', placeItems: 'center', width: 146, height: 146 }}>
              <svg width="146" height="146" viewBox="0 0 146 146" aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
                <circle cx="73" cy="73" r="62" fill="#fff" stroke={`${color}26`} strokeWidth="12" />
                {lleno > 0 && <circle cx="73" cy="73" r="62" fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${lleno * L} ${L}`} transform="rotate(-90 73 73)" />}
              </svg>
              <span style={{ position: 'relative', fontSize: String(grande).length > 5 ? 26 : 36, fontWeight: 800, letterSpacing: '-0.03em' }}>{grande}</span>
            </span>
          ) : <span style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>{grande}</span>}
          {trozos.length > 0 && <span style={{ color: TEXT_MUTED }}>{may(trozos.join(' · '))}</span>}
        </div>
        {partes.length > 0 && (
          <ListaHoja>
            {partes.map((p, i) => {
              const x = proporcion(p.valor) ?? proporcion(p.detalle);
              return (
                <div key={p.nombre || i} style={{ padding: '14px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
                    <b style={{ fontSize: 16.5, fontWeight: 700 }}>{p.nombre}</b>{p.valor != null && <span style={{ fontSize: 17, fontWeight: 700, whiteSpace: 'nowrap' }}>{p.valor}</span>}
                  </div>
                  {x != null && <div aria-hidden="true" style={{ height: 9, borderRadius: 9, background: '#EFECE5', overflow: 'hidden', margin: '9px 0 0' }}><div style={{ width: `${x * 100}%`, height: '100%', borderRadius: 9, background: colorDe(p.nombre) || color }} /></div>}
                  {p.detalle && <div style={{ fontSize: 14.5, color: TEXT_MUTED, marginTop: 7 }}>{p.detalle}</div>}
                  {p.atras && <div data-atras style={{ fontSize: 14.5, color: '#A8460B', fontWeight: 600, marginTop: 4 }}>{p.atras}</div>}
                </div>
              );
            })}
          </ListaHoja>
        )}
        {nota && (verNota
          ? <div data-aro-nota style={{ fontSize: 14.5, color: TEXT_MUTED, margin: '16px 4px 0', lineHeight: 1.45 }}>{nota}</div>
          : <button type="button" data-aro-como onClick={() => setVerNota(true)} style={{ display: 'block', margin: '8px auto 0', minHeight: 44, border: 0, background: CREMA_HOJA, padding: '0 14px', fontFamily: 'inherit', fontSize: 16, fontWeight: 700, color: '#2F6CC4', cursor: 'pointer' }}>Cómo se calcula</button>)}
      </div>
    </Hoja>
  );
}
