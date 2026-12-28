// La foto de cada cardio. Se elige por la actividad o, si el coach la escribió
// a mano, por el nombre. Si no se sabe cuál es (un cardio a elegir que todavía
// no eligió, natación, remo…), una neutra: tenis, toalla y agua, sin ninguna
// máquina, para no mostrarle una que no es.
const POR_NOMBRE = [
  ['caminadora', /caminadora|cinta|treadmill|banda/],
  ['escaladora', /escalador|escaler|stair/],
  ['eliptica', /elipti/],
  ['bici', /bici|cicl|spin|bike/],
  ['afuera', /camin|trot|corr|run|sender|trail|parque|calle/],
];
const POR_SLUG = { cinta: 'caminadora', eliptica: 'eliptica', escaladora: 'escaladora', bici: 'bici', bici_estatica: 'bici', running: 'afuera', caminata: 'afuera', trote_trail: 'afuera', ciclismo: 'bici' };
const plano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function tipoCardio({ slug, nombre } = {}) {
  if (slug && POR_SLUG[slug]) return POR_SLUG[slug];
  const t = plano(nombre), hit = POR_NOMBRE.find(([, re]) => re.test(t));
  return hit ? hit[0] : 'libre';
}
export const fotoCardio = (x) => `/cardio/${tipoCardio(x)}.webp`;
