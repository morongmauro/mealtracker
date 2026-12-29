// Prueba api/training.js de punta a punta contra un Supabase en memoria.
//
//   node pruebas/entreno-api.mjs                 → prueba el archivo actual
//   node pruebas/entreno-api.mjs <otro.js>       → prueba otra versión (p. ej.
//                                                  la anterior, para ver qué
//                                                  casos fallaban antes)
//
// Cada caso es un fallo que un cliente habría visto de verdad.

import { crearSupabaseFalso, llamar } from './_supabase-falso.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

process.env.CRM_SUPABASE_URL = 'https://crm.test';
process.env.CRM_SUPABASE_SERVICE_KEY = 'k';

// El reloj, fijo en un MARTES al mediodía de Bogotá: mover y añadir rutinas
// solo vale en la semana en curso, y así los casos no dependen del día en
// que se corran (lunes ya pasó; de miércoles a domingo, por venir).
const FIJO = Date.parse('2026-09-29T17:00:00Z');
const DateReal = Date;
globalThis.Date = class extends DateReal {
  constructor(...a) { super(...(a.length ? a : [FIJO])); }
  static now() { return FIJO; }
};

const archivo = path.resolve(process.argv[2] || new URL('../api/training.js', import.meta.url).pathname);
const { default: handler } = await import(pathToFileURL(archivo).href);

