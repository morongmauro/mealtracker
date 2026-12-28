// Primeros pasos (src/primerosPasos.js y api/training.js): solo clientes
// nuevos, la tarea que sirve en ese momento, sin acumular ni insistir.
//   node pruebas/primeros-pasos.mjs
import { crearSupabaseFalso, llamar } from './_supabase-falso.mjs';
import { decidir, anotar, posibles, loQueViene } from '../src/primerosPasos.js';
process.env.CRM_SUPABASE_URL = 'https://crm.test'; process.env.CRM_SUPABASE_SERVICE_KEY = 'k';
const { default: handler } = await import('../api/training.js');
let mal = 0;
const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
const base = { esNuevo: true, hora: 9, medidas: 0, comidas: 0, diaCompleto: false, entrenos: 0, tocaRutina: false, capsulas: 0, video: false, puedeVideo: false };
const H = '2026-12-28', M = '2026-12-29';
ok('a quien no es nuevo no le sale nada', decidir({ ...base, esNuevo: false }, {}, H) === null);
ok('el primer día empieza por el punto de partida', decidir(base, {}, H).ventana === 'peso');
let e = anotar({}, 'vista', 'peso', H);
ok('una ventana al día mientras no la haga', decidir(base, e, H).ventana === null && decidir(base, e, H).linea);
let d = { ...base, medidas: 1 };
ok('al hacerla, el reconocimiento sale una vez', decidir(d, e, H).listo === 'peso');
e = anotar(e, 'celebrada', 'peso', H);
ok('y luego puede salir la comida el mismo día', decidir({ ...d, hora: 12 }, e, H).ventana === 'comida');
e = anotar(e, 'vista', 'comida', H);
ok('no hay una tercera ese día', decidir({ ...d, comidas: 1, tocaRutina: true }, anotar(e, 'celebrada', 'comida', H), H).ventana === null);
ok('el día que toca rutina, primero el entreno', posibles({ ...d, tocaRutina: true }, e)[0] === 'entreno');
ok('la cápsula solo en día de descanso', !posibles({ ...d, tocaRutina: true }, e).includes('capsula') && posibles(d, e).includes('capsula'));
let n = anotar(anotar(e, 'no', 'comida', M), 'no', 'comida', '2026-12-30');
ok('con dos «Ahora no», esa ventana ya no sale (queda en la línea)', decidir({ ...d, hora: 12 }, n, '2026-12-31').ventana !== 'comida');
ok('lo que hizo por su cuenta se marca sin ventana', decidir({ ...base, medidas: 1, comidas: 5, diaCompleto: true, entrenos: 1, capsulas: 2 }, {}, H)?.listo === undefined);
// Lo que el coach ya tiene no se pide: se reconoce y se cuenta lo que viene.
const ya = { ...base, medidas: 1, dia: 0, manana: { rutina: 'Lower Body' } };
ok('su peso ya estaba: no lo pide, lo felicita', decidir(ya, {}, H).ya === 'peso' && !decidir(ya, {}, H).ventana);
{ const v = loQueViene(ya, {}); ok('y le cuenta que mañana entrena, y qué', v.cuando === 'Mañana' && v.k === 'entreno' && v.rutina === 'Lower Body', JSON.stringify(v)); }
ok('el día que ya entrenó no le dice «Hoy descansas»', !posibles({ ...ya, entrenoHoy: true }, {}).includes('capsula'));
const y2 = anotar({}, 'ya', 'peso', H);
ok('esa es la ventana del día: hoy no sale otra', !decidir({ ...ya, hora: 12 }, y2, H).ventana && !decidir(ya, y2, H).ya && !decidir(ya, y2, H).listo);
ok('al día siguiente sigue con lo que toca', decidir({ ...ya, dia: 1, tocaRutina: true }, y2, M).ventana === 'entreno');
ok('si hoy le toca rutina, le dice «Hoy»', loQueViene({ ...ya, tocaRutina: true, rutinaHoy: 'Push' }, {}).cuando === 'Hoy');
ok('mañana descansa: le anuncia la cápsula', (loQueViene({ ...ya, comidas: 1, entrenos: 1, entrenoHoy: true, manana: { rutina: '' } }, {}) || {}).k === 'capsula');
ok('si su plan no llega a mañana, no promete entreno ni descanso', !['entreno', 'capsula', 'video'].includes((loQueViene({ ...ya, manana: null }, {}) || {}).k));
ok('quien empezó hace días y lo tenía cargado no recibe esa felicitación', !decidir({ ...ya, dia: 9 }, {}, H).ya);
const todo = { ...base, medidas: 1, comidas: 5, diaCompleto: true, entrenos: 3, capsulas: 2, video: true };
ok('con las seis hechas, «Mira lo que lograste»', decidir(todo, {}, H).ventana === 'logro');
ok('y después, nada más', decidir(todo, { hechas: { logro: H } }, H) === null);

