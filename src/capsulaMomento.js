// ─────────────────────────────────────────────────────────────────────────
// LA CÁPSULA QUE LLEGA CON LA DUDA · qué leer hoy y por qué (puro, se prueba
// solo: pruebas/capsula-momento.mjs)
//
// Sale en Entreno o en Comida, con el dato de esa persona que la trae. Una al
// día en toda la app, solo si no la ha leído, y si ya salió tres días sin
// abrirla descansa tres semanas. Es de la app: nunca la firma el coach.
// ─────────────────────────────────────────────────────────────────────────
import { sumarDias, aFecha } from './entrenoDatos.js';

const dias7 = (history, hoy) => Array.from({ length: 7 }, (_, i) => history && history[sumarDias(hoy, i - 7)]).filter(t => t && Number(t.kcal) > 0);

// dia: el de hoy en su plan; quedo: rutinas de esta semana que se quedaron.
export function motivosEntreno({ dia, quedo = 0 }) {
  const l = [], rutina = dia && dia.rutina && !dia.ausencia, falta = rutina && !dia.hecha;
  const cardio = dia && ((dia.eventos || []).some(e => e.tipo === 'actividad') || (dia.complementarias || []).length > 0);
  if (falta && cardio) l.push(['ent-20-cardio-y-pesas', 'Hoy te toca pesas y cardio']);
  if (quedo > 0) l.push(['ent-21-poco-tiempo', quedo === 1 ? 'Te quedó una rutina esta semana' : `Te quedaron ${quedo} rutinas esta semana`]);
  if (falta) l.push(['ent-18-descanso-series', 'Hoy te toca entrenar'], ['ent-17-calentamiento', 'Antes de empezar hoy'], ['ent-06-entiende-rutina', 'Hoy te toca entrenar'],
    ['ent-12-fases-repeticion', 'Hoy te toca entrenar'], ['ent-14-respirar-al-levantar', 'Hoy te toca entrenar']);
  if (dia && !rutina && !dia.ausencia) l.push(['bie-11-muevete-fuera', 'Hoy no tienes rutina'], ['bie-10-dormir-mejor', 'Hoy no tienes rutina'], ['ent-02-crece-musculo', 'Hoy no tienes rutina']);
  return l;
}
export function motivosComida({ history, goals, hoy }) {
  const l = [], d = dias7(history, hoy), g = goals || {}, n = d.length;
  if (n < 3) return n ? [['nut-09-comer-sin-pesar', `Registraste ${n} de los últimos 7 días`]] : [];
  const bajaP = Number(g.p) > 0 ? d.filter(t => Number(t.p) < g.p * 0.85).length : 0;
  const altaK = Number(g.kcal) > 0 ? d.filter(t => Number(t.kcal) > g.kcal * 1.1).length : 0;
  if (bajaP >= 3) l.push(['nut-07-cada-macro', `Tu proteína quedó baja ${bajaP} de ${n} días`]);
  if (altaK >= 3) l.push(['nut-23-hambre-saciedad', `Pasaste tus calorías ${altaK} de ${n} días`]);
  if ([5, 6, 0].includes(aFecha(hoy).getDay())) l.push(['nut-22-comer-fuera', 'Para este fin de semana']);
  if (n >= 6 && bajaP < 3 && altaK < 3) l.push(['nut-08-grasa-y-musculo', `Registraste ${n} de los últimos 7 días`]);
  return l;
}

// e: lo guardado { dia, id, seccion, dice, salio: { id: [fechas] } }.
export function elegirCapsula({ seccion, motivos, leidas, hoy, e = {} }) {
  if (!leidas) return null;
  if (e.dia === hoy) return e.seccion === seccion && !leidas.has(e.id) ? { id: e.id, dice: e.dice } : null;
  const cansada = (id) => { const f = (e.salio || {})[id] || []; return f.length >= 3 && f[f.length - 1] > sumarDias(hoy, -21); };
  const m = (motivos || []).find(([id]) => !leidas.has(id) && !cansada(id));
  return m ? { id: m[0], dice: m[1] } : null;
}
export function anotarSalida(e = {}, { seccion, id, dice }, hoy) {
  if (e.dia === hoy) return e;
  const antes = (e.salio || {})[id] || [], f = antes.length >= 3 ? [] : antes;
  return { dia: hoy, seccion, id, dice, salio: { ...e.salio, [id]: [...f, hoy] } };
}

// ── Y después: lo que leyó, al lado de su resultado (Dash) ────────────────
// Durante una semana, dos semanas después de leer algo de fuerza: el ejercicio
// que más subió desde ese día. Es lo que pasó, sin decir que fue por leerla.
const DE_FUERZA = ['ent-04-subir-peso', 'ent-18-descanso-series', 'ent-02-crece-musculo', 'ent-12-fases-repeticion', 'ent-06-entiende-rutina', 'ent-03-lenguaje-rutina', 'ent-17-calentamiento', 'ent-14-respirar-al-levantar'];
export function resultadoDe({ lecturas, pesos, hoy }) {
  const primera = {};
  (lecturas || []).forEach(x => { if (x.fecha && (!primera[x.id] || x.fecha < primera[x.id])) primera[x.id] = x.fecha; });
  const l = Object.entries(primera).filter(([id, f]) => DE_FUERZA.includes(id) && f <= sumarDias(hoy, -14) && f > sumarDias(hoy, -21)).sort((a, b) => (a[1] < b[1] ? 1 : -1));
  for (const [id, fecha] of l) {
    const mejor = (pesos || []).map(e => {
      const antes = e.puntos.filter(p => p.fecha <= fecha).map(p => Number(p.kg)), desde = e.puntos.filter(p => p.fecha > fecha).map(p => Number(p.kg));
      return antes.length && desde.length ? { e, sube: Math.round((Math.max(...desde) - Math.max(...antes)) * 10) / 10, parte: Math.max(...desde) / Math.max(...antes) } : null;
    }).filter(x => x && x.sube > 0 && Number.isFinite(x.parte)).sort((a, b) => b.parte - a.parte)[0];
    if (mejor) return { id, semanas: Math.max(2, Math.round((aFecha(hoy) - aFecha(fecha)) / 6048e5)), ejercicio: mejor.e, sube: mejor.sube };
  }
  return null;
}
