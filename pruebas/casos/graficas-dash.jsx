// Los casos de pruebas/graficas-dash.mjs (datos inventados).
import React from 'react';
import { createRoot } from 'react-dom/client';
import * as G from '../../src/GraficasDash.jsx';

const hoy = '2026-12-24';
const f = (n) => { const d = new Date('2026-12-24T12:00:00'); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
const ej = (nombre, kgs) => ({ id: nombre, nombre, alias: null, puntos: kgs.map((kg, i) => ({ fecha: f((kgs.length - i) * 7), kg, reps: 8, e1rm: kg * 1.2 })), inicio: kgs[0], actual: kgs[kgs.length - 1] });
const sem = (n, h, p, v) => ({ desde: f(n * 7 + 3), hasta: f(n * 7 - 3), planeados: p, hechos: h, volumen_kg: v, rpe_prom: 7 });
const med = (...l) => l.map(([n, peso, grasa_pct]) => ({ fecha: f(n), peso, grasa_pct }));
const C = { kcal: (v, m) => v >= m * 0.9 && v <= m * 1.1, p: (v, m) => v >= m * 0.9, c: (v, m) => Math.abs(v - m) <= m * 0.15, g: (v, m) => Math.abs(v - m) <= m * 0.15 };
const siete = (k) => [7, 6, 5, 4, 3, 2, 1].map((n, i) => ({ fecha: f(n), kcal: k[i] ?? null, p: k[i] ? 90 : null, c: k[i] ? 100 : null, g: k[i] ? 40 : null }));
const H = (n, k) => Object.fromEntries(Array.from({ length: n }, (_, i) => [f(i + 1), { kcal: k, p: 90, c: 100, g: 40 }]));
const comida = (v, o = {}) => ({ meta: { kcal: 1800, p: 120, c: 180, g: 60, ...o }, promedio: Object.fromEntries(['kcal', 'p', 'c', 'g'].map((k, i) => [k, { valor: v[i] }])), cumplidos: { kcal: 0, p: 1, c: 0, g: 2 }, registrados7: 1 });
const F = [
  { k: 'a', nombre: 'Low / Essential', rango: '10–12 %', desde: 10, color: '#9AA3AE' }, { k: 'b', nombre: 'Athletic', rango: '13–20 %', desde: 13, color: '#3C7BD6' },
  { k: 'c', nombre: 'Fit', rango: '21–24 %', desde: 21, color: '#46965A' }, { k: 'd', nombre: 'Average', rango: '25–31 %', desde: 25, color: '#F2C94C' },
  { k: 'e', nombre: 'High / Overweight', rango: '32 % o más', desde: 32, color: '#EE8434' },
];
const a = (nombre, p, veces = 2) => ({ nombre, veces, p, c: 0, g: 0, fiber: 0, sugar: 0 });

const casos = {
  'escalera, bajó al final': <G.LineaPeso pesos={[ej('Press', [40, 45, 60, 50])]} />,
  'constancia sin plan': <G.Constancia semanas={[sem(2, 0, 0, 0), sem(1, 0, 0, 0), { ...sem(0, 1, 0, 0), dias_fuerza: [] }]} hoy={hoy} />,
  'constancia primera semana': <G.Constancia semanas={[{ ...sem(0, 0, 3, 0), dias_fuerza: [{ fecha: hoy, plan: true, hecho: false }] }]} hoy={hoy} plan={{ dias: [{ fecha: hoy, rutina: { nombre: 'Una rutina con un nombre larguísimo que no cabe' } }] }} />,
  'constancia de más': <G.Constancia semanas={[sem(1, 5, 3, 0), { ...sem(0, 4, 3, 0), dias_fuerza: [] }]} hoy={hoy} />,
  'velocímetro al límite': <G.Velocimetro dias={[{ fecha: hoy, prom: 10 }]} />,
  'velocímetro suave': <G.Velocimetro dias={[{ fecha: hoy, prom: 3 }, { fecha: f(2), prom: 1 }]} />,
  'discos: igual y baja': <G.Discos pesos={[ej('Sentadilla', [40, 40]), ej('Curl', [12, 10])]} />,
  'discos vacío': <G.Discos pesos={[]} />,
  'fuerza vacía': <G.Fuerza ejercicios={[]} />,
  fuerza: <G.Fuerza ejercicios={[ej('Peso muerto rumano con mancuernas a una pierna', [20, 20, 20])]} />,
  'volumen vacío': <G.Volumen semanas={[sem(0, 1, 1, 500)]} />,
  'volumen poco': <G.Volumen semanas={[sem(1, 1, 1, 90), sem(0, 1, 1, 500)]} />,
  'volumen mucho': <G.Volumen semanas={[sem(6, 1, 1, 90000), sem(1, 1, 1, 60000), sem(0, 1, 1, 500)]} />,
  'cuerpo solo hoy': <G.CuerpoSemana musculos={{}} deHoy={['gluteos', 'cuadriceps']} />,
  'recipientes pasado': <G.Recipientes comida={comida([4000, 20, 0, 300])} cumple={C} />,
  'recipientes sin grasas': <G.Recipientes comida={comida([1800, 120, 180, 60], { g: null })} cumple={C} />,
  'plato 1 día': <G.Plato siete={siete([null, 1500])} meta={{}} />,
  'aros 1 día': <G.BarrasComida dias={siete([null, 900])} meta={1800} promedio={{ p: { valor: 60 } }} metas={{ p: 120 }} />,
  'aros sin proteína': <G.BarrasComida dias={siete([3000, 2800, 2900])} meta={1800} />,
  'calorías 1 día': <G.Calorias history={H(1, 5200)} meta={1800} hoy={hoy} />,
  'días: hoy el primero': <G.DiasRegistrados history={{}} meta={null} hoy={hoy} />,
  'días sin meta': <G.DiasRegistrados history={H(3, 1500)} meta={null} hoy={hoy} />,
  'alimentos: uno': <G.MapaAlimentos d={{ dias: 30, proteina: [a('huevo', 12)], repetido: [], totales: { p: 12 } }} />,
  'alimentos: tres largos': <G.MapaAlimentos d={{ dias: 30, proteina: [a('pechuga de pollo a la plancha con especias', 300), a('huevo', 3), a('yogur', 2)], totales: { p: 4000 } }} />,
  'cambio: subió todo': <G.Cambio medidas={med([90, 60, 20], [0, 66, 24])} />,
  'cambio: ganó masa magra': <G.Cambio medidas={med([90, 60, 20], [40, 61, 19], [0, 63, 18])} />,
  'cambio: igual': <G.Cambio medidas={med([9, 60, 20], [0, 60, 20])} />,
  'cambio: perdió masa magra': <G.Cambio medidas={med([90, 80, 30], [0, 70, 28])} />,
  'regla 1 medición': <G.Regla filas={F} tope={40} medidas={med([0, 60, 9])} sexo="F" />,
  'regla muy alta': <G.Regla filas={F} tope={40} medidas={med([60, 90, 22], [0, 100, 48])} sexo="F" />,
  'kilos 1 medición': <G.Kilos medidas={med([0, 60, 25])} />,
  'kilos subió': <G.Kilos medidas={med([60, 60, 20], [0, 64, 19])} />,
  'kilos mitad y mitad': <G.Kilos medidas={med([60, 80, 25], [0, 74, 24])} />,
  'peso vacío': <G.PesoGrasa medidas={[]} />,
  'peso 1': <G.PesoGrasa medidas={med([0, 60, null])} etiqueta="Composición corporal" />,
  'peso igual': <G.PesoGrasa medidas={med([30, 60, null], [0, 60, null])} />,
  'lecturas: sigue algo que no es cápsula': <G.Lecturas alAbrir={() => {}} proximo={{ id: 'programa', title: 'Acerca del programa', destino: 'hub:programa', dice: 'Sigue: Acerca del programa' }}
    aprende={{ bloques: [{ k: 'hub', titulo: 'Acerca del programa', piezas: [], vistas: 0, total: 1 }, { k: 'capsula', titulo: 'Cápsulas', piezas: [{ id: 'x', title: 'Una', cat: 'Nutrición', vista: false }], vistas: 0, total: 1 }] }} />,
  'lecturas: todas': <G.Lecturas alAbrir={null} aprende={{ bloques: [{ k: 'capsula', titulo: 'Cápsulas', piezas: [{ id: 'x', title: 'Una', cat: 'Nutrición', vista: true }], vistas: 1, total: 1 }] }} />,
};
createRoot(document.getElementById('r')).render(<div style={{ padding: 12 }}>{Object.entries(casos).map(([k, v]) => <div key={k} data-caso={k}>{v}</div>)}</div>);
