// El cardio de después de entrenar está atado a su rutina: si el cliente la
// cambia de día, va con ella (mes, rutina del día y nota de la semana).
//   node pruebas/cardio-con-rutina.mjs
import { crearSupabaseFalso, llamar } from './_supabase-falso.mjs';
process.env.CRM_SUPABASE_URL = 'https://crm.test'; process.env.CRM_SUPABASE_SERVICE_KEY = 'k';
const FIJO = Date.parse('2026-09-28T17:00:00Z'), DateReal = Date;   // lunes
globalThis.Date = class extends DateReal { constructor(...a) { super(...(a.length ? a : [FIJO])); } static now() { return FIJO; } };
const { default: handler } = await import('../api/training.js');
let mal = 0; const ok = (n, c, x = '') => { if (!c) mal++; console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + JSON.stringify(x)}`); };
const rut = (id, nombre, d) => ({ id, fase_id: 'f1', cliente_id: 'c1', nombre, dia_orden: 1, dias_semana: [d], archivada: false, visible_cliente: null });
const ev = (id, titulo, dias, mas = {}) => ({ id, cliente_id: 'c1', fase_id: 'f1', tipo: 'actividad', titulo, fecha: null, dias_semana: dias, semanas: null, visible_cliente: true, created_at: '2026-09-01T00:00:00Z', ...mas });
const base = (eventos, mas = {}) => crearSupabaseFalso({ tablas: {
  clientes: [{ id: 'c1', user_id: 'u', nombre: 'Juan', estado: 'activo' }],
  fases: [{ id: 'f1', cliente_id: 'c1', nombre: 'Ciclo 5', estado: 'activa', visible_cliente: true, orden: 5, fecha_inicio: '2026-09-28', semanas: 4, dias_semana: ['L', 'X', 'V'] }],
  rutinas: [rut('push', 'Push', 'L'), rut('pull', 'Pull', 'X'), rut('legs', 'Legs', 'V')],
  rutina_movimientos: [], rutina_extras: [], rutina_dias_quitados: [], rutina_ejercicios: [], ejercicios: [], sesiones: [], series_log: [], actividades: [], evento_registros: [], mediciones_corporales: [], ausencias: [],
  eventos, actividades_catalogo: [{ slug: 'cinta', nombre: 'Caminadora', categoria: 'cardio', remate: true, orden: 1, activo: true }, { slug: 'natacion', nombre: 'Natación', categoria: 'deporte', remate: false, orden: 2, activo: true }], ...mas } });
const pedir = (db, c) => { globalThis.fetch = db.fetch; return llamar(handler, { name: 'Juan', ...c }); };
const dias = async (db, id) => { const out = []; for (const ym of ['2026-09', '2026-10']) (await pedir(db, { accion: 'mes', ym })).dias.forEach(d => (d.eventos || []).filter(e => e.id === id).forEach(() => out.push(d.fecha.slice(5)))); return out.filter(f => f <= '10-04'); };
const es = async (n, db, id, quiero) => { const v = (await dias(db, id)).join(); ok(n, v === quiero, v); };

{ const db = base([ev('e1', 'Cardio después de entrenar', ['L']), ev('e2', 'Natación', ['L'])]);
  await es('sin mover nada: el lunes', db, 'e1', '09-28');
  const r = await pedir(db, { accion: 'mover', desde: '2026-09-28', hasta: '2026-09-29', rutina_id: 'push' }); ok('mueve Push al martes', r.ok, r);
  await es('su cardio va con ella al martes', db, 'e1', '09-29'); await es('la natación (no es de después de entrenar) se queda el lunes', db, 'e2', '09-28');
  await pedir(db, { accion: 'mover', desde: '2026-09-29', hasta: '2026-10-01', rutina_id: 'push' }); await es('si la mueve otra vez, también', db, 'e1', '10-01');
  await pedir(db, { accion: 'mover', desde: '2026-10-01', hasta: '2026-09-28', rutina_id: 'push' }); await es('y si la devuelve, vuelve', db, 'e1', '09-28'); }
{ const db = base([ev('e1', 'Caminadora 20 min', ['L']), ev('e3', 'Cardio al terminar', ['X'])]);
  await pedir(db, { accion: 'mover', desde: '2026-09-28', hasta: '2026-09-30', rutina_id: 'push' });
  await es('se intercambian: el de Push al miércoles', db, 'e1', '09-30'); await es('…y el de Pull al lunes', db, 'e3', '09-28'); }
{ const db = base([ev('e1', 'Cardio después de entrenar', ['L', 'M', 'X', 'J', 'V'])]);
  await pedir(db, { accion: 'mover', desde: '2026-09-28', hasta: '2026-10-03', rutina_id: 'push' }); await es('cardio diario: el del lunes pasa al sábado, los demás igual', db, 'e1', '09-29,09-30,10-01,10-02,10-03'); }
{ const db = base([ev('e1', 'Cardio después de entrenar', ['X'])]);
  const r = await pedir(db, { accion: 'agregar_rutina', fecha: '2026-09-28', rutina_id: 'pull', ademas: true, traer: true }); ok('hace Push y Pull el lunes (la trae del miércoles)', r.ok && r.traida === '2026-09-30', r);
  await es('el cardio de Pull va al lunes', db, 'e1', '09-28'); }
{ const db = base([ev('e1', 'Cardio después de entrenar', ['X'])]);
  await pedir(db, { accion: 'quitar_dia', fecha: '2026-09-30' }); await es('si esa semana no hace la rutina, su cardio no se pide', db, 'e1', ''); }
{ const db = base([ev('e1', 'Cardio después de entrenar', ['L'])], { actividades: [{ id: 'a1', cliente_id: 'c1', evento_id: 'e1', fecha: '2026-09-28', tipo: 'cinta', duracion_min: 20 }] });
  await pedir(db, { accion: 'mover', desde: '2026-09-28', hasta: '2026-09-29', rutina_id: 'push' }); await es('lo que ya marcó se queda en su día', db, 'e1', '09-28'); }
{ const db = base([ev('e1', 'Cardio después de entrenar', [], { fecha: '2026-09-28' }), ev('e4', 'Cardio después de entrenar', [], { fecha: '2026-09-28', created_at: '2027-01-01T00:00:00Z' })]);
  await pedir(db, { accion: 'mover', desde: '2026-09-28', hasta: '2026-09-29', rutina_id: 'push' });
  await es('puesto en una fecha: también va con la rutina', db, 'e1', '09-29'); await es('…pero si lo puso el coach después del cambio, manda su fecha', db, 'e4', '09-28'); }
{ const db = base([ev('e1', 'Cardio después de entrenar', ['X'])], { rutina_ejercicios: [{ id: 're1', rutina_id: 'pull', ejercicio_id: 'x1', orden: 1, series: 3 }], ejercicios: [{ id: 'x1', nombre: 'Row', tipo: 'fuerza' }] });
  await pedir(db, { accion: 'mover', desde: '2026-09-30', hasta: '2026-09-28', rutina_id: 'pull' });
  const h = await pedir(db, { accion: 'rutina', id: 'pull' }); const c = JSON.stringify(h).includes('"e1"'); ok('al abrir Pull hoy, el cardio está adentro', c, JSON.stringify(h).slice(0, 400)); }
console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
