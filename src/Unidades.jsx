// ─────────────────────────────────────────────────────────────────────────
// UNIDADES · una preferencia para toda la app
//
// «Si alguien configuró kg, todo en kg; si lb, todo en lb.» Se elige una vez
// (peso: kg/lb · distancia: km/m) y manda en todos los ejercicios. Cada
// ejercicio se puede seguir cambiando a mano con su botón ⇄; al cambiar la
// preferencia general, esos cambios sueltos se borran para que todo quede
// parejo.
// ─────────────────────────────────────────────────────────────────────────
import React, { useState } from 'react';
import { Hoja } from './entrenoUI.jsx';
import { TEXT, TEXT_MUTED, TEXT_LIGHT, SECCION } from './theme.js';

const CLAVE = 'entreno:unidades';
const oyentes = new Set();

export function leerUnidades() {
  try {
    const u = JSON.parse(localStorage.getItem(CLAVE) || '{}');
    return { peso: u.peso === 'lb' ? 'lb' : u.peso === 'kg' ? 'kg' : null, distancia: u.distancia === 'm' ? 'm' : 'km' };
  } catch (e) { return { peso: null, distancia: 'km' }; }
}
export function guardarUnidades(u) {
  const actual = leerUnidades();
  const nueva = { ...actual, ...u };
  try {
    localStorage.setItem(CLAVE, JSON.stringify(nueva));
    // Cambió el peso general → se olvidan los cambios por ejercicio.
    if (u.peso && u.peso !== actual.peso) {
      Object.keys(localStorage).filter(k => k.startsWith('entreno:unidad:')).forEach(k => localStorage.removeItem(k));
    }
  } catch (e) {}
  oyentes.forEach(f => f(nueva));
  return nueva;
}
export function useUnidades() {
  const [u, setU] = useState(leerUnidades);
  React.useEffect(() => { oyentes.add(setU); return () => oyentes.delete(setU); }, []);
  return u;
}

function Opciones({ valor, opciones, alElegir, etiqueta }) {
  return (
    <div role="radiogroup" aria-label={etiqueta} style={{ display: 'flex', gap: 2, padding: 3, borderRadius: 999, background: '#E9E6DE' }}>
      {opciones.map(([v, l]) => (
        <button key={v} role="radio" aria-checked={valor === v} onClick={() => alElegir(v)} style={{
          flex: 1, height: 44, borderRadius: 999, border: 'none', cursor: 'pointer', fontFamily: 'inherit',
          fontSize: 15, fontWeight: valor === v ? 700 : 600, background: valor === v ? '#FFFFFF' : 'transparent', color: valor === v ? TEXT : TEXT_MUTED,
          boxShadow: valor === v ? '0 3px 8px rgba(0,0,0,0.12), 0 3px 1px rgba(0,0,0,0.04)' : 'none',
        }}>{l}</button>
      ))}
    </div>
  );
}

export function HojaUnidades({ abierta, alCerrar }) {
  const u = useUnidades();
  return (
    <Hoja abierta={abierta} alCerrar={alCerrar} titulo="Configuración · Unidades" alto="60vh" tono="dash">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          <div style={{ fontSize: 17, fontWeight: 700, color: TEXT, marginBottom: 10 }}>Peso</div>
          <Opciones etiqueta="Peso" valor={u.peso || 'kg'} opciones={[['kg', 'Kilos (kg)'], ['lb', 'Libras (lb)']]}
            alElegir={(v) => guardarUnidades({ peso: v })} />
          <div style={{ fontSize: 14.5, color: TEXT_MUTED, marginTop: 8, lineHeight: 1.35 }}>Todos los ejercicios pasan a esta unidad. En cada uno puedes cambiarla a mano con ⇄.</div>
        </div>
        <div>
          <div style={{ fontSize: 17, fontWeight: 700, color: TEXT, marginBottom: 10 }}>Distancia</div>
          <Opciones etiqueta="Distancia" valor={u.distancia} opciones={[['km', 'Kilómetros (km)'], ['m', 'Metros (m)']]}
            alElegir={(v) => guardarUnidades({ distancia: v })} />
          <div style={{ fontSize: 14.5, color: TEXT_MUTED, marginTop: 8, lineHeight: 1.35 }}>Para el cardio y los deportes que registras.</div>
        </div>
        <div style={{ fontSize: 14.5, color: TEXT_MUTED }}>Se guarda en este teléfono.</div>
      </div>
    </Hoja>
  );
}
