// Firma del coach al pie de cada página — réplica de .em-signature del
// Centro de Aprendizaje (la misma que ya llevaban el Recetario y Hoy de
// comida). Sin «Cerrar sesión»: en la app del cliente no hay sesión que cerrar.
import React from 'react';
import { TEXT_MUTED, TEXT_LIGHT } from './theme.js';

export default function Firma({ style }) {
  return (
    <div data-firma style={{ margin: '10px 0 0', padding: '12px 2px 6px', fontSize: 13, lineHeight: 1.45, color: TEXT_LIGHT, ...style }}>
      <div style={{ fontWeight: 650, color: TEXT_MUTED }}>Mauro Morón, Training &amp; Nutrition Coach</div>
      <div>International Sports Sciences Association (ISSA)</div>
      <div>© {new Date().getFullYear()}, acceso personal e intransferible</div>
    </div>
  );
}
