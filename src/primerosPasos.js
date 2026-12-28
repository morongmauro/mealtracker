// ─────────────────────────────────────────────────────────────────────────
// PRIMEROS PASOS · qué tarea toca (pura, para poder probarla)
//
// Siete tareas para quien empieza. No van por día sino por momento: la comida
// sale a la hora de comer, el entreno el día que toca rutina, la cápsula el
// día de descanso. Una ventana al día (y otra solo si ya hizo la anterior).
// Nada se acumula: si no entró varios días, ve lo más útil para hoy. Lo que
// hace por su cuenta se marca solo. Con dos «Ahora no», esa ventana no insiste.
// ─────────────────────────────────────────────────────────────────────────
export const PASOS = ['peso', 'comida', 'entreno', 'capsula', 'dia', 'video', 'logro'];

// Si su peso ya estaba (lo cargó el coach o la persona antes de empezar), no se
// pide: se le reconoce y se le cuenta qué viene mañana.
//
// d: { esNuevo, hora, dia (días desde que empezó), manana, medidas, fotos, comidas, diasRegistrados, diaCompleto, entrenos,
//      tocaRutina, capsulas, video, puedeVideo }
export function hechas(d, e = {}) {
  const m = e.hechas || {};
  return {
    peso: d.medidas > 0 || !!m.peso, comida: d.comidas > 0 || !!m.comida, entreno: d.entrenos > 0 || !!m.entreno,
    capsula: d.capsulas > 0 || !!m.capsula, dia: !!d.diaCompleto || !!m.dia, video: !!d.video || !!m.video, logro: !!m.logro,
  };
}
// Las que tienen sentido AHORA, la más útil primero.
export function posibles(d, e = {}) {
  const h = hechas(d, e), l = [];
  // En la muestra están las siete, en orden.
  if (d.muestra) return PASOS.filter(k => !h[k]);
  if (!h.entreno && d.tocaRutina) l.push('entreno');
  if (!h.comida && d.hora >= 7) l.push('comida');
  if (!h.peso) l.push('peso');
  if (!h.capsula && !d.tocaRutina && !d.entrenoHoy) l.push('capsula');
  if (!h.dia && h.comida && d.comidas >= 3) l.push('dia');
  if (!h.video && d.entrenos >= 2 && d.puedeVideo) l.push('video');
  if (!h.logro && PASOS.slice(0, 6).every(k => h[k])) l.push('logro');
  // El primer día empieza por su punto de partida.
  if (!Object.keys(e.vistas || {}).length && l.includes('peso')) return ['peso', ...l.filter(x => x !== 'peso')];
  return l;
}
// Qué mostrar: { ventana } la tarea, { listo } el reconocimiento, { linea } la
// línea del Dash. `e` es lo guardado: vistas {tarea: fecha}, no {tarea: veces},
// hechas, celebradas, dia y cuántas ventanas van hoy.
export function decidir(d, e = {}, hoy) {
  if (!d.esNuevo) return null;
  const h = hechas(d, e), n = PASOS.filter(k => h[k]).length;
  if (n === PASOS.length) return null;
  // Empieza con su punto de partida ya cargado: es la ventana de ese día.
  if (!d.muestra && n < 6 && d.medidas > 0 && (d.dia || 0) <= 2 && !Object.keys(e.vistas || {}).length && !Object.keys(e.celebradas || {}).length && !Object.keys(e.no || {}).length) return { ya: 'peso', n };
  // Lo que se le mostró como tarea y ya hizo: se reconoce una sola vez.
  const listo = d.muestra ? null : PASOS.slice(0, 6).find(k => h[k] && (e.vistas || {})[k] && !(e.celebradas || {})[k]);
  if (listo) return { listo, n };
  const l = posibles(d, e);
  if (!l.length) return null;
  const van = e.dia === hoy ? e.van || 0 : 0;
  // La segunda del día, solo si la primera ya quedó hecha.
  // En la muestra sale sola la primera, como a un cliente; las demás las abre el
  // coach desde la línea del Dash (antes salían una detrás de otra y no dejaban ver nada).
  const libre = d.muestra ? !Object.keys(e.vistas || {}).length : van === 0 || (van === 1 && h[e.ultima]);
  const t = l.find(k => ((e.no || {})[k] || 0) < 2 && (e.noHoy || {})[k] !== hoy);
  return { ventana: libre && t ? t : null, linea: t || l[0], n };
}
// Lo que viene, para contarlo al felicitar: hoy, solo si le toca rutina y no la
// ha hecho; si no, mañana. `d.manana` es el día de mañana en su plan (null si su
// plan no llega hasta ahí: entonces no se promete ni entreno ni descanso).
export function loQueViene(d, e = {}) {
  const h = hechas(d, e);
  if (d.tocaRutina && !h.entreno) return { cuando: 'Hoy', k: 'entreno', rutina: d.rutinaHoy || '' };
  // Lo que todavía puede hacer hoy no se anuncia para mañana.
  const van = posibles(d, e)[0], m = d.manana;
  const x = posibles({ ...d, hora: 12, entrenoHoy: false, tocaRutina: !!(m && m.rutina), comidas: van === 'comida' ? Math.max(1, d.comidas) : d.comidas }, { ...e, vistas: { x: 1 }, hechas: { ...e.hechas, ...(van ? { [van]: 1 } : {}) } })
    .filter(k => k !== 'logro' && (k !== 'capsula' || m) && (k !== 'video' || (m && m.rutina)));
  return x.length ? { cuando: 'Mañana', k: x[0], rutina: (m && m.rutina) || '' } : null;
}
export function anotar(e = {}, tipo, k, hoy) {
  const x = { ...e, vistas: { ...e.vistas }, no: { ...e.no }, noHoy: { ...e.noHoy }, hechas: { ...e.hechas }, celebradas: { ...e.celebradas } };
  if (tipo === 'vista') { x.vistas[k] = x.vistas[k] || hoy; x.van = (e.dia === hoy ? e.van || 0 : 0) + 1; x.dia = hoy; x.ultima = k; }
  if (tipo === 'no') { x.no[k] = (x.no[k] || 0) + 1; x.noHoy[k] = hoy; }
  if (tipo === 'hecha') x.hechas[k] = hoy;
  // Ya estaba hecha: cuenta como la ventana de hoy, y hoy no sale otra.
  if (tipo === 'ya') { x.vistas[k] = hoy; x.celebradas[k] = hoy; x.van = 2; x.dia = hoy; x.ultima = k; }
  if (tipo === 'celebrada') x.celebradas[k] = hoy;
  return x;
}