const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
const mas = (ymd, n) => { const t = new Date(Date.parse(ymd + 'T00:00:00Z')); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const lunes = (() => { const t = new Date(Date.parse(hoy + 'T00:00:00Z')); return mas(hoy, -((t.getUTCDay() + 6) % 7)); })();

function base({ conDescansoEntre = true } = {}) {
  return crearSupabaseFalso({
    columnas: {
      rutina_bloques: ['id', 'rutina_id', 'nombre', 'tipo', 'vueltas', 'descanso_seg', 'orden', 'notas',
        ...(conDescansoEntre ? ['descanso_entre_seg'] : [])],
    },
    porDefecto: { sesiones: { estado: 'en_curso' }, series_log: { completada: true } },
    tablas: {
      clientes: [{ id: 'c1', user_id: 'coach-1', nombre: 'Mauro Morón', estado: 'activo' }, { id: 'c2', nombre: 'Otra Persona', estado: 'activo' }],
      fases: [{ id: 'f1', cliente_id: 'c1', nombre: 'Fase 1', objetivo: 'Bloque importado de Trainerize — la rutina que ya venía haciendo.', estado: 'activa', visible_cliente: true, orden: 1,
        fecha_inicio: mas(lunes, -14), semanas: 8, dias_semana: ['L', 'M', 'J', 'V'] }],
      rutinas: [
        { id: 'r1', cliente_id: 'c1', fase_id: 'f1', nombre: 'Push', dia_orden: 1, dias_semana: ['L', 'J'], archivada: false, visible_cliente: null },
        { id: 'r2', cliente_id: 'c1', fase_id: 'f1', nombre: 'Lower', dia_orden: 2, dias_semana: ['M', 'V'], archivada: false, visible_cliente: null },
        { id: 'r9', cliente_id: 'c2', fase_id: null, nombre: 'De otro', archivada: false, visible_cliente: true },
      ],
      rutina_bloques: [
        { id: 'b1', rutina_id: 'r2', nombre: 'Final', tipo: 'circuito', vueltas: 3, descanso_seg: 90, descanso_entre_seg: 20, orden: 1 },
      ],
      rutina_ejercicios: [
        { id: 're1', rutina_id: 'r1', ejercicio_id: 'e1', orden: 1, series: 3, reps: '8', descanso_seg: 120 },
        { id: 're2', rutina_id: 'r1', ejercicio_id: 'e2', orden: 2, series: 3, reps: '10' },
        // El MISMO press otra vez, de remate.
        { id: 're3', rutina_id: 'r1', ejercicio_id: 'e1', orden: 3, series: 2, reps: '15' },
        { id: 're4', rutina_id: 'r2', ejercicio_id: 'e2', bloque_id: 'b1', orden: 1, series: 1, reps: '12' },
      ],
      ejercicios: [{ id: 'e1', nombre: 'Press banca' }, { id: 'e2', nombre: 'Remo' }],
      sesiones: [
        { id: 's0', cliente_id: 'c1', rutina_id: 'r1', fase_id: 'f1', fecha: mas(lunes, -7), estado: 'completada' },
      ],
      series_log: [
        { id: 'l0', sesion_id: 's0', rutina_ejercicio_id: 're1', ejercicio_id: 'e1', serie_num: 1, reps: 8, peso: 60, unidad: 'kg', completada: true, created_at: '2020-01-01T10:00:00Z' },
      ],
    },
  });
}

let fallos = 0, casos = 0;
async function caso(nombre, fn) {
  casos++;
  try { await fn(); console.log('  ok   ' + nombre); }
  catch (e) { fallos++; console.log('  MAL  ' + nombre + '\n         ' + e.message); }
}
const igual = (a, b, qué) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${qué}: esperaba ${JSON.stringify(b)}, salió ${JSON.stringify(a)}`); };
const yo = 'Mauro Morón';

console.log(`api/training.js · ${path.relative(process.cwd(), archivo)} · hoy ${hoy}`);

await caso('mirar una rutina no crea una sesión «a medias»', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  await llamar(handler, { accion: 'rutina', name: yo, id: 'r2' });
  await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r2', crear: false });
  igual(sb.db.sesiones.filter(s => s.rutina_id === 'r2').length, 0, 'sesiones de r2');
});

await caso('el mismo ejercicio dos veces en la rutina no se pisa', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const a = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r1' });
  const sid = a.sesion.id;
  await llamar(handler, { accion: 'serie', name: yo, sesion_id: sid, rutina_ejercicio_id: 're1', ejercicio_id: 'e1', serie_num: 1, reps: 8, peso: 62.5 });
  await llamar(handler, { accion: 'serie', name: yo, sesion_id: sid, rutina_ejercicio_id: 're3', ejercicio_id: 'e1', serie_num: 1, reps: 15, peso: 40 });
  const mias = sb.db.series_log.filter(l => l.sesion_id === sid);
  igual(mias.length, 2, 'filas guardadas');
  igual(mias.map(l => l.peso).sort(), [40, 62.5], 'pesos');
});

await caso('corregir una serie la actualiza, no la duplica', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const a = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r1' });
  const b = { accion: 'serie', name: yo, sesion_id: a.sesion.id, rutina_ejercicio_id: 're1', ejercicio_id: 'e1', serie_num: 2 };
  await llamar(handler, { ...b, reps: 8, peso: 60 });
  await llamar(handler, { ...b, reps: 7, peso: 60 });
  igual(sb.db.series_log.filter(l => l.sesion_id === a.sesion.id).map(l => l.reps), [7], 'reps');
});

await caso('una serie desmarcada no vuelve marcada al retomar', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const a = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r1' });
  const b = { accion: 'serie', name: yo, sesion_id: a.sesion.id, rutina_ejercicio_id: 're1', ejercicio_id: 'e1', serie_num: 1 };
  await llamar(handler, { ...b, reps: 8, peso: 60 });
  await llamar(handler, { ...b, reps: null, peso: null, completada: false });
  const otra = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r1' });
  igual(otra.series.filter(x => x.completada !== false).length, otra.series.length, 'devuelve solo marcadas');
  igual(otra.series.length, 0, 'series devueltas');
});

await caso('al retomar, «la última vez» es la semana pasada, no lo de hace diez minutos', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const a = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r1' });
  await llamar(handler, { accion: 'serie', name: yo, sesion_id: a.sesion.id, rutina_ejercicio_id: 're1', ejercicio_id: 'e1', serie_num: 1, reps: 5, peso: 70 });
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r1' });
  const press = r.rutina.ejercicios.find(x => x.id === 're1');
  igual(press.ultima_vez.fecha, mas(lunes, -7), 'fecha de «la última vez»');
  igual(press.ultima_vez.mejor_peso, 60, 'peso sugerido');
});

await caso('el circuito trae sus dos descansos', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r2' });
  igual([r.rutina.bloques[0].descanso_seg, r.rutina.bloques[0].descanso_entre_seg], [90, 20], 'descansos');
});

await caso('sin la columna nueva en la base, la rutina abre igual', async () => {
  const sb = base({ conDescansoEntre: false }); globalThis.fetch = sb.fetch;
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r2' });
  igual(r.ok, true, 'ok');
  igual(r.rutina.bloques.length, 1, 'bloques');
});

await caso('series marcadas sin señal ayer suben con la fecha de ayer; más atrás no', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const ayer = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r2', fecha: mas(hoy, -1) });
  igual(ayer.sesion.fecha, mas(hoy, -1), 'ayer');
  const vieja = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r1', fecha: mas(hoy, -3) });
  igual(vieja.sesion.fecha, hoy, 'hace tres días → hoy');
  const futura = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r2', fecha: mas(hoy, 2) });
  igual(futura.sesion.fecha, hoy, 'futuro → hoy');
});

await caso('«No pude entrenar hoy» deja la sesión como saltada', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const a = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r2' });
  const c = await llamar(handler, { accion: 'cerrar', name: yo, sesion_id: a.sesion.id, estado: 'saltada', notas: 'viaje' });
  igual([c.ok, c.sesion.estado], [true, 'saltada'], 'estado');
});

await caso('no se abre la rutina de otro cliente mandando su id', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r9' });
  igual(r.ok, false, 'ok');
});

await caso('la semana: el Push del lunes hecho el martes cuenta, y el martes no se roba', async () => {
  if (hoy === lunes) return; // el martes aún no ha pasado: el caso no se puede montar hoy
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.sesiones.push({ id: 'sx', cliente_id: 'c1', rutina_id: 'r1', fase_id: 'f1', fecha: mas(lunes, 1), estado: 'completada' });
  const p = await llamar(handler, { accion: 'plan', name: yo });
  const L = p.dias.find(d => d.dia === 'L'), M = p.dias.find(d => d.dia === 'M');
  igual([L.hecha, L.hecha_el], [true, mas(lunes, 1)], 'lunes');
  igual(M.hecha, false, 'martes (tocaba Lower)');
});

await caso('las rutinas de la semana: planeadas del ciclo y hechas; un bloque o el cardio no suman', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const a = await llamar(handler, { accion: 'plan', name: yo });
  const letras = a.fase.dias_semana.length;
  igual(a.rutinas_semana.planeadas, a.dias.filter(d => a.fase.dias_semana.includes(d.dia) && !d.ausencia).length, 'planeadas');
  if (a.rutinas_semana.planeadas > letras) throw new Error('más planeadas que días del ciclo');
  const antes = a.rutinas_semana.hechas;
  sb.db.actividades = [...(sb.db.actividades || []), { id: 'ax', cliente_id: sb.db.sesiones[0]?.cliente_id || 'c1', fecha: a.hoy, tipo: 'tenis', duracion_min: 60 }];
  const b = await llamar(handler, { accion: 'plan', name: yo });
  igual(b.rutinas_semana, { planeadas: a.rutinas_semana.planeadas, hechas: antes }, 'el tenis no cambia la cuenta');
});

await caso('la nota de la importación no le llega al cliente', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const p = await llamar(handler, { accion: 'plan', name: yo });
  igual(p.fase.objetivo, null, 'objetivo en el plan');
  const r = await llamar(handler, { accion: 'rutinas', name: yo });
  igual(JSON.stringify(r).includes('rainerize') || JSON.stringify(r).includes('mportad'), false, 'nada en las rutinas');
  sb.db.fases[0].objetivo = 'Ganar fuerza en los básicos';
  igual((await llamar(handler, { accion: 'plan', name: yo })).fase.objetivo, 'Ganar fuerza en los básicos', 'un objetivo de verdad sí sale');
});

await caso('el mes: entrenar otra rutina ese día se ve', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  // Push hecho en un día de Lower (martes de la semana pasada).
  const dia = mas(lunes, -6);
  sb.db.sesiones.push({ id: 'sy', cliente_id: 'c1', rutina_id: 'r1', fase_id: 'f1', fecha: dia, estado: 'completada' });
  const m = await llamar(handler, { accion: 'mes', name: yo, ym: dia.slice(0, 7) });
  const d = m.dias.find(x => x.fecha === dia);
  igual([d.rutina && d.rutina.nombre, d.hecho && d.hecho.nombre], ['Lower', 'Push'], 'lo que tocaba y lo que hizo');
});

await caso('récords en kg y lb: 120 lb no le gana a 60 kg; 140 lb sí', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const a = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r1' });
  const b = { accion: 'serie', name: yo, sesion_id: a.sesion.id, rutina_ejercicio_id: 're1', ejercicio_id: 'e1', reps: 8, unidad: 'lb' };
  await llamar(handler, { ...b, serie_num: 1, peso: 120 });
  let c = await llamar(handler, { accion: 'cerrar', name: yo, sesion_id: a.sesion.id });
  igual(c.records.length, 0, '120 lb (54 kg) < 60 kg');
  await llamar(handler, { ...b, serie_num: 2, peso: 140 });
  c = await llamar(handler, { accion: 'cerrar', name: yo, sesion_id: a.sesion.id });
  igual([c.records.length, c.records[0] && c.records[0].unidad, c.records[0] && c.records[0].antes.unidad], [1, 'lb', 'kg'], '140 lb (63.5 kg) > 60 kg');
  igual(!!sb.db.sesiones.find(x => x.id === a.sesion.id).records, true, 'los récords quedan guardados en la sesión');
});

await caso('la última vez en libras: la app lo sabe', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.series_log.push({ id: 'l1', sesion_id: 's0', rutina_ejercicio_id: 're2', ejercicio_id: 'e2', serie_num: 1, reps: 10, peso: 50, unidad: 'lb', completada: true });
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r1' });
  const remo = r.rutina.ejercicios.find(x => x.id === 're2');
  igual([remo.ultima_vez.mejor_peso, remo.ultima_vez.unidad], [50, 'lb'], 'peso y unidad');
});

await caso('mi medida: se guarda con coma, marcada como del cliente, y con su coach', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const r = await llamar(handler, { accion: 'medida', name: yo, peso: '72,5', grasa_pct: '18' });
  igual(r.ok, true, 'ok');
  const m = sb.db.mediciones_corporales[0];
  igual([m.peso, m.grasa_pct, m.origen, m.user_id, m.cliente_id], [72.5, 18, 'cliente', 'coach-1', 'c1'], 'fila');
  const l = await llamar(handler, { accion: 'medidas', name: yo });
  igual(l.medidas.length, 1, 'la ve en su lista');
});

await caso('mi medida: rechaza lo absurdo y el futuro', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  igual((await llamar(handler, { accion: 'medida', name: yo, peso: 7 })).motivo, 'peso_fuera_de_rango', '7 kg');
  igual((await llamar(handler, { accion: 'medida', name: yo, grasa_pct: 90 })).motivo, 'grasa_fuera_de_rango', '90%');
  igual((await llamar(handler, { accion: 'medida', name: yo, peso: 70, fecha: mas(hoy, 3) })).motivo, 'fecha_futura', 'futuro');
  igual((await llamar(handler, { accion: 'medida', name: yo })).motivo, 'vacia', 'vacía');
  igual((sb.db.mediciones_corporales || []).length, 0, 'nada guardado');
});

await caso('mi medida: un día de margen por la hora del teléfono', async () => {
  globalThis.fetch = base().fetch;
  igual((await llamar(handler, { accion: 'medida', name: yo, peso: 70, fecha: mas(hoy, 1) })).ok, true, 'mañana según su teléfono');
  igual((await llamar(handler, { accion: 'medida', name: yo, peso: 70, fecha: mas(hoy, 2) })).motivo, 'fecha_futura', 'pasado mañana');
});

await caso('nota al coach sobre un ejercicio: queda pegada al ejercicio', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const r = await llamar(handler, { accion: 'nota', name: yo, texto: 'Me molesta el hombro', rutina_id: 'r1', rutina_ejercicio_id: 're1' });
  igual(r.ok, true, 'ok');
  const n = sb.db.notas_entreno[0];
  igual([n.texto, n.rutina_id, n.ejercicio_id, n.user_id, n.fecha], ['Me molesta el hombro', 'r1', 'e1', 'coach-1', hoy], 'fila');
});

// El WhatsApp al coach: se captura la llamada a CallMeBot sin salir a la red.
function conWhatsapp(sb) {
  const enviados = [];
  process.env.CALLMEBOT_APIKEY = 'llave';
  globalThis.fetch = async (url, o) => {
    if (String(url).startsWith('https://api.callmebot.com/')) {
      enviados.push(new URL(url).searchParams.get('text'));
      return new Response('ok', { status: 200 });
    }
    return sb.fetch(url, o);
  };
  return enviados;
}

await caso('nota sobre un ejercicio: te llega al WhatsApp con el ejercicio y la nota', async () => {
  const sb = base(); const w = conWhatsapp(sb);
  sb.db.ejercicios[0].alias = 'Bench Press';
  await llamar(handler, { accion: 'nota', name: yo, texto: 'Me molesta el hombro', rutina_id: 'r1', rutina_ejercicio_id: 're1' });
  delete process.env.CALLMEBOT_APIKEY;
  igual(w, ['📝 Nota de Mauro Morón\nEjercicio: Bench Press (Press banca)\nRutina: Push\n«Me molesta el hombro»'], 'whatsapp');
});

await caso('nota general (sin ejercicio) y nota al cerrar: también llegan al WhatsApp', async () => {
  const sb = base(); const w = conWhatsapp(sb);
  await llamar(handler, { accion: 'nota', name: yo, texto: 'Esta semana viajo', rutina_id: 'r1' });
  await llamar(handler, { accion: 'nota', name: yo, texto: 'Todo bien' });
  const a = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r1' });
  await llamar(handler, { accion: 'serie', name: yo, sesion_id: a.sesion.id, rutina_ejercicio_id: 're1', ejercicio_id: 'e1', serie_num: 1, reps: 8, peso: 60 });
  await llamar(handler, { accion: 'cerrar', name: yo, sesion_id: a.sesion.id, estado: 'completada', rpe: 7, notas: 'Me costó el final' });
  delete process.env.CALLMEBOT_APIKEY;
  igual(w, [
    '📝 Nota de Mauro Morón\nSobre la rutina: Push\n«Esta semana viajo»',
    '📝 Nota de Mauro Morón\nNota general\n«Todo bien»',
    '📝 Nota de Mauro Morón\nAl cerrar la rutina: Push (terminó)\n«Me costó el final»',
  ], 'whatsapp');
});

await caso('sin llave de CallMeBot no se intenta el WhatsApp y la nota se guarda igual', async () => {
  const sb = base(); const w = conWhatsapp(sb); delete process.env.CALLMEBOT_APIKEY;
  const r = await llamar(handler, { accion: 'nota', name: yo, texto: 'hola', rutina_id: 'r1' });
  igual([r.ok, w.length, sb.db.notas_entreno.length], [true, 0, 1], 'nota sin whatsapp');
});

await caso('nota al coach: no se cuelga de la rutina de otro cliente', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const r = await llamar(handler, { accion: 'nota', name: yo, texto: 'hola', rutina_id: 'r9' });
  igual([r.ok, r.motivo], [false, 'no_es_suya'], 'rechazo');
});

await caso('el mes marca el inicio del ciclo y la fecha de corte de pago', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.clientes[0].dia_pago = 31;
  const ini = sb.db.fases[0].fecha_inicio;
  const r = await llamar(handler, { accion: 'mes', name: yo, ym: ini.slice(0, 7) });
  const diaIni = r.dias.find(d => d.fecha === ini);
  igual(diaIni.inicio_ciclo, true, 'inicio del ciclo');
  igual(r.dias.filter(d => d.inicio_ciclo).length, 1, 'un solo inicio');
  const ultimo = r.dias[r.dias.length - 1];
  igual([ultimo.corte_pago, r.dias.filter(d => d.corte_pago).length], [true, 1], 'corte el 31 → último día del mes');
  sb.db.clientes[0].estado = 'pausado';
  const r2 = await llamar(handler, { accion: 'mes', name: yo, ym: ini.slice(0, 7) });
  igual(r2.dias.some(d => d.corte_pago), false, 'sin corte si no está activo');
});

await caso('las fotos de progreso están encendidas (lote 26)', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const r = await llamar(handler, { accion: 'fotos', name: yo });
  igual([r.ok, Array.isArray(r.fotos)], [true, true], 'ver: responde la lista (vacía)');
  igual((await llamar(handler, { accion: 'foto_borrar', name: yo, id: 'x' })).motivo !== 'desactivado', true, 'borrar: ya no dice desactivado');
  igual((await llamar(handler, { accion: 'foto_guardar', name: yo, ruta: 'otro/foto.jpg', pose: 'frente' })).motivo, 'ruta_ajena', 'guardar una ruta de otro: no');
  // Con «fotos» en el calendario de hoy: subir la foto lo deja hecho solo.
  sb.db.eventos = sb.db.eventos || [];
  sb.db.eventos.push({ id: 'evfoto', cliente_id: 'c1', fase_id: null, tipo: 'fotos', titulo: 'Fotos de progreso', fecha: hoy, visible_cliente: true });
  const g = await llamar(handler, { accion: 'foto_guardar', name: yo, ruta: 'c1/hoy.jpg', pose: 'frente', fecha: hoy });
  igual(g.ok, true, 'guardar una foto propia');
  const mes = await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) });
  const dia = (mes.dias || []).find(d => d.fecha === hoy);
  igual(!!(dia && (dia.eventos || []).some(e => e.id === 'evfoto' && e.hecho)), true, 'el registro «fotos» de hoy queda hecho');
});

// Semana en curso (hoy martes): L Push (ya pasó) · M Lower (hoy) · X libre ·
// J Push · V Lower · S y D libres.
const mesDe = async (fechas) => {
  const dias = {};
  for (const ym of new Set(fechas.map(f => f.slice(0, 7)))) {
    (await llamar(handler, { accion: 'mes', name: yo, ym })).dias.forEach(d => { dias[d.fecha] = d; });
  }
  return dias;
};

await caso('mover de día: el Push del jueves pasa al miércoles, y solo esa semana', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const J = mas(lunes, 3), X = mas(lunes, 2);
  const r = await llamar(handler, { accion: 'mover', name: yo, desde: J, hasta: X, rutina_id: 'r1' });
  igual([r.ok, r.intercambio], [true, null], 'movida');
  igual(sb.db.rutina_movimientos[0].user_id, 'coach-1', 'con el coach del cliente');
  const dias = await mesDe([J, X, mas(lunes, 10)]);
  igual([dias[J].rutina, dias[X].rutina && dias[X].rutina.nombre, dias[X].movida], [null, 'Push', true], 'esa semana');
  igual(dias[mas(lunes, 10)].rutina && dias[mas(lunes, 10)].rutina.nombre, 'Push', 'la semana siguiente vuelve al jueves');
  igual(sb.db.rutinas.find(x => x.id === 'r1').dias_semana, ['L', 'J'], 'el plan del coach no se toca');
});

await caso('mover de día: si el destino tiene rutina, se intercambian', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const V = mas(lunes, 4), J = mas(lunes, 3);
  const r = await llamar(handler, { accion: 'mover', name: yo, desde: V, hasta: J });
  igual([r.ok, r.intercambio && r.intercambio.nombre], [true, 'Push'], 'intercambio');
  const dias = await mesDe([V, J]);
  igual([dias[V].rutina.nombre, dias[J].rutina.nombre], ['Push', 'Lower'], 'viernes y jueves');
});

await caso('mover de día: la semana de Hoy lo refleja', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const libre = mas(lunes, 1), destino = mas(lunes, 6);
  igual((await llamar(handler, { accion: 'mover', name: yo, desde: libre, hasta: destino })).ok, true, 'movida');
  const p = await llamar(handler, { accion: 'plan', name: yo });
  const a = p.dias.find(d => d.fecha === libre), b = p.dias.find(d => d.fecha === destino);
  igual([a.rutina, !!b.rutina, b.movida], [null, true, true], 'semana');
});

await caso('mover de día: un día que ya pasó de ESTA semana sí se mueve (para compensar)', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  if (hoy === lunes) return; // el lunes aún no ha pasado: el caso no se puede montar hoy
  const X = mas(lunes, 2);
  const r = await llamar(handler, { accion: 'mover', name: yo, desde: lunes, hasta: X });
  igual([r.ok, r.movida && r.movida.nombre], [true, 'Push'], 'el Push perdido del lunes pasa al miércoles');
  const dias = await mesDe([lunes, X]);
  igual([dias[lunes].rutina, dias[X].rutina && dias[X].rutina.nombre], [null, 'Push'], 'lunes libre, miércoles con Push');
});

await caso('mover de día: también en las semanas que vienen, dentro del ciclo', async () => {
  let sb = base(); globalThis.fetch = sb.fetch;
  const r1 = await llamar(handler, { accion: 'mover', name: yo, desde: mas(lunes, 7), hasta: mas(lunes, 9) });
  igual([r1.ok, r1.movida && r1.movida.nombre], [true, 'Push'], 'el lunes que viene pasa al miércoles que viene');
  sb = base(); globalThis.fetch = sb.fetch;
  igual((await llamar(handler, { accion: 'mover', name: yo, desde: mas(lunes, 3), hasta: mas(lunes, 8) })).ok, true, 'de esta semana a la otra');
  sb = base(); globalThis.fetch = sb.fetch;
  igual((await llamar(handler, { accion: 'mover', name: yo, desde: mas(lunes, 35), hasta: mas(lunes, 44) })).motivo, 'fuera_de_fase', 'no más allá del ciclo');
});

await caso('mover de día: ni las semanas que ya pasaron, ni lo que no está ese día', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  igual((await llamar(handler, { accion: 'mover', name: yo, desde: mas(lunes, -7), hasta: mas(lunes, 2) })).motivo, 'semana_pasada', 'de la semana pasada');
  igual((await llamar(handler, { accion: 'mover', name: yo, desde: mas(lunes, 3), hasta: mas(lunes, -8) })).motivo, 'semana_pasada', 'a hace más de 7 días');
  igual((await llamar(handler, { accion: 'mover', name: yo, desde: mas(lunes, 2), hasta: mas(lunes, 5) })).motivo, 'no_esta_ese_dia', 'miércoles vacío');
  igual((await llamar(handler, { accion: 'mover', name: yo, desde: mas(lunes, 3), hasta: mas(lunes, 2), rutina_id: 'r2' })).motivo, 'no_esta_ese_dia', 'otra rutina');
  igual((sb.db.rutina_movimientos || []).length, 0, 'no se guardó nada');
});

await caso('añadir rutina: a un día libre de esta semana, sin tocar el plan', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const S = mas(lunes, 5);
  const r = await llamar(handler, { accion: 'agregar_rutina', name: yo, fecha: S, rutina_id: 'r1' });
  igual([r.ok, r.agregada && r.agregada.nombre], [true, 'Push'], 'añadida');
  const m = await llamar(handler, { accion: 'mes', name: yo, ym: S.slice(0, 7) });
  const d = m.dias.find(x => x.fecha === S);
  igual([d.rutina && d.rutina.nombre, d.extra, d.movida], ['Push', true, false], 'el sábado tiene Push añadido');
  igual(m.rutinas.map(x => x.id).sort(), ['r1', 'r2'], 'el mes trae las rutinas del ciclo para elegir');
  igual(m.semana.desde, lunes, 'y la semana en la que se puede cambiar');
  const p = await llamar(handler, { accion: 'plan', name: yo });
  igual(!!p.dias.find(x => x.fecha === S).rutina, true, 'Hoy también lo ve');
  igual(sb.db.rutinas.find(x => x.id === 'r1').dias_semana, ['L', 'J'], 'el plan del coach no se toca');
  igual((await llamar(handler, { accion: 'mover', name: yo, desde: S, hasta: mas(lunes, 6) })).motivo, 'es_extra', 'lo añadido no se arrastra');
  igual((await llamar(handler, { accion: 'quitar_rutina', name: yo, fecha: S })).ok, true, 'se quita');
  const m2 = await llamar(handler, { accion: 'mes', name: yo, ym: S.slice(0, 7) });
  igual(m2.dias.find(x => x.fecha === S).rutina, null, 'y el sábado vuelve a estar libre');
});

await caso('añadir rutina: ni en un día con rutina, ni en semanas que ya pasaron, ni fuera del ciclo, ni una rutina ajena', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  igual((await llamar(handler, { accion: 'agregar_rutina', name: yo, fecha: mas(lunes, 3), rutina_id: 'r2' })).motivo, 'ocupado', 'jueves tiene Push');
  igual((await llamar(handler, { accion: 'agregar_rutina', name: yo, fecha: mas(lunes, 5), rutina_id: 'r9' })).motivo, 'no_es_suya', 'de otro cliente');
  igual((await llamar(handler, { accion: 'agregar_rutina', name: yo, fecha: mas(lunes, -9), rutina_id: 'r1' })).motivo, 'semana_pasada', 'hace más de 7 días');
  igual((await llamar(handler, { accion: 'agregar_rutina', name: yo, fecha: mas(lunes, 44), rutina_id: 'r1' })).motivo, 'fuera_de_fase', 'después del ciclo');
  igual((sb.db.rutina_extras || []).length, 0, 'no se guardó nada');
});

await caso('lo que el coach cambió UN solo día: la app lo muestra como su plan', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const X = mas(lunes, 2), J = mas(lunes, 3), V = mas(lunes, 4), S = mas(lunes, 5);
  // El coach: pasó el Push de este jueves al miércoles, quitó la fuerza de
  // este viernes y le puso Lower el sábado.
  sb.db.rutina_movimientos = [{ id: 'm1', cliente_id: 'c1', fase_id: 'f1', rutina_id: 'r1', desde: J, hasta: X, origen: 'coach', created_at: '2026-09-28T10:00:00Z' }];
  sb.db.rutina_dias_quitados = [{ id: 'q1', cliente_id: 'c1', fase_id: 'f1', fecha: V, created_at: '2026-09-28T10:01:00Z' }];
  sb.db.rutina_extras = [{ id: 'x1', cliente_id: 'c1', fase_id: 'f1', rutina_id: 'r2', fecha: S, origen: 'coach' }];
  const dias = await mesDe([X, J, V, S, mas(lunes, 11)]);
  igual([dias[J].rutina, dias[X].rutina && dias[X].rutina.nombre, dias[X].movida], [null, 'Push', false], 'el Push al miércoles, sin «la moviste»');
  igual(dias[V].rutina, null, 'este viernes sin fuerza');
  igual(dias[mas(lunes, 11)].rutina && dias[mas(lunes, 11)].rutina.nombre, 'Lower', 'el viernes siguiente sigue con Lower');
  igual([dias[S].rutina && dias[S].rutina.nombre, dias[S].extra, dias[S].fija], ['Lower', false, true], 'el sábado del coach: su plan, fijo');
  igual((await llamar(handler, { accion: 'quitar_rutina', name: yo, fecha: S })).motivo, 'no_hay', 'el cliente no quita lo que puso el coach');
  igual((await llamar(handler, { accion: 'mover', name: yo, desde: S, hasta: mas(lunes, 6) })).motivo, 'es_extra', 'ni lo arrastra');
  igual((await llamar(handler, { accion: 'agregar_rutina', name: yo, fecha: V, rutina_id: 'r1' })).ok, true, 'el viernes quitado queda libre para añadir');
  const p = await llamar(handler, { accion: 'plan', name: yo });
  igual([p.dias.find(d => d.fecha === X).rutina && p.dias.find(d => d.fecha === X).rutina.nombre, p.dias.find(d => d.fecha === S).fija], ['Push', true], 'Hoy dice lo mismo');
  // Después de que el coach quitara el viernes, el cliente mueve otro día
  // ahí: vale lo último que pasó.
  sb.db.rutina_extras = sb.db.rutina_extras.filter(x => x.fecha !== V);
  igual((await llamar(handler, { accion: 'mover', name: yo, desde: lunes, hasta: V })).ok, true, 'mueve el Push del lunes al viernes');
  const d2 = await mesDe([V]);
  igual([d2[V].rutina && d2[V].rutina.nombre, d2[V].movida], ['Push', true], 'y el viernes queda con su Push movido');
});

await caso('sin la migración nueva (sin `origen` en rutina_extras ni rutina_dias_quitados) todo sigue como antes', async () => {
  const sb = crearSupabaseFalso({
    columnas: { rutina_extras: ['id', 'cliente_id', 'fase_id', 'rutina_id', 'fecha', 'created_at'] },
    tablas: { ...base().db, rutina_extras: [{ id: 'x1', cliente_id: 'c1', fase_id: 'f1', rutina_id: 'r1', fecha: mas(lunes, 5) }] },
  });
  delete sb.db.rutina_dias_quitados;
  globalThis.fetch = sb.fetch;
  const d = (await mesDe([mas(lunes, 5)]))[mas(lunes, 5)];
  igual([d.rutina && d.rutina.nombre, d.extra, d.fija], ['Push', true, false], 'la que añadió el cliente sigue siendo suya');
  igual((await llamar(handler, { accion: 'quitar_rutina', name: yo, fecha: mas(lunes, 5) })).ok, true, 'y la puede quitar');
});

await caso('añadir rutina: en la semana que viene sí', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const r = await llamar(handler, { accion: 'agregar_rutina', name: yo, fecha: mas(lunes, 12), rutina_id: 'r1' });
  igual([r.ok, r.agregada && r.agregada.fecha], [true, mas(lunes, 12)], 'el sábado que viene');
});

await caso('semanas que ya pasaron: no se llenan (actividad); un registro atrasado sí, hasta un año', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  igual((await llamar(handler, { accion: 'actividad', name: yo, tipo: 'caminata', fecha: mas(lunes, -9), duracion_min: 30 })).motivo, 'semana_pasada', 'caminata de hace más de 7 días');
  igual((await llamar(handler, { accion: 'actividad', name: yo, tipo: 'caminata', fecha: mas(lunes, -1), duracion_min: 30 })).ok, true, 'la del domingo pasado sí (dentro de 7 días)');
  igual((await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'x', fecha: mas(hoy, -400) })).motivo, 'semana_pasada', 'registro de hace más de un año');
});

await caso('el mes trae los músculos de cada rutina (para avisar si se repiten días seguidos)', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.ejercicios[0].musculos_primarios = ['pectoral_mayor', 'triceps'];
  const m = await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) });
  igual(m.rutinas.find(r => r.id === 'r1').musculos.sort(), ['pectoral_mayor', 'triceps'], 'Push trabaja pecho y tríceps');
});

await caso('peso en el calendario: se marca con su peso, sale hecho en el mes y no se duplica', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.eventos = [
    { id: 'evp', cliente_id: 'c1', fase_id: null, tipo: 'peso', titulo: 'Pesarse', fecha: hoy, visible_cliente: true },
    { id: 'evn', cliente_id: 'c1', fase_id: null, tipo: 'actividad', titulo: 'Natación', fecha: hoy, visible_cliente: true },
    { id: 'evo', cliente_id: 'c2', fase_id: null, tipo: 'fotos', titulo: 'Fotos', fecha: hoy, visible_cliente: true },
  ];
  const r = await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'evp', fecha: hoy, valor: '78,4' });
  igual([r.ok, r.tipo], [true, 'peso'], 'marcado');
  await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'evp', fecha: hoy, valor: '78,2' });
  igual(sb.db.evento_registros.length, 1, 'corregir el peso no duplica');
  igual(Number(sb.db.evento_registros[0].valor), 78.2, 'queda el último peso');
  const m = await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) });
  const ev = m.dias.find(d => d.fecha === hoy).eventos.find(e => e.id === 'evp');
  igual([ev.registra, ev.hecho, Number(ev.valor)], [true, true, 78.2], 'en el mes');
  igual(m.dias.find(d => d.fecha === hoy).eventos.find(e => e.id === 'evn').registra, false, 'la natación no se «registra»');
});

await caso('registrar: ni lo de otro cliente, ni una actividad, ni otro día, ni el futuro', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.eventos = [
    { id: 'evf', cliente_id: 'c1', fase_id: null, tipo: 'fotos', titulo: 'Fotos', fecha: hoy, visible_cliente: true },
    { id: 'evn', cliente_id: 'c1', fase_id: null, tipo: 'actividad', titulo: 'Natación', fecha: hoy, visible_cliente: true },
    { id: 'evo', cliente_id: 'c2', fase_id: null, tipo: 'fotos', titulo: 'Fotos', fecha: hoy, visible_cliente: true },
  ];
  igual((await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'evo', fecha: hoy })).motivo, 'no_es_suyo', 'de otro');
  igual((await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'evn', fecha: hoy })).motivo, 'no_se_registra', 'actividad');
  igual((await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'evf', fecha: mas(hoy, -1) })).motivo, 'no_cae_ese_dia', 'otro día');
  igual((await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'evf', fecha: mas(hoy, 5) })).motivo, 'fecha_futura', 'futuro');
  igual((sb.db.evento_registros || []).length, 0, 'nada guardado');
  igual((await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'evf', fecha: hoy })).ok, true, 'fotos marcadas');
  igual((await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'evf', fecha: hoy, hecho: false })).hecho, false, 'y desmarcadas');
  igual(sb.db.evento_registros[0].estado, 'saltado', 'desmarcar no borra: queda «saltado»');
});

await caso('comunidad: solo lo de su coach, con sus reacciones; reaccionar pone y quita', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.comunidad_posts = [
    { id: 'p1', user_id: 'coach-1', texto: 'Semana nueva', fijado: false, publicado_en: '2026-09-28T10:00:00Z', borrado_en: null },
    { id: 'p2', user_id: 'coach-1', texto: 'Fijado', fijado: true, publicado_en: '2026-09-20T10:00:00Z', borrado_en: null },
    { id: 'p3', user_id: 'coach-1', texto: 'Borrado', fijado: false, publicado_en: '2026-09-27T10:00:00Z', borrado_en: '2026-09-27T11:00:00Z' },
    { id: 'p9', user_id: 'otro-coach', texto: 'De otro coach', fijado: false, publicado_en: '2026-09-29T10:00:00Z', borrado_en: null },
  ];
  sb.db.comunidad_reacciones = [{ post_id: 'p1', cliente_id: 'cX', tipo: 'fuego' }];
  sb.db.comunidad_vistas = [];
  const r = await llamar(handler, { accion: 'comunidad', name: yo });
  igual(r.posts.map(p => p.id), ['p2', 'p1'], 'fijado primero, sin borrados ni de otro coach');
  igual([r.posts[1].reacciones.fuego, r.posts[1].mias], [1, []], 'cuenta las de otros');
  igual((await llamar(handler, { accion: 'reaccionar', name: yo, post_id: 'p9', tipo: 'fuego' })).motivo, 'no_es_de_su_coach', 'de otro coach no');
  igual((await llamar(handler, { accion: 'reaccionar', name: yo, post_id: 'p1', tipo: 'baile' })).motivo, 'tipo', 'tipo raro no');
  await llamar(handler, { accion: 'reaccionar', name: yo, post_id: 'p1', tipo: 'fuerza' });
  await llamar(handler, { accion: 'reaccionar', name: yo, post_id: 'p1', tipo: 'fuerza' });
  igual(sb.db.comunidad_reacciones.filter(x => x.cliente_id === 'c1').length, 1, 'dos toques no duplican');
  const r2 = await llamar(handler, { accion: 'comunidad', name: yo });
  igual([r2.posts[1].reacciones.fuerza, r2.posts[1].mias], [1, ['fuerza']], 'la suya cuenta y se marca');
  await llamar(handler, { accion: 'reaccionar', name: yo, post_id: 'p1', tipo: 'fuerza', quitar: true });
  igual(sb.db.comunidad_reacciones.filter(x => x.cliente_id === 'c1').length, 0, 'y se quita');
  await llamar(handler, { accion: 'comunidad_visto', name: yo, ids: ['p1', 'p2', 'p9'] });
  await llamar(handler, { accion: 'comunidad_visto', name: yo, ids: ['p1'] });
  igual(sb.db.comunidad_vistas.map(v => v.post_id).sort(), ['p1', 'p2'], 'vistas: las suyas, una vez, nunca las de otro coach');
});

await caso('comunidad: comentarios de todos visibles, miembros con nombre corto, borrar solo lo suyo', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.clientes.push({ id: 'c3', user_id: 'coach-1', nombre: 'laura méndez ruiz', estado: 'activo' },
    { id: 'c4', user_id: 'coach-1', nombre: 'Pedro Gil', estado: 'pausa' }, { id: 'c5', user_id: 'otro-coach', nombre: 'Ana Ajena', estado: 'activo' });
  sb.db.comunidad_posts = [
    { id: 'p1', user_id: 'coach-1', texto: 'Semana nueva', fijado: false, publicado_en: '2026-09-28T10:00:00Z', borrado_en: null },
    { id: 'p9', user_id: 'otro-coach', texto: 'De otro coach', fijado: false, publicado_en: '2026-09-29T10:00:00Z', borrado_en: null },
  ];
  sb.db.comunidad_reacciones = []; sb.db.comunidad_vistas = [];
  sb.db.comunidad_comentarios = [
    { id: 'k1', post_id: 'p1', cliente_id: 'c3', texto: '¡Vamos!', creado_en: '2026-09-28T11:00:00Z', borrado_en: null },
    { id: 'k2', post_id: 'p1', cliente_id: null, texto: 'Así es, Laura', creado_en: '2026-09-28T12:00:00Z', borrado_en: null },
    { id: 'k3', post_id: 'p1', cliente_id: 'c3', texto: 'borrado', creado_en: '2026-09-28T13:00:00Z', borrado_en: '2026-09-28T14:00:00Z' },
  ];
  const r = await llamar(handler, { accion: 'comunidad', name: yo });
  igual(r.miembros.map(m => [m.nombre, m.iniciales, m.tu]), [['Mauro M.', 'MM', true], ['Laura M.', 'LM', false]], 'miembros: activos de su coach, tú primero, sin apellido');
  igual(r.posts[0].comentarios.map(c => [c.autor, c.coach, c.mio, c.texto]), [['Laura M.', false, false, '¡Vamos!'], ['Mauro · coach', true, false, 'Así es, Laura']], 'comentarios sin borrados, con autor corto');
  igual(JSON.stringify(r).includes('Méndez'), false, 'nunca el apellido completo');
  igual((await llamar(handler, { accion: 'comentar', name: yo, post_id: 'p9', texto: 'hola' })).motivo, 'no_es_de_su_coach', 'no comenta en otro coach');
  igual((await llamar(handler, { accion: 'comentar', name: yo, post_id: 'p1', texto: '   ' })).motivo, 'vacio', 'vacío no');
  igual((await llamar(handler, { accion: 'comentar', name: yo, post_id: 'p1', texto: 'x'.repeat(601) })).motivo, 'largo', 'largo no');
  const c = await llamar(handler, { accion: 'comentar', name: yo, post_id: 'p1', texto: ' Listo el reto ' });
  igual([c.ok, c.comentario.autor, c.comentario.mio], [true, 'Mauro M.', true], 'comenta');
  const nuevo = sb.db.comunidad_comentarios.find(x => x.texto === 'Listo el reto');
  igual([nuevo.cliente_id, nuevo.post_id], ['c1', 'p1'], 'guardado a su nombre');
  igual((await llamar(handler, { accion: 'borrar_comentario', name: yo, id: 'k1' })).motivo, 'no_es_suyo', 'no borra el de otra persona');
  nuevo.id = 'k4';
  igual((await llamar(handler, { accion: 'borrar_comentario', name: yo, id: 'k4' })).ok, true, 'borra el suyo');
  igual(!!nuevo.borrado_en, true, 'queda marcado borrado');
  igual((await llamar(handler, { accion: 'comunidad', name: yo })).posts[0].comentarios.length, 2, 'y ya no sale');
});

await caso('comunidad: sin la tabla todavía, no se rompe', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const f0 = sb.fetch;
  globalThis.fetch = (u, o) => (String(u).includes('comunidad_posts') ? Promise.resolve({ ok: false, status: 404, text: async () => '' }) : f0(u, o));
  igual((await llamar(handler, { accion: 'comunidad', name: yo })).ok, false, 'ok:false, sin error');
});

await caso('cardio del coach: el de después de entrenar sale en la rutina de hoy; «Ya lo hice» lo deja hecho en el mes', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.actividades_catalogo = [
    { slug: 'cinta', nombre: 'Caminadora', categoria: 'cardio', remate: true, activo: true },
    { slug: 'natacion', nombre: 'Natación', categoria: 'deporte', remate: false, activo: true },
  ];
  sb.db.eventos = [
    { id: 'ec1', cliente_id: 'c1', fase_id: null, tipo: 'actividad', titulo: 'Caminadora con inclinación', detalle: '8-10', duracion_min: 15, fecha: hoy, visible_cliente: true, dias_semana: [] },
    { id: 'ec2', cliente_id: 'c1', fase_id: null, tipo: 'actividad', titulo: 'Natación', fecha: hoy, visible_cliente: true, dias_semana: [] },
    { id: 'ec3', cliente_id: 'c1', fase_id: null, tipo: 'actividad', titulo: 'Caminata larga después de entrenar', fecha: hoy, visible_cliente: true, dias_semana: [] },
  ];
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r1' });
  const ids = (r.cardio || []).map(x => x.id).sort().join(',');
  igual(ids, 'ec1,ec3', 'caminadora (remate del catálogo) y la que dice «después de entrenar»; natación no');
  const c1 = r.cardio.find(x => x.id === 'ec1');
  igual([c1.slug, c1.despues, c1.hecho, c1.duracion_min], ['cinta', true, false, 15], 'sabe qué es, cuánto y que falta');
  const g = await llamar(handler, { accion: 'actividad', name: yo, tipo: 'cinta', fecha: hoy, duracion_min: 15, evento_id: 'ec1' });
  igual(g.ok, true, 'se guarda');
  const r2 = await llamar(handler, { accion: 'rutina', name: yo, id: 'r1' });
  igual(r2.cardio.find(x => x.id === 'ec1').hecho, true, 'en la rutina ya sale hecho');
  const m = await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) });
  const evs = m.dias.find(x => x.fecha === hoy).eventos;
  igual(evs.map(e => `${e.id}:${e.hecho}:${e.despues}`).sort().join(' '), 'ec1:true:true ec2:false:false ec3:false:true', 'en el mes: hecho y si es de después de entrenar');
});

await caso('sin ninguna serie no se puede dar por hecha (solo «no pude entrenar»)', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const a = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r1' });
  const c = await llamar(handler, { accion: 'cerrar', name: yo, sesion_id: a.sesion.id, estado: 'completada', rpe: 7 });
  igual([c.ok, c.motivo], [false, 'sin_series'], 'completada sin series: no');
  igual(sb.db.sesiones.find(x => x.id === a.sesion.id).estado, 'en_curso', 'queda abierta');
  const s2 = await llamar(handler, { accion: 'cerrar', name: yo, sesion_id: a.sesion.id, estado: 'saltada' });
  igual(s2.ok, true, '«no pude entrenar» sí');
});

await caso('intensidad: promedio y acumulado de la semana, el mes y cada día (Dash)', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.sesiones = [
    { id: 'si1', cliente_id: 'c1', rutina_id: 'r1', fecha: lunes, estado: 'completada', rpe: 7 },
    { id: 'si2', cliente_id: 'c1', rutina_id: 'r2', fecha: hoy, estado: 'completada', rpe: 9 },
    { id: 'si3', cliente_id: 'c1', rutina_id: 'r1', fecha: mas(lunes, -7), estado: 'completada', rpe: 6 },
    { id: 'si4', cliente_id: 'c1', rutina_id: 'r1', fecha: mas(lunes, -6), estado: 'completada', rpe: null },
    { id: 'si5', cliente_id: 'c1', rutina_id: 'r1', fecha: mas(lunes, -5), estado: 'saltada', rpe: 3 },
  ];
  const d = await llamar(handler, { accion: 'dash', name: yo });
  igual([d.intensidad.semana.n, d.intensidad.semana.suma, d.intensidad.semana.prom], [2, 16, 8], 'semana: 2 entrenos, 16 acumulado, promedio 8');
  igual(d.semana.intensidad.prom, 8, 'también en la tarjeta de la semana');
  const ant = d.semanas[d.semanas.length - 2];
  igual([ant.rpe_n, ant.rpe_suma, ant.rpe_prom], [1, 6, 6], 'la semana anterior: sin RPE y saltada no cuentan');
  igual(d.intensidad.dias.map(x => `${x.fecha}:${x.suma}`).join(' '), [mas(lunes, -7), lunes, hoy].filter((f, i, a) => a.indexOf(f) === i).map(f => `${f}:${f === hoy && f === lunes ? 16 : f === hoy ? 9 : f === lunes ? 7 : 6}`).join(' '), 'día a día');
});

// ── Cuánto dura una rutina (api/_tiempo.js) ──
// Push (r1): 3×8 con 120 s, 3×10 (90 s por defecto) y 2×15, con sus cambios
// de ejercicio: 1115 s ≈ 18,6 min → «19 min» (el mismo número del CRM). Lower (r2): un circuito de
// 3 vueltas de 12 reps con 90 s entre vueltas: 336 s → «6 min».
await caso('tiempo: sin historial, la suma de series, descansos y cambios', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const p = await llamar(handler, { accion: 'plan', name: yo });
  const de = (id) => p.dias.find(d => d.rutina && d.rutina.id === id).rutina.minutos;
  igual([de('r1'), de('r2')], [19, 6], 'minutos de Push y Lower');
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r1' });
  igual(r.rutina.minutos, 19, 'la rutina abierta dice lo mismo');
});

await caso('tiempo: el sugerido no cambia con lo que tardó (lo real lo marca su reloj)', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const antes = await llamar(handler, { accion: 'plan', name: yo });
  const de = (p, id) => p.dias.find(d => d.rutina && d.rutina.id === id).rutina.minutos;
  // Tres Push de ~30 min: tarda más que el sugerido, y el sugerido sigue igual.
  sb.db.sesiones.push(...[1795, 1800, 1830].map((seg, i) => ({ id: 'sd' + i, cliente_id: 'c1', rutina_id: 'r1', fase_id: 'f1', fecha: mas(lunes, -20 + i), estado: 'completada', duracion_seg: seg })));
  const p = await llamar(handler, { accion: 'plan', name: yo });
  igual([de(p, 'r1'), de(p, 'r2')], [de(antes, 'r1'), de(antes, 'r2')], 'el mismo sugerido de siempre');
});

const ok = (v, qué) => { if (!v) throw new Error(qué); };

await caso('tiempos: cada serie guarda la hora en que la marcó en el teléfono (aunque llegue tarde)', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const a = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r1' });
  const hace = (min) => new Date(Date.now() - min * 60e3).toISOString();
  const b = { accion: 'serie', name: yo, sesion_id: a.sesion.id, rutina_ejercicio_id: 're1', ejercicio_id: 'e1' };
  // Marcadas sin señal hace 40 y 37 minutos; suben ahora.
  await llamar(handler, { ...b, serie_num: 1, reps: 8, peso: 60, marcada_en: hace(40) });
  await llamar(handler, { ...b, serie_num: 2, reps: 8, peso: 60, marcada_en: hace(37) });
  const fila = (n) => sb.db.series_log.find(l => l.sesion_id === a.sesion.id && l.serie_num === n);
  const minutos = (n) => Math.round((Date.now() - new Date(fila(n).marcada_en)) / 60e3);
  igual([minutos(1), minutos(2)], [40, 37], 'minutos atrás de cada serie');
  // Corregir el peso después no le cambia la hora.
  const antes = fila(1).marcada_en;
  await llamar(handler, { ...b, serie_num: 1, reps: 8, peso: 62.5, marcada_en: hace(1) });
  igual([fila(1).peso, fila(1).marcada_en], [62.5, antes], 'corregida: peso nuevo, misma hora');
  // Un reloj adelantado no deja horas del futuro.
  await llamar(handler, { ...b, serie_num: 3, reps: 8, peso: 60, marcada_en: new Date(Date.now() + 3 * 3600e3).toISOString() });
  ok(new Date(fila(3).marcada_en).getTime() <= Date.now() + 1000, 'sin horas del futuro');
  // La duración se cuenta desde la primera serie que marcó, no desde que subió.
  const c = await llamar(handler, { accion: 'cerrar', name: yo, sesion_id: a.sesion.id, rpe: 7 });
  const ses = sb.db.sesiones.find(s => s.id === a.sesion.id);
  ok(c.ok && ses.duracion_seg >= 39 * 60 && ses.duracion_seg <= 41 * 60, `duración ${ses.duracion_seg}s ≈ 40 min`);
});

await caso('tiempos: sin la columna nueva (falta el SQL) la serie se guarda igual', async () => {
  const sb = crearSupabaseFalso({
    estricto: true,
    columnas: { series_log: ['id', 'sesion_id', 'rutina_ejercicio_id', 'ejercicio_id', 'serie_num', 'reps', 'peso', 'unidad', 'rir', 'completada', 'created_at'] },
    tablas: base().db,
  });
  globalThis.fetch = sb.fetch;
  const a = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r1' });
  const r = await llamar(handler, { accion: 'serie', name: yo, sesion_id: a.sesion.id, rutina_ejercicio_id: 're1', ejercicio_id: 'e1', serie_num: 1, reps: 8, peso: 60, marcada_en: new Date().toISOString() });
  igual([r.ok, sb.db.series_log.filter(l => l.sesion_id === a.sesion.id).length], [true, 1], 'guardada');
});

// ── Historial ────────────────────────────────────────────────────────────
await caso('historial: con más de 1.000 series guardadas, cada ejercicio sigue teniendo su «última vez»', async () => {
  const sb = base();
  const db = sb.db;
  // 80 sesiones viejas con 15 series de press cada una (1.200 filas) y el remo
  // solo en la primera: con el corte de 1.000 sin orden, el remo se perdía.
  for (let k = 1; k <= 80; k++) {
    db.sesiones.push({ id: `v${k}`, cliente_id: 'c1', rutina_id: 'r1', fecha: mas(lunes, -14 - k), estado: 'completada' });
    for (let n = 1; n <= 15; n++) db.series_log.push({ id: `z${String(k).padStart(3, '0')}${String(n).padStart(2, '0')}`, sesion_id: `v${k}`, ejercicio_id: 'e1', serie_num: n, reps: 8, peso: 50, unidad: 'kg', completada: true });
  }
  db.series_log.unshift({ id: 'a0', sesion_id: 'v80', ejercicio_id: 'e2', serie_num: 1, reps: 10, peso: 40, unidad: 'kg', completada: true });
  const sb2 = crearSupabaseFalso({ tablas: db, maxFilas: 1000, porDefecto: { sesiones: { estado: 'en_curso' }, series_log: { completada: true } } });
  globalThis.fetch = sb2.fetch;
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r1' });
  const remo = r.rutina.ejercicios.find(x => x.id === 're2');
  const press = r.rutina.ejercicios.find(x => x.id === 're1');
  igual(remo.ultima_vez && remo.ultima_vez.mejor_peso, 40, 'el remo no se pierde');
  igual(press.ultima_vez.veces, 81, 'cuenta todas las veces del press');
});

const fotoTrainerize = (ejercicios) => ({ id: 't1', cliente_id: 'c1', exportado: '2026-10-12', datos: { rutinas: [{ nombre: 'Push', ejercicios }] } });

await caso('historial: lo que no tiene nada en la app sale con lo último de Trainerize', async () => {
  const sb = base();
  sb.db.ejercicios.find(e => e.id === 'e2').alias = 'Seated Cable Row';
  sb.db.trainerize_resumen = [fotoTrainerize([
    { alias: 'Seated Cable Row', fecha: '2026-08-25', anterior: true, hist: [[10, 45], [9, 50], [8, 50]] },
  ])];
  globalThis.fetch = sb.fetch;
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r1' });
  const remo = r.rutina.ejercicios.find(x => x.id === 're2');
  igual([remo.ultima_vez.fecha, remo.ultima_vez.mejor_peso, remo.ultima_vez.unidad, remo.ultima_vez.series.length], ['2026-08-25', 50, 'kg', 3], 'última vez de Trainerize');
  igual([remo.ultima_vez.record.peso, remo.ultima_vez.record.reps], [50, 9], 'su récord');
});

await caso('historial: lo marcado en la app manda sobre lo de Trainerize', async () => {
  const sb = base();
  sb.db.ejercicios.find(e => e.id === 'e1').alias = 'Barbell Bench Press';
  sb.db.trainerize_resumen = [fotoTrainerize([{ alias: 'Barbell Bench Press', fecha: '2026-08-01', hist: [[5, 90]] }])];
  globalThis.fetch = sb.fetch;
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r1' });
  const press = r.rutina.ejercicios.find(x => x.id === 're1');
  igual([press.ultima_vez.fecha, press.ultima_vez.mejor_peso], [mas(lunes, -7), 60], 'la de la app');
});

await caso('historial: los de tiempo y los registros raros (⚠) de Trainerize no se usan', async () => {
  const sb = base();
  sb.db.ejercicios.find(e => e.id === 'e2').alias = 'Bar Hang';
  sb.db.trainerize_resumen = [fotoTrainerize([
    { alias: 'Bar Hang', fecha: '2026-08-25', tiempo: true, hist: [[1200, null]] },
    { alias: 'Bar Hang', fecha: '2026-08-26', ultimo: '1200 ⚠', hist: [[1200, null]] },
  ])];
  globalThis.fetch = sb.fetch;
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r1' });
  igual(r.rutina.ejercicios.find(x => x.id === 're2').ultima_vez, null, 'sin última vez');
});

await caso('historial: sin la tabla de Trainerize la rutina abre igual', async () => {
  const sb = crearSupabaseFalso({ tablas: base().db, columnas: { trainerize_resumen: ['nada'] } });
  globalThis.fetch = sb.fetch;
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r1' });
  igual([r.ok, r.rutina.ejercicios.find(x => x.id === 're2').ultima_vez], [true, null], 'abre');
});

await caso('historial: lo de Trainerize cuenta como marca a batir al cerrar', async () => {
  const sb = base();
  sb.db.ejercicios.find(e => e.id === 'e2').alias = 'Seated Cable Row';
  sb.db.trainerize_resumen = [fotoTrainerize([{ alias: 'Seated Cable Row', fecha: '2026-08-25', hist: [[8, 70]] }])];
  globalThis.fetch = sb.fetch;
  const a = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r1' });
  await llamar(handler, { accion: 'serie', name: yo, sesion_id: a.sesion.id, rutina_ejercicio_id: 're2', ejercicio_id: 'e2', serie_num: 1, reps: 10, peso: 50 });
  const c = await llamar(handler, { accion: 'cerrar', name: yo, sesion_id: a.sesion.id, rpe: 7 });
  igual((c.records || []).filter(x => x.ejercicio_id === 'e2').length, 0, 'no es récord: allá hizo 70 kg');
});


await caso('el ciclo vigente lo decide la fecha: el nuevo no aparece antes de empezar, y al empezar manda aunque el viejo siga «activa»', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  // El coach ya envió el ciclo siguiente (activa + visible, orden mayor), pero arranca el lunes que viene.
  sb.db.fases.push({ id: 'f2', cliente_id: 'c1', nombre: 'Fase 2', estado: 'activa', visible_cliente: true, orden: 2,
    fecha_inicio: mas(lunes, 7), semanas: 4, dias_semana: ['L', 'J'] });
  sb.db.rutinas.push({ id: 'r5', cliente_id: 'c1', fase_id: 'f2', nombre: 'Full', dia_orden: 1, dias_semana: ['L', 'J'], archivada: false, visible_cliente: null });
  igual((await llamar(handler, { accion: 'plan', name: yo })).fase.id, 'f1', 'antes de la fecha sigue el ciclo de hoy');
  igual((await llamar(handler, { accion: 'rutinas', name: yo })).rutinas.map(r => r.nombre), ['Push', 'Lower'], 'y sus rutinas');
  // Llega la fecha: el nuevo manda, sin que nadie toque el estado del viejo.
  sb.db.fases[1].fecha_inicio = mas(hoy, -1);
  igual((await llamar(handler, { accion: 'plan', name: yo })).fase.id, 'f2', 'desde su fecha, el nuevo');
  igual((await llamar(handler, { accion: 'rutinas', name: yo })).rutinas.map(r => r.nombre), ['Full'], 'con sus rutinas');
  // La fecha gana al orden: un ciclo con orden menor pero inicio más reciente es el vigente.
  sb.db.fases[1].orden = 0;
  igual((await llamar(handler, { accion: 'plan', name: yo })).fase.id, 'f2', 'la fecha pesa más que el orden');
});


await caso('el pase: quien ya tiene contraseña lo tiene que traer; sin contraseña, como siempre; el del CRM solo lee', async () => {
  const { crearSesion } = await import(pathToFileURL(path.join(process.cwd(), 'api', 'authorize.js')).href);
  const sb = base(); globalThis.fetch = sb.fetch;
  // Sin contraseña todavía: entra por el nombre, igual que hoy.
  igual((await llamar(handler, { accion: 'plan', name: yo })).ok, true, 'sin contraseña');
  // Con contraseña: sin pase, no; con un pase inventado, no; con el suyo, sí.
  sb.db.clientes[0].app_clave_hash = 'scrypt$sal$abc';
  igual((await llamar(handler, { accion: 'plan', name: yo })).motivo, 'sesion', 'sin pase');
  igual((await llamar(handler, { accion: 'plan', name: yo, sesion: 'v1.x.y.z' })).motivo, 'sesion', 'pase inventado');
  igual((await llamar(handler, { accion: 'fotos', name: yo, sesion: 'v1.x.y.z' })).motivo, 'sesion', 'las fotos también');
  const pase = crearSesion('Mauro Morón', 'scrypt$sal$abc');
  igual((await llamar(handler, { accion: 'plan', name: yo, sesion: pase })).ok, true, 'con su pase');
  igual((await llamar(handler, { accion: 'fotos', name: yo, sesion: pase })).ok, true, 'fotos con su pase');
  // Si cambia la contraseña, el pase viejo deja de valer.
  sb.db.clientes[0].app_clave_hash = 'scrypt$sal$otra';
  igual((await llamar(handler, { accion: 'plan', name: yo, sesion: pase })).motivo, 'sesion', 'contraseña cambiada');
});


await caso('Entreno › Hoy (también la compacta): lo que pidió el coach desde Toques y la medición del mes', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.mediciones_corporales = [{ id: 'm0', cliente_id: 'c1', fecha: mas(hoy, -40), peso: 80 }];
  sb.db.pedidos_cliente = [
    { id: 'pf', cliente_id: 'c1', tipo: 'fotos', pedido_en: mas(hoy, -2) + 'T10:00:00Z', entregado_en: null },
    { id: 'pp', cliente_id: 'c1', tipo: 'peso', pedido_en: mas(hoy, -50) + 'T10:00:00Z', entregado_en: null },   // ya se pesó después → no
  ];
  const m = await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) });
  igual(m.del_coach && m.del_coach.pedidos.map(p => p.tipo), ['fotos'], 'solo las fotos siguen pedidas');
  igual(m.del_coach && m.del_coach.medida_mes, mas(hoy, -40).slice(0, 7) !== hoy.slice(0, 7), 'la medición del mes, si no tiene una este mes');
  const otro = await llamar(handler, { accion: 'mes', name: yo, ym: mas(hoy, -40).slice(0, 7) });
  igual(otro.del_coach, null, 'otro mes: nada');
});
await caso('lo de registrar que quedó de días pasados sigue en Hoy (mes y dash) hasta que lo haga', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.eventos = [
    { id: 'evp3', cliente_id: 'c1', fase_id: null, tipo: 'peso', titulo: 'Pesarse', fecha: mas(hoy, -3), visible_cliente: true },      // hace 3 días, sin hacer → pendiente
    { id: 'evf30', cliente_id: 'c1', fase_id: null, tipo: 'fotos', titulo: 'Fotos', fecha: mas(hoy, -30), visible_cliente: true },    // hace un mes → sigue (ya no se apaga por tiempo)
    { id: 'evm5', cliente_id: 'c1', fase_id: null, tipo: 'medidas', titulo: 'Medición', fecha: mas(hoy, -5), visible_cliente: true }, // hace 5, pero lo saltó → no
    { id: 'evc2', cliente_id: 'c1', fase_id: null, tipo: 'actividad', titulo: 'Caminar', fecha: mas(hoy, -2), visible_cliente: true }, // cardio: no es registro
  ];
  sb.db.evento_registros = [{ id: 'r1', evento_id: 'evm5', cliente_id: 'c1', fecha: mas(hoy, -5), estado: 'saltado' }];
  const m = await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) });
  igual(m.pendientes.map(p => [p.id, p.fecha, p.atrasado, p.dias]), [['evf30', mas(hoy, -30), true, 30], ['evp3', mas(hoy, -3), true, 3]], 'pendientes del mes');
  const d = await llamar(handler, { accion: 'dash', name: yo });
  igual(d.semana.hoy.filter(x => x.atrasado).map(x => [x.id, x.fecha]), [['evf30', mas(hoy, -30)], ['evp3', mas(hoy, -3)]], 'en el dash también');
  // Las fotos de hace un mes se marcan (antes, pasadas 3 semanas, desaparecían sin hacerse).
  igual((await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'evf30', fecha: mas(hoy, -30), hecho: true })).ok, true, 'marcar las fotos de hace un mes');
  // Lo hace (con la fecha en que tocaba): deja de estar pendiente.
  igual((await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'evp3', fecha: mas(hoy, -3), valor: '80', hecho: true })).ok, true, 'marcar lo atrasado');
  igual((await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) })).pendientes, [], 'ya no debe nada');
  // Si el mismo evento también cae hoy, no se duplica: hoy lo pide por su cuenta.
  sb.db.eventos.push({ id: 'evp3', cliente_id: 'c1', fase_id: null, tipo: 'peso', titulo: 'Pesarse', fecha: hoy, visible_cliente: true });
  igual((await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) })).pendientes, [], 'hoy manda');

});


await caso('un aviso por cosa: las fotos pedidas en dos días salen una vez (desde la más vieja) y registrarlas cumple las dos', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.eventos = [
    { id: 'evfa', cliente_id: 'c1', fase_id: null, tipo: 'fotos', titulo: 'Fotos', fecha: mas(hoy, -6), visible_cliente: true },
    { id: 'evfb', cliente_id: 'c1', fase_id: null, tipo: 'fotos', titulo: 'Última semana del ciclo', fecha: mas(hoy, -2), visible_cliente: true },
  ];
  let m = await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) });
  igual(m.pendientes.map(p => [p.id, p.fecha, p.desde]), [['evfb', mas(hoy, -2), mas(hoy, -6)]], 'una sola fila de fotos, desde la más vieja');
  const d = await llamar(handler, { accion: 'dash', name: yo });
  igual(d.semana.hoy.filter(x => x.tipo === 'fotos').map(x => [x.id, x.desde]), [['evfb', mas(hoy, -6)]], 'en el dash también una');
  igual((await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'evfb', fecha: mas(hoy, -2), hecho: true })).ok, true, 'registra las fotos una vez');
  m = await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) });
  igual(m.pendientes, [], 'cumple las dos');
  // Si hoy también toca fotos: hoy manda y dice desde cuándo las debe.
  sb.db.evento_registros = [];
  sb.db.eventos.push({ id: 'evfh', cliente_id: 'c1', fase_id: null, tipo: 'fotos', titulo: 'Fotos de hoy', fecha: hoy, visible_cliente: true });
  m = await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) });
  igual(m.pendientes, [], 'hoy manda: no hay fila atrasada aparte');
  const evHoy = m.dias.find(x => x.fecha === hoy).eventos.find(e => e.id === 'evfh');
  igual(evHoy.pendiente_desde, mas(hoy, -6), 'la de hoy dice desde cuándo las debe');
  const d2 = await llamar(handler, { accion: 'dash', name: yo });
  igual(d2.semana.hoy.filter(x => x.tipo === 'fotos').map(x => [x.id, x.desde || null]), [['evfh', mas(hoy, -6)]], 'dash: una sola, la de hoy, con desde');
  igual((await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'evfh', fecha: hoy, hecho: true })).ok, true, 'las registra hoy');
  m = await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) });
  igual(m.pendientes, [], 'y lo de antes queda cumplido');
  igual(m.dias.find(x => x.fecha === hoy).eventos.find(e => e.id === 'evfh').hecho, true, 'la de hoy, hecha');
});

await caso('un registro por día: fotos del fin de ciclo (auto) y las del coach el mismo día salen una vez; peso y medición, solo la medición', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.eventos = [
    { id: 'evfa', cliente_id: 'c1', fase_id: null, tipo: 'fotos', titulo: 'Registro fotográfico', fecha: hoy, visible_cliente: true, auto: 'cierre_fotos' },
    { id: 'evfc', cliente_id: 'c1', fase_id: null, tipo: 'fotos', titulo: 'Registro fotográfico', fecha: hoy, visible_cliente: true },
    { id: 'evmc', cliente_id: 'c1', fase_id: null, tipo: 'medidas', titulo: 'Actualizar composición corporal', fecha: hoy, visible_cliente: true, auto: 'cierre_composicion' },
    { id: 'evpc', cliente_id: 'c1', fase_id: null, tipo: 'peso', titulo: 'Pesarse', fecha: hoy, visible_cliente: true },
  ];
  const m = await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) });
  const ids = m.dias.find(x => x.fecha === hoy).eventos.map(e => e.id).sort();
  igual(ids, ['evfa', 'evmc'], 'en su calendario: una foto (la del fin de ciclo) y la medición');
  const d = await llamar(handler, { accion: 'dash', name: yo });
  igual(d.semana.hoy.filter(x => ['fotos', 'peso', 'medidas'].includes(x.tipo)).map(x => x.id).sort(), ['evfa', 'evmc'], 'en lo de hoy, igual');
});

await caso('caso Carlos: el martes quedó «a medias» y el miércoles hizo ese Lower completo: el martes sale hecho (el mié)', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  // r2 (Lower) toca martes y viernes. El martes marcó series y el «Terminar» no llegó.
  sb.db.sesiones.push({ id: 'sm', cliente_id: 'c1', rutina_id: 'r2', fase_id: 'f1', fecha: mas(lunes, 1), estado: 'en_curso', origen: 'cliente' });
  sb.db.series_log.push({ id: 'lm', sesion_id: 'sm', rutina_ejercicio_id: 're4', ejercicio_id: 'e2', serie_num: 1, reps: 12, peso: 40, unidad: 'kg', completada: true });
  sb.db.sesiones.push({ id: 'sx', cliente_id: 'c1', rutina_id: 'r2', fase_id: 'f1', fecha: mas(lunes, 2), estado: 'completada', origen: 'cliente' });
  const p = await llamar(handler, { accion: 'plan', name: yo });
  const mar = p.dias.find(d => d.dia === 'M');
  igual([mar.hecha, mar.hecha_el], [true, mas(lunes, 2)], 'el martes: hecho, el miércoles');
  igual(p.dias.find(d => d.dia === 'V').hecha, false, 'el viernes sigue pendiente');
});

await caso('«No tengo cómo pesarme»: lo quita de Hoy (mes y dash), no de la historia, y el coach se entera', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.eventos = [
    { id: 'evph', cliente_id: 'c1', fase_id: null, tipo: 'peso', titulo: 'Pesarse', fecha: hoy, visible_cliente: true },
    { id: 'evp4', cliente_id: 'c1', fase_id: null, tipo: 'peso', titulo: 'Pesarse', fecha: mas(hoy, -4), visible_cliente: true },
  ];
  const r = await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'evph', fecha: hoy, hecho: false, motivo: 'no_puedo' });
  igual([r.ok, r.hecho], [true, false], 'queda como saltado');
  const m = await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) });
  const d = m.dias.find(x => x.fecha === hoy);
  igual(d.eventos.find(e => e.id === 'evph').saltado, true, 'el día lo sabe');
  igual(m.pendientes.map(p => p.id), ['evp4'], 'el de hace 4 días sigue pendiente; el de hoy no');
  await llamar(handler, { accion: 'registrar', name: yo, evento_id: 'evp4', fecha: mas(hoy, -4), hecho: false, motivo: 'no_puedo' });
  igual((await llamar(handler, { accion: 'mes', name: yo, ym: hoy.slice(0, 7) })).pendientes, [], 'también se puede quitar el atrasado');
  const dash = await llamar(handler, { accion: 'dash', name: yo });
  igual(dash.semana.hoy.filter(x => x.tipo === 'peso').length, 0, 'en el dash tampoco sale');
});

await caso('video pedido: se recuerda en la rutina y en el plan (hoy si toca), con qué corregir; se va al llegar', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.videos_tecnica = [
    // Press banca: revisado «a mejorar» y pedido de nuevo.
    { id: 'v1', cliente_id: 'c1', ejercicio_id: 'e1', ejercicio_nombre: 'Press banca', estado: 'mejorar', pedido_en: mas(hoy, -20), nota: 'Baja más controlado', created_at: '2026-09-01T10:00:00Z' },
    { id: 'v2', cliente_id: 'c1', ejercicio_id: 'e1', ejercicio_nombre: 'Press banca', estado: 'pedido', pedido_en: mas(hoy, -3), pedido_de: 'v1', created_at: '2026-09-26T10:00:00Z' },
    // Remo: pedido (hoy toca Lower, que lo trae).
    { id: 'v3', cliente_id: 'c1', ejercicio_id: 'e2', ejercicio_nombre: 'Remo', estado: 'pedido', pedido_en: mas(hoy, -1), created_at: '2026-09-28T10:00:00Z' },
    // De otro cliente: no sale.
    { id: 'v9', cliente_id: 'c2', ejercicio_id: 'e1', ejercicio_nombre: 'Press banca', estado: 'pedido', pedido_en: mas(hoy, -1), created_at: '2026-09-28T10:00:00Z' },
  ];
  const p = await llamar(handler, { accion: 'plan', name: yo });
  igual(p.videos.map(v => [v.nombre, v.hoy, v.vez, v.corregir]).sort(), [['Press banca', false, 2, 'Baja más controlado'], ['Remo', true, 1, null]], 'plan');
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r1' });
  igual(r.rutina.ejercicios.map(x => x.video_pedido ? x.video_pedido.vez : null), [2, 1, 2], 'en la rutina: el press (las dos veces que sale) y el remo');
  // Un video de un ejercicio que ya no está en su ciclo: no se le pide (y
  // uno escrito a mano, sin ejercicio de la galería, sí).
  sb.db.videos_tecnica.push(
    { id: 'v4', cliente_id: 'c1', ejercicio_id: 'e-fuera', ejercicio_nombre: 'Hip thrust', estado: 'pedido', pedido_en: mas(hoy, -2), created_at: '2026-09-27T10:00:00Z' },
    { id: 'v5', cliente_id: 'c1', ejercicio_id: null, ejercicio_nombre: 'Sentadilla en casa', estado: 'pedido', pedido_en: mas(hoy, -2), created_at: '2026-09-27T11:00:00Z' });
  igual((await llamar(handler, { accion: 'plan', name: yo })).videos.map(v => v.nombre).sort(), ['Press banca', 'Remo', 'Sentadilla en casa'], 'el de un ejercicio que ya no está en su ciclo no sale; el escrito a mano sí');
  sb.db.videos_tecnica.splice(4, 2);
  // El coach lo marca como llegado: deja de salir.
  sb.db.videos_tecnica[2].estado = 'recibido';
  igual((await llamar(handler, { accion: 'plan', name: yo })).videos.map(v => v.nombre), ['Press banca'], 'llegó el del remo');
  // Sin la tabla, todo sigue.
  delete sb.db.videos_tecnica;
  igual((await llamar(handler, { accion: 'plan', name: yo })).videos, [], 'sin tabla');
});

await caso('ficha repetida cambiada en sus rutinas: la nueva trae la «última vez», el récord y el historial de la vieja', async () => {
  const sb = base();
  // «Remo» (e2) reemplazó en sus rutinas a «Seated Row» (e2v), que quedó archivada.
  sb.db.ejercicios.push({ id: 'e2v', nombre: 'Remo sentado', alias: 'Seated Row', archivado: true, duplicado_de: 'e2' },
    { id: 'e9', nombre: 'Otra ficha archivada', archivado: true, duplicado_de: null });
  sb.db.sesiones.push({ id: 's1', cliente_id: 'c1', rutina_id: 'r1', fase_id: 'f1', fecha: mas(lunes, -14), estado: 'completada' });
  sb.db.series_log.push(
    { id: 'l1', sesion_id: 's1', rutina_ejercicio_id: 're2', ejercicio_id: 'e2v', serie_num: 1, reps: 10, peso: 45, unidad: 'kg', completada: true, created_at: '2020-01-01T10:00:00Z' },
    { id: 'l2', sesion_id: 's1', rutina_ejercicio_id: 're2', ejercicio_id: 'e2v', serie_num: 2, reps: 9, peso: 45, unidad: 'kg', completada: true, created_at: '2020-01-01T10:01:00Z' });
  globalThis.fetch = sb.fetch;
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r1' });
  const remo = r.rutina.ejercicios.find(x => x.id === 're2');
  igual([remo.ultima_vez && remo.ultima_vez.fecha, remo.ultima_vez && remo.ultima_vez.mejor_peso, remo.ultima_vez && remo.ultima_vez.series.length], [mas(lunes, -14), 45, 2], 'última vez de la ficha vieja');
  igual([remo.ultima_vez.record.peso, remo.ultima_vez.record.reps, remo.ultima_vez.historial.length], [45, 10, 1], 'récord e historial');
  igual(r.rutina.ejercicios.find(x => x.id === 're1').ultima_vez.mejor_peso, 60, 'el press, con lo suyo');
  // Tu comentario y el video que le pediste en la ficha vieja siguen en la nueva.
  sb.db.comentarios_coach = [{ id: 'cc1', cliente_id: 'c1', ejercicio_id: 'e2v', tipo: 'siempre', texto: 'Codos pegados', creado_en: '2026-09-01T10:00:00Z', leido_en: null, quitado_en: null }];
  sb.db.notas_entreno = [];
  sb.db.videos_tecnica = [{ id: 'vv', cliente_id: 'c1', ejercicio_id: 'e2v', ejercicio_nombre: 'Seated Row', estado: 'pedido', pedido_en: mas(hoy, -2), created_at: '2026-09-27T10:00:00Z' }];
  const r2 = await llamar(handler, { accion: 'rutina', name: yo, id: 'r1' });
  const remo2 = r2.rutina.ejercicios.find(x => x.id === 're2');
  igual([remo2.coach && remo2.coach.siempre && remo2.coach.siempre.texto, !!remo2.video_pedido], ['Codos pegados', true], 'comentario y video pedido');
  igual((await llamar(handler, { accion: 'plan', name: yo })).videos.map(v => v.nombre), ['Seated Row'], 'el video pedido no queda en pausa');
  delete sb.db.comentarios_coach; delete sb.db.videos_tecnica;
  // Al cerrar: 40 kg no es récord (con la vieja hizo 45).
  const a = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r1' });
  await llamar(handler, { accion: 'serie', name: yo, sesion_id: a.sesion.id, rutina_ejercicio_id: 're2', ejercicio_id: 'e2', serie_num: 1, reps: 10, peso: 40 });
  const c = await llamar(handler, { accion: 'cerrar', name: yo, sesion_id: a.sesion.id, rpe: 7 });
  igual((c.records || []).filter(x => x.ejercicio_id === 'e2').length, 0, 'no es récord: con la ficha vieja hizo 45 kg');
});

await caso('ficha repetida cambiada: lo de Trainerize también se busca por el nombre de la vieja', async () => {
  const sb = base();
  sb.db.ejercicios.push({ id: 'e2v', nombre: 'Remo sentado', alias: 'Seated Cable Row', archivado: true, duplicado_de: 'e2' });
  sb.db.trainerize_resumen = [fotoTrainerize([{ alias: 'Seated Cable Row', fecha: '2026-08-25', hist: [[8, 70]] }])];
  globalThis.fetch = sb.fetch;
  const r = await llamar(handler, { accion: 'rutina', name: yo, id: 'r1' });
  const remo = r.rutina.ejercicios.find(x => x.id === 're2');
  igual([remo.ultima_vez && remo.ultima_vez.fecha, remo.ultima_vez && remo.ultima_vez.mejor_peso], ['2026-08-25', 70], 'última vez de Trainerize por el nombre viejo');
});

await caso('lo que hizo ese día: series por ejercicio en el orden de la rutina, solo lectura', async () => {
  const sb = base();
  Object.assign(sb.db.sesiones[0], { rpe: 7, duracion_seg: 2580, notas_cliente: 'Me sentí fuerte' });
  sb.db.series_log.push(
    { id: 'l1', sesion_id: 's0', rutina_ejercicio_id: 're2', ejercicio_id: 'e2', serie_num: 1, reps: 10, peso: 40, unidad: 'kg', completada: true },
    { id: 'l2', sesion_id: 's0', rutina_ejercicio_id: 're1', ejercicio_id: 'e1', serie_num: 2, reps: 7, peso: 62.5, unidad: 'kg', completada: true },
    { id: 'l3', sesion_id: 's0', rutina_ejercicio_id: 're1', ejercicio_id: 'e1', serie_num: 3, reps: 6, peso: 62.5, unidad: 'kg', completada: false },
  );
  globalThis.fetch = sb.fetch;
  const antes = sb.db.sesiones.length;
  const r = await llamar(handler, { accion: 'hecha', name: yo, rutina_id: 'r1', fecha: mas(lunes, -7) });
  igual(r.ok, true, 'ok');
  igual(r.rutina.nombre, 'Push', 'rutina');
  igual(r.sesion, { fecha: mas(lunes, -7), estado: 'completada', rpe: 7, duracion_seg: 2580, notas: 'Me sentí fuerte' }, 'sesión');
  igual(r.ejercicios.map(e => [e.ejercicio.nombre, e.series.map(x => `${x.reps}x${x.peso}`)]), [['Press banca', ['8x60', '7x62.5']], ['Remo', ['10x40']]], 'por ejercicio, en orden, sin la desmarcada');
  igual(sb.db.sesiones.length, antes, 'no crea sesiones');
  const vacia = await llamar(handler, { accion: 'hecha', name: yo, rutina_id: 'r2', fecha: mas(lunes, -7) });
  igual([vacia.ok, vacia.sesion, vacia.ejercicios.length], [true, null, 0], 'sin sesión ese día');
  const ajena = await llamar(handler, { accion: 'hecha', name: yo, rutina_id: 'r9', fecha: mas(lunes, -7) });
  igual(ajena.ok, false, 'la rutina de otro cliente no se ve');
});


// ── Cambiar o añadir: doble rutina, cambiar por otra y lo que no anotó ──
// (hoy es martes: Lower. Push los lunes y jueves; Lower martes y viernes.)
const diaMes = async (f) => (await llamar(handler, { accion: 'mes', name: yo, ym: f.slice(0, 7) })).dias.find(d => d.fecha === f);

await caso('doble: sumar Lower al jueves de Push (las dos ese día, cada una con su estado)', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const J = mas(lunes, 3);
  const r = await llamar(handler, { accion: 'agregar_rutina', name: yo, fecha: J, rutina_id: 'r2', ademas: true });
  igual([r.ok, r.doble, r.traida], [true, true, null], 'sumada de más');
  const d = await diaMes(J);
  igual([d.rutina && d.rutina.nombre, d.segunda && d.segunda.nombre], ['Push', 'Lower'], 'el jueves: Push + Lower');
  igual((await diaMes(mas(lunes, 4))).rutina.nombre, 'Lower', 'el viernes sigue con Lower');
  igual((await llamar(handler, { accion: 'agregar_rutina', name: yo, fecha: J, rutina_id: 'r2', ademas: true })).motivo, 'ya_doble', 'una tercera no');
  igual((await llamar(handler, { accion: 'agregar_rutina', name: yo, fecha: mas(lunes, 7), rutina_id: 'r1', ademas: true })).motivo, 'misma', 'la misma no');
  const plan = await llamar(handler, { accion: 'plan', name: yo });
  igual((plan.dias.find(x => x.fecha === J) || {}).segunda?.nombre, 'Lower', 'la semana también la muestra');
});

await caso('doble: «traerla del viernes» deja el viernes libre; quitarla la devuelve', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const J = mas(lunes, 3), V = mas(lunes, 4);
  const r = await llamar(handler, { accion: 'agregar_rutina', name: yo, fecha: J, rutina_id: 'r2', ademas: true, traer: true });
  igual([r.ok, r.traida], [true, V], 'traída del viernes');
  const v = await diaMes(V);
  igual([v.rutina, v.quitada], [null, 'Lower'], 'el viernes queda libre (Lower pasó al jueves)');
  igual((await llamar(handler, { accion: 'quitar_rutina', name: yo, fecha: J })).ok, true, 'la quita del jueves');
  igual([(await diaMes(J)).segunda, (await diaMes(V)).rutina && (await diaMes(V)).rutina.nombre], [null, 'Lower'], 'Lower vuelve al viernes');
});

await caso('cambiar por otra: hoy Push en vez de Lower (intercambiar, a otro día o no hacerla)', async () => {
  let sb = base(); globalThis.fetch = sb.fetch;
  const M = hoy, X = mas(lunes, 2), J = mas(lunes, 3);
  let r = await llamar(handler, { accion: 'cambiar_rutina', name: yo, fecha: M, rutina_id: 'r1', despues: 'intercambiar' });
  igual([r.ok, r.vieja && r.vieja.a], [true, J], 'intercambiadas');
  igual([(await diaMes(M)).rutina.nombre, (await diaMes(J)).rutina.nombre], ['Push', 'Lower'], 'hoy Push, el jueves Lower');

  sb = base(); globalThis.fetch = sb.fetch;
  r = await llamar(handler, { accion: 'cambiar_rutina', name: yo, fecha: M, rutina_id: 'r1', despues: 'otro_dia', destino: X });
  igual(r.ok, true, 'a otro día');
  igual([(await diaMes(M)).rutina.nombre, (await diaMes(X)).rutina.nombre, (await diaMes(J)).rutina], ['Push', 'Lower', null], 'hoy Push, el miércoles Lower, el jueves libre');

  sb = base(); globalThis.fetch = sb.fetch;
  r = await llamar(handler, { accion: 'cambiar_rutina', name: yo, fecha: M, rutina_id: 'r1', despues: 'quitar' });
  igual(r.ok, true, 'Lower no se hace esta semana');
  igual([(await diaMes(M)).rutina.nombre, (await diaMes(J)).rutina], ['Push', null], 'hoy Push y el jueves libre');
  igual((await llamar(handler, { accion: 'cambiar_rutina', name: yo, fecha: M, rutina_id: 'r1' })).motivo, 'misma', 'ya es Push');
});

await caso('arrastrar a un día que ya tiene: las dos, o solo la que llega, desde el día exacto que arrastró', async () => {
  let sb = base(); globalThis.fetch = sb.fetch;
  const M = hoy, X = mas(lunes, 2), J = mas(lunes, 3), V = mas(lunes, 4), L2 = mas(lunes, 7), M2 = mas(lunes, 8);
  // Lower del martes que viene, al jueves de esta semana (Push): el que queda
  // libre es ese martes, no el viernes de esta semana.
  let r = await llamar(handler, { accion: 'agregar_rutina', name: yo, fecha: J, rutina_id: 'r2', ademas: true, traer: true, desde: M2 });
  igual([r.ok, r.traida], [true, M2], 'viene del martes que arrastró');
  igual([(await diaMes(J)).segunda.nombre, (await diaMes(V)).rutina.nombre, (await diaMes(M2)).rutina], ['Lower', 'Lower', null], 'jueves las dos; viernes igual; ese martes, libre');
  igual((await llamar(handler, { accion: 'quitar_rutina', name: yo, fecha: J })).ok, true, 'la quita del jueves');
  igual((await diaMes(M2)).rutina?.nombre, 'Lower', 'y vuelve a su martes, aunque sea de otra semana');

  sb = base(); globalThis.fetch = sb.fetch;
  r = await llamar(handler, { accion: 'cambiar_rutina', name: yo, fecha: M, rutina_id: 'r1', despues: 'quitar', desde: L2 });
  igual(r.ok, true, 'solo Push hoy, traída del lunes que viene');
  igual([(await diaMes(M)).rutina.nombre, (await diaMes(J)).rutina.nombre, (await diaMes(L2)).rutina], ['Push', 'Push', null], 'el jueves sigue con Push y ese lunes queda libre');

  sb = base(); globalThis.fetch = sb.fetch;
  r = await llamar(handler, { accion: 'cambiar_rutina', name: yo, fecha: M, rutina_id: 'r1', despues: 'otro_dia', destino: X, desde: J });
  igual([r.ok, (await diaMes(M)).rutina.nombre, (await diaMes(X)).rutina.nombre, (await diaMes(J)).rutina], [true, 'Push', 'Lower', null], 'la de hoy a otro día');

  // Un día en que esa rutina no está: no hace nada a medias.
  sb = base(); globalThis.fetch = sb.fetch;
  r = await llamar(handler, { accion: 'agregar_rutina', name: yo, fecha: J, rutina_id: 'r2', ademas: true, traer: true, desde: X });
  igual([r.ok, r.motivo, (await diaMes(J)).segunda || null], [false, 'sin_dia', null], 'si ya no está en ese día, avisa y no toca nada');
});

await caso('lo que hizo y no anotó: hasta 7 días atrás se abre en su fecha; más atrás, hoy', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const hace3 = mas(hoy, -5);   // el jueves pasado (Push)
  const a = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r1', crear: true, fecha: hace3, atrasada: true });
  igual([a.ok, a.sesion && a.sesion.fecha], [true, hace3], 'sesión en su fecha');
  const b = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r2', crear: true, fecha: mas(hoy, -9), atrasada: true });
  igual(b.sesion && b.sesion.fecha, hoy, 'más de 7 días atrás no: queda hoy');
  const c = await llamar(handler, { accion: 'abrir', name: yo, rutina_id: 'r2', crear: true, fecha: mas(hoy, -4) });
  igual(c.sesion && c.sesion.fecha, hoy, 'sin «atrasada» no cambia nada');
});

await caso('quitar un día: «esta semana no la hago»', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  const V = mas(lunes, 4);
  const r = await llamar(handler, { accion: 'quitar_dia', name: yo, fecha: V });
  igual([r.ok, r.quitada && r.quitada.nombre], [true, 'Lower'], 'quitada');
  igual([(await diaMes(V)).rutina, (await diaMes(V)).quitada], [null, 'Lower'], 'el viernes queda libre y dice cuál quitó');
  igual((await llamar(handler, { accion: 'quitar_dia', name: yo, fecha: mas(lunes, -9) })).motivo, 'semana_pasada', 'más de 7 días atrás no');
});
await caso('cápsulas: lo que su coach le dejó y en qué ejercicio ya cerró su rango (para «Tu paso»)', async () => {
  const sb = base(); globalThis.fetch = sb.fetch;
  sb.db.rutina_ejercicios.push({ id: 're5', rutina_id: 'r2', ejercicio_id: 'e2', orden: 2, series: 3, reps: '8-12' });
  sb.db.sesiones.push({ id: 's5', cliente_id: 'c1', rutina_id: 'r2', fase_id: 'f1', fecha: mas(hoy, -1), estado: 'completada' });
  [12, 12, 12].forEach((r, k) => sb.db.series_log.push({ id: 'l5' + k, sesion_id: 's5', rutina_ejercicio_id: 're5', ejercicio_id: 'e2', serie_num: k + 1, reps: r, peso: 40, unidad: 'kg', completada: true }));
  // Press banca: 3 series pero una quedó en 10 (no cerró el rango 8-12): no sale.
  sb.db.rutina_ejercicios.find(x => x.id === 're1').reps = '8-12';
  [12, 10, 12].forEach((r, k) => sb.db.series_log.push({ id: 'l6' + k, sesion_id: 's5', rutina_ejercicio_id: 're1', ejercicio_id: 'e1', serie_num: k + 1, reps: r, peso: 60, unidad: 'kg', completada: true }));
  sb.db.capsulas_pedidas = [{ id: 'k1', cliente_id: 'c1', capsula_id: 'nut-07-cada-macro', capsula_titulo: 'Cuánto de cada macro', mensaje: 'Vi lo de tu proteína', motivo: 'proteina', enviada_en: new Date(Date.now() - 864e5).toISOString() }];
  const d = await llamar(handler, { accion: 'aprende_datos', name: yo });
  igual((d.subir || []).map(x => [x.nombre, x.peso, x.sugerido, x.reps.join('·')]), [['Remo', 40, 42.5, '12·12·12']], 'listos para subir');
  igual((d.pedidas || []).map(x => [x.capsula, x.mensaje, x.motivo]), [['nut-07-cada-macro', 'Vi lo de tu proteína', 'proteina']], 'lo que le dejó su coach');
});
console.log(`\n${casos - fallos}/${casos} bien`);
process.exit(fallos ? 1 : 0);
