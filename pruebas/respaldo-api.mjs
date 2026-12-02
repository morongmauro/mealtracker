// Plan B: rutinas «de respaldo» (en casa, de viaje). No tienen día: el
// cliente la hace cuando no puede la de siempre y cuenta como el entreno de
// ese día EN LUGAR de la que tocaba (que no se pierde: se puede mover).
// Sin la columna (SQL sin correr), todo como antes.
//
//   node pruebas/respaldo-api.mjs
import { crearSupabaseFalso, llamar } from './_supabase-falso.mjs';

process.env.CRM_SUPABASE_URL = 'https://crm.test';
process.env.CRM_SUPABASE_SERVICE_KEY = 'k';
// Martes 29 de septiembre, mediodía de Bogotá.
const FIJO = Date.parse('2026-09-29T17:00:00Z');
const DateReal = Date;
globalThis.Date = class extends DateReal {
  constructor(...a) { super(...(a.length ? a : [FIJO])); }
  static now() { return FIJO; }
};
const { default: handler } = await import('../api/training.js');

let mal = 0, n = 0;
const ok = (nombre, c, extra = '') => { n++; if (!c) mal++; console.log(`  ${c ? 'ok ' : 'MAL'}  ${nombre}${c ? '' : '  ' + extra}`); };

const SIN_COL = ['id', 'cliente_id', 'fase_id', 'nombre', 'descripcion', 'dia_orden', 'dia_semana', 'dias_semana', 'tipo_sesion', 'duracion_estimada_min', 'visible_cliente', 'complementaria', 'opcional', 'archivada'];
function base({ conColumna = true, sesiones = [] } = {}) {
  const rutinas = [
    { id: 'r1', cliente_id: 'c1', fase_id: 'f1', nombre: 'Push', dia_orden: 1, dias_semana: ['L', 'J'], archivada: false },
    { id: 'r2', cliente_id: 'c1', fase_id: 'f1', nombre: 'Lower Body', dia_orden: 2, dias_semana: ['M', 'V'], archivada: false },
    { id: 'rc', cliente_id: 'c1', fase_id: 'f1', nombre: 'En casa · peso corporal', dia_orden: 3, dias_semana: [], archivada: false, descripcion: 'Sin equipo' },
  ].map(r => (conColumna ? { ...r, respaldo: r.id === 'rc' } : r));
  return crearSupabaseFalso({
    columnas: conColumna ? {} : { rutinas: SIN_COL },
    porDefecto: { sesiones: { estado: 'en_curso' }, series_log: { completada: true } },
    tablas: {
      clientes: [{ id: 'c1', user_id: 'coach-1', nombre: 'Santiago F', estado: 'activo' }],
      fases: [{ id: 'f1', cliente_id: 'c1', nombre: 'Ciclo 2', estado: 'activa', visible_cliente: true, orden: 2, fecha_inicio: '2026-09-21', semanas: 4, dias_semana: ['L', 'M', 'J', 'V', 'S'] }],
      rutinas,
      rutina_ejercicios: [
        { id: 'x1', rutina_id: 'r1', ejercicio_id: 'e1', orden: 1, series: 3, reps: '8' },
        { id: 'x2', rutina_id: 'r2', ejercicio_id: 'e1', orden: 1, series: 3, reps: '8' },
        { id: 'x3', rutina_id: 'rc', ejercicio_id: 'e2', orden: 1, series: 3, reps: '15' },
      ],
      ejercicios: [{ id: 'e1', nombre: 'Sentadilla' }, { id: 'e2', nombre: 'Flexiones' }],
      sesiones, series_log: [], actividades: [], eventos: [], evento_registros: [], mediciones_corporales: [], actividades_catalogo: [],
      rutina_extras: [], rutina_movimientos: [], rutina_dias_quitados: [],
    },
  });
}
const pedir = async (db, cuerpo) => { globalThis.fetch = db.fetch; return llamar(handler, { name: 'Santiago F', ...cuerpo }); };

// ── Antes de usarla ──
{
  const db = base();
  const r = await pedir(db, { accion: 'plan' });
  const dia = (d) => r.dias.find(x => x.dia === d);
  ok('semana: la de respaldo no ocupa ningún día (el sábado libre sigue libre)', dia('S').descanso && !r.dias.some(x => x.rutina?.id === 'rc'), JSON.stringify(r.dias.map(x => x.rutina?.nombre)));
  ok('semana: no sale en «También en tu ciclo» (sueltas)', !(r.sueltas || []).some(x => x.id === 'rc'), JSON.stringify(r.sueltas));
  ok('semana: viene aparte, en `respaldo`, con sus ejercicios', r.respaldo?.length === 1 && r.respaldo[0].nombre === 'En casa · peso corporal' && r.respaldo[0].ejercicios === 1, JSON.stringify(r.respaldo));
  const m = await pedir(db, { accion: 'mes', ym: '2026-09' });
  ok('mes: viene en `respaldo` y no en las que se añaden a un día libre', m.respaldo?.length === 1 && !m.rutinas.some(x => x.id === 'rc'), JSON.stringify({ r: m.respaldo, c: m.rutinas }));
  const t = await pedir(db, { accion: 'rutinas' });
  ok('todas tus rutinas: marcada como de respaldo', t.rutinas.find(x => x.id === 'rc')?.respaldo === true);
  const ag = await pedir(db, { accion: 'agregar', fecha: '2026-10-03', rutina_id: 'rc' });
  ok('añadir a un día libre: la de respaldo no (se hace cuando toca)', !ag.ok, JSON.stringify(ag));
}

// ── Hoy (martes, Lower Body) hizo la de respaldo ──
{
  const db = base({ sesiones: [
    { id: 's1', cliente_id: 'c1', rutina_id: 'r1', fase_id: 'f1', fecha: '2026-09-28', estado: 'completada' },
    { id: 's2', cliente_id: 'c1', rutina_id: 'rc', fase_id: 'f1', fecha: '2026-09-29', estado: 'completada' },
  ] });
  const r = await pedir(db, { accion: 'plan' });
  const dia = (d) => r.dias.find(x => x.dia === d);
  ok('semana: el martes cuenta como hecho, en lugar de Lower Body', dia('M').rutina?.nombre === 'Lower Body' && dia('M').hecha && dia('M').reemplazo?.nombre === 'En casa · peso corporal', JSON.stringify(dia('M')));
  ok('semana: el viernes (otro Lower) sigue pendiente', !dia('V').hecha && !dia('V').reemplazo);
  const m = await pedir(db, { accion: 'mes', ym: '2026-09' });
  const md = m.dias.find(x => x.fecha === '2026-09-29');
  ok('mes: el 29 dice que hizo la de respaldo en su lugar', md.rutina?.nombre === 'Lower Body' && md.hecho?.nombre === 'En casa · peso corporal' && md.hecho.reemplazo && md.hecho.respaldo, JSON.stringify(md));
  const mv = await pedir(db, { accion: 'mover', desde: '2026-09-29', hasta: '2026-10-03', rutina_id: 'r2' });
  ok('Lower Body no se pierde: se puede pasar al sábado', mv.ok, JSON.stringify(mv));
}

// ── Sin la columna (SQL sin correr): como antes ──
{
  const db = base({ conColumna: false });
  const r = await pedir(db, { accion: 'plan' });
  ok('sin la columna: la semana carga y no trae respaldo', r.ok && Array.isArray(r.respaldo) && r.respaldo.length === 0, JSON.stringify(r).slice(0, 200));
}

console.log(`\n${n - mal}/${n} bien`);
process.exit(mal ? 1 : 0);
