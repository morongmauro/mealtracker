// La foto de cada tipo de rutina, que se elige sola por el nombre. Solo los
// tipos que usa el coach (Upper, Lower, Push, Pull, Leg). Si el nombre no
// dice ninguno, null: la tarjeta sale en su color, como siempre.
const TIPOS = [
  ['upper', /\bupper\b|tren superior/i],
  ['lower', /\blower\b|tren inferior/i],
  ['push', /\bpush\b|\bempuje\b/i],
  ['pull', /\bpull\b|\bjal[oó]n\b|\btir[oó]n\b/i],
  ['leg', /\blegs?\b|\bpiernas?\b/i],
];
export const tipoRutina = (nombre) => {
  const t = String(nombre || '');
  // «Push Pull Leg» en un mismo nombre: manda el que se dice primero.
  let mejor = null;
  TIPOS.forEach(([k, re]) => { const m = re.exec(t); if (m && (!mejor || m.index < mejor.i)) mejor = { k, i: m.index }; });
  return mejor ? mejor.k : null;
};
export const fotoRutina = (nombre) => { const k = tipoRutina(nombre); return k ? `/rutinas/${k}.webp` : null; };
