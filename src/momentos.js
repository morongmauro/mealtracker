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
