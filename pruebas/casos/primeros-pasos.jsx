// Todas las ventanas de los primeros pasos, para verlas de una (?caso=…).
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Ventana } from '../../src/PrimerosPasos.jsx';
const d = { entrenos: 3, comidas: 14, capsulas: 2, peso: 68.4, tocaRutina: false };
const M = (k, rutina = '') => ({ cuando: 'Mañana', k, rutina }), f = () => {}, ej = { nombre: 'Hip thrust' };
const V = {
  ya: ['ya', 'peso', 1, M('entreno', 'Lower Body'), { alFotos: f }], peso: ['tarea', 'peso', 0], comida: ['tarea', 'comida', 1], entreno: ['tarea', 'entreno', 2],
  capsula: ['tarea', 'capsula', 3], dia: ['tarea', 'dia', 4], video: ['tarea', 'video', 5], logro: ['tarea', 'logro', 6],
  'listo-peso': ['listo', 'peso', 1, M('entreno', 'Lower Body')], 'listo-comida': ['listo', 'comida', 2, { cuando: 'Hoy', k: 'entreno', rutina: 'Lower Body' }, { alVer: f }],
  'listo-entreno': ['listo', 'entreno', 3, M('capsula')], 'listo-capsula': ['listo', 'capsula', 4, M('entreno', 'Push')], 'listo-dia': ['listo', 'dia', 5, M('video', 'Pull')], 'listo-video': ['listo', 'video', 6],
};
window.CASOS = Object.keys(V);
const r = createRoot(document.getElementById('r'));
window.ver = (c) => { const [tipo, k, n, viene, x = {}] = V[c]; r.render(<Ventana key={c} {...{ tipo, k, n, d, viene: viene || null, ejercicio: ej, alHacer: f, alCerrar: f }} {...x} />); };
