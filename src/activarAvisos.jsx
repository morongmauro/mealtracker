// Activar las notificaciones sin quedarse esperando. La pregunta de permiso la
// hace el teléfono; en algunos Android no aparece nunca y el botón se quedaba
// en «Activando…». A los 6 segundos se suelta, se explica qué tocar y, si es un
// Samsung, se ofrece instalarla desde Chrome (un toque). Con el permiso ya dado
// no hay pregunta que esperar: se espera a que se conecte y, si no, se dice.
import React, { useEffect, useRef, useState } from 'react';
import { enSamsung, enlaceChrome } from './instalarPrimeroEstado.js';
import { permisoDado, suscrito, ultimoFallo } from './avisosTelefono.js';

export function useActivar(onActivate, revisar) {
  const [ocupado, setOcupado] = useState(false);
  const [sinPregunta, setSinPregunta] = useState(false);
  const vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  const activar = async () => {
    setOcupado(true); setSinPregunta(false);
    const t = setTimeout(() => { if (vivo.current && !permisoDado()) { setOcupado(false); setSinPregunta(true); } }, 6000);
    try { await onActivate(); } catch (e) { /* el estado lo dice */ }
    try { await revisar(); } catch (e) { /* igual se suelta el botón */ }
    clearTimeout(t);
    const falto = permisoDado() && !(await suscrito());
    if (vivo.current) { setOcupado(false); setSinPregunta(falto); }
  };
  return { activar, ocupado, sinPregunta };
}

export function SinPregunta() {
  if (permisoDado()) return (
    <div data-sin-conexion role="status" style={{ marginTop: 12, fontSize: 15, lineHeight: 1.45, color: '#5F5F64' }}>
      Ya diste el permiso, pero tu teléfono no terminó de conectar los avisos. Cierra la app del todo, ábrela y vuelve a tocar el botón. Si sigue igual, mándale esta pantalla a tu coach{ultimoFallo() ? ` (código ${ultimoFallo()})` : ''}.
    </div>
  );
  return (
    <div data-sin-pregunta role="status" style={{ marginTop: 12, fontSize: 15, lineHeight: 1.45, color: '#5F5F64' }}>
      {enSamsung() ? (<>
        Tu teléfono no mostró la pregunta. Instálala desde Chrome y actívalas ahí: entras con tu misma cuenta y todo sigue igual.
        <a href={enlaceChrome()} data-abrir-chrome style={{ display: 'grid', placeItems: 'center', height: 46, marginTop: 10, borderRadius: 999, background: '#F3F1EB', color: '#1F1F1F', fontSize: 15, fontWeight: 700, textDecoration: 'none' }}>Instalar desde Chrome</a>
      </>) : <>Tu teléfono te pregunta si permites las notificaciones: toca <b style={{ color: '#1F1F1F' }}>Permitir</b>. Si no te salió, intenta de nuevo.</>}
    </div>
  );
}
