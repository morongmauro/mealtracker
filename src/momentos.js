// LAS TRES PARTES DE UNA RUTINA · calentamiento, trabajo principal ('fuerza'
// aquí) y enfriamiento.
//
// Manda lo que eligió el coach en el constructor del CRM (`momento` en cada
// ejercicio). Si una rutina no lo trae (las de antes), se decide por el TIPO
// de cada ejercicio y dónde cae: la preparación ANTES de la primera fuerza es
// calentamiento; el cierre DESPUÉS de la última, enfriamiento. Un bloque
// cuenta como preparación si la mayoría de sus ejercicios lo son.
// Gemela de entreno-secciones.js en el CRM: si cambia una, cambia la otra.
import { familiaDe } from './familias.js';

const PREPARA = new Set(['cardio', 'movilidad', 'pliometrico', 'agilidad', 'estiramiento_pasivo']);
const CIERRA = new Set(['cardio', 'movilidad', 'estiramiento_pasivo']);
const mayoria = (lista, set) => lista.filter(re => set.has(re.ejercicio?.tipo)).length * 2 >= lista.length;
const DEL_CRM = { calentamiento: 'calentamiento', principal: 'fuerza', enfriamiento: 'enfriamiento' };

// { idDeLaFila: parte } si el coach las eligió; null si no. Al que le falte
// (lo añadió el agente después), la del anterior.
export function partesDelCoach(ejercicios) {
  const lista = ejercicios || [];
  const primera = lista.find(re => DEL_CRM[re.momento]);
  if (!primera) return null;
  const m = {};
  lista.forEach((re, i) => { m[re.id] = DEL_CRM[re.momento] || (i ? m[lista[i - 1].id] : DEL_CRM[primera.momento]); });
  return m;
}

// Para partir los ejercicios sueltos en tramos.
export const claseMomento = (re) => (PREPARA.has(re.ejercicio?.tipo) ? 'prep' : 'fuerza');
export const clasePorPartes = (partes) => (partes ? (re) => partes[re.id] : claseMomento);

export function fasesDeTramos(tramos, partes = null) {
  if (partes) {
    const f = tramos.map(t => partes[t.vueltas[0]?.[0]?.id] || 'fuerza');
    // Una sola parte que no es la principal (una rutina de movilidad): no hay nada que separar.
    return new Set(f).size === 1 && f[0] !== 'fuerza' ? f.map(() => null) : f;
  }
  const esFuerza = tramos.map(t => !mayoria(t.vueltas[0] || [], PREPARA));
  const primera = esFuerza.indexOf(true);
  const ultima = esFuerza.lastIndexOf(true);
  // Sin nada de fuerza (una rutina de movilidad) no hay momentos que separar.
  if (primera === -1) return tramos.map(() => null);
  return tramos.map((t, i) => {
    if (i < primera) return 'calentamiento';
    if (i > ultima && mayoria(t.vueltas[0] || [], CIERRA)) return 'enfriamiento';
    return 'fuerza';
  });
}

// «Fuerza», «Fuerza y potencia», «Potencia y agilidad»…: según lo que lleva.
export function tituloPrincipal(ejercicios) {
  const hay = new Set((ejercicios || []).map(re => familiaDe(re.ejercicio)));
  const n = ['fuerza', 'potencia', 'agilidad'].filter(f => hay.has(f));
  if (!n.length) return 'Trabajo principal';
  const t = n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}` : n[0];
  return t[0].toUpperCase() + t.slice(1);
}

// Parte la lista de ejercicios en tramos: cada bloque es un tramo, y los
// ejercicios sueltos se van juntando en otro. Un tramo con `vueltas > 1`
// devuelve sus ejercicios repetidos una vez por vuelta, que es como se
// entrena de verdad un circuito.
//
// `clase` (opcional) parte también los sueltos: en la visual nueva, el
// calentamiento suelto y la fuerza suelta van en tramos distintos para poder
// poner el separador entre ellos.
export function agruparEnTramos(ejercicios, bloqueDe, clase = null) {
  const tramos = [];
  ejercicios.forEach(re => {
    const b = re.bloque_id ? bloqueDe[re.bloque_id] : null;
    const ultimo = tramos[tramos.length - 1];
    const c = clase && !re.bloque_id ? clase(re) : null;
    if (ultimo && ultimo.bloqueId === (re.bloque_id || null) && ultimo.clase === c) { ultimo.lista.push(re); return; }
    tramos.push({ bloqueId: re.bloque_id || null, bloque: b, lista: [re], clase: c });
  });
  return tramos.map((t, i) => {
    // Solo los bloques con más de una vuelta se expanden. Un ejercicio suelto
    // con 4 series sigue siendo una tarjeta con 4 filas: repetir la tarjeta
    // cuatro veces sería absurdo.
    const n = t.bloque && t.bloque.vueltas > 1 ? t.bloque.vueltas : 1;
    return {
      clave: t.bloqueId || `sueltos-${i}`,
      bloque: t.bloque,
      vueltas: Array.from({ length: n }, () => t.lista),
    };
  });
}

// EL CAMINO DE LA RUTINA: sus partes en orden, con el nombre que ve el
// cliente (Movilidad, Fuerza y potencia, Estirar). El cardio que el coach le
// deja para después se mete antes de estirar (conCardio). null si la rutina no
// tiene partes que separar (una de solo movilidad).
const deMovilidad = (l) => l.filter(re => familiaDe(re.ejercicio) === 'movilidad').length * 2 >= l.length;
export function nombreParte(fase, ejercicios) {
  if (fase === 'cardio') return 'Cardio';
  if (fase === 'fuerza') return tituloPrincipal(ejercicios);
  if (fase === 'calentamiento') return deMovilidad(ejercicios) ? 'Movilidad' : 'Calentamiento';
  return deMovilidad(ejercicios) ? 'Estirar' : 'Enfriamiento';
}
export function partesDeTramos(tramos, fases) {
  if (!fases.some(Boolean)) return null;
  const de = {};
  tramos.forEach((t, i) => { if (fases[i]) (de[fases[i]] || (de[fases[i]] = [])).push(...t.vueltas[0]); });
  return ['calentamiento', 'fuerza', 'enfriamiento'].filter(k => de[k]).map(k => ({ k, texto: nombreParte(k, de[k]) }));
}
// La misma cuenta desde el servidor, para la tarjeta de Hoy.
export function partesDeRutina(ejercicios) {
  const coach = partesDelCoach(ejercicios);
  const tramos = agruparEnTramos(ejercicios, {}, clasePorPartes(coach));
  return partesDeTramos(tramos, fasesDeTramos(tramos, coach));
}
export function conCardio(partes, hay) {
  if (!partes || !hay) return partes;
  const i = partes.findIndex(p => p.k === 'enfriamiento');
  const c = { k: 'cardio', texto: 'Cardio' };
  return i < 0 ? [...partes, c] : [...partes.slice(0, i), c, ...partes.slice(i)];
}
