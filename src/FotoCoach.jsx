// La cara del coach donde antes iba una «M»: respuestas, nota de la semana,
// cierre de la rutina y Comunidad. public/coach.webp.
import React from 'react';

export default function FotoCoach({ lado = 38, style }) {
  return <img data-foto-coach src="/coach.webp" alt="" width={lado} height={lado} decoding="async"
    style={{ width: lado, height: lado, borderRadius: 999, objectFit: 'cover', flex: 'none', background: '#1F1F1F', ...style }} />;
}
