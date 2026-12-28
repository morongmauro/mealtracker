// Una línea debajo de lo que el cliente ya mira (Entreno › Tu semana y Comida ›
// Hoy) con un dato suyo; al tocarla abre sus gráficas del Dash, y «volver» lo
// deja donde estaba. Sin datos, no sale nada.
import React, { useEffect, useState } from 'react';
import { TEXT, TEXT_MUTED } from './theme.js';
import { hoyLocal, sumarDias } from './entrenoDatos.js';

const n1 = (v, d = 1) => Number(v).toLocaleString('es-CO', { maximumFractionDigits: d });
export const verGraficas = (que) => { try { window.dispatchEvent(new CustomEvent('mt:graficas', { detail: que })); } catch (e) { /* nada */ } };

function Linea({ que, dibujo, titulo, detalle }) {
  return (
    <button type="button" data-linea-graficas={que} onClick={(e) => { e.stopPropagation(); verGraficas(que); }} style={{
      width: '100%', minHeight: 64, display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left', border: 0, borderTop: '1px solid rgba(31,31,31,0.09)',
      background: 'none', padding: '12px 4px 10px', marginTop: 8, fontFamily: 'inherit', cursor: 'pointer', color: TEXT,
    }}>
      <span aria-hidden="true" style={{ flex: 'none', display: 'block' }}>{dibujo}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <b style={{ display: 'block', fontSize: 15.5, fontWeight: 700, lineHeight: 1.25 }}>{titulo}</b>
        <span style={{ display: 'block', fontSize: 14, color: TEXT_MUTED, lineHeight: 1.3, marginTop: 2 }}>{detalle}</span>
      </span>
      <svg width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="#8A8781" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}><path d="M1.5 1.5l6 6-6 6" /></svg>
    </button>
  );
}

// ── Entreno: el ejercicio que más subió ───────────────────────────────────
// Lo calcula el Dash (tiene los pesos) y lo deja aquí, por cliente.
const CLAVE = 'mt:lineaFuerza';
export function guardarLineaFuerza(name, dato) {
  try {
    if (dato) localStorage.setItem(CLAVE, JSON.stringify({ name, ...dato })); else localStorage.removeItem(CLAVE);
    window.dispatchEvent(new CustomEvent('mt:lineaFuerza'));
  } catch (e) { /* sin almacenamiento: no sale */ }
}
const leer = (name) => { try { const o = JSON.parse(localStorage.getItem(CLAVE) || 'null'); return o && o.name === name && Array.isArray(o.kg) && o.kg.length > 1 && o.sube > 0 ? o : null; } catch (e) { return null; } };
export function LineaFuerza({ name }) {
  const [d, setD] = useState(() => leer(name));
  useEffect(() => { const f = () => setD(leer(name)); f(); window.addEventListener('mt:lineaFuerza', f); return () => window.removeEventListener('mt:lineaFuerza', f); }, [name]);
  if (!d) return null;
  const lo = Math.min(...d.kg), hi = Math.max(...d.kg), P = d.kg.map((v, j) => [4 + (j / (d.kg.length - 1)) * 50, 29 - ((v - lo) / (hi - lo || 1)) * 22]), f = P[P.length - 1];
  return <Linea que="entreno" titulo={`Subiste ${n1(d.sube)} kg en ${d.ejercicio}`} detalle="Mira cómo va tu fuerza"
    dibujo={<svg width="60" height="36" viewBox="0 0 60 36" fill="none"><polyline points={P.map(p => p.map(x => x.toFixed(1)).join(',')).join(' ')} stroke="#1F1F1F" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /><circle cx={f[0]} cy={f[1]} r="4" fill="#F2C94C" stroke="#1F1F1F" strokeWidth="1.6" /></svg>} />;
}

// ── Comida: sus 7 días contra la meta (lo mismo que cuenta el Dash) ───────
export function LineaComida({ history, meta }) {
  if (!(Number(meta) > 0)) return null;
  const hoy = hoyLocal(), dias = Array.from({ length: 7 }, (_, j) => { const t = (history || {})[sumarDias(hoy, j - 7)]; return t && Number(t.kcal) > 0 ? Number(t.kcal) : null; });
  const con = dias.filter(Boolean), ok = con.filter(k => Math.abs(k - meta) <= meta * 0.1).length;
  if (!con.length) return null;
  return <Linea que="comida" titulo={ok ? `${ok} de ${con.length} ${con.length === 1 ? 'día' : 'días'} en tu meta` : 'Así van tus últimos días'} detalle="Mira cómo va tu semana"
    dibujo={<span style={{ display: 'flex', gap: 4, alignItems: 'flex-end', height: 30 }}>{dias.map((k, j) => <i key={j} style={{ width: 8, height: k ? Math.max(8, Math.min(30, (k / (meta * 1.15)) * 30)) : 4, borderRadius: 3, background: !k ? '#E3DFD4' : Math.abs(k - meta) <= meta * 0.1 ? '#46965A' : '#E9A23B' }} />)}</span>} />;
}