const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
const hace = (x) => new Date(Date.parse(hoy) - x * 86400000).toISOString().slice(0, 10);
const montar = (inicio, ses = []) => {
  const sb = crearSupabaseFalso({ tablas: {
    clientes: [{ id: 'c1', user_id: 'coach', nombre: 'Ana Pérez', estado: 'activo', fecha_inicio: inicio }],
    fases: [], rutinas: [], actividades: [], mediciones_corporales: [], calendario_eventos: [], evento_registros: [], videos_tecnica: [], ejercicios: [{ id: 'e1', nombre: 'Hip thrust' }],
    sesiones: ses.map((f, i) => ({ id: 's' + i, cliente_id: 'c1', fecha: f, estado: 'completada', rutina_id: 'r1' })),
    series_log: ses.map((f, i) => ({ id: i + 1, sesion_id: 's' + i, ejercicio_id: 'e1', reps: 10, peso: 40, completada: true })) } });
  globalThis.fetch = (u, o) => sb.fetch(u, o); return sb;
};
montar(hace(200), [hace(100), hace(3)]);
let r = await llamar(handler, { accion: 'dash', name: 'Ana Pérez' });
ok('cliente de hace meses: el servidor no manda primeros pasos', !!r.semanas && !r.primeros, JSON.stringify(r).slice(0, 160));
montar(hace(5), [hace(100), hace(3)]);
r = await llamar(handler, { accion: 'dash', name: 'Ana Pérez' });
ok('quien volvió con fecha nueva pero entrenó hace meses: tampoco', !r.primeros);
// Entra antes de su día de inicio: ve todo, pero no se le pide nada.
montar(hace(-1));
r = await llamar(handler, { accion: 'dash', name: 'Ana Pérez' });
ok('empieza mañana (fecha de su ficha): hoy no sale ninguna ventana y el Dash llega completo', !!r.semanas && !r.primeros, JSON.stringify(r.primeros));
montar(hace(0));
r = await llamar(handler, { accion: 'dash', name: 'Ana Pérez' });
ok('el día que empieza: sí', !!r.primeros);
const fase = (n) => ({ id: 'f1', cliente_id: 'c1', nombre: 'Ciclo 1', semanas: 6, fecha_inicio: hace(n), dias_semana: ['L', 'X', 'V'], orden: 1, estado: 'activa', visible_cliente: true });
montar(hace(3)).db.fases.push(fase(-1));
r = await llamar(handler, { accion: 'dash', name: 'Ana Pérez' });
ok('su ficha ya empezó pero su primer ciclo es mañana: hoy tampoco', !!r.semanas && !r.primeros, JSON.stringify(r.primeros));
montar(hace(3)).db.fases.push(fase(0));
r = await llamar(handler, { accion: 'dash', name: 'Ana Pérez' });
ok('el día que empieza su primer ciclo: sí', !!r.primeros);
const sb = montar(hace(8), [hace(5), hace(3)]);
r = await llamar(handler, { accion: 'dash', name: 'Ana Pérez' });
ok('cliente nuevo: sus entrenos y el ejercicio para el video', r.primeros && r.primeros.entrenos === 2 && r.primeros.ejercicio?.nombre === 'Hip thrust' && r.primeros.fotos === 0, JSON.stringify(r.primeros));
r = await llamar(handler, { accion: 'primer_video', name: 'Ana Pérez' });
ok('el video queda pedido en ese ejercicio', r.ok && sb.db.videos_tecnica.length === 1 && sb.db.videos_tecnica[0].estado === 'pedido' && sb.db.videos_tecnica[0].cliente_id === 'c1', JSON.stringify(sb.db.videos_tecnica));
await llamar(handler, { accion: 'primer_video', name: 'Ana Pérez' });
ok('y no se duplica', sb.db.videos_tecnica.length === 1);
console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
