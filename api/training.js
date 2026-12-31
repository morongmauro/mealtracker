// /api/training.js
// El módulo de entrenamiento del cliente, contra el Supabase del CRM (misma
// fuente que authorize.js y adherence.js). El coach arma fases y rutinas
// desde el CRM; aquí el cliente las lee y marca lo que levantó.
//
// El cliente se identifica por NOMBRE, igual que el resto de la app. Todo lo
// que se devuelve va acotado a SU cliente_id: una rutina que no sea suya no
// se lee ni se escribe, aunque manden el id a mano.
//
// LO QUE NUNCA SALE DE AQUÍ: notas_coach (de ejercicios, rutinas y fases).
// Son criterios del coach, no material del cliente — el schema lo dice
// explícito y esta es la única puerta por la que podrían escaparse.
//
// GET|POST  ?accion=plan            → fase activa, calendario de la semana,
//                                     rutina de hoy y días ya entrenados
// GET|POST  ?accion=rutina&id=…     → sus ejercicios, con prescripción, video
//                                     y lo último que levantó en cada uno
// POST      { accion:'abrir', rutina_id }        → sesión del día (la crea o retoma)
// POST      { accion:'serie', sesion_id, … }     → guarda/actualiza una serie
// POST      { accion:'cerrar', sesion_id, … }    → cierra la sesión con RPE y notas
// GET|POST  ?accion=mes&ym=2026-10  → el mes entero: qué tocaba cada día, qué
//                                     entrenó, qué actividad registró y los
//                                     eventos que el coach le programó
// GET|POST  ?accion=rutinas         → todas las rutinas de la fase, para verlas
//                                     sin ejecutarlas
// GET|POST  ?accion=catalogo        → los tipos de actividad complementaria
// GET|POST  ?accion=resumen         → su semana: entrenamiento + alimentación
// GET|POST  ?accion=conteo         → cuántos entrenos hechos tiene en total
// GET|POST  ?accion=dash            → 12 semanas: entrenos, volumen, fuerza por
//                                     ejercicio y sus medidas (el Dash)
// POST      { accion:'actividad', … }         → registra cardio/deporte/caminata
// POST      { accion:'borrar_actividad', id } → la quita
// GET|POST  { accion:'comunidad' }            → lo que publica su coach, con reacciones
// POST      { accion:'reaccionar', post_id, tipo, quitar? }
// POST      { accion:'comunidad_visto', ids } → lo que vio (alcance en el CRM)
// POST      { accion:'comentar', post_id, texto } → comenta (le llega al coach)
// POST      { accion:'borrar_comentario', id }   → borra un comentario suyo
//
// Fail-safe: ante cualquier problema devuelve { ok:false } y la app muestra
// su estado vacío. Nunca rompe la pantalla.

import { verRespuestas, respuestaVista } from './_respuestas.js';
import { entregar as entregarProgramados } from './_programados.js';
import { actividadExtra, bonoExtra, slugDeEvento, esDespuesDeEntrenar, opcionesDeEvento, penalSinMarcar, cardioDelCoach } from './_actividad.js';
import { partesDeRutina } from '../src/momentos.js';
import { guard, cors } from './_guard.js';
import {
  normalizeName, DIAS, aNumero, hoyBogota, letraDeHoy, semanaISO, semanaDeFase,
  diasDeRutina, repartirPorDia, esComplementaria, esRespaldo, leerRutinas, complementariasDe, FASE_VISIBLE, faseVigente, rutinaVisible, finDeFase,
  expandirEventos, cardioConRutina, sumarDiasISO, lunesDe, aKg, rutinaPorFecha, movimientosDe, extrasDe, quitadosDe, buscarClientePorNombre, nombreCorto, TIPOS_REGISTRO, nombreFase, objetivoCliente,
} from './_entreno.js';
import { alertarCoach } from './_alerta.js';
import { whatsappCoach, textoNotaWhatsapp } from './_whatsapp.js';
import { completarMusculos } from './_musculos.js';
import { minutosDeRutinas, segundosRutina, minutosSugeridos } from './_tiempo.js';
import { fechaCorte } from './_pagos.js';
import manejarRelojes from './_relojes.js';
import manejarVerComo from './_ver-como.js';
import { leerPase } from './_verComo.js';
import { sesionValida } from './authorize.js';
import manejarBitacora from './_bitacora.js';
import manejarRecordatorios from './_recordatorios.js';
import manejarUso from './_uso.js';
import { diasAusente, ausenciaDe, leerAusencias, verAusencias, guardarAusencia, quitarAusencia, verBienestar, responderBienestar, restantesAlVolver, diasDe } from './_ausencias.js';
import { verCiclo, activarCiclo, guardarCiclo } from './_ciclo.js';

const CRM_URL = process.env.CRM_SUPABASE_URL;
const CRM_KEY = process.env.CRM_SUPABASE_SERVICE_KEY;

const H = () => ({ 'apikey': CRM_KEY, 'Authorization': `Bearer ${CRM_KEY}`, 'Content-Type': 'application/json' });
const sb = async (path, opts = {}) => {
  const r = await fetch(`${CRM_URL}/rest/v1/${path}`, { ...opts, headers: { ...H(), ...(opts.headers || {}) } });
  if (!r.ok) throw new Error(`supabase ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
};

// El cliente, por nombre. Es la única puerta: todo lo demás se acota a su id.
// También por sus nombres alternos: si en la app se llama distinto que en el
// CRM, igual se le encuentra.
async function buscarCliente(nombre) {
  return buscarClientePorNombre(sb, nombre,
    'id,user_id,nombre,estado,dias_entreno,dias_entreno_cantidad,lugar_entreno,dia_pago,app_clave_hash',
    'id,user_id,nombre,estado,dias_entreno,dias_entreno_cantidad,lugar_entreno');
}

// ── EL PASE ──────────────────────────────────────────────────────────────
// Quien ya tiene contraseña (app_clave_hash) tiene que traer el pase de su
// cuenta en cada petición: el mismo que el teléfono guardó al entrar, así
// que a quien ya entró no se le pide nada. Sin contraseña todavía, pasa por
// el nombre como siempre (el CRM dice quiénes faltan). El coach, en «ver
// como cliente», trae el pase del CRM: vale solo para LEER a ese cliente.
const LECTURAS_PASE_CRM = new Set(['plan', 'rutina', 'hecha', 'mes', 'rutinas', 'catalogo', 'resumen', 'dash', 'conteo', 'medidas', 'aprende_datos', 'comunidad', 'fotos', 'ausencias', 'respuestas', 'trayecto']);
function paseValido(cliente, cuerpo, accion, nombrePedido) {
  if (cuerpo.pase) {
    const p = leerPase(String(cuerpo.pase));
    return !!p && normalizeName(p.name) === normalizeName(cliente.nombre)
      && (LECTURAS_PASE_CRM.has(accion) || (accion === 'abrir' && cuerpo.crear === false));
  }
  if (!cliente.app_clave_hash) return true;
  const s = cuerpo.sesion;
  return !!s && (sesionValida(s, cliente.nombre, cliente.app_clave_hash) || sesionValida(s, nombrePedido, cliente.app_clave_hash));
}

// Lo que se le manda al cliente de un ejercicio. Lista blanca a propósito:
// añadir una columna al schema no debe filtrar notas del coach sin querer.
const CAMPOS_EJERCICIO = 'id,nombre,alias,descripcion,claves_tecnicas,patron,segmento,tipo,'
  + 'musculos_primarios,musculos_secundarios,equipo,nivel,unilateral,'
  + 'video_fuente,video_url,video_ref,video_inicio_seg,poster_url';

export default async function handler(req, res) {
  // Relojes y anillos: /api/relojes llega aquí (ver vercel.json y _relojes.js).
  if (req.query && req.query.modulo === 'relojes') return manejarRelojes(req, res);
  // «Ver como cliente» y la bitácora van por aquí (vercel.json los reescribe
  // desde /api/ver-como y /api/bitacora): el plan de Vercel permite 12
  // funciones y ya se usan todas.
  if (req.query && req.query.modulo === 'ver-como') return manejarVerComo(req, res);
  if (req.query && req.query.modulo === 'bitacora') return manejarBitacora(req, res);
  if (req.query && req.query.modulo === 'recordatorios') return manejarRecordatorios(req, res);
  if (req.query && req.query.modulo === 'uso') return manejarUso(req, res);
  // El módulo de entrenamiento llama desde su propio dominio: hay que
  // contestarle el preflight y marcarle la respuesta como suya.
  if (cors(req, res)) return;
  if (req.method !== 'POST' && req.method !== 'GET') {
    return res.status(405).json({ error: 'method not allowed' });
  }
  const esGet = req.method === 'GET';
  if (!guard(req, res, { key: 'training', limit: 90, allowNoOrigin: esGet })) return;
  if (!CRM_URL || !CRM_KEY) return res.status(200).json({ ok: false, motivo: 'sin_crm' });

  const cuerpo = esGet ? req.query : (req.body || {});
  const accion = String(cuerpo.accion || 'plan');
  const hoy = hoyBogota();

  try {
    const cliente = await buscarCliente(cuerpo.name);
    if (!cliente) { if (!esGet && ENTRENO_CLAVE.has(accion)) await anotarFalloEntreno(cuerpo.name, accion, 'sin_cliente', cuerpo); return res.status(200).json({ ok: false, motivo: 'sin_cliente' }); }
    if (!paseValido(cliente, cuerpo, accion, cuerpo.name)) { if (!esGet && ENTRENO_CLAVE.has(accion)) await anotarFalloEntreno(cliente.nombre, accion, 'sesion', cuerpo); return res.status(200).json({ ok: false, motivo: 'sesion' }); }

    // Vista coach (solo el coach): la dirección del CRM para abrirlo dentro de su app.
    if (accion === 'crm') return res.status(200).json(crmDelCoach(cliente, req));
    if (accion === 'plan') return res.status(200).json(await verPlan(cliente, hoy));
    if (accion === 'rutina') return res.status(200).json(await verRutina(cliente, cuerpo.id, hoy));
    if (accion === 'hecha') return res.status(200).json(await verHecha(cliente, cuerpo.rutina_id, cuerpo.fecha, hoy));
    if (accion === 'mes') return res.status(200).json(await verMes(cliente, cuerpo.ym, hoy));
    if (accion === 'rutinas') return res.status(200).json(await verRutinas(cliente));
    if (accion === 'catalogo') return res.status(200).json(await verCatalogo());
    if (accion === 'resumen') return res.status(200).json(await verResumen(cliente, hoy));
    if (accion === 'dash') return res.status(200).json(await verDash(cliente, hoy));
    if (accion === 'conteo') {
      // Cuántos entrenos hechos tiene en total (la comprobación al llegar a la app nueva).
      const hechas = await todas(`sesiones?select=id&cliente_id=eq.${cliente.id}&estado=eq.completada&order=id.asc`);
      return res.status(200).json({ entrenos_total: hechas.length });
    }
    // Abrir, guardar una serie y terminar: si fallan, queda el motivo exacto
    // en la bitácora de su ficha (CRM), para saber por qué no pudo terminar.
    if (!esGet && ENTRENO_CLAVE.has(accion)) {
      let r;
      try {
        r = accion === 'abrir' ? await abrirSesion(cliente, cuerpo, hoy) : accion === 'serie' ? await guardarSerie(cliente, cuerpo) : await cerrarSesion(cliente, cuerpo);
      } catch (e) {
        await anotarFalloEntreno(cliente.nombre, accion, 'error', cuerpo, e);
        return res.status(200).json({ ok: false, motivo: 'error' });
      }
      // «no_hay» es solo «no tienes una a medias» al consultar: no es un fallo.
      if (r && r.ok === false && r.motivo !== 'no_hay') await anotarFalloEntreno(cliente.nombre, accion, r.motivo, cuerpo);
      return res.status(200).json(r);
    }
    if (!esGet && accion === 'reabrir') return res.status(200).json(await reabrirSesion(cliente, cuerpo, hoy));
    if (!esGet && accion === 'registrar') return res.status(200).json(await registrarEvento(cliente, cuerpo, hoy));
    if (!esGet && accion === 'mover') return res.status(200).json(await moverRutina(cliente, cuerpo, hoy));
    if (!esGet && accion === 'agregar_rutina') return res.status(200).json(await agregarRutina(cliente, cuerpo, hoy));
    if (!esGet && accion === 'quitar_rutina') return res.status(200).json(await quitarRutina(cliente, cuerpo, hoy));
    if (!esGet && accion === 'quitar_dia') return res.status(200).json(await quitarDia(cliente, cuerpo, hoy));
    if (!esGet && accion === 'cambiar_rutina') return res.status(200).json(await cambiarRutina(cliente, cuerpo, hoy));
    if (!esGet && accion === 'actividad') return res.status(200).json(await guardarActividad(cliente, cuerpo, hoy));
    if (!esGet && accion === 'borrar_actividad') return res.status(200).json(await borrarActividad(cliente, cuerpo));
    if (accion === 'encuesta') return res.status(200).json(await verEncuesta(cliente, hoy, cuerpo.name));
    if (!esGet && accion === 'encuesta_responder') return res.status(200).json(await responderEncuesta(cliente, cuerpo, hoy));
    if (accion === 'ausencias') return res.status(200).json(await verAusencias(sb, cliente, hoy));
    if (!esGet && accion === 'ausencia_guardar') return res.status(200).json(await guardarAusencia(sb, cliente, cuerpo, hoy));
    if (!esGet && accion === 'ausencia_quitar') return res.status(200).json(await quitarAusencia(sb, cliente, cuerpo));
    if (accion === 'bienestar') return res.status(200).json(await verBienestar(sb, cliente, hoy, await inicioCliente(cliente)));
    if (!esGet && accion === 'bienestar_responder') return res.status(200).json(await responderBienestar(sb, cliente, cuerpo, hoy));
    // Mi ciclo (ciclo menstrual, opcional; api/_ciclo.js).
    if (accion === 'ciclo') return res.status(200).json(await verCiclo(sb, cliente, { desde: cuerpo.desde, hasta: cuerpo.hasta }, hoy));
    if (!esGet && accion === 'ciclo_activar') return res.status(200).json(await activarCiclo(sb, cliente, cuerpo));
    if (!esGet && accion === 'ciclo_guardar') return res.status(200).json(await guardarCiclo(sb, cliente, cuerpo, hoy));
    if (!esGet && accion === 'primer_video') return res.status(200).json(await pedirPrimerVideo(cliente, cuerpo, hoy));
    if (accion === 'medidas') return res.status(200).json(await verMedidas(cliente));
    if (accion === 'trayecto') return res.status(200).json(await faseDelTrayecto(cliente));
    if (accion === 'aprende_datos') return res.status(200).json(await datosAprende(cliente));
    if (!esGet && accion === 'medida') return res.status(200).json(await guardarMedida(cliente, cuerpo, hoy));
    if (!esGet && accion === 'nota') return res.status(200).json(await guardarNota(cliente, cuerpo, hoy));
    if (!esGet && accion === 'comentarios_leidos') return res.status(200).json(await marcarComentariosLeidos(cliente, cuerpo));
    // Respuestas del coach a una nota de sesión (api/_respuestas.js).
    // Lo que el coach dejó programado y ya le llegó la hora sale antes de leer.
    if ((accion === 'respuestas' || accion === 'comunidad') && cliente.user_id) await entregarProgramados(sb, { userId: cliente.user_id, cada: 20000 }).catch(() => {});
    if (accion === 'respuestas') return res.status(200).json(await verRespuestas(sb, cliente, hoy));
    if (!esGet && accion === 'respuesta_vista') return res.status(200).json(await respuestaVista(sb, cliente, cuerpo));
    if (accion === 'comunidad') return res.status(200).json(await verComunidad(cliente));
    if (!esGet && accion === 'reaccionar') return res.status(200).json(await reaccionarComunidad(cliente, cuerpo));
    if (!esGet && accion === 'comunidad_visto') return res.status(200).json(await vistoComunidad(cliente, cuerpo));
    if (!esGet && accion === 'comentar') return res.status(200).json(await comentarComunidad(cliente, cuerpo));
    if (!esGet && accion === 'borrar_comentario') return res.status(200).json(await borrarComentario(cliente, cuerpo));
    // Fotos de progreso: APAGADAS por decisión del coach (por ahora llegan por
    // WhatsApp). El código se queda para retomarlo; con esto en false nadie
    // puede ver, subir ni borrar fotos por esta puerta.
    if (FOTOS_ACTIVAS) {
      if (accion === 'fotos') return res.status(200).json(await verFotos(cliente));
      if (!esGet && accion === 'foto_subir') return res.status(200).json(await pedirSubidaFoto(cliente, cuerpo, hoy));
      if (!esGet && accion === 'foto_guardar') return res.status(200).json(await guardarFoto(cliente, cuerpo, hoy));
      if (!esGet && accion === 'foto_borrar') return res.status(200).json(await borrarFoto(cliente, cuerpo));
    } else if (accion.startsWith('foto')) {
      return res.status(200).json({ ok: false, motivo: 'desactivado' });
    }
    return res.status(200).json({ ok: false, motivo: 'accion_desconocida' });
  } catch (e) {
    return res.status(200).json({ ok: false, motivo: 'error' });
  }
}

// ── EL PLAN ───────────────────────────────────────────────────────────────
async function verPlan(cliente, hoy) {
  // La fase ACTIVA Y ENVIADA. Si hay varias (no debería), la de mayor orden.
  const fase = await faseVigente(sb, cliente.id, 'id,nombre,objetivo,semanas,fecha_inicio,dias_semana,orden,estado,visible_cliente', hoy);
  if (!fase) return { ok: true, cliente: cliente.nombre, fase: null, dias: [], hoy };

  const rutinas = await leerRutinas(sb, 'id,nombre,descripcion,dia_orden,dia_semana,dias_semana,tipo_sesion,duracion_estimada_min,visible_cliente',
    `fase_id=eq.${fase.id}&archivada=is.false&order=dia_orden.asc`);
  const lista = (Array.isArray(rutinas) ? rutinas : []).filter(r => rutinaVisible(r, fase));

  // Cuántos ejercicios trae cada rutina, para no abrirla solo por saberlo
  // (y cuáles: para saber si el video que pidió el coach toca hoy).
  const conteo = {};
  const ejsDe = {};
  const filasDe = {};
  const nombreEj = {};
  const tipoEj = {};
  if (lista.length) {
    const ids = lista.map(r => r.id).join(',');
    // Con series y reps: es la «huella» de cada rutina, para que la app le
    // diga al cliente QUÉ cambió su coach (src/cambiosRutina.js).
    // Con el bloque y la parte: de ahí sale el camino de la tarjeta de Hoy.
    const re = await sb(`rutina_ejercicios?select=id,rutina_id,ejercicio_id,series,reps,orden,bloque_id,momento&rutina_id=in.(${ids})`)
      .catch(() => sb(`rutina_ejercicios?select=id,rutina_id,ejercicio_id,series,reps,orden,bloque_id&rutina_id=in.(${ids})`))
      .catch(() => sb(`rutina_ejercicios?select=rutina_id,ejercicio_id&rutina_id=in.(${ids})`));
    (Array.isArray(re) ? re : []).forEach(x => {
      conteo[x.rutina_id] = (conteo[x.rutina_id] || 0) + 1;
      (ejsDe[x.rutina_id] || (ejsDe[x.rutina_id] = new Set())).add(String(x.ejercicio_id));
      (filasDe[x.rutina_id] || (filasDe[x.rutina_id] = [])).push(x);
    });
    const idsEj = [...new Set((Array.isArray(re) ? re : []).map(x => x.ejercicio_id).filter(Boolean))];
    const fichas = idsEj.length ? await sb(`ejercicios?select=id,nombre,alias,tipo&id=in.(${idsEj.join(',')})`).catch(() => []) : [];
    (Array.isArray(fichas) ? fichas : []).forEach(e => { nombreEj[String(e.id)] = e.alias || e.nombre || ''; tipoEj[String(e.id)] = e.tipo || null; });
  }

  // Cuánto dura cada una: calculado (series, descansos, cambios) y aterrizado
  // con lo que tarda de verdad este cliente (_tiempo.js).
  const minDe = await minutosDeRutinas(sb, cliente.id, lista.map(r => r.id)).catch(() => ({}));

  // Las sesiones de ESTA semana, para marcar los días ya entrenados.
  const lunes = (() => {
    const [y, m, d] = hoy.split('-').map(Number);
    const t = new Date(Date.UTC(y, m - 1, d));
    t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
    return t.toISOString().slice(0, 10);
  })();
  const ses = await sb(`sesiones?select=id,rutina_id,fecha,estado,duracion_seg,rpe`
    + `&cliente_id=eq.${cliente.id}&fecha=gte.${lunes}&order=fecha.asc`);
  const sesiones = Array.isArray(ses) ? ses : [];
  // La actividad extra de la semana (cardio, deportes…): suma a la performance.
  const actsSemana = await sb(`actividades?select=fecha,tipo,evento_id&cliente_id=eq.${cliente.id}&fecha=gte.${lunes}`)
    .catch(() => sb(`actividades?select=fecha,tipo&cliente_id=eq.${cliente.id}&fecha=gte.${lunes}`)).catch(() => []);
  const extraSemana = actividadExtra(Array.isArray(actsSemana) ? actsSemana : []);
  // Lo del coach (cardio, caminata, deporte) de días ya pasados sin marcar:
  // resta poquito (_actividad.js, penalSinMarcar).
  const hechosCoach = new Set((Array.isArray(actsSemana) ? actsSemana : []).filter(a => a.evento_id).map(a => `${a.evento_id}:${a.fecha}`));
  const porDia = repartirPorDia(fase, lista);
  // Lo que el cliente movió de día pesa sobre el plan semanal.
  const rutinaDe = rutinaPorFecha(fase, porDia, await movimientosDe(sb, `cliente_id=eq.${cliente.id}&fase_id=eq.${fase.id}`),
    await extrasDe(sb, `cliente_id=eq.${cliente.id}&fase_id=eq.${fase.id}`, lista),
    await quitadosDe(sb, `cliente_id=eq.${cliente.id}&fase_id=eq.${fase.id}`));
  const evsPorFecha = await eventosPorDia(cliente, await eventosDelCliente(cliente.id), fase, rutinaDe);
  // El cardio de HOY para después de entrenar que falta por marcar: con la
  // rutina ya hecha, la cabeza dice que es lo único que queda.
  const actHoy = (evsPorFecha[hoy] || []).filter(ev => ev.tipo === 'actividad' && !hechosCoach.has(`${ev.id}:${hoy}`));
  const catHoy = actHoy.length ? await catalogoActividades().catch(() => []) : [];
  const cardioFalta = actHoy.some(ev => esDespuesDeEntrenar(ev, catHoy));
  const penalSemana = penalSinMarcar(cardioDelCoach(evsPorFecha, hechosCoach, lunes, hoy));

  const letraHoy = letraDeHoy();
  // Los días que va a estar fuera (viaje, enfermedad…): esa rutina no se le
  // pide ni cuenta en su semana, salvo que igual haya entrenado ese día.
  const ausencias = await leerAusencias(sb, cliente.id, lunes, sumarDiasISO(lunes, 6));
  const huecos = DIAS.map((d, i) => {
    const t = new Date(Date.parse(lunes + 'T00:00:00Z')); t.setUTCDate(t.getUTCDate() + i);
    const fecha = t.toISOString().slice(0, 10);
    const fuera = ausenciaDe(ausencias, fecha);
    const entreno = sesiones.some(x => x.fecha === fecha && (x.estado === 'completada' || x.estado === 'en_curso'));
    const r = fuera && !entreno ? null : rutinaDe(fecha);
    return { fecha, rutinaId: r ? r.id : null, r, fuera };
  });
  // La segunda rutina de un día (DOBLE) es de ese día: su sesión no se
  // cuenta como la de otro día de la semana.
  const esDeSegunda = (x) => !!(x.rutina_id && rutinaDe.segunda(x.fecha)?.id === x.rutina_id);
  const asignadas = asignarSesiones(huecos, sesiones.filter(x => !esDeSegunda(x)));
  // Un bloque complementario está hecho ese día si hay una sesión SUYA en esa
  // fecha (no se reparte entre días como la fuerza).
  const estadoBloque = (r, fecha) => {
    const ss = sesiones.filter(x => x.rutina_id === r.id && x.fecha === fecha);
    return ss.find(x => x.estado === 'completada') || ss.find(x => x.estado === 'en_curso') || null;
  };
  // Plan B: la rutina de respaldo hecha ese día cuenta como el entreno del
  // día, en lugar de la que tocaba (que no se pierde: la puede mover).
  const idsRespaldo = new Set(lista.filter(esRespaldo).map(r => r.id));
  const dias = DIAS.map((d, i) => {
    const r = huecos[i].r;
    const fecha = huecos[i].fecha;
    const s = asignadas[i];
    const rem = r && !(s && s.estado === 'completada')
      ? sesiones.find(x => x.fecha === fecha && x.estado === 'completada' && idsRespaldo.has(x.rutina_id)) : null;
    const remR = rem ? lista.find(x => x.id === rem.rutina_id) : null;
    return {
      dia: d, fecha, es_hoy: d === letraHoy,
      descanso: !r,
      ausencia: huecos[i].fuera ? huecos[i].fuera.motivo : null,
      rutina: r ? {
        id: r.id, nombre: r.nombre, tipo: r.tipo_sesion,
        minutos: minDe[r.id] || r.duracion_estimada_min || null,
        ejercicios: conteo[r.id] || 0,
      } : null,
      hecha: !!(s && s.estado === 'completada') || !!remR,
      // DOBLE: la otra rutina que sumó ese día (cada una con su check).
      segunda: (() => {
        const r2 = huecos[i].fuera ? null : rutinaDe.segunda(fecha);
        if (!r2) return null;
        const s2 = sesiones.filter(x => x.fecha === fecha && x.rutina_id === r2.id);
        const h2 = s2.find(x => x.estado === 'completada') || s2.find(x => x.estado === 'en_curso') || null;
        return { id: r2.id, nombre: r2.nombre, tipo: r2.tipo_sesion, minutos: minDe[r2.id] || r2.duracion_estimada_min || null,
          ejercicios: conteo[r2.id] || 0, hecha: !!(h2 && h2.estado === 'completada'), en_curso: !!(h2 && h2.estado === 'en_curso') };
      })(),
      // La de respaldo que hizo ese día en su lugar.
      reemplazo: remR ? { id: remR.id, nombre: remR.nombre } : null,
      en_curso: !!(s && s.estado === 'en_curso'),
      saltada: !!(s && s.estado === 'saltada'),
      // Para contar días con actividad física: si el coach le programó una
      // actividad (cardio, deporte) ese día y si registró alguna.
      actividad: (evsPorFecha[fecha] || []).some(ev => ev.tipo === 'actividad'),
      ...(fecha === hoy && cardioFalta ? { cardio_falta: true } : {}),
      se_movio: (Array.isArray(actsSemana) ? actsSemana : []).some(a => a.fecha === fecha),
      // Si la hizo otro día de la semana, cuál. La gente mueve los días: el
      // Push del lunes hecho el martes cuenta, y la app lo dice.
      hecha_el: s && s.fecha !== fecha ? s.fecha : null,
      movida: rutinaDe.movida(fecha),
      // La puso el coach solo ese día: es su plan, pero no se arrastra.
      fija: rutinaDe.extra(fecha) && !rutinaDe.extraDelCliente(fecha),
      // Los bloques aparte de ese día (un recovery), debajo de la fuerza.
      complementarias: complementariasDe(fase, lista, fecha).map(c => {
        const sc = estadoBloque(c, fecha);
        return {
          id: c.id, nombre: c.nombre, tipo: c.tipo_sesion, minutos: minDe[c.id] || c.duracion_estimada_min || null,
          ejercicios: conteo[c.id] || 0, hecha: !!(sc && sc.estado === 'completada'), en_curso: !!(sc && sc.estado === 'en_curso'),
          // Opcional: lo hace si le da el tiempo; no cuenta como pendiente.
          opcional: c.opcional === true, nota: c.opcional === true ? (c.descripcion || null) : undefined,
        };
      }),
    };
  });

  return {
    ok: true, hoy, cliente: cliente.nombre,
    fase: {
      id: fase.id, fecha_inicio: fase.fecha_inicio || null,
      nombre: nombreFase(fase.nombre), objetivo: objetivoCliente(fase.objetivo),
      semanas: fase.semanas, semana_actual: semanaDeFase(fase, hoy), hasta: fase.fecha_inicio ? finDeFase(fase) : null,
      dias_semana: fase.dias_semana || [],
    },
    dias,
    // Las rutinas de la semana, con la regla del Dash (armarDash): los días de
    // fuerza del ciclo menos los de ausencia, y las terminadas (sin bloques).
    rutinas_semana: {
      planeadas: dias.filter(d => (fase.dias_semana || []).map(String).includes(String(d.dia)) && !d.ausencia).length,
      hechas: sesiones.filter(x => x.estado === 'completada' && x.fecha >= dias[0].fecha && x.fecha <= dias[dias.length - 1].fecha
        && !(x.rutina_id && lista.some(r => r.id === x.rutina_id && esComplementaria(r)))).length,
    },
    // Las rutinas de fuerza que ya TERMINÓ hoy (sin los bloques aparte): la
    // app avisa antes de empezar una segunda el mismo día.
    hechas_hoy: sesiones.filter(x => x.fecha === hoy && x.estado === 'completada' && x.rutina_id)
      .map(x => lista.find(r => r.id === x.rutina_id)).filter(r => r && !esComplementaria(r))
      .map(r => ({ id: r.id, nombre: r.nombre })),
    // Las partes de cada rutina (Movilidad, Fuerza, Estirar), en orden.
    partes: Object.fromEntries(lista.map(r => [r.id, partesDeRutina((filasDe[r.id] || []).slice().sort((x, y) => (x.orden || 0) - (y.orden || 0))
      .map(x => ({ ...x, ejercicio: { tipo: tipoEj[String(x.ejercicio_id)] } })))])),
    // La huella de cada rutina: [ejercicio, nombre, series, reps], en su orden.
    huella: lista.map(r => ({ id: r.id, nombre: r.nombre,
      ejercicios: (filasDe[r.id] || []).slice().sort((x, y) => (x.orden || 0) - (y.orden || 0))
        .map(x => [String(x.ejercicio_id), nombreEj[String(x.ejercicio_id)] || '', x.series == null ? null : x.series, x.reps == null ? null : String(x.reps)]) })),
    extra: { detalle: extraSemana, bono: bonoExtra(extraSemana), penal: penalSemana },
    // Rutinas que no cupieron en el calendario: el coach armó más días de
    // entreno que días declaró en la fase. Se muestran igual, sueltas, en vez
    // de desaparecer sin que nadie se entere.
    // Los bloques complementarios con días van en su día, no aquí.
    // Las de respaldo no son sueltas: van aparte (`respaldo`).
    sueltas: lista.filter(r => !esRespaldo(r) && !Object.values(porDia).some(x => x && x.id === r.id) && !(esComplementaria(r) && diasDeRutina(r).length))
      .map(r => ({ id: r.id, nombre: r.nombre, tipo: r.tipo_sesion, ejercicios: conteo[r.id] || 0 })),
    // Plan B: las rutinas de respaldo que le dejó el coach (sin día).
    respaldo: lista.filter(esRespaldo).map(r => ({ id: r.id, nombre: r.nombre, descripcion: r.descripcion || null,
      minutos: minDe[r.id] || r.duracion_estimada_min || null, ejercicios: conteo[r.id] || 0 })),
    // Los videos que pidió el coach y todavía no llegan; `hoy`: ese ejercicio
    // está en lo que toca hoy (ahí se recuerda grabarlo). Si el ejercicio ya
    // no está en su ciclo, no se le pide (queda en pausa: el pedido y su
    // historia siguen en el CRM, y si el ejercicio vuelve, vuelve a salir).
    // Los pedidos escritos a mano (sin ejercicio de la galería) se quedan.
    videos: await (async () => {
      const d = dias.find(x => x.es_hoy);
      const hoyEjs = new Set([...(d && d.rutina ? [d.rutina.id] : []), ...(d ? d.complementarias.map(c => c.id) : [])]
        .flatMap(id => [...(ejsDe[id] || [])]));
      const delCiclo = new Set(Object.values(ejsDe).flatMap(st => [...st]));
      // Un video pedido de una ficha que se cambió por otra en sus rutinas
      // cuenta como de la nueva (no queda en pausa).
      const aNueva = aFichaNueva(await fichasAnteriores([...delCiclo]).catch(() => ({})));
      const suId = (v) => v.ejercicio_id ? (aNueva[String(v.ejercicio_id)] || String(v.ejercicio_id)) : null;
      return (await videosPedidos(cliente).catch(() => []))
        .filter(v => !v.ejercicio_id || delCiclo.has(suId(v)))
        .map(v => ({ ...v, hoy: !!(v.ejercicio_id && hoyEjs.has(suId(v))) }));
    })(),
  };
}

// ── VIDEOS QUE PIDIÓ EL COACH ───────────────────────────────────────────
// Tabla `videos_tecnica` del CRM (videos-tecnica.js). El video no se sube a
// la app: se manda por WhatsApp. Aquí solo se recuerda grabarlo. Pendiente =
// lo último de ese ejercicio sigue «pedido»; cuando el coach lo marca como
// llegado o revisado, deja de salir. Si se lo pidió de nuevo tras revisarlo,
// trae la nota de qué corregir y cuántas veces van.
async function videosPedidos(cliente) {
  // Con nota_retirada_en (el coach retiró el «Qué corregir» desde el CRM); si
  // esa columna todavía no existe, se pide como antes.
  const cols = 'id,ejercicio_id,ejercicio_nombre,estado,pedido_en,pedido_de,nota,created_at';
  const filtro = `&cliente_id=eq.${cliente.id}&order=pedido_en.asc`;
  const filas = await sb(`videos_tecnica?select=${cols},nota_retirada_en${filtro}`)
    .catch(() => sb(`videos_tecnica?select=${cols}${filtro}`)).catch(() => []);
  if (!Array.isArray(filas) || !filas.length) return [];
  const clave = (f) => f.ejercicio_id ? String(f.ejercicio_id) : `n:${String(f.ejercicio_nombre || '').toLowerCase()}`;
  const ult = {};
  filas.forEach(f => {
    const k = clave(f), u = ult[k];
    if (!u || String(f.pedido_en) > String(u.pedido_en) || (f.pedido_en === u.pedido_en && String(f.created_at) > String(u.created_at))) ult[k] = f;
  });
  const porId = Object.fromEntries(filas.map(f => [f.id, f]));
  return Object.values(ult).filter(f => f.estado === 'pedido').map(f => {
    let vez = 1, antes = f.pedido_de ? porId[f.pedido_de] : null;
    const corregir = antes && (antes.estado === 'mejorar' || antes.estado === 'mal') && antes.nota && !antes.nota_retirada_en ? antes.nota : null;
    for (let a = antes; a && vez < 20; a = a.pedido_de ? porId[a.pedido_de] : null) vez++;
    return { id: f.id, ejercicio_id: f.ejercicio_id || null, nombre: f.ejercicio_nombre || 'Ejercicio', pedido_en: f.pedido_en, corregir, vez };
  });
}

// El video pendiente de cada ejercicio de la rutina (por id o por nombre).
function videoDe(videos, ejercicio) {
  if (!videos.length || !ejercicio) return null;
  const nombres = [ejercicio.alias, ejercicio.nombre].filter(Boolean).map(x => String(x).toLowerCase());
  const v = videos.find(x => x.ejercicio_id && String(x.ejercicio_id) === String(ejercicio.id))
    || videos.find(x => !x.ejercicio_id && nombres.includes(String(x.nombre).toLowerCase()));
  return v ? { pedido_en: v.pedido_en, corregir: v.corregir, vez: v.vez } : null;
}

// Qué sesión de la semana cuenta para cada día del plan.
//
// Antes se buscaba por FECHA: una sesión contaba solo si caía el mismo día que
// su rutina. Pero la gente mueve los días. Si el Push del lunes se hacía el
// martes, el lunes salía sin hacer y el martes (que tocaba Lower) también: la
// semana decía cero cuando había entrenado. Ahora:
//   1. primero, cada día se queda con la sesión de SU rutina en SU fecha;
//   2. lo que sobra se reparte, por rutina, en el primer día de esa rutina que
//      siga libre. Con A-B-A-B, la segunda A de la semana va a la segunda A.
// Una sesión sin rutina de la semana (una rutina suelta, un extra) no ocupa
// ningún día: no es la que tocaba.
// LO TERMINADO PRIMERO: antes, una sesión a medias en su fecha (marcó las
// series y el «Terminar» no llegó) se quedaba el día aunque después hiciera
// esa misma rutina COMPLETA otro día: el martes seguía «a medias» y el Lower
// terminado el miércoles no contaba en ninguna parte (caso real: lo volvió a
// marcar todo y «no se guardó»). Ahora se reparte por estado: primero lo
// terminado (en su fecha y luego en el primer día libre de esa rutina),
// después lo que quedó a medias, y al final lo saltado.
export function asignarSesiones(huecos, sesiones) {
  const out = huecos.map(() => null);
  const usadas = new Set();
  const peso = (s) => (s.estado === 'completada' ? 0 : s.estado === 'en_curso' ? 1 : 2);
  const ordenadas = (sesiones || []).slice()
    .sort((a, b) => peso(a) - peso(b) || String(a.fecha).localeCompare(String(b.fecha)));
  [0, 1, 2].forEach(nivel => {
    const delNivel = ordenadas.filter(x => peso(x) === nivel);
    huecos.forEach((h, i) => {
      if (!h.rutinaId || out[i]) return;
      const s = delNivel.find(x => !usadas.has(x.id) && x.rutina_id === h.rutinaId && x.fecha === h.fecha);
      if (s) { out[i] = s; usadas.add(s.id); }
    });
    delNivel.forEach(s => {
      if (usadas.has(s.id) || !s.rutina_id) return;
      const i = huecos.findIndex((h, j) => !out[j] && h.rutinaId === s.rutina_id);
      if (i >= 0) { out[i] = s; usadas.add(s.id); }
    });
  });
  return out;
}

// ── UNA RUTINA ────────────────────────────────────────────────────────────
async function verRutina(cliente, rutinaId, hoy) {
  if (!rutinaId) return { ok: false, motivo: 'sin_id' };
  // Que la rutina sea SUYA. Sin esto, mandando un id a mano se leería la
  // rutina de cualquier otro cliente.
  const rr = await sb(`rutinas?select=id,nombre,descripcion,tipo_sesion,duracion_estimada_min,fase_id,cliente_id,visible_cliente`
    + `&id=eq.${encodeURIComponent(rutinaId)}&cliente_id=eq.${cliente.id}&limit=1`);
  const rutina = Array.isArray(rr) ? rr[0] : null;
  if (!rutina) return { ok: false, motivo: 'no_es_suya' };
  // Que sea suya no basta: tiene que estar ENVIADA. Con el id a mano se
  // podría abrir una rutina que el coach todavía está armando.
  if (!(await rutinaEnviada(rutina))) return { ok: false, motivo: 'no_enviada' };

  // `descanso_entre_seg` (el descanso corto entre estaciones de un circuito)
  // llegó con una migración. Si la base aún no la tiene, PostgREST rechaza la
  // consulta entera; en ese caso se pide sin ella en vez de dejar al cliente
  // sin rutina.
  const bloques = await sb(`rutina_bloques?select=id,nombre,tipo,vueltas,descanso_seg,descanso_entre_seg,orden,notas`
    + `&rutina_id=eq.${rutina.id}&order=orden.asc`)
    .catch(() => sb(`rutina_bloques?select=id,nombre,tipo,vueltas,descanso_seg,orden,notas`
      + `&rutina_id=eq.${rutina.id}&order=orden.asc`));
  // `momento`: la parte de la rutina que eligió el coach (calentamiento,
  // principal, enfriamiento). Sin la columna todavía, se decide por el tipo.
  const camposRE = 'id,bloque_id,ejercicio_id,orden,series,reps,peso_objetivo,rir,tempo,descanso_seg,notas';
  const res = await sb(`rutina_ejercicios?select=${camposRE},momento&rutina_id=eq.${rutina.id}&order=orden.asc`)
    .catch(() => sb(`rutina_ejercicios?select=${camposRE}&rutina_id=eq.${rutina.id}&order=orden.asc`));
  const lista = Array.isArray(res) ? res : [];
  if (!lista.length) {
    return { ok: true, rutina: { ...limpiarRutina(rutina), bloques: [], ejercicios: [] } };
  }

  const ids = [...new Set(lista.map(x => x.ejercicio_id))].join(',');
  // Con los errores comunes (migraciones/ejercicios-errores.sql en el CRM);
  // sin la columna todavía, se piden sin ellos.
  // Articulaciones y «también mejora» (cualidades) van si la base ya tiene
  // esas columnas; si no, la ficha sale como antes.
  const ejs = await sb(`ejercicios?select=${CAMPOS_EJERCICIO},errores_tecnicos,articulaciones,cualidades&id=in.(${ids})`)
    .catch(() => sb(`ejercicios?select=${CAMPOS_EJERCICIO},errores_tecnicos&id=in.(${ids})`))
    .catch(() => sb(`ejercicios?select=${CAMPOS_EJERCICIO}&id=in.(${ids})`));
  const porId = {};
  (Array.isArray(ejs) ? ejs : []).forEach(e => { porId[e.id] = completarMusculos(e); });

  // Cuánto dura: el tiempo sugerido, el mismo cálculo que ve el coach.
  let minutos = null;
  try {
    const est = segundosRutina(lista.map(x => ({ ...x, nombre_ej: porId[x.ejercicio_id] ? (porId[x.ejercicio_id].alias || porId[x.ejercicio_id].nombre) : null })),
      Array.isArray(bloques) ? bloques : []);
    const m = await minutosDeRutinas(sb, cliente.id, [rutina.id]).catch(() => ({}));
    minutos = m[rutina.id] || minutosSugeridos(est) || null;
  } catch (e) { minutos = null; }

  // Lo último que levantó en cada ejercicio: es lo que de verdad se mira
  // antes de cargar la barra. Se lee de SUS sesiones, no de las de nadie más.
  //
  // Sin contar la sesión de HOY de esta misma rutina. Si se cerró la app a
  // mitad del entreno y se vuelve a entrar, "la última vez" era lo que acababa
  // de marcar hace diez minutos: la columna «Antes» se copiaba a sí misma y
  // el peso sugerido era el de hoy, no el de la semana pasada.
  const deHoy = await sb(`sesiones?select=id&cliente_id=eq.${cliente.id}`
    + `&rutina_id=eq.${rutina.id}&fecha=eq.${hoy}&limit=1`);
  const [ultimas, cardio] = await Promise.all([
    ultimasSeries(cliente.id, [...new Set(lista.map(x => x.ejercicio_id))],
      { excluirSesion: Array.isArray(deHoy) && deHoy[0] ? deHoy[0].id : null }),
    // El cardio que le dejaste para después de la fuerza hoy.
    cardioDespues(cliente, hoy).catch(() => []),
  ]);
  // Lo que no tiene nada en la app: lo último que hizo en Trainerize.
  const sinNada = [...new Set(lista.map(x => x.ejercicio_id))].filter(id => !ultimas[id] && porId[id]).map(id => porId[id]);
  Object.assign(ultimas, await ultimosDeTrainerize(cliente.id, sinNada).catch(() => ({})));
  // El comentario del coach de cada ejercicio y lo que él le contestó.
  const comentarios = await comentariosDe(cliente, [...new Set(lista.map(x => x.ejercicio_id))]).catch(() => ({}));
  const videos = await videosPedidos(cliente).catch(() => []);
  // Los pedidos de la ficha que esta reemplazó cuentan como de esta.
  const aNuevaV = aFichaNueva(await fichasAnteriores([...new Set(lista.map(x => x.ejercicio_id))]).catch(() => ({})));
  videos.forEach(v => { if (v.ejercicio_id && aNuevaV[String(v.ejercicio_id)]) v.ejercicio_id = aNuevaV[String(v.ejercicio_id)]; });

  return {
    ok: true, hoy, cardio,
    rutina: {
      ...limpiarRutina(rutina),
      ...(minutos ? { minutos } : {}),
      bloques: (Array.isArray(bloques) ? bloques : []).map(b => ({
        id: b.id, nombre: b.nombre, tipo: b.tipo, vueltas: b.vueltas,
        descanso_seg: b.descanso_seg, descanso_entre_seg: b.descanso_entre_seg ?? null,
        notas: b.notas,
      })),
      ejercicios: lista.map(x => ({
        id: x.id, bloque_id: x.bloque_id, orden: x.orden, ...(x.momento ? { momento: x.momento } : {}),
        series: x.series, reps: x.reps, peso_objetivo: x.peso_objetivo,
        rir: x.rir, tempo: x.tempo, descanso_seg: x.descanso_seg, notas: x.notas,
        ejercicio: porId[x.ejercicio_id] || { id: x.ejercicio_id, nombre: 'Ejercicio' },
        ultima_vez: ultimas[x.ejercicio_id] || null,
        ...(comentarios[x.ejercicio_id] ? { coach: comentarios[x.ejercicio_id] } : {}),
        ...(videoDe(videos, porId[x.ejercicio_id]) ? { video_pedido: videoDe(videos, porId[x.ejercicio_id]) } : {}),
      })),
    },
  };
}

// ── LO QUE HIZO ESE DÍA (solo lectura) ──────────────────────────────────
// Una rutina ya hecha otro día, tal como quedó: la sesión de esa fecha y sus
// series marcadas, agrupadas por ejercicio en el orden de la rutina. Solo
// lee: no crea ni toca ninguna sesión.
async function verHecha(cliente, rutinaId, fecha, hoy) {
  if (!rutinaId || !/^\d{4}-\d{2}-\d{2}$/.test(String(fecha || '')) || fecha > hoy) return { ok: false, motivo: 'sin_datos' };
  const id = encodeURIComponent(rutinaId);
  const rr = await sb(`rutinas?select=id,nombre&id=eq.${id}&cliente_id=eq.${cliente.id}&limit=1`);
  const rutina = Array.isArray(rr) ? rr[0] : null;
  if (!rutina) return { ok: false, motivo: 'no_es_suya' };
  const ss = await sb(`sesiones?select=id,estado,rpe,notas_cliente,fecha,duracion_seg&cliente_id=eq.${cliente.id}&rutina_id=eq.${id}&fecha=eq.${fecha}&limit=1`);
  const ses = Array.isArray(ss) ? ss[0] : null;
  const limpia = { id: rutina.id, nombre: limpiarRutina(rutina).nombre || rutina.nombre };
  if (!ses) return { ok: true, rutina: limpia, sesion: null, ejercicios: [] };
  const series = await sb(`series_log?select=*&sesion_id=eq.${ses.id}&completada=is.true&order=serie_num.asc`).catch(() => []);
  const lista = Array.isArray(series) ? series : [];
  const res = await sb(`rutina_ejercicios?select=id,ejercicio_id,orden&rutina_id=eq.${id}`).catch(() => []);
  const ordenRE = new Map((Array.isArray(res) ? res : []).map(x => [x.id, Number(x.orden) || 0]));
  const ids = [...new Set(lista.map(s => s.ejercicio_id).filter(Boolean))];
  const ejs = ids.length ? await sb(`ejercicios?select=id,nombre,alias&id=in.(${ids.join(',')})`).catch(() => []) : [];
  const porId = new Map((Array.isArray(ejs) ? ejs : []).map(e => [e.id, e]));
  const grupos = new Map();
  lista.forEach((s, i) => {
    const k = s.rutina_ejercicio_id || `e:${s.ejercicio_id}`;
    if (!grupos.has(k)) grupos.set(k, { orden: ordenRE.has(s.rutina_ejercicio_id) ? ordenRE.get(s.rutina_ejercicio_id) : 1e6 + i, ejercicio: porId.get(s.ejercicio_id) || { id: s.ejercicio_id, nombre: 'Ejercicio' }, series: [] });
    grupos.get(k).series.push({ serie_num: s.serie_num, reps: s.reps, peso: s.peso, unidad: s.unidad || 'kg', ...(s.rir != null ? { rir: s.rir } : {}) });
  });
  const ejercicios = [...grupos.values()].sort((a, b) => a.orden - b.orden).map(({ ejercicio, series: sr }) => ({
    ejercicio: { id: ejercicio.id, nombre: ejercicio.nombre, alias: ejercicio.alias || null },
    series: sr.sort((a, b) => (a.serie_num || 0) - (b.serie_num || 0)),
  }));
  return {
    ok: true, rutina: limpia,
    sesion: { fecha: ses.fecha, estado: ses.estado, rpe: ses.rpe ?? null, duracion_seg: ses.duracion_seg ?? null, notas: ses.notas_cliente || null },
    ejercicios,
  };
}

// ── COMENTARIO DEL COACH ─────────────────────────────────────────────────
// Lo que el coach le escribe sobre un ejercicio desde el CRM (tabla
// `comentarios_coach`, migraciones/comentarios-coach.sql del CRM), pegado al
// cliente y al ejercicio: sigue en el ciclo nuevo sin copiar nada.
//   · siempre   → el «Siempre presente» vigente (uno por ejercicio).
//   · puntuales → los «Para la próxima vez»; los sin leer llevan el circulito.
//   · notas     → lo que el cliente le escribió de ese ejercicio (la conversación).
// Sin la tabla, no llega nada y la app sigue como siempre.
async function comentariosDe(cliente, ejIds) {
  if (!ejIds.length) return {};
  // Lo que le escribiste en la ficha que esta reemplazó sigue saliendo aquí.
  const aNueva = aFichaNueva(await fichasAnteriores(ejIds).catch(() => ({})));
  const ids = [...new Set([...ejIds.map(String), ...Object.keys(aNueva)])].map(encodeURIComponent).join(',');
  const [cs, ns] = await Promise.all([
    sb(`comentarios_coach?select=id,ejercicio_id,tipo,texto,creado_en,leido_en&cliente_id=eq.${cliente.id}`
      + `&ejercicio_id=in.(${ids})&quitado_en=is.null&order=creado_en.asc`).catch(() => []),
    // Las más recientes (desc + límite) y luego en orden de conversación.
    sb(`notas_entreno?select=id,ejercicio_id,texto,created_at&cliente_id=eq.${cliente.id}`
      + `&ejercicio_id=in.(${ids})&order=created_at.desc&limit=300`).then(x => (Array.isArray(x) ? x.reverse() : [])).catch(() => []),
  ]);
  const out = {};
  const de = (id0) => { const id = aNueva[id0] || id0; return out[id] || (out[id] = { siempre: null, puntuales: [], notas: [] }); };
  (Array.isArray(cs) ? cs : []).forEach(c => {
    const x = de(c.ejercicio_id);
    const f = { id: c.id, texto: c.texto, creado_en: c.creado_en, leido_en: c.leido_en || null };
    if (c.tipo === 'siempre') x.siempre = f; else if (c.tipo === 'puntual') x.puntuales.push(f);
  });
  // Lote 30: lo que el cliente escribió se ve SIEMPRE en la conversación del
  // ejercicio, aunque el coach todavía no haya contestado.
  (Array.isArray(ns) ? ns : []).forEach(n => { if (n.ejercicio_id) de(n.ejercicio_id).notas.push({ id: n.id, texto: n.texto, creado_en: n.created_at }); });
  Object.values(out).forEach(x => { x.puntuales = x.puntuales.slice(-20); x.notas = x.notas.slice(-20); });
  return out;
}

// El cliente abrió la conversación: sus «Para la próxima vez» quedan leídos.
async function marcarComentariosLeidos(cliente, cuerpo) {
  const ids = (Array.isArray(cuerpo.ids) ? cuerpo.ids : []).map(String).filter(x => /^[0-9a-f-]{8,40}$/i.test(x)).slice(0, 50);
  if (!ids.length) return { ok: true, leidos: 0 };
  try {
    const r = await sb(`comentarios_coach?id=in.(${ids.join(',')})&cliente_id=eq.${cliente.id}&leido_en=is.null`, {
      method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ leido_en: new Date().toISOString() }),
    });
    return { ok: true, leidos: Array.isArray(r) ? r.length : 0 };
  } catch (e) { return { ok: false, motivo: 'sin_tabla' }; }
}
// notas_coach no está en el select, pero se recorta igual por si alguien
// añade un '*' más adelante.
function limpiarRutina(r) {
  return { id: r.id, nombre: r.nombre, descripcion: r.descripcion, tipo: r.tipo_sesion, minutos: r.duracion_estimada_min };
}

// ── LO QUE YA HA LEVANTADO EN CADA EJERCICIO ────────────────────────────
// Tres cosas distintas, y las tres hacen falta:
//
//   · `ultima_vez`  — la sesión más reciente. Es lo que prerrellena los
//     campos y lo que se mira de reojo entre serie y serie.
//   · `record`      — lo máximo que ha levantado NUNCA en ese ejercicio.
//     Sin esto no hay nada que batir, y batir algo es lo que hace que la
//     gente cargue más.
//   · `historial`   — las últimas sesiones, serie a serie, para ver la
//     progresión y no una foto suelta.
//
// Son DOS consultas pase lo que pase, no una por ejercicio: primero las
// fechas de sus sesiones y luego todas las series de esos ejercicios. El
// tope de 400 sesiones son más de dos años entrenando cinco días por
// semana; pasado eso el récord se calcula sobre lo reciente, que es lo que
// importa, y la consulta no crece sin freno.
const TOPE_SESIONES = 400;
const TOPE_HISTORIAL = 12;

// ── FICHAS REPETIDAS QUE SE CAMBIARON EN SUS RUTINAS ────────────────────
// Desde la Galería del CRM, una ficha repetida se cambia en las rutinas por
// la que se dejó: la vieja queda archivada con \`duplicado_de\` = la nueva.
// Sus series siguen guardadas con el id viejo, así que la «última vez», el
// récord y el historial de la nueva juntan los dos. { nuevaId: [fichas viejas] }
// Al revés: { idVieja: idNueva }.
const aFichaNueva = (viejas) => Object.fromEntries(Object.entries(viejas).flatMap(([nueva, l]) => l.map(f => [String(f.id), nueva])));
async function fichasAnteriores(ejercicioIds) {
  if (!ejercicioIds.length) return {};
  let filas;
  try {
    filas = await sb(`ejercicios?select=id,nombre,alias,duplicado_de&archivado=is.true&duplicado_de=in.(${ejercicioIds.join(',')})`);
  } catch (e) { return {}; }   // si falla, cada ficha con lo suyo (como antes)
  const out = {};
  (Array.isArray(filas) ? filas : []).forEach(f => {
    if (!f.duplicado_de || String(f.id) === String(f.duplicado_de)) return;
    (out[f.duplicado_de] || (out[f.duplicado_de] = [])).push(f);
  });
  return out;
}

async function ultimasSeries(clienteId, ejercicioIds, { excluirSesion = null } = {}) {
  if (!ejercicioIds.length) return {};
  // Las fichas viejas de cada una: sus series cuentan como de la nueva.
  const aNueva = aFichaNueva(await fichasAnteriores(ejercicioIds));
  const todosIds = [...new Set([...ejercicioIds.map(String), ...Object.keys(aNueva)])];
  const ses = await sb(`sesiones?select=id,fecha&cliente_id=eq.${clienteId}`
    + `&order=fecha.desc&limit=${TOPE_SESIONES}`);
  // Al cerrar hace falta saber cómo estaba el récord ANTES de hoy: con la
  // sesión de hoy dentro, todo lo de hoy sería siempre el récord.
  const lista = (Array.isArray(ses) ? ses : []).filter(x => x.id !== excluirSesion);
  if (!lista.length) return {};

  const fechaDe = {};
  lista.forEach(s => { fechaDe[s.id] = s.fecha; });

  // Por tandas de sesiones y de mil en mil: Supabase corta cada respuesta en
  // 1.000 filas SIN avisar y sin orden, así que con meses de historial unos
  // ejercicios se quedaban sin «última vez» al azar. Y cientos de ids en una
  // sola URL pasan del largo que aguanta.
  const logs = [];
  for (let i = 0; i < lista.length; i += 120) {
    const ids = lista.slice(i, i + 120).map(s => s.id).join(',');
    logs.push(...await todas(`series_log?select=ejercicio_id,sesion_id,serie_num,reps,peso,unidad`
      + `&sesion_id=in.(${ids})&ejercicio_id=in.(${todosIds.join(',')})`
      + `&completada=is.true&order=id`));
  }

  // Primero se agrupa por ejercicio y fecha: una sesión del mismo día es una
  // entrada del historial.
  const porEjercicio = {};
  logs.forEach(l => {
    const fecha = fechaDe[l.sesion_id];
    if (!fecha) return;
    const id = aNueva[l.ejercicio_id] || l.ejercicio_id;
    const dias = porEjercicio[id] || (porEjercicio[id] = {});
    (dias[fecha] || (dias[fecha] = [])).push(l);
  });

  const out = {};
  Object.entries(porEjercicio).forEach(([ejercicioId, dias]) => { out[ejercicioId] = resumenDeDias(dias); });
  return out;
}

// ── LO QUE SE TRAJO DE TRAINERIZE, PARA LO QUE NO TIENE HISTORIAL ───────
// De Trainerize solo entraron como series las sesiones de las últimas
// semanas. Lo de ciclos anteriores quedó en la foto del export
// (`trainerize_resumen.datos.rutinas[].ejercicios[]`: `fecha` y `hist` =
// [[reps, kg], …]). Si un ejercicio de hoy no tiene NADA en la app, su «última
// vez» sale de ahí, emparejado por el nombre de Trainerize. Solo lectura: no
// se escribe nada y lo marcado en la app siempre manda.
const normNombre = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

async function ultimosDeTrainerize(clienteId, ejercicios) {
  if (!ejercicios.length) return {};
  let fotos;
  try {
    fotos = await sb(`trainerize_resumen?select=exportado,datos&cliente_id=eq.${clienteId}&order=exportado.desc&limit=10`);
  } catch (e) { return {}; }   // sin la tabla (o sin fotos) no hay nada que añadir
  // Por nombre, el registro más nuevo de todos los exports.
  const porNombre = {};
  (Array.isArray(fotos) ? fotos : []).forEach(f => {
    ((f.datos && f.datos.rutinas) || []).forEach(r => (r.ejercicios || []).forEach(e => {
      // Los de tiempo traen segundos donde van las reps; los ⚠ son registros
      // raros que la carga ya dejó fuera del historial.
      if (e.tiempo || !e.fecha || !Array.isArray(e.hist) || /⚠/.test(e.ultimo || '')) return;
      const k = normNombre(e.alias);
      if (k && (!porNombre[k] || e.fecha > porNombre[k].fecha)) porNombre[k] = { fecha: e.fecha, hist: e.hist };
    }));
  });
  const out = {};
  // La ficha de hoy y, si reemplazó a otra en sus rutinas, la vieja.
  const viejas = await fichasAnteriores(ejercicios.map(e => e.id)).catch(() => ({}));
  ejercicios.forEach(ej => {
    const t = [ej, ...(viejas[ej.id] || [])].map(f => porNombre[normNombre(f.alias)] || porNombre[normNombre(f.nombre)]).find(Boolean);
    if (!t) return;
    const series = t.hist
      .map((a, i) => ({ serie_num: i + 1, reps: Array.isArray(a) ? a[0] : null, peso: Array.isArray(a) ? a[1] : null, unidad: 'kg' }))
      .filter(x => Number(x.reps) > 0);
    if (series.length) out[ej.id] = resumenDeDias({ [t.fecha]: series });
  });
  return out;
}

// Lo de UN ejercicio a partir de sus series agrupadas por fecha
// ({ 'aaaa-mm-dd': [{ serie_num, reps, peso, unidad }] }): la última vez,
// el récord y el historial. Lo usan las series de la app y lo que se trajo
// de Trainerize.
function resumenDeDias(dias) {
  const fechas = Object.keys(dias).sort().reverse();   // la más nueva primero
  const sesion = (f) => ({
    fecha: f,
    series: dias[f]
      .slice().sort((a, b) => a.serie_num - b.serie_num)
      .map(s => ({ serie: s.serie_num, reps: s.reps, peso: s.peso, unidad: s.unidad })),
  });

  const ultima = sesion(fechas[0]);
  // `mejor_peso` de la última sesión: es lo que prerrellena el campo. No es
  // el récord — se llamaba así y confundía. Va con SU unidad: si la última
  // vez fue en libras, la app lo sabe y abre el ejercicio en libras.
  let mejor = null;
  ultima.series.forEach(s => {
    const kg = aKg(s.peso, s.unidad);
    if (kg != null && kg > 0 && (!mejor || kg > mejor.kg)) mejor = { kg, peso: Number(s.peso), unidad: s.unidad || 'kg' };
  });
  ultima.mejor_peso = mejor ? mejor.peso : null;
  ultima.unidad = mejor ? mejor.unidad : ((ultima.series[0] && ultima.series[0].unidad) || 'kg');

  // El récord: el peso más alto de toda su historia y, con ESE peso, las
  // reps más altas. Así "60 kg × 8" es una marca real y no el peso de un
  // día mezclado con las reps de otro. Se compara en kg: 50 lb no le gana
  // a 40 kg aunque el número sea más grande.
  let record = null;
  fechas.forEach(f => {
    dias[f].forEach(s => {
      const cand = marcaDe(s, f);
      if (cand && superaMarca(cand, record)) record = cand;
    });
  });

  return {
    ...ultima,
    record,
    // Cuántas veces lo ha hecho en total, aunque solo se manden las últimas.
    veces: fechas.length,
    historial: fechas.slice(0, TOPE_HISTORIAL).map(sesion),
  };
}

// ¿La sesión que se acaba de cerrar batió algún récord? Se calcula DESPUÉS
// de guardar las series, comparando lo de hoy contra lo de antes de hoy.
// Es lo que convierte "terminaste" en "levantaste más que nunca".
// Una marca: peso (en su unidad), reps y el peso pasado a kg para comparar.
function marcaDe(s, fecha = null) {
  const reps = Number(s.reps);
  if (!Number.isFinite(reps) || reps <= 0) return null;
  const kg = aKg(s.peso, s.unidad);
  const conPeso = kg != null && kg > 0;
  return { peso: conPeso ? Number(s.peso) : null, reps, unidad: s.unidad || 'kg', kg: conPeso ? kg : null, ...(fecha ? { fecha } : {}) };
}
// ¿`a` supera a `b`? Más peso gana; con el mismo peso (±10 g, por el redondeo
// de lb a kg), más reps. Sin peso (dominadas, planchas): más reps.
export function superaMarca(a, b) {
  if (!b) return true;
  if (a.kg != null && (b.kg == null || a.kg > b.kg + 0.01)) return true;
  const mismoPeso = a.kg != null ? (b.kg != null && Math.abs(a.kg - b.kg) <= 0.01) : b.kg == null;
  return mismoPeso && a.reps > b.reps;
}

export function recordsBatidos(antes, series) {
  const mejorDeHoy = {};
  series.forEach(s => {
    const m = marcaDe(s);
    if (m && superaMarca(m, mejorDeHoy[s.ejercicio_id])) mejorDeHoy[s.ejercicio_id] = m;
  });
  const batidos = [];
  Object.entries(mejorDeHoy).forEach(([id, hoy]) => {
    const previo = antes[id];
    const { kg, ...marca } = hoy;
    if (!previo) { batidos.push({ ejercicio_id: id, ...marca, primera_vez: true }); return; }
    const prev = previo.kg !== undefined ? previo : marcaDe(previo);
    if (prev && superaMarca(hoy, prev)) {
      batidos.push({ ejercicio_id: id, ...marca, antes: { peso: previo.peso, reps: previo.reps, unidad: previo.unidad || 'kg' } });
    }
  });
  return batidos;
}

// ═══════════════════════════════════════════════════════════════════════
// FOTOS DE PROGRESO
// ═══════════════════════════════════════════════════════════════════════
// Las fotos viven en un bucket PRIVADO. Nunca sale de aquí una URL que
// funcione sola: cada enlace se firma con service_role y caduca. El archivo
// no pasa por esta función — el navegador lo sube directo al storage con un
// enlace de subida firmado, así que una foto de 8 MB no se come el límite de
// cuerpo de la función ni su tiempo de ejecución.
//
// Todo va acotado al `cliente_id` de quien pregunta, igual que el resto del
// endpoint. No hay ninguna acción que devuelva la foto de otro.

const FOTOS_ACTIVAS = true;
const FOTOS_BUCKET = 'progreso';
// Cinco minutos: suficiente para verlas y demasiado poco para que un enlace
// reenviado siga abriendo mañana.
const FOTO_VER_SEG = 300;
const FOTO_POSES = ['frente', 'lado', 'espalda', 'otra'];
const FOTO_POSE_NOMBRE = { frente: 'De frente', lado: 'De lado', espalda: 'De espalda', otra: 'Otra pose' };
const FOTO_TIPOS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic' };

// El storage de Supabase no está bajo /rest/v1, así que no sirve `sb()`.
// «Content-Type: application/json» solo cuando hay cuerpo: el storage
// rechaza (400) un pedido marcado JSON que llega vacío. Eso era lo que
// hacía fallar la subida de fotos: pedir el permiso de subida no lleva
// cuerpo, y el storage lo devolvía como error.
async function storage(ruta, opts = {}) {
  const r = await fetch(`${CRM_URL}/storage/v1/${ruta}`, {
    ...opts,
    headers: { apikey: CRM_KEY, Authorization: `Bearer ${CRM_KEY}`, ...(opts.body != null ? { 'Content-Type': 'application/json' } : {}), ...(opts.headers || {}) },
  });
  if (!r.ok) throw new Error(`storage ${r.status} ${(await r.text().catch(() => '')).slice(0, 160)}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

const firmarVer = async (ruta) => {
  const r = await storage(`object/sign/${FOTOS_BUCKET}/${ruta}`, {
    method: 'POST', body: JSON.stringify({ expiresIn: FOTO_VER_SEG }),
  });
  // Supabase devuelve la ruta relativa; el cliente necesita la absoluta.
  return r?.signedURL ? `${CRM_URL}/storage/v1${r.signedURL}` : null;
};

async function verFotos(cliente) {
  const filas = await sb(`fotos_progreso?select=id,fecha,pose,ruta,peso_kg,nota`
    + `&cliente_id=eq.${cliente.id}&order=fecha.desc,created_at.desc&limit=200`);
  const lista = Array.isArray(filas) ? filas : [];
  // Las URLs se firman en paralelo: con veinte fotos, en serie son veinte
  // idas y vueltas y la pantalla tarda segundos en aparecer.
  const urls = await Promise.all(lista.map(f => firmarVer(f.ruta).catch(() => null)));
  return {
    ok: true,
    // `ruta` no sale: al cliente no le sirve de nada y es lo único que
    // permitiría pedir un enlace de otra foto.
    fotos: lista.map((f, i) => ({
      id: f.id, fecha: f.fecha, pose: f.pose,
      peso_kg: f.peso_kg, nota: f.nota, url: urls[i],
    })).filter(f => f.url),
    caducan_en_seg: FOTO_VER_SEG,
  };
}

// Paso 1 de subir: el navegador pide permiso y recibe un enlace firmado.
async function pedirSubidaFoto(cliente, cuerpo, hoy) {
  const ext = FOTO_TIPOS[String(cuerpo.tipo || '').toLowerCase()];
  if (!ext) return { ok: false, motivo: 'tipo_no_permitido' };
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(cuerpo.fecha || '') ? cuerpo.fecha : hoy;
  if (fecha > hoy) return { ok: false, motivo: 'fecha_futura' };
  const pose = FOTO_POSES.includes(cuerpo.pose) ? cuerpo.pose : 'frente';

  // La ruta lleva el id del cliente delante: aunque algún día se abran
  // políticas sobre el bucket, "lo mío empieza por mi id" es una regla que
  // se puede escribir. El sufijo aleatorio evita que subir dos veces el
  // mismo día pise la anterior.
  const azar = Math.random().toString(36).slice(2, 10);
  const ruta = `${cliente.id}/${fecha}-${pose}-${azar}.${ext}`;
  let firma;
  try {
    firma = await storage(`object/upload/sign/${FOTOS_BUCKET}/${ruta}`, { method: 'POST' });
  } catch (e) {
    // «Bucket not found» = falta correr sql/fotos-progreso.sql.
    return { ok: false, motivo: /bucket/i.test(e.message) ? 'sin_carpeta' : 'sin_firma', detalle: e.message };
  }
  if (!firma?.url) return { ok: false, motivo: 'sin_firma' };
  return { ok: true, ruta, url: `${CRM_URL}/storage/v1${firma.url}`, fecha, pose };
}

// Paso 2: el archivo ya está arriba, se registra la fila.
async function guardarFoto(cliente, cuerpo, hoy) {
  const ruta = String(cuerpo.ruta || '');
  // Que la ruta sea suya. Sin esto, cualquiera podría registrar como propia
  // una foto de otro pasando su ruta.
  if (!ruta.startsWith(`${cliente.id}/`)) return { ok: false, motivo: 'ruta_ajena' };
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(cuerpo.fecha || '') ? cuerpo.fecha : hoy;
  if (fecha > hoy) return { ok: false, motivo: 'fecha_futura' };

  const peso = aNumero(cuerpo.peso_kg);
  const fila = await sb('fotos_progreso', {
    method: 'POST', headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      user_id: cliente.user_id || undefined,
      cliente_id: cliente.id,
      fecha,
      pose: FOTO_POSES.includes(cuerpo.pose) ? cuerpo.pose : 'frente',
      ruta,
      peso_kg: peso != null && peso > 0 ? peso : null,
      nota: cuerpo.nota ? String(cuerpo.nota).slice(0, 300) : null,
    }),
  }).catch((e) => ({ error: e.message }));
  // 400 con la pose «otra»: la tabla aún no la acepta (sql/fotos-pose-otra.sql).
  if (fila && fila.error) return { ok: false, motivo: cuerpo.pose === 'otra' ? 'falta_pose_otra' : 'no_se_guardo', detalle: fila.error };
  const f = Array.isArray(fila) ? fila[0] : fila;
  if (!f) return { ok: false, motivo: 'no_se_guardo' };
  // Al coach le suena el teléfono como con las medidas: una foto nueva es
  // justo lo que quiere mirar. Si el push falla, la foto ya quedó guardada.
  // Si el coach le puso «fotos» en el calendario ese día, queda hecho solo
  // (como el peso): el recordatorio se va y no hay que marcarlo a mano.
  await marcarEventoFotos(cliente, fecha, hoy);
  await alertarCoach({
    title: `${cliente.nombre} subió una foto de progreso`,
    body: [FOTO_POSE_NOMBRE[f.pose] || f.pose, f.peso_kg != null ? `${String(f.peso_kg).replace('.', ',')} kg` : null, f.nota].filter(Boolean).join(' · '),
    tag: 'ecm-foto', ir: `?seg=${cliente.id}`,
  });
  return { ok: true, foto: { id: f.id, fecha: f.fecha, pose: f.pose, peso_kg: f.peso_kg, nota: f.nota, url: await firmarVer(f.ruta).catch(() => null) } };
}

async function marcarEventoFotos(cliente, fecha, hoy) {
  try {
    const evs = (await eventosDelCliente(cliente.id)).filter(e => e.tipo === 'fotos' && e.visible_cliente !== false);
    for (const ev of evs) {
      const r = await registrarEvento(cliente, { evento_id: ev.id, fecha, hecho: true, sin_alerta: true }, hoy);
      if (r && r.ok) return;
    }
  } catch (e) { /* la foto ya quedó guardada; el registro se puede marcar a mano */ }
}

// Borrar de verdad: la fila Y el archivo. Dejar el archivo sería decirle al
// cliente que la borró cuando sigue ahí.
async function borrarFoto(cliente, cuerpo) {
  const id = String(cuerpo.id || '');
  if (!id) return { ok: false, motivo: 'sin_id' };
  const suyas = await sb(`fotos_progreso?select=id,ruta&id=eq.${encodeURIComponent(id)}`
    + `&cliente_id=eq.${cliente.id}&limit=1`);
  const f = Array.isArray(suyas) ? suyas[0] : null;
  if (!f) return { ok: false, motivo: 'no_es_suya' };

  await sb(`fotos_progreso?id=eq.${f.id}`, { method: 'DELETE' });
  try {
    await storage(`object/${FOTOS_BUCKET}/${f.ruta}`, { method: 'DELETE' });
  } catch (e) {
    // La fila ya no está, así que para el cliente la foto desapareció. El
    // archivo huérfano sale en la consulta del final de migracion-fotos.sql.
  }
  return { ok: true };
}

// ── ESCRITURAS ────────────────────────────────────────────────────────────
// ¿Está enviada esta rutina? Mira su propia bandera y, si no dice nada, la
// de su fase. Se consulta aparte porque hace falta tanto para leerla como
// para abrirle una sesión.
async function rutinaEnviada(rutina) {
  if (rutina.visible_cliente === false) return false;
  if (rutina.visible_cliente === true) return true;
  if (!rutina.fase_id) return false;      // suelta y sin decidir: no se ve
  const f = await sb(`fases?select=visible_cliente,estado&id=eq.${rutina.fase_id}&limit=1`);
  const fase = Array.isArray(f) ? f[0] : null;
  return !!(fase && fase.visible_cliente);
}

async function abrirSesion(cliente, cuerpo, hoy) {
  const rutinaId = cuerpo.rutina_id;
  if (!rutinaId) return { ok: false, motivo: 'sin_id' };
  const rr = await sb(`rutinas?select=id,fase_id,cliente_id,visible_cliente&id=eq.${encodeURIComponent(rutinaId)}&cliente_id=eq.${cliente.id}&limit=1`);
  const rutina = Array.isArray(rr) ? rr[0] : null;
  if (!rutina) return { ok: false, motivo: 'no_es_suya' };
  if (!(await rutinaEnviada(rutina))) return { ok: false, motivo: 'no_enviada' };

  // El schema garantiza una sola sesión por cliente/rutina/fecha: si vuelve a
  // entrar, retoma la que ya tenía en vez de abrir otra.
  // La fecha es la de HOY, salvo que la app mande la de ayer: son series que
  // se marcaron sin señal y suben después de medianoche. Más atrás no, y
  // nunca en el futuro.
  const pedida = /^\d{4}-\d{2}-\d{2}$/.test(String(cuerpo.fecha || '')) ? cuerpo.fecha : null;
  let fecha = (pedida && pedida <= hoy && pedida >= sumarDiasISO(hoy, -1)) ? pedida : hoy;
  // ATRASADA: la entrenó un día que ya pasó y no la anotó. Hasta 7 días
  // atrás (la misma ventana del calendario); el CRM la ve «anotada después».
  if (cuerpo.atrasada && pedida && pedida < hoy && pedida >= sumarDiasISO(hoy, -VENTANA_ATRAS)) fecha = pedida;
  // RETOMAR: la rutina que dejó a medias otro día (sin «Terminar»). Solo se
  // busca la sesión que ya existe en esa fecha (hasta 6 días atrás): nunca
  // se crea una sesión vieja.
  const retomar = !!(cuerpo.retomar && pedida && pedida < hoy && pedida >= sumarDiasISO(hoy, -6));
  if (retomar) fecha = pedida;

  const ya = await sb(`sesiones?select=id,estado,rpe,notas_cliente,fecha,finalizada_en&cliente_id=eq.${cliente.id}`
    + `&rutina_id=eq.${rutina.id}&fecha=eq.${fecha}&limit=1`);
  if (Array.isArray(ya) && ya[0]) {
    // Solo las series que siguen marcadas. Una serie desmarcada se queda en la
    // tabla con completada=false; devolverla hacía que al volver a entrar
    // apareciera otra vez con el check puesto y sin números.
    const series = await sb(`series_log?select=id,rutina_ejercicio_id,ejercicio_id,serie_num,reps,peso,unidad,completada&sesion_id=eq.${ya[0].id}`
      + `&completada=is.true`);
    return { ok: true, sesion: ya[0], series: Array.isArray(series) ? series : [], retomada: true };
  }
  if (retomar) return { ok: false, motivo: 'no_hay' };

  // ¿La dejó a medias otro día? Hoy no tiene sesión de esta rutina, pero la
  // de un día anterior sigue abierta y con series marcadas: la app se la
  // muestra para terminarla en vez de enseñarle la rutina vacía (antes creía
  // que se le había borrado lo que marcó).
  const pendiente = cuerpo.crear === false ? await pendienteDe(cliente.id, rutina.id, fecha, hoy).catch(() => null) : null;

  // Mirar no es entrenar. La app abre la rutina con `crear:false` y solo crea
  // la sesión cuando se marca la primera serie. Antes, curiosear el jueves
  // desde el lunes dejaba una sesión «a medias» del jueves fechada el lunes,
  // que nunca se cerraba y ensuciaba la semana del cliente y el CRM.
  if (cuerpo.crear === false) return { ok: true, sesion: null, series: [], retomada: false, ...(pendiente ? { pendiente } : {}) };

  const creada = await sb('sesiones', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      // El coach dueño. Es obligatorio en la base y la API escribe con la
      // service_role, que no tiene usuario: sin esto el insert fallaba SIEMPRE
      // y ningún cliente podía guardar un entreno (probado en Postgres).
      user_id: cliente.user_id,
      cliente_id: cliente.id, rutina_id: rutina.id, fase_id: rutina.fase_id,
      fecha, semana_iso: semanaISO(fecha), estado: 'en_curso',
      // Quién generó esta fila. Sin esto el CRM no distingue una sesión que
      // el cliente marcó de una que trajo la importación de Trainerize, y
      // acaba diciéndote "lo marcó en su app" sobre historial importado.
      origen: 'cliente',
    }),
  });
  const sesion = Array.isArray(creada) ? creada[0] : creada;
  return { ok: true, sesion, series: [], retomada: false };
}

// La sesión ABIERTA (sin «Terminar») de esta rutina en un día anterior, con
// cuántas series marcó. Hasta 6 días atrás: más viejas ya las cerró solas el
// cron (cerrarOlvidadas). Sin series no cuenta: abrirla para mirar no es
// entrenar.
async function pendienteDe(clienteId, rutinaId, fecha, hoy) {
  const abiertas = await sb(`sesiones?select=id,fecha&cliente_id=eq.${clienteId}&rutina_id=eq.${encodeURIComponent(rutinaId)}`
    + `&estado=eq.en_curso&fecha=lt.${fecha}&fecha=gte.${sumarDiasISO(hoy, -6)}&order=fecha.desc&limit=3`);
  for (const a of (Array.isArray(abiertas) ? abiertas : [])) {
    const series = await sb(`series_log?select=id&sesion_id=eq.${a.id}&completada=is.true`);
    const n = Array.isArray(series) ? series.length : 0;
    if (n > 0) return { fecha: a.fecha, series: n };
  }
  return null;
}

// Que la sesión sea suya antes de escribirle nada.
// ¿Se puede deshacer el «Terminar»? Solo hoy y dentro de las 3 horas
// siguientes al cierre: después, lo que marcó ya es historia.
const REABRIR_MS = 3 * 60 * 60 * 1000;
export const esReabrible = (s, ahora = Date.now()) => !!(s && s.finalizada_en && ahora - Date.parse(s.finalizada_en) < REABRIR_MS);

// REABRIR: el cliente terminó la rutina por error (un toque de más, o la
// cerró sin querer) y quiere volver a ella. La sesión vuelve a «en curso»
// con todas sus series: desde la rutina puede desmarcar lo que no hizo y
// cerrarla otra vez (o dejarla como «no pude entrenar»). Nada se borra.
export async function reabrirSesion(cliente, cuerpo, hoy) {
  const rutinaId = cuerpo.rutina_id;
  if (!rutinaId) return { ok: false, motivo: 'sin_id' };
  // La misma regla de fechas que al abrir: hoy, o ayer (la rutina del lunes
  // que abrió desde «Tu semana» el martes queda fechada el lunes).
  const fecha = (/^\d{4}-\d{2}-\d{2}$/.test(String(cuerpo.fecha || ''))
    && cuerpo.fecha <= hoy && cuerpo.fecha >= sumarDiasISO(hoy, -1)) ? cuerpo.fecha : hoy;
  const ya = await sb(`sesiones?select=id,estado,finalizada_en&cliente_id=eq.${cliente.id}`
    + `&rutina_id=eq.${encodeURIComponent(rutinaId)}&fecha=eq.${fecha}&limit=1`);
  const s = Array.isArray(ya) ? ya[0] : null;
  if (!s) return { ok: false, motivo: 'no_hay' };
  if (s.estado !== 'completada') return { ok: true, sesion_id: s.id, ya_abierta: true };
  if (!esReabrible(s)) return { ok: false, motivo: 'tarde' };
  await sb(`sesiones?id=eq.${s.id}&estado=eq.completada`, {
    method: 'PATCH',
    body: JSON.stringify({ estado: 'en_curso', finalizada_en: null, duracion_seg: null, rpe: null, cerrada_auto: false }),
  });
  return { ok: true, sesion_id: s.id };
}

async function sesionPropia(clienteId, sesionId) {
  if (!sesionId) return null;
  const s = await sb(`sesiones?select=id,cliente_id,rutina_id,iniciada_en&id=eq.${encodeURIComponent(sesionId)}&cliente_id=eq.${clienteId}&limit=1`);
  return Array.isArray(s) ? s[0] : null;
}

async function guardarSerie(cliente, cuerpo) {
  const sesion = await sesionPropia(cliente.id, cuerpo.sesion_id);
  if (!sesion) return { ok: false, motivo: 'no_es_suya' };
  const num = Number(cuerpo.serie_num);
  if (!Number.isFinite(num) || num < 1) return { ok: false, motivo: 'serie_invalida' };

  const fila = {
    sesion_id: sesion.id,
    rutina_ejercicio_id: cuerpo.rutina_ejercicio_id || null,
    ejercicio_id: cuerpo.ejercicio_id,
    serie_num: num,
    reps: aNumero(cuerpo.reps),
    peso: aNumero(cuerpo.peso),
    unidad: cuerpo.unidad === 'lb' ? 'lb' : 'kg',
    rir: cuerpo.rir == null || cuerpo.rir === '' ? null : Number(cuerpo.rir),
    completada: cuerpo.completada !== false,
  };
  if (!fila.ejercicio_id) return { ok: false, motivo: 'sin_ejercicio' };
  // A qué hora la marcó EN SU TELÉFONO. Con la cola sin señal una serie puede
  // llegar al servidor minutos después, y la hora de llegada (created_at)
  // diría mal cuánto tardó entre series. Con esto el coach ve el tiempo real
  // de cada ejercicio, de los descansos y de la rutina entera.
  const marcadaEn = horaDeMarca(cuerpo.marcada_en);

  // Marcar la misma serie dos veces la ACTUALIZA, no la duplica: el cliente
  // corrige el peso que puso mal sin que queden dos filas peleando.
  //
  // La serie se identifica por su LÍNEA de la rutina (rutina_ejercicio_id), no
  // por el ejercicio: si el mismo ejercicio sale dos veces en la rutina (press
  // al principio y otra vez de remate), la serie 1 del segundo pisaba la
  // serie 1 del primero. Por ejercicio solo se busca cuando no hay línea.
  const porLinea = fila.rutina_ejercicio_id
    ? `rutina_ejercicio_id=eq.${encodeURIComponent(fila.rutina_ejercicio_id)}`
    : `ejercicio_id=eq.${encodeURIComponent(fila.ejercicio_id)}&rutina_ejercicio_id=is.null`;
  const previa = await sb(`series_log?select=*&sesion_id=eq.${sesion.id}`
    + `&${porLinea}&serie_num=eq.${num}&limit=1`);
  const antes = Array.isArray(previa) ? previa[0] : null;
  // Corregir el peso de una serie ya marcada no le cambia la hora: la serie
  // se hizo cuando se marcó la primera vez. Desmarcada y vuelta a marcar, sí.
  const conHora = Date.now() - sinColumnaHora > 10 * 60e3 && fila.completada && marcadaEn && !(antes && antes.completada && antes.marcada_en)
    ? { ...fila, marcada_en: marcadaEn } : fila;
  // La columna llega con carga/migracion-tiempos-series.sql; sin ella la
  // serie se guarda igual, sin la hora.
  const escribir = (ruta, metodo) => sb(ruta, {
    method: metodo, headers: { Prefer: 'return=representation' }, body: JSON.stringify(conHora),
  }).catch(e => {
    if (conHora === fila) throw e;
    sinColumnaHora = Date.now();
    return sb(ruta, { method: metodo, headers: { Prefer: 'return=representation' }, body: JSON.stringify(fila) });
  });
  try {
    if (antes) {
      const upd = await escribir(`series_log?id=eq.${antes.id}`, 'PATCH');
      return { ok: true, serie: Array.isArray(upd) ? upd[0] : upd, actualizada: true };
    }
    const ins = await escribir('series_log', 'POST');
    return { ok: true, serie: Array.isArray(ins) ? ins[0] : ins, actualizada: false };
  } catch (e) {
    // La línea de la rutina ya no existe (el coach cambió ese ejercicio
    // mientras el cliente tenía la rutina abierta): la serie se guarda igual,
    // por su ejercicio. Antes fallaba siempre, se quedaba primera en la cola
    // del teléfono y no dejaba terminar la rutina.
    if (fila.rutina_ejercicio_id) {
      try {
        const suelta = { ...fila, rutina_ejercicio_id: null };
        const ins = await sb('series_log', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(suelta) });
        return { ok: true, serie: Array.isArray(ins) ? ins[0] : ins, actualizada: false, sin_linea: true };
      } catch (e2) { /* sigue abajo */ }
    }
    // El servidor no la acepta (no es la señal). Se responde «ok» para que
    // el teléfono la suelte y siga con las demás: así también se destraba un
    // teléfono que todavía tiene la versión anterior de la app (que no sabe
    // apartarla y se quedaba diciendo «Sin señal»). La serie queda anotada en
    // la bitácora de su ficha en el CRM, con sus datos, para no perderla.
    await anotarSerieNoGuardada(cliente, cuerpo, e).catch(() => {});
    return { ok: true, serie: null, no_guardada: true };
  }
}

// La dirección del CRM, solo para el coach (COACH_PUSH_NAME, o «Mauro Morón»).
// Sale de CRM_APP_URL si está en Vercel; si no, de ALLOWED_ORIGINS (el CRM ya
// está ahí para poder hablar con la app): la que no es la app ni el centro de
// recursos, y mejor si dice «crm».
function crmDelCoach(cliente, req) {
  if (normalizeName(cliente.nombre) !== normalizeName(process.env.COACH_PUSH_NAME || 'Mauro Morón')) return { ok: false, motivo: 'no_es_coach' };
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().toLowerCase();
  const cand = [process.env.CRM_APP_URL, ...String(process.env.ALLOWED_ORIGINS || '').split(',')]
    .map(x => String(x || '').trim()).filter(Boolean)
    .map(x => (/^https?:\/\//i.test(x) ? x : `https://${x}`))
    .filter(u => { try { const h = new URL(u).host.toLowerCase(); return h !== host && !/centrorecursos|localhost|127\.0\.0\.1|entrenaconmetodoapp|mealtracker/.test(h); } catch (e) { return false; } });
  const url = process.env.CRM_APP_URL ? cand[0] : (cand.find(u => /crm/i.test(u)) || cand[0]);
  try { return url ? { ok: true, url: new URL(url).origin } : { ok: false, motivo: 'sin_url' }; } catch (e) { return { ok: false, motivo: 'sin_url' }; }
}

const ENTRENO_CLAVE = new Set(['abrir', 'serie', 'cerrar']);
async function anotarFalloEntreno(nombre, accion, motivo, cuerpo, e) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) return;
  const que = { abrir: 'abrir la rutina', serie: 'guardar una serie', cerrar: 'terminar la rutina' }[accion] || accion;
  try {
    await fetch(`${url}/rest/v1/app_errores`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({
        name: String(nombre || '').slice(0, 120), tipo: 'entreno',
        mensaje: `No pudo ${que} (${motivo})`,
        detalle: JSON.stringify({ rutina_id: cuerpo.rutina_id, sesion_id: cuerpo.sesion_id, fecha: cuerpo.fecha, rutina_ejercicio_id: cuerpo.rutina_ejercicio_id, serie_num: cuerpo.serie_num, con_sesion: !!cuerpo.sesion, error: e ? String((e && e.message) || e).slice(0, 300) : undefined }).slice(0, 1500),
        pantalla: `Entrenamiento › ${accion}`,
      }),
    });
  } catch (er) { /* la bitácora nunca rompe lo demás */ }
}

async function anotarSerieNoGuardada(cliente, cuerpo, e) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) return;
  await fetch(`${url}/rest/v1/app_errores`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({
      name: String(cliente.nombre || '').slice(0, 120), tipo: 'serie',
      mensaje: 'Serie que no se pudo guardar (se soltó para que pudiera terminar la rutina)',
      detalle: JSON.stringify({ sesion_id: cuerpo.sesion_id, rutina_ejercicio_id: cuerpo.rutina_ejercicio_id, ejercicio_id: cuerpo.ejercicio_id, serie_num: cuerpo.serie_num, reps: cuerpo.reps, peso: cuerpo.peso, unidad: cuerpo.unidad, error: String((e && e.message) || e || '').slice(0, 300) }).slice(0, 1500),
      pantalla: 'Entrenamiento › serie',
    }),
  });
}

// Si la base todavía no tiene la columna, no se intenta en cada serie: se
// vuelve a probar a los 10 minutos (por si ya se corrió el SQL).
let sinColumnaHora = 0;

// La hora que manda el teléfono, si es creíble: ni del futuro (reloj
// adelantado: se usa la del servidor) ni de hace más de una semana.
function horaDeMarca(v) {
  const t = v ? new Date(v) : null;
  const ahora = Date.now();
  if (!t || !Number.isFinite(t.getTime())) return new Date(ahora).toISOString();
  if (t.getTime() > ahora + 2 * 60e3) return new Date(ahora).toISOString();
  if (t.getTime() < ahora - 7 * 864e5) return null;
  return t.toISOString();
}

async function cerrarSesion(cliente, cuerpo) {
  const sesion = await sesionPropia(cliente.id, cuerpo.sesion_id);
  if (!sesion) return { ok: false, motivo: 'no_es_suya' };
  const ahora = new Date();

  // La duración se mide desde la PRIMERA SERIE marcada, no desde que se abrió
  // la rutina. Abrir no es entrenar: quien mira su rutina a las 6am y entrena
  // a las 7pm tendría una sesión de trece horas, y ese número contamina
  // cualquier promedio que el coach mire después. Si no marcó ninguna serie,
  // no hay duración que reportar — mejor null que un número inventado.
  let dur = null;
  // La hora de la primera serie es la que marcó en el teléfono (marcada_en);
  // las series de antes de esa columna, la de llegada.
  const primeras = await sb(`series_log?select=*&sesion_id=eq.${sesion.id}&completada=is.true`);
  const horas = (Array.isArray(primeras) ? primeras : [])
    .map(x => new Date(x.marcada_en || x.created_at).getTime()).filter(Number.isFinite);
  const inicio = horas.length ? Math.min(...horas) : null;
  const ultimaSerie = horas.length ? Math.max(...horas) : null;
  // La terminó mucho después (la dejó a medias y la cierra horas o días
  // más tarde): el entreno acabó con su última serie, no al tocar «Terminar».
  const tarde = !!(ultimaSerie && ahora - ultimaSerie > 2 * 3600e3);
  if (inicio) dur = Math.max(0, Math.round(((tarde ? ultimaSerie : ahora) - inicio) / 1000));
  // Qué récords batió hoy. Se mira ANTES de marcar la sesión como cerrada
  // porque da igual el estado: lo que cuenta son las series que dejó.
  let records = [];
  if (cuerpo.estado !== 'saltada') {
    try {
      const hoy = await sb(`series_log?select=ejercicio_id,reps,peso,unidad`
        + `&sesion_id=eq.${sesion.id}&completada=is.true`);
      const series = Array.isArray(hoy) ? hoy : [];
      const ids = [...new Set(series.map(x => x.ejercicio_id))];
      if (ids.length) {
        const antes = await ultimasSeries(cliente.id, ids, { excluirSesion: sesion.id });
        // Lo de Trainerize también cuenta como marca a batir: si no, la
        // primera vez en la app salía «récord» aunque allá levantara más.
        const faltan = ids.filter(id => !antes[id]);
        if (faltan.length) {
          const fichas = await sb(`ejercicios?select=id,nombre,alias&id=in.(${faltan.join(',')})`).catch(() => []);
          Object.assign(antes, await ultimosDeTrainerize(cliente.id, Array.isArray(fichas) ? fichas : []).catch(() => ({})));
        }
        const previos = {};
        Object.entries(antes).forEach(([id, v]) => { if (v.record) previos[id] = v.record; });
        records = recordsBatidos(previos, series);
        // El nombre, para poder enseñárselo. Sin esto es un id.
        if (records.length) {
          const ej = await sb(`ejercicios?select=id,nombre&id=in.(${records.map(r => r.ejercicio_id).join(',')})`);
          const nombre = Object.fromEntries((Array.isArray(ej) ? ej : []).map(e => [e.id, e.nombre]));
          records = records.map(r => ({ ...r, nombre: nombre[r.ejercicio_id] || 'Ejercicio' }));
        }
      }
    } catch (e) {
      // Un récord no calculado no puede impedir cerrar la sesión: lo que el
      // cliente acaba de entrenar ya está guardado y eso es lo que importa.
      records = [];
    }
  }

  // Sin ninguna serie marcada no hay entreno que contar: solo se puede dejar
  // como «no pude entrenar» (saltada). Los datos de cada serie son los que
  // miden el avance; una rutina «hecha» sin ellos no dice nada.
  if (cuerpo.estado !== 'saltada') {
    const algo = await sb(`series_log?select=id&sesion_id=eq.${sesion.id}&completada=is.true&limit=1`).catch(() => null);
    if (Array.isArray(algo) && !algo.length) return { ok: false, motivo: 'sin_series' };
  }

  const cierre = {
    estado: cuerpo.estado === 'saltada' ? 'saltada' : 'completada',
    finalizada_en: (tarde ? new Date(ultimaSerie) : ahora).toISOString(),
    duracion_seg: dur,
    rpe: (() => {
      const n = Number(cuerpo.rpe);
      return Number.isFinite(n) && n >= 1 && n <= 10 ? Math.round(n) : null;
    })(),
    notas_cliente: cuerpo.notas ? String(cuerpo.notas).slice(0, 500) : null,
  };
  // Los récords se guardan con la sesión para que la Bandeja del CRM los
  // enseñe sin recalcular el historial de todos los clientes. La columna
  // llega con carga/migracion-bandeja.sql; sin ella se cierra igual.
  const conRecords = records.length ? { ...cierre, records } : cierre;
  const upd = await sb(`sesiones?id=eq.${sesion.id}`, {
    method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(conRecords),
  }).catch(() => sb(`sesiones?id=eq.${sesion.id}`, {
    method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(cierre),
  }));
  // Una nota al cerrar ("me molestó el hombro") es de las que el coach tiene
  // que ver hoy, no el domingo: le llega al teléfono.
  if (cierre.notas_cliente) {
    await alertarCoach({
      title: `${cliente.nombre} · ${cierre.estado === 'saltada' ? 'no pudo entrenar' : 'terminó su rutina'}`,
      body: cierre.notas_cliente,
    });
    const rr = sesion.rutina_id
      ? await sb(`rutinas?select=nombre&id=eq.${sesion.rutina_id}&limit=1`).catch(() => [])
      : [];
    await whatsappCoach(textoNotaWhatsapp({
      cliente: cliente.nombre, alCerrar: true,
      rutina: `${Array.isArray(rr) && rr[0] ? rr[0].nombre : 'su rutina'} (${cierre.estado === 'saltada' ? 'no pudo entrenar' : 'terminó'})`,
      texto: cierre.notas_cliente,
    }));
  }
  return { ok: true, sesion: Array.isArray(upd) ? upd[0] : upd, records };
}

// ══════════════════════════════════════════════════════════════════════════
// EL MES
// ══════════════════════════════════════════════════════════════════════════
// Todo lo que pasó y va a pasar en un mes, en una sola petición: lo que
// tocaba cada día, lo que entrenó, la actividad que registró y lo que el
// coach le programó aparte.
//
// LA FUERZA MANDA. La app pinta el cardio y los deportes apagados a
// propósito, pero la jerarquía empieza aquí: cada día trae `rutina` como
// campo propio y lo demás en listas aparte, para que la pantalla no tenga
// que adivinar qué es lo importante.
async function verMes(cliente, ym, hoy) {
  const mes = /^\d{4}-\d{2}$/.test(String(ym || '')) ? String(ym) : hoy.slice(0, 7);
  const [y, m] = mes.split('-').map(Number);
  const primero = `${mes}-01`;
  const ultimo = `${mes}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`;

  const fase = await faseVigente(sb, cliente.id, 'id,nombre,semanas,fecha_inicio,dias_semana,orden,visible_cliente', hoy);

  let porDia = {}, rutinas = [], rutinaDe = () => null;
  if (fase) {
    const rr = await leerRutinas(sb, 'id,nombre,descripcion,dia_orden,dia_semana,dias_semana,tipo_sesion,duracion_estimada_min,visible_cliente',
      `fase_id=eq.${fase.id}&archivada=is.false&order=dia_orden.asc`);
    rutinas = (Array.isArray(rr) ? rr : []).filter(r => rutinaVisible(r, fase));
    porDia = repartirPorDia(fase, rutinas);
    rutinaDe = rutinaPorFecha(fase, porDia, await movimientosDe(sb, `cliente_id=eq.${cliente.id}&fase_id=eq.${fase.id}`),
      await extrasDe(sb, `cliente_id=eq.${cliente.id}&fase_id=eq.${fase.id}`, rutinas),
      await quitadosDe(sb, `cliente_id=eq.${cliente.id}&fase_id=eq.${fase.id}`));
  }
  const musculos = await musculosDeRutinas(rutinas);
  const minDe = await minutosDeRutinas(sb, cliente.id, rutinas.map(r => r.id)).catch(() => ({}));

  // Las tres cosas que pasaron, en paralelo: tres viajes encadenados por un
  // mes se notan en el teléfono.
  const [ses, act, evs, regs, catalogo, hechoAct] = await Promise.all([
    sb(`sesiones?select=id,rutina_id,fecha,estado,rpe,duracion_seg,finalizada_en`
      + `&cliente_id=eq.${cliente.id}&fecha=gte.${primero}&fecha=lte.${ultimo}`),
    // `evento_id`: cuál es la del coach (ya sale en su rutina, no se repite).
    sb(`actividades?select=id,fecha,tipo,titulo,duracion_min,distancia_km,intensidad,evento_id&cliente_id=eq.${cliente.id}&fecha=gte.${primero}&fecha=lte.${ultimo}`)
      .catch(() => sb(`actividades?select=id,fecha,tipo,titulo,duracion_min,distancia_km,intensidad&cliente_id=eq.${cliente.id}&fecha=gte.${primero}&fecha=lte.${ultimo}`)).catch(() => []),
    eventosDelCliente(cliente.id),
    sb(`evento_registros?select=evento_id,fecha,estado,valor&cliente_id=eq.${cliente.id}&fecha=gte.${primero}&fecha=lte.${ultimo}`).catch(() => []),
    catalogoActividades(),
    actividadesDeEventos(cliente.id, primero, ultimo),
  ]);
  const hechoDe = {};
  (await conCargaDelCoach(regs, cliente, evs, fase, primero, ultimo < hoy ? ultimo : hoy)).forEach(r => { hechoDe[`${r.evento_id}:${r.fecha}`] = r; });
  // Las ausencias del mes y las que vienen (las que puede ver y editar).
  const ausencias = await leerAusencias(sb, cliente.id, primero < hoy ? primero : hoy, sumarDiasISO(ultimo > hoy ? ultimo : hoy, 400));
  const sesiones = Array.isArray(ses) ? ses : [];
  const actividades = Array.isArray(act) ? act : [];
  const eventosPorFecha = await eventosPorDia(cliente, evs, fase, rutinaDe);

  // El nombre de lo que entrenó de verdad, aunque no fuera lo que tocaba ese
  // día (o fuera de una fase anterior): el mes es el registro de lo que pasó.
  const nombreRutina = Object.fromEntries(rutinas.map(r => [r.id, r.nombre]));
  const faltan = [...new Set(sesiones.map(x => x.rutina_id).filter(id => id && !nombreRutina[id]))];
  if (faltan.length) {
    const otras = await sb(`rutinas?select=id,nombre&cliente_id=eq.${cliente.id}&id=in.(${faltan.join(',')})`).catch(() => []);
    (Array.isArray(otras) ? otras : []).forEach(r => { nombreRutina[r.id] = r.nombre; });
  }

  // La fecha de corte de su mensualidad en este mes (el día de pago de su
  // ficha; si el mes es más corto, el último día). Solo a clientes activos.
  // «No genera pagos» en el CRM (familia, cuentas de prueba): sin corte.
  // Sin la columna (SQL sin correr) se lee como antes.
  const sinCobro = await sb(`clientes?select=sin_cobro&id=eq.${cliente.id}`).then(r => !!(Array.isArray(r) && r[0] && r[0].sin_cobro)).catch(() => false);
  const diaPago = Number(cliente.dia_pago);
  const corte = !sinCobro && String(cliente.estado || 'activo').toLowerCase() === 'activo' && diaPago >= 1 && diaPago <= 31
    ? fechaCorte(y, m, diaPago) : null;

  const bloqueIds = new Set(rutinas.filter(esComplementaria).map(r => r.id));
  const respaldoIds = new Set(rutinas.filter(esRespaldo).map(r => r.id));
  const dias = [];
  for (let d = new Date(Date.UTC(y, m - 1, 1)); d.getUTCMonth() === m - 1; d.setUTCDate(d.getUTCDate() + 1)) {
    const fecha = d.toISOString().slice(0, 10);
    const letra = DIAS[(d.getUTCDay() + 6) % 7];
    const dentro = !!fase?.fecha_inicio && fecha >= fase.fecha_inicio
      && fecha <= finDeFase(fase);
    // Fuera (viaje, enfermedad…): ese día no se le pide la rutina, salvo que igual entrene.
    const fuera = ausenciaDe(ausencias, fecha);
    const entrenoEseDia = sesiones.some(x => x.fecha === fecha && (x.estado === 'completada' || x.estado === 'en_curso'));
    const r = dentro && !(fuera && !entrenoEseDia) ? rutinaDe(fecha) : null;
    const s = r
      ? (sesiones.find(x => x.fecha === fecha && x.rutina_id === r.id)
        || sesiones.find(x => x.fecha === fecha && !x.rutina_id))
      : null;
    // Entrenó OTRA rutina ese día (movió el Push al martes, o entrenó en su
    // día de descanso). Antes no salía en ningún lado: el cliente entrenaba y
    // su calendario decía que no.
    // (Un bloque complementario hecho no es «entrenó otra rutina»: va aparte.)
    // Una sesión hecha sin rutina (marcada desde el CRM o importada) también
    // cuenta como «entrenó otra cosa»: nada hecho se queda sin verse.
    const r2 = r && rutinaDe.segunda ? rutinaDe.segunda(fecha) : null;
    const otra = (!s || s.estado !== 'completada')
      ? (sesiones.find(x => x.fecha === fecha && x.estado === 'completada' && x.rutina_id && x.rutina_id !== r?.id && x.rutina_id !== r2?.id && !bloqueIds.has(x.rutina_id))
        || (!(s && s.estado) && sesiones.find(x => x.fecha === fecha && x.estado === 'completada' && !x.rutina_id)) || null)
      : null;
    // La de respaldo hecha en un día con rutina: cuenta como hecho ese día.
    const reemplazo = !!(r && otra && otra.rutina_id && respaldoIds.has(otra.rutina_id));
    const programados = dentro ? complementariasDe(fase, rutinas, fecha) : [];
    // …y un bloque complementario hecho en un día donde no estaba programado
    // sale también, como hecho.
    const sueltos = sesiones.filter(x => x.fecha === fecha && x.estado === 'completada' && x.rutina_id && bloqueIds.has(x.rutina_id) && !programados.some(c => c.id === x.rutina_id))
      .map(x => rutinas.find(c => c.id === x.rutina_id)).filter(Boolean);
    const bloques = [...programados, ...sueltos].map(c => {
      const sc = sesiones.filter(x => x.fecha === fecha && x.rutina_id === c.id);
      const hecha = sc.find(x => x.estado === 'completada') || sc.find(x => x.estado === 'en_curso') || null;
      return { id: c.id, nombre: c.nombre, corto: nombreCorto(c.nombre), minutos: minDe[c.id] || c.duracion_estimada_min || null, estado: hecha ? hecha.estado : null, opcional: c.opcional === true, nota: c.opcional === true ? (c.descripcion || null) : null };
    });
    dias.push({
      fecha, dia: letra, es_hoy: fecha === hoy,
      ausencia: fuera ? fuera.motivo : null,
      semana: dentro ? Math.floor((Date.parse(fecha) - Date.parse(fase.fecha_inicio)) / 86400000 / 7) + 1 : null,
      rutina: r ? { id: r.id, nombre: r.nombre, corto: nombreCorto(r.nombre), minutos: minDe[r.id] || r.duracion_estimada_min || null } : null,
      // DOBLE: la segunda rutina de ese día, con su propio estado.
      segunda: r2 ? (() => {
        const s2 = sesiones.filter(x => x.fecha === fecha && x.rutina_id === r2.id);
        const h2 = s2.find(x => x.estado === 'completada') || s2.find(x => x.estado === 'en_curso') || null;
        return { id: r2.id, nombre: r2.nombre, corto: nombreCorto(r2.nombre), minutos: minDe[r2.id] || r2.duracion_estimada_min || null, estado: h2 ? h2.estado : null };
      })() : null,
      // La rutina que el cliente quitó de ese día (la trajo a otro, o no la hace).
      quitada: dentro && rutinaDe.quitadaPorCliente && rutinaDe.quitadaPorCliente(fecha)
        ? (rutinas.find(x => x.id === rutinaDe.quitadaPorCliente(fecha)) || null)?.nombre || 'Rutina' : null,
      // Los bloques aparte de ese día, debajo de la fuerza.
      complementarias: bloques,
      movida: dentro && !!rutinaDe.movida && rutinaDe.movida(fecha),
      // La añadió el cliente (la puede quitar él). La que puso el coach solo
      // ese día sale como su plan, pero fija: no se arrastra.
      extra: dentro && !!rutinaDe.extraDelCliente && rutinaDe.extraDelCliente(fecha),
      fija: dentro && !!rutinaDe.extra && rutinaDe.extra(fecha) && !rutinaDe.extraDelCliente(fecha),
      estado: s ? s.estado : null,          // completada | saltada | en_curso | null
      // La cerró hace poco (hoy, menos de 3 h): puede reabrirla si se equivocó.
      reabrible: !!(s && s.estado === 'completada' && esReabrible(s)),
      rpe: s ? s.rpe : (otra ? otra.rpe : null),
      hecho: otra ? { id: otra.rutina_id || null, nombre: nombreRutina[otra.rutina_id] || 'Entreno', corto: nombreCorto(nombreRutina[otra.rutina_id] || 'Entreno'),
        ...(otra.rutina_id && respaldoIds.has(otra.rutina_id) ? { respaldo: true } : {}), ...(reemplazo ? { reemplazo: true } : {}) } : null,
      inicio_ciclo: !!fase?.fecha_inicio && fecha === fase.fecha_inicio,
      fin_ciclo: !!fase?.fecha_inicio && !!fase?.semanas && fecha === finDeFase(fase),
      corte_pago: fecha === corte,
      actividades: actividades.filter(a => a.fecha === fecha).map(a => {
        const c = (catalogo || []).find(x => x.slug === a.tipo);
        return { ...a, categoria: c ? c.categoria : null, despues: !!(c && c.remate) };
      }),
      // Medición, peso y fotos llevan si ya lo marcó (y el peso que puso);
      // el cardio y los deportes, si ya los marcó con «Ya lo hice».
      eventos: (eventosPorFecha[fecha] || []).map(ev => eventoParaApp(ev, fecha, catalogo, hechoDe, hechoAct)),
    });
  }

  // Lo atrasado (pesarse, fotos, medición de días pasados sin marcar) solo
  // viaja con el mes de hoy: es lo que Hoy pone arriba hasta que se haga.
  const pendientes = mes === hoy.slice(0, 7) ? await pendientesRegistro(cliente, hoy, evs, fase, catalogo).catch(() => []) : [];
  // Lo que el coach le pidió (fotos, peso, medidas desde Toques), la medición
  // del mes y el fin de ciclo: también en Entreno › Hoy (la vista compacta
  // cae aquí y el Dash queda en «Más»). Solo con el mes de hoy.
  const delCoach = mes === hoy.slice(0, 7) ? await delCoachHoy(cliente, hoy).catch(() => null) : null;
  // Lo de hoy que también quedó pendiente de antes: dice desde cuándo lo debe.
  const desdeHoy = (pendientes && pendientes.desdeHoy) || {};
  if (Object.keys(desdeHoy).length) dias.filter(d => d.fecha === hoy).forEach(d => {
    d.eventos = d.eventos.map(e => (e.registra && !e.hecho && desdeHoy[tipoReg(e.tipo)] ? { ...e, pendiente_desde: desdeHoy[tipoReg(e.tipo)] } : e));
  });
  return {
    ok: true, mes, hoy, pendientes, del_coach: delCoach,
    fase: fase ? { nombre: nombreFase(fase.nombre), semanas: fase.semanas, desde: fase.fecha_inicio, hasta: finDeFase(fase) } : null,
    // La semana en la que se puede mover y añadir.
    semana: { desde: lunesDe(hoy), hasta: sumarDiasISO(lunesDe(hoy), 6) },
    // Desde cuándo puede cambiar o anotar (lo que hizo y no marcó): 7 días.
    editable_desde: sumarDiasISO(hoy, -VENTANA_ATRAS),
    // Las rutinas del ciclo, con lo que trabajan: para añadir una a un día
    // libre y para avisar si dos días seguidos cargan los mismos músculos.
    // (Los bloques complementarios no se añaden a un día libre: van en sus días.)
    rutinas: rutinas.filter(r => !esComplementaria(r) && !esRespaldo(r)).map(r => ({ id: r.id, nombre: r.nombre, corto: nombreCorto(r.nombre), musculos: musculos[r.id] || [] })),
    // Plan B: las de respaldo (sin día). Se hacen hoy, en lugar de la del día.
    respaldo: rutinas.filter(esRespaldo).map(r => ({ id: r.id, nombre: r.nombre, corto: nombreCorto(r.nombre), descripcion: r.descripcion || null,
      minutos: minDe[r.id] || r.duracion_estimada_min || null, musculos: musculos[r.id] || [] })),
    dias,
    // Viaje, enfermedad…: las del mes y las que vienen (las puede editar).
    ausencias: ausencias.map(a => ({ id: a.id, desde: a.desde, hasta: a.hasta, motivo: a.motivo, nota: a.nota || '', origen: a.origen, ...(a.pausa ? { pausa: a.pausa, pausa_dias: a.pausa_dias || diasDe(a), restantes: a.pausa === 'aprobada' ? restantesAlVolver(a) : null } : {}) })),
  };
}

// ── MEDICIÓN, PESO Y FOTOS: «YA LO HICE» ──────────────────────────────────
// El coach los pone en el calendario; el cliente los marca desde su día. Se
// guarda en `evento_registros` (uno por fecha) y le llega un aviso al coach
// al instante, además de salir en la Bandeja del CRM.
const QUE_HIZO = {
  medidas: 'hizo su medición corporal',
  peso: 'se pesó',
  fotos: 'envió su registro fotográfico',
  medicion: 'hizo su medición',
};
async function registrarEvento(cliente, cuerpo, hoy) {
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(cuerpo.fecha || '')) ? String(cuerpo.fecha) : hoy;
  if (fecha > sumarDiasISO(hoy, 1)) return { ok: false, motivo: 'fecha_futura' };
  // Lo de hace más de tres semanas ya no se llena; hasta ahí sí: es lo que
  // Hoy sigue pidiendo (pendientesRegistro) hasta que lo haga.
  if (fecha < sumarDiasISO(hoy, -ATRASO_DIAS)) return { ok: false, motivo: 'semana_pasada' };
  if (!cuerpo.evento_id) return { ok: false, motivo: 'sin_evento' };

  // Que el evento sea SUYO, lo vea, y caiga ese día.
  const evs = await eventosDelCliente(cliente.id);
  const ev = evs.find(e => e.id === cuerpo.evento_id);
  if (!ev) return { ok: false, motivo: 'no_es_suyo' };
  if (!TIPOS_REGISTRO.includes(ev.tipo)) return { ok: false, motivo: 'no_se_registra' };
  let fase = null;
  if (ev.fase_id) {
    const f = await sb(`fases?select=*&id=eq.${ev.fase_id}&limit=1`);
    fase = Array.isArray(f) ? f[0] : null;
  }
  if (!(expandirEventos([ev], fase)[fecha] || []).length) return { ok: false, motivo: 'no_cae_ese_dia' };

  const deshacer = cuerpo.hecho === false;
  const valor = ev.tipo === 'peso' ? aNumero(cuerpo.valor) : null;
  if (valor != null && (valor < 25 || valor > 350)) return { ok: false, motivo: 'valor_raro' };
  const fila = {
    evento_id: ev.id, cliente_id: cliente.id, fecha,
    estado: deshacer ? 'saltado' : 'hecho',
    valor, nota: cuerpo.nota ? String(cuerpo.nota).slice(0, 300) : null,
  };
  try {
    const ya = await sb(`evento_registros?select=id,estado&evento_id=eq.${ev.id}&fecha=eq.${fecha}&limit=1`);
    const previo = Array.isArray(ya) ? ya[0] : null;
    if (previo) {
      await sb(`evento_registros?id=eq.${previo.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(fila) });
    } else {
      await sb('evento_registros', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(fila) });
    }
    // Un aviso por hecho: marcarlo dos veces (o corregir el peso) no te
    // vuelve a sonar el teléfono.
    if (!deshacer && !(previo && previo.estado === 'hecho') && !cuerpo.sin_alerta) {
      await alertarCoach({
        title: `${cliente.nombre} ${QUE_HIZO[ev.tipo] || 'registró algo'}`,
        body: [ev.titulo, valor != null ? `${String(valor).replace('.', ',')} kg` : null, fila.nota].filter(Boolean).join(' · '),
        tag: 'ecm-registro', ir: `?seg=${cliente.id}`,
      });
    }
    // «No tengo cómo pesarme»: se quita el compromiso (deja de salir en Hoy)
    // y al coach le llega, para que lo sepa y decida.
    if (deshacer && cuerpo.motivo === 'no_puedo' && !(previo && previo.estado === 'saltado')) {
      await alertarCoach({
        title: `${cliente.nombre} no tiene cómo ${ev.tipo === 'peso' ? 'pesarse' : ev.tipo === 'fotos' ? 'tomarse las fotos' : 'medirse'}`,
        body: `${ev.titulo} · lo quitó de sus pendientes`,
        tag: 'ecm-registro', ir: `?seg=${cliente.id}`,
      }).catch(() => null);
    }
  } catch (e) {
    return { ok: false, motivo: 'error' };
  }
  return { ok: true, hecho: !deshacer, tipo: ev.tipo, fecha };
}

// ── MOVER UNA RUTINA DE DÍA ───────────────────────────────────────────────
// El cliente arrastra la rutina en su calendario. Se guarda como un cambio
// de UNA fecha (ver rutinaPorFecha); si el destino tenía rutina, se
// intercambian. Reglas:
//   · las dos fechas desde el lunes de esta semana en adelante: la semana en
//     curso (también sus días que ya pasaron: si perdió el martes, lo pasa al
//     jueves para compensar) y las semanas que vienen. Las semanas que ya
//     pasaron quedan como quedaron;
//   · las dos fechas dentro de la fase (el ciclo);
//   · la rutina tiene que estar de verdad ese día (lo que ve el cliente);
//   · no se mueve lo ya entrenado.
async function moverRutina(cliente, cuerpo, hoy) {
  const fecha = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null);
  const desde = fecha(cuerpo.desde), hasta = fecha(cuerpo.hasta);
  if (!desde || !hasta || desde === hasta) return { ok: false, motivo: 'fechas' };
  if (![desde, hasta].every(desdeEstaSemana(hoy))) return { ok: false, motivo: 'semana_pasada' };

  const ctx = await contextoCalendario(cliente);
  if (!ctx) return { ok: false, motivo: 'sin_fase' };
  const { fase, rutinaDe } = ctx;
  const fin = finDeFase(fase);
  if ([desde, hasta].some(f => f < fase.fecha_inicio || f > fin)) return { ok: false, motivo: 'fuera_de_fase' };

  const r = rutinaDe(desde);
  if (!r || (cuerpo.rutina_id && r.id !== cuerpo.rutina_id)) return { ok: false, motivo: 'no_esta_ese_dia' };
  // Una rutina añadida no se arrastra (se quita y se añade en otro día), y
  // no se intercambia con una: sería mover algo que no es del plan.
  if (rutinaDe.extra(desde) || rutinaDe.extra(hasta)) return { ok: false, motivo: 'es_extra' };

  // Solo se frena si lo que se va a mover ya está hecho: la rutina de origen
  // ese día, o la del destino (que se intercambiaría). Otra sesión hecha ese
  // día, un bloque complementario, el cardio o un deporte no frenan nada:
  // mover el plan no toca esos registros.
  const otraDestino = rutinaDe(hasta);
  const hechas = await sb(`sesiones?select=id,fecha,rutina_id,estado&cliente_id=eq.${cliente.id}`
    + `&fecha=in.(${desde},${hasta})&estado=eq.completada`);
  const hecha = (Array.isArray(hechas) ? hechas : []).find(x => (x.fecha === desde && x.rutina_id === r.id)
    || (otraDestino && x.fecha === hasta && x.rutina_id === otraDestino.id));
  if (hecha) return { ok: false, motivo: 'ya_entrenada', rutina: hecha.fecha === desde ? r.nombre : otraDestino.nombre, fecha: hecha.fecha };

  try {
    const ins = await sb('rutina_movimientos', {
      method: 'POST', headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ user_id: cliente.user_id, cliente_id: cliente.id, fase_id: fase.id, rutina_id: r.id, desde, hasta, origen: 'cliente', created_at: horaCambio() }),
    });
    if (!Array.isArray(ins) || !ins[0]) return { ok: false, motivo: 'error' };
  } catch (e) {
    return { ok: false, motivo: 'sin_tabla' };
  }
  const otra = rutinaDe(hasta);
  return { ok: true, movida: { id: r.id, nombre: r.nombre, desde, hasta }, intercambio: otra ? { id: otra.id, nombre: otra.nombre } : null };
}

// Lo que el cliente puede cambiar o llenar en su calendario: de hace 7 días
// en adelante (lo que hizo y no anotó, la rutina que cambió, el cardio de
// hace unos días). Lo más viejo queda como quedó.
export const VENTANA_ATRAS = 7;
// La hora de cada cambio del calendario, siempre creciente: «cambiar por otra»
// guarda dos cambios seguidos (quitar y traer) y el calendario los aplica en
// ese orden. Dos en el mismo milisegundo quedarían en cualquier orden.
let ultimoCambio = 0;
const horaCambio = () => { ultimoCambio = Math.max(Date.now(), ultimoCambio + 1); return new Date(ultimoCambio).toISOString(); };
const desdeEstaSemana = (hoy) => (f) => f >= sumarDiasISO(hoy, -VENTANA_ATRAS);

// La fase visible, sus rutinas y qué rutina cae cada día (con lo movido y lo
// añadido por el cliente). Lo comparten mover, añadir y quitar.
async function contextoCalendario(cliente) {
  const fase = await faseVigente(sb, cliente.id, 'id,nombre,semanas,fecha_inicio,dias_semana,orden,visible_cliente');
  if (!fase) return null;
  const rr = await leerRutinas(sb, 'id,nombre,dia_orden,dia_semana,dias_semana,tipo_sesion,duracion_estimada_min,visible_cliente',
    `fase_id=eq.${fase.id}&archivada=is.false&order=dia_orden.asc`);
  // Las de respaldo no se mueven ni se añaden a un día: se hacen cuando toca.
  const rutinas = (Array.isArray(rr) ? rr : []).filter(r => rutinaVisible(r, fase) && !esRespaldo(r));
  const filtro = `cliente_id=eq.${cliente.id}&fase_id=eq.${fase.id}`;
  const rutinaDe = rutinaPorFecha(fase, repartirPorDia(fase, rutinas), await movimientosDe(sb, filtro), await extrasDe(sb, filtro, rutinas), await quitadosDe(sb, filtro));
  return { fase, rutinas, rutinaDe };
}

// Los músculos principales que trabaja cada rutina (unión de sus ejercicios).
async function musculosDeRutinas(rutinas) {
  if (!rutinas.length) return {};
  try {
    const re = await sb(`rutina_ejercicios?select=rutina_id,ejercicio_id&rutina_id=in.(${rutinas.map(r => r.id).join(',')})`);
    const lista = Array.isArray(re) ? re : [];
    const ejIds = [...new Set(lista.map(x => x.ejercicio_id))];
    const ejs = ejIds.length ? await sb(`ejercicios?select=id,nombre,alias,tipo,musculos_primarios&id=in.(${ejIds.join(',')})`) : [];
    const mus = {};
    (Array.isArray(ejs) ? ejs : []).forEach(e => { mus[e.id] = completarMusculos(e).musculos_primarios || []; });
    const out = {};
    lista.forEach(x => { (out[x.rutina_id] ||= new Set()); (mus[x.ejercicio_id] || []).forEach(m => out[x.rutina_id].add(m)); });
    return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v]]));
  } catch (e) { return {}; }
}

// ── AÑADIR UNA RUTINA A UN DÍA LIBRE ─────────────────────────────────────
// «Este sábado quiero hacer otra vez el Push.» De esta semana en adelante
// (también un día de esta semana que ya pasó, si lo entrenó y no lo tenía),
// dentro del ciclo, en un día SIN rutina, y con una rutina de su ciclo. Se
// guarda aparte (`rutina_extras`): el plan del coach no cambia.
async function agregarRutina(cliente, cuerpo, hoy) {
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(cuerpo.fecha || '')) ? String(cuerpo.fecha) : null;
  if (!fecha) return { ok: false, motivo: 'fechas' };
  if (!desdeEstaSemana(hoy)(fecha)) return { ok: false, motivo: 'semana_pasada' };
  const ctx = await contextoCalendario(cliente);
  if (!ctx) return { ok: false, motivo: 'sin_fase' };
  const { fase, rutinas, rutinaDe } = ctx;
  if (fecha < fase.fecha_inicio || fecha > finDeFase(fase)) return { ok: false, motivo: 'fuera_de_fase' };
  const r = rutinas.find(x => x.id === cuerpo.rutina_id);
  if (!r) return { ok: false, motivo: 'no_es_suya' };
  // DOBLE («Sumar otra rutina»): el día ya tiene la suya y hace las dos.
  const ya = rutinaDe(fecha);
  if (ya && !cuerpo.ademas) return { ok: false, motivo: 'ocupado' };
  if (ya && ya.id === r.id) return { ok: false, motivo: 'misma' };
  if (ya && (rutinaDe.segunda(fecha) || rutinaDe.extra(fecha))) return { ok: false, motivo: 'ya_doble' };
  // Arrastrada desde un día en concreto: si ya no se puede traer de ahí (la
  // hizo mientras tanto), no se añade a medias.
  if (cuerpo.traer && cuerpo.desde && !(await origenDe(cliente, ctx, r.id, fecha, hoy, cuerpo.desde))) return { ok: false, motivo: 'sin_dia' };
  try {
    const ins = await sb('rutina_extras', {
      method: 'POST', headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ user_id: cliente.user_id, cliente_id: cliente.id, fase_id: fase.id, rutina_id: r.id, fecha }),
    });
    if (!Array.isArray(ins) || !ins[0]) return { ok: false, motivo: 'error' };
  } catch (e) {
    return { ok: false, motivo: 'sin_tabla' };
  }
  // «Traerla del jueves»: ese día queda libre (la semana sigue con las mismas).
  let traida = null;
  if (ya && cuerpo.traer) {
    const d = await origenDe(cliente, ctx, r.id, fecha, hoy, cuerpo.desde);
    if (d) {
      const q = await quitarDiaCliente(cliente, fase, d, r.id);
      if (q) traida = d;
    }
  }
  return { ok: true, agregada: { id: r.id, nombre: r.nombre, fecha }, doble: !!ya, traida };
}

// Los días de esta semana (la de `fecha`) en que cae esa rutina, para
// traerla o intercambiarla: primero los que vienen después (el más cercano),
// luego los de antes. Dentro de la ventana y del ciclo; nunca `fecha`.
function diasDeLaRutina(ctx, rutinaId, fecha, hoy) {
  const { fase, rutinaDe } = ctx;
  const lunes = lunesDe(fecha), fin = finDeFase(fase);
  const out = [];
  for (let i = 0; i < 7; i++) {
    const d = sumarDiasISO(lunes, i);
    if (d === fecha || d < fase.fecha_inicio || d > fin || !desdeEstaSemana(hoy)(d)) continue;
    if (rutinaDe(d)?.id === rutinaId && !rutinaDe.extra(d)) out.push(d);
  }
  return [...out.filter(d => d > fecha), ...out.filter(d => d < fecha).reverse()];
}
// …el primero de esos que aún no esté hecho.
async function diaDeLaRutina(cliente, ctx, rutinaId, fecha, hoy) {
  for (const d of diasDeLaRutina(ctx, rutinaId, fecha, hoy)) if (!(await hechaEse(cliente.id, rutinaId, d))) return d;
  return null;
}
// De qué día viene: el que él arrastró (`desde`, también de otra semana) o,
// si solo eligió la rutina, el más cercano de esa semana.
async function origenDe(cliente, ctx, rutinaId, fecha, hoy, desde) {
  if (!desde) return diaDeLaRutina(cliente, ctx, rutinaId, fecha, hoy);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(desde)) ? String(desde) : null;
  const { fase, rutinaDe } = ctx;
  if (!d || d === fecha || d < fase.fecha_inicio || d > finDeFase(fase) || !desdeEstaSemana(hoy)(d)) return null;
  if (rutinaDe(d)?.id !== rutinaId || rutinaDe.extra(d)) return null;
  return (await hechaEse(cliente.id, rutinaId, d)) ? null : d;
}
async function hechaEse(clienteId, rutinaId, fecha) {
  const h = await sb(`sesiones?select=id&cliente_id=eq.${clienteId}&rutina_id=eq.${rutinaId}&fecha=eq.${fecha}&estado=eq.completada&limit=1`).catch(() => []);
  return Array.isArray(h) && h.length > 0;
}
// El cliente quita la rutina de UN día (la trajo a otro, o «esta semana no
// la hago»). Misma tabla que el coach, con origen 'cliente'; sin esa columna
// (SQL sin correr) se guarda igual.
async function quitarDiaCliente(cliente, fase, fecha, rutinaId) {
  const fila = { user_id: cliente.user_id, cliente_id: cliente.id, fase_id: fase.id, fecha, rutina_id: rutinaId || null, created_at: horaCambio() };
  for (const cuerpo of [{ ...fila, origen: 'cliente' }, fila]) {
    try {
      const ins = await sb('rutina_dias_quitados', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(cuerpo) });
      if (Array.isArray(ins) && ins[0]) return true;
    } catch (e) { /* prueba sin origen */ }
  }
  return false;
}

// «Esta semana no hago Upper»: el cliente la quita de ese día.
async function quitarDia(cliente, cuerpo, hoy) {
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(cuerpo.fecha || '')) ? String(cuerpo.fecha) : null;
  if (!fecha) return { ok: false, motivo: 'fechas' };
  if (!desdeEstaSemana(hoy)(fecha)) return { ok: false, motivo: 'semana_pasada' };
  const ctx = await contextoCalendario(cliente);
  if (!ctx) return { ok: false, motivo: 'sin_fase' };
  const r = ctx.rutinaDe(fecha);
  if (!r) return { ok: false, motivo: 'no_hay' };
  if (ctx.rutinaDe.extra(fecha)) return quitarRutina(cliente, cuerpo, hoy);
  if (await hechaEse(cliente.id, r.id, fecha)) return { ok: false, motivo: 'ya_entrenada' };
  if (!(await quitarDiaCliente(cliente, ctx.fase, fecha, r.id))) return { ok: false, motivo: 'sin_tabla' };
  return { ok: true, quitada: { id: r.id, nombre: r.nombre, fecha } };
}

// «Cambiar por otra rutina»: hoy Lower en vez de Upper. ¿Y Upper?
//   · intercambiar: Upper pasa al día de Lower (de esa semana);
//   · otro_dia: Upper a `destino` (un día libre) y Lower llega a este día;
//   · quitar: Upper no se hace esta semana.
async function cambiarRutina(cliente, cuerpo, hoy) {
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(cuerpo.fecha || '')) ? String(cuerpo.fecha) : null;
  if (!fecha) return { ok: false, motivo: 'fechas' };
  if (!desdeEstaSemana(hoy)(fecha)) return { ok: false, motivo: 'semana_pasada' };
  const ctx = await contextoCalendario(cliente);
  if (!ctx) return { ok: false, motivo: 'sin_fase' };
  const { fase, rutinas, rutinaDe } = ctx;
  const vieja = rutinaDe(fecha);
  const nueva = rutinas.find(x => x.id === cuerpo.rutina_id);
  if (!vieja) return { ok: false, motivo: 'no_hay' };
  if (!nueva) return { ok: false, motivo: 'no_es_suya' };
  if (nueva.id === vieja.id) return { ok: false, motivo: 'misma' };
  if (rutinaDe.extra(fecha)) return { ok: false, motivo: 'es_extra' };
  if (await hechaEse(cliente.id, vieja.id, fecha)) return { ok: false, motivo: 'ya_entrenada', rutina: vieja.nombre, fecha };
  const d = await origenDe(cliente, ctx, nueva.id, fecha, hoy, cuerpo.desde);
  if (cuerpo.desde && !d) return { ok: false, motivo: 'sin_dia' };
  // Un día con dos (doble) no admite otra añadida: solo se cambia trayendo
  // la nueva de su día. Se frena ANTES de tocar nada.
  if (!d && rutinaDe.segunda(fecha)) return { ok: false, motivo: 'ya_doble' };
  const traer = async () => (d
    ? moverRutina(cliente, { desde: d, hasta: fecha, rutina_id: nueva.id }, hoy)
    : agregarRutina(cliente, { fecha, rutina_id: nueva.id }, hoy));
  const que = ['intercambiar', 'otro_dia', 'quitar'].includes(cuerpo.despues) ? cuerpo.despues : 'intercambiar';
  if (que === 'intercambiar') {
    if (!d) return { ok: false, motivo: 'sin_dia' };
    const r = await moverRutina(cliente, { desde: d, hasta: fecha, rutina_id: nueva.id }, hoy);
    return r.ok ? { ok: true, nueva: { id: nueva.id, nombre: nueva.nombre }, vieja: { id: vieja.id, nombre: vieja.nombre, a: d }, despues: que } : r;
  }
  if (que === 'otro_dia') {
    const destino = /^\d{4}-\d{2}-\d{2}$/.test(String(cuerpo.destino || '')) ? String(cuerpo.destino) : null;
    if (!destino || destino === fecha) return { ok: false, motivo: 'fechas' };
    if (rutinaDe(destino)) return { ok: false, motivo: 'ocupado' };
    const m = await moverRutina(cliente, { desde: fecha, hasta: destino, rutina_id: vieja.id }, hoy);
    if (!m.ok) return m;
  } else {
    if (!(await quitarDiaCliente(cliente, fase, fecha, vieja.id))) return { ok: false, motivo: 'sin_tabla' };
  }
  const t = await traer();
  if (!t.ok) return t;
  return { ok: true, nueva: { id: nueva.id, nombre: nueva.nombre }, vieja: { id: vieja.id, nombre: vieja.nombre, a: que === 'otro_dia' ? cuerpo.destino : null }, despues: que };
}

// Quitar una rutina AÑADIDA (las del plan no se quitan, se mueven).
async function quitarRutina(cliente, cuerpo, hoy) {
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(cuerpo.fecha || '')) ? String(cuerpo.fecha) : null;
  if (!fecha) return { ok: false, motivo: 'fechas' };
  if (!desdeEstaSemana(hoy)(fecha)) return { ok: false, motivo: 'semana_pasada' };
  // Solo frena si ESA rutina (la añadida) ya se hizo ese día. En un día con
  // dos, la añadida es la segunda.
  const ctx = await contextoCalendario(cliente);
  const laDelDia = ctx ? (ctx.rutinaDe.segunda(fecha) || ctx.rutinaDe(fecha)) : null;
  const hechas = await sb(`sesiones?select=id,rutina_id&cliente_id=eq.${cliente.id}&fecha=eq.${fecha}&estado=eq.completada`).catch(() => []);
  if ((Array.isArray(hechas) ? hechas : []).some(x => laDelDia && x.rutina_id === laDelDia.id)) return { ok: false, motivo: 'ya_entrenada' };
  // La que puso el coach ese día es su plan: el cliente no la quita.
  if (ctx && ctx.rutinaDe.extra(fecha) && !ctx.rutinaDe.extraDelCliente(fecha)) return { ok: false, motivo: 'no_hay' };
  try {
    const del = await sb(`rutina_extras?cliente_id=eq.${cliente.id}&fecha=eq.${fecha}`, { method: 'DELETE', headers: { Prefer: 'return=representation' } });
    if (!Array.isArray(del) || !del.length) return { ok: false, motivo: 'no_hay' };
    // Si la había traído de otro día de esa semana, vuelve a su día.
    const rid = del[0].rutina_id, lunes = lunesDe(fecha);
    if (rid) await sb(`rutina_dias_quitados?cliente_id=eq.${cliente.id}&rutina_id=eq.${rid}&origen=eq.cliente&fecha=gte.${lunes}&fecha=lte.${sumarDiasISO(lunes, 6)}`,
      { method: 'DELETE' }).catch(() => null);
    // Y si la arrastró desde otra semana: el día que quedó libre en ese mismo
    // momento (se guardan juntos) también la recupera.
    const t = Date.parse(del[0].created_at || '');
    if (rid && t) await sb(`rutina_dias_quitados?cliente_id=eq.${cliente.id}&rutina_id=eq.${rid}&origen=eq.cliente`
      + `&created_at=gte.${encodeURIComponent(new Date(t - 5000).toISOString())}&created_at=lte.${encodeURIComponent(new Date(t + 20000).toISOString())}`,
      { method: 'DELETE' }).catch(() => null);
  } catch (e) {
    return { ok: false, motivo: 'sin_tabla' };
  }
  return { ok: true };
}

// Los eventos que el coach le programó Y decidió mostrarle. La tabla puede
// no existir todavía (si no se corrió la migración), y eso no debe tumbar el
// calendario: se devuelve vacío.
async function eventosDelCliente(clienteId) {
  try {
    // De la más completa a la más vieja: cada columna puede faltar si su
    // migración no se corrió (fechas_excluidas, duracion_min).
    const campos = 'id,fase_id,tipo,titulo,detalle,hora,fecha,dias_semana,semanas,visible_cliente';
    // `opciones` (cardio a elegir) llega con migracion-cardio-opciones.sql.
    // `auto` (lo que pone el sistema al fin de ciclo): para no repetir con lo del coach ese día.
    const e = await sb(`eventos?select=${campos},duracion_min,fechas_excluidas,opciones,auto,created_at&cliente_id=eq.${clienteId}`)
      .catch(() => sb(`eventos?select=${campos},duracion_min,fechas_excluidas,opciones,auto&cliente_id=eq.${clienteId}`))
      .catch(() => sb(`eventos?select=${campos},duracion_min,fechas_excluidas,opciones&cliente_id=eq.${clienteId}`))
      .catch(() => sb(`eventos?select=${campos},duracion_min,fechas_excluidas&cliente_id=eq.${clienteId}`))
      .catch(() => sb(`eventos?select=${campos},duracion_min&cliente_id=eq.${clienteId}`))
      .catch(() => sb(`eventos?select=${campos}&cliente_id=eq.${clienteId}`));
    return Array.isArray(e) ? e : [];
  } catch (err) { return []; }
}

// El catálogo de actividades (slug, nombre, remate): no cambia entre
// llamadas, así que se guarda un rato en memoria.
let _catalogo = null, _catalogoEn = 0;
async function catalogoActividades() {
  if (_catalogo && Date.now() - _catalogoEn < 10 * 60 * 1000) return _catalogo;
  try {
    const c = await sb('actividades_catalogo?select=slug,nombre,categoria,remate&activo=is.true');
    // Solo se guarda si trajo algo: sin la tabla (o vacía) se vuelve a pedir.
    if (Array.isArray(c) && c.length) { _catalogo = c; _catalogoEn = Date.now(); return c; }
    return _catalogo || [];
  } catch (e) { return _catalogo || []; }
}

// Lo que marcó de cada evento de actividad: { 'evento:fecha': actividad }.
// La columna evento_id llegó con una migración; sin ella, no hay marcas.
async function actividadesDeEventos(clienteId, desde, hasta) {
  const a = await sb(`actividades?select=id,fecha,tipo,titulo,evento_id,duracion_min&cliente_id=eq.${clienteId}`
    + `&fecha=gte.${desde}&fecha=lte.${hasta}&evento_id=not.is.null`).catch(() => []);
  const out = {};
  (Array.isArray(a) ? a : []).forEach(x => { if (x.evento_id) out[`${x.evento_id}:${x.fecha}`] = x; });
  return out;
}

// Lo del coach en cada fecha, con el cardio de después de entrenar en el día
// donde de verdad va su rutina (cardioConRutina, _entreno.js).
async function eventosPorDia(cliente, evs, fase, rutinaDe) {
  const porFecha = expandirEventos(evs, fase);
  if (!rutinaDe || !rutinaDe.sigue || !Object.keys(porFecha).some(f => rutinaDe.sigue(f) && porFecha[f].some(ev => ev.tipo === 'actividad'))) return porFecha;
  const fechas = Object.keys(porFecha).sort();
  const [catalogo, hechas] = await Promise.all([catalogoActividades(), actividadesDeEventos(cliente.id, fechas[0], fechas[fechas.length - 1])]);
  return cardioConRutina(porFecha, rutinaDe, ev => esDespuesDeEntrenar(ev, catalogo), (ev, f) => !!hechas[`${ev.id}:${f}`]);
}

// Un evento del coach, listo para la app: si es actividad, de cuál del
// catálogo es, si va después de entrenar y si ya lo hizo.
function eventoParaApp(ev, fecha, catalogo, hechoReg, hechoAct) {
  const r = hechoReg[`${ev.id}:${fecha}`];
  if (ev.tipo !== 'actividad') {
    return { ...ev, registra: TIPOS_REGISTRO.includes(ev.tipo), hecho: !!(r && r.estado === 'hecho'), saltado: !!(r && r.estado === 'saltado'), valor: r ? r.valor : null };
  }
  const act = hechoAct[`${ev.id}:${fecha}`];
  return {
    ...ev, registra: false, valor: null,
    slug: slugDeEvento(ev.titulo, catalogo), despues: esDespuesDeEntrenar(ev, catalogo),
    // Cardio a elegir: «caminadora trotando o con inclinación o bicicleta».
    opciones: opcionesDeEvento(ev, catalogo),
    hecho: !!act, actividad_id: act ? act.id : null,
    // Lo que hizo de verdad (elige él): puede no ser lo que decía el evento.
    ...(act ? { hecho_tipo: act.tipo || null, hecho_titulo: act.titulo || null, hecho_min: act.duracion_min || null } : {}),
  };
}

// ── LO QUE EL COACH CARGÓ POR ÉL ──────────────────────────────────────────
// Si te mandó la medición, el peso o las fotos por WhatsApp y tú los cargas en
// el CRM, el recordatorio de esa fecha queda hecho: deja de salirle en la app
// hasta la próxima fecha del calendario, sin que él haga nada. Vale lo cargado
// desde 3 días antes de la fecha del recordatorio hasta 13 días después (así
// no tapa el de la semana siguiente).
const CARGA_COACH = { medidas: 'med', medicion: 'med', peso: 'peso', fotos: 'fotos' };
async function conCargaDelCoach(regs, cliente, evs, fase, desde, hasta) {
  const lista = Array.isArray(regs) ? regs.slice() : [];
  try {
    const porFecha = expandirEventos(evs, fase);
    const toca = [];
    Object.keys(porFecha).forEach(f => { if (f >= desde && f <= hasta) porFecha[f].forEach(ev => { if (CARGA_COACH[ev.tipo]) toca.push({ ev, f }); }); });
    if (!toca.length) return lista;
    const ya = new Set(lista.map(r => `${r.evento_id}:${r.fecha}`));
    const pend = toca.filter(x => !ya.has(`${x.ev.id}:${x.f}`));
    if (!pend.length) return lista;
    const d = sumarDiasISO(desde, -3), h = sumarDiasISO(hasta, 13);
    const [med, fot] = await Promise.all([
      sb(`mediciones_corporales?select=fecha,peso&cliente_id=eq.${cliente.id}&fecha=gte.${d}&fecha=lte.${h}`).catch(() => []),
      pend.some(x => x.ev.tipo === 'fotos') ? sb(`fotos_progreso?select=fecha&cliente_id=eq.${cliente.id}&fecha=gte.${d}&fecha=lte.${h}`).catch(() => []) : [],
    ]);
    const fechas = {
      med: (Array.isArray(med) ? med : []).map(m => String(m.fecha || '').slice(0, 10)),
      peso: (Array.isArray(med) ? med : []).filter(m => m.peso != null).map(m => String(m.fecha || '').slice(0, 10)),
      fotos: (Array.isArray(fot) ? fot : []).map(m => String(m.fecha || '').slice(0, 10)),
    };
    pend.forEach(({ ev, f }) => {
      const lo = sumarDiasISO(f, -3), hi = sumarDiasISO(f, 13);
      if ((fechas[CARGA_COACH[ev.tipo]] || []).some(x => x >= lo && x <= hi)) lista.push({ evento_id: ev.id, fecha: f, estado: 'hecho', valor: null, por_coach: true });
    });
  } catch (e) { /* si algo falla, queda como estaba */ }
  return lista;
}

// ── PENDIENTES DE REGISTRO ────────────────────────────────────────────────
// Pesarse, las fotos o la medición que el coach puso en días que ya pasaron
// y el cliente no marcó: se quedan en Hoy (Entreno y Dash) hasta que lo
// haga (o hasta que el coach lo quite o lo marque en el CRM): no se apagan
// por tiempo. Se mira hasta un año atrás (antes eran 21 días y después
// desaparecía sin hacerse); de cada evento solo la ÚLTIMA vez que
// tocó (si tocaba cada lunes y ya hizo el último, no debe nada), y si
// también cae hoy, hoy ya lo pide por su cuenta. Lo saltado a propósito
// («más tarde» no es saltar; saltar es decir que no) tampoco se queda.
const ATRASO_DIAS = 365;
// UN AVISO POR COSA: si las fotos (o el peso, o la medición) se le pidieron
// en varios días y no las hizo, sale UNA sola fila, con desde cuándo las debe
// (la fecha más vieja). Registrarlas una vez cumple todos esos pedidos: lo
// hecho de ese mismo tipo en esa fecha o después los da por hechos. Y si hoy
// también toca, hoy lo pide por su cuenta y lleva el «desde» (va en
// lista.desdeHoy, por tipo; no viaja en el JSON de la lista).
// Peso y medición son lo mismo para «ya lo hizo» (la medición trae el peso).
const tipoReg = (t) => (t === 'fotos' ? 'fotos' : 'comp');
async function pendientesRegistro(cliente, hoy, evs, fase, catalogo) {
  const desde = sumarDiasISO(hoy, -ATRASO_DIAS), ayer = sumarDiasISO(hoy, -1);
  const porFecha = expandirEventos(evs, fase);
  const ultima = {};
  const tipoDe = {};
  Object.keys(porFecha).forEach(f => {
    if (f < desde || f > hoy) return;
    porFecha[f].forEach(ev => {
      if (!TIPOS_REGISTRO.includes(ev.tipo)) return;
      tipoDe[ev.id] = tipoReg(ev.tipo);
      if (f <= ayer && (!ultima[ev.id] || f > ultima[ev.id].fecha)) ultima[ev.id] = { ev, fecha: f };
    });
  });
  const hoyEvs = (porFecha[hoy] || []).filter(ev => TIPOS_REGISTRO.includes(ev.tipo));
  const hoyIds = new Set(hoyEvs.map(ev => ev.id));
  const ids = Object.keys(ultima).filter(id => !hoyIds.has(id));
  const vacia = []; vacia.desdeHoy = {};
  if (!ids.length) return vacia;
  const todos = Object.keys(tipoDe);
  const regs = await conCargaDelCoach(await sb(`evento_registros?select=evento_id,fecha,estado&cliente_id=eq.${cliente.id}`
    + `&fecha=gte.${desde}&fecha=lte.${hoy}&evento_id=in.(${todos.join(',')})`).catch(() => []), cliente, evs, fase, desde, hoy);
  const lista = Array.isArray(regs) ? regs : [];
  const marcado = new Set(lista.map(r => `${r.evento_id}:${r.fecha}`));
  const estadoDe = new Map(lista.map(r => [`${r.evento_id}:${r.fecha}`, r.estado]));
  // Lo hecho por tipo (de cualquier evento de ese tipo): cumple lo pedido antes.
  const hechoFechas = {};
  lista.filter(r => r.estado === 'hecho' && tipoDe[r.evento_id]).forEach(r => { (hechoFechas[tipoDe[r.evento_id]] = hechoFechas[tipoDe[r.evento_id]] || []).push(r.fecha); });
  const debe = ids.filter(id => !marcado.has(`${id}:${ultima[id].fecha}`))
    .filter(id => !(hechoFechas[tipoDe[id]] || []).some(f => f >= ultima[id].fecha));
  // Por tipo: el más reciente (es el que se marca al registrar) con «desde» el más viejo.
  const grupos = {};
  debe.forEach(id => { (grupos[tipoDe[id]] = grupos[tipoDe[id]] || []).push(id); });
  // Lo que hoy también pide (y no lo hizo ni dijo que no puede): hoy manda.
  const hoyPide = new Set(hoyEvs.filter(ev => !estadoDe.has(`${ev.id}:${hoy}`)).map(ev => tipoReg(ev.tipo)));
  const out = []; out.desdeHoy = {};
  Object.entries(grupos).forEach(([tipo, gids]) => {
    gids.sort((x, y) => ultima[x].fecha.localeCompare(ultima[y].fecha));
    const viejo = ultima[gids[0]].fecha, id = gids[gids.length - 1];
    if (hoyPide.has(tipo)) { out.desdeHoy[tipo] = viejo; return; }
    out.push({
      ...eventoParaApp(ultima[id].ev, ultima[id].fecha, catalogo, {}, {}),
      fecha: ultima[id].fecha, desde: viejo, atrasado: true,
      dias: Math.round((Date.parse(viejo + 'T00:00:00Z') - Date.parse(hoy + 'T00:00:00Z')) / -86400000),
    });
  });
  out.sort((a, b) => a.desde.localeCompare(b.desde));
  return out;
}

// El cardio que el coach le dejó para DESPUÉS de la fuerza ese día: se le
// pide dentro de la rutina, antes del estiramiento.
async function cardioDespues(cliente, fecha) {
  const fase = await faseVigente(sb, cliente.id, 'id,nombre,semanas,fecha_inicio,visible_cliente,orden').catch(() => null);
  const [evs, catalogo, hechoAct] = await Promise.all([
    eventosDelCliente(cliente.id), catalogoActividades(), actividadesDeEventos(cliente.id, fecha, fecha),
  ]);
  const ctx = fase ? await contextoCalendario(cliente).catch(() => null) : null;
  return ((await eventosPorDia(cliente, evs, fase, ctx && ctx.rutinaDe))[fecha] || [])
    .map(ev => eventoParaApp(ev, fecha, catalogo, {}, hechoAct))
    .filter(ev => ev.tipo === 'actividad' && ev.despues);
}

// ══════════════════════════════════════════════════════════════════════════
// TODAS SUS RUTINAS  ·  vista informativa, sin ejecutar nada
// ══════════════════════════════════════════════════════════════════════════
async function verRutinas(cliente) {
  const fase = await faseVigente(sb, cliente.id, 'id,nombre,objetivo,semanas,fecha_inicio,dias_semana,visible_cliente,orden');
  if (!fase) return { ok: true, fase: null, rutinas: [] };

  const rr = await leerRutinas(sb, 'id,nombre,descripcion,dia_orden,dia_semana,dias_semana,tipo_sesion,duracion_estimada_min,visible_cliente',
    `fase_id=eq.${fase.id}&archivada=is.false&order=dia_orden.asc`);
  const rutinas = (Array.isArray(rr) ? rr : []).filter(r => rutinaVisible(r, fase));
  if (!rutinas.length) return { ok: true, fase: { nombre: nombreFase(fase.nombre), objetivo: objetivoCliente(fase.objetivo) }, rutinas: [] };

  // Qué trabaja cada rutina: los músculos de sus ejercicios, para que se
  // distinga "Push" de "Pull" sin abrir ninguna.
  const ids = rutinas.map(r => r.id).join(',');
  const re = await sb(`rutina_ejercicios?select=rutina_id,ejercicio_id&rutina_id=in.(${ids})`);
  const lista = Array.isArray(re) ? re : [];
  const ejIds = [...new Set(lista.map(x => x.ejercicio_id))];
  const ejs = ejIds.length
    ? await sb(`ejercicios?select=id,musculos_primarios&id=in.(${ejIds.join(',')})`)
    : [];
  const musDe = {};
  (Array.isArray(ejs) ? ejs : []).forEach(e => { musDe[e.id] = e.musculos_primarios || []; });

  const porDia = repartirPorDia(fase, rutinas);
  const minDe = await minutosDeRutinas(sb, cliente.id, rutinas.map(r => r.id)).catch(() => ({}));
  return {
    ok: true,
    fase: {
      nombre: nombreFase(fase.nombre), objetivo: objetivoCliente(fase.objetivo),
      semanas: fase.semanas, desde: fase.fecha_inicio, hasta: finDeFase(fase),
    },
    rutinas: rutinas.map(r => {
      const suyos = lista.filter(x => x.rutina_id === r.id);
      const mus = [...new Set(suyos.flatMap(x => musDe[x.ejercicio_id] || []))];
      const dia = Object.keys(porDia).find(d => porDia[d] && porDia[d].id === r.id) || null;
      return {
        id: r.id, nombre: r.nombre, descripcion: r.descripcion,
        tipo: r.tipo_sesion, minutos: minDe[r.id] || r.duracion_estimada_min || null,
        ejercicios: suyos.length, dia, musculos: mus,
        ...(esComplementaria(r) ? { complementaria: true, dias: diasDeRutina(r) } : {}),
        ...(esRespaldo(r) ? { respaldo: true } : {}),
      };
    }),
  };
}

// ══════════════════════════════════════════════════════════════════════════
// ACTIVIDAD COMPLEMENTARIA
// ══════════════════════════════════════════════════════════════════════════
async function verCatalogo() {
  try {
    const c = await sb('actividades_catalogo?select=slug,nombre,categoria,icono,remate,pide_distancia,orden'
      + '&activo=is.true&order=orden.asc');
    return { ok: true, catalogo: Array.isArray(c) ? c : [] };
  } catch (e) {
    // Sin la migración corrida, la app ofrece su lista mínima de respaldo en
    // vez de quedarse sin nada que ofrecer.
    return { ok: true, catalogo: [], motivo: 'sin_tabla' };
  }
}

async function guardarActividad(cliente, cuerpo, hoy) {
  const tipo = String(cuerpo.tipo || '').trim();
  if (!tipo) return { ok: false, motivo: 'sin_tipo' };
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(cuerpo.fecha || '')) ? String(cuerpo.fecha) : hoy;
  // Nada de registrar en el futuro: marcar una caminata de la semana que
  // viene descuadra la adherencia de una semana que aún no pasó. Un día de
  // margen: «hoy» es la fecha de Bogotá y el teléfono puede ir adelantado
  // (un cliente de viaje en Europa, de noche, ya está en mañana).
  if (fecha > sumarDiasISO(hoy, 1)) return { ok: false, motivo: 'fecha_futura' };
  // Ni en las semanas que ya pasaron: el calendario de atrás queda como quedó.
  if (!desdeEstaSemana(hoy)(fecha)) return { ok: false, motivo: 'semana_pasada' };

  const num = (v, max) => {
    const n = aNumero(v);
    return n != null && n > 0 ? Math.min(n, max) : null;
  };
  const fila = {
    user_id: cliente.user_id,          // obligatorio en la base (ver abrirSesion)
    cliente_id: cliente.id,
    fecha,
    tipo,
    titulo: cuerpo.titulo ? String(cuerpo.titulo).slice(0, 80) : null,
    duracion_min: num(cuerpo.duracion_min, 1440),
    distancia_km: num(cuerpo.distancia_km, 500),
    intensidad: ['suave', 'moderada', 'fuerte'].includes(cuerpo.intensidad) ? cuerpo.intensidad : null,
    rpe: (() => { const n = Number(cuerpo.rpe); return Number.isFinite(n) && n >= 1 && n <= 10 ? Math.round(n) : null; })(),
    // Calorías que marcó su reloj (opcional). Columna nueva: carga/actividades-kcal.sql.
    kcal: (() => { const n = num(cuerpo.kcal, 5000); return n != null ? Math.round(n) : null; })(),
    notas: cuerpo.notas ? String(cuerpo.notas).slice(0, 300) : null,
    evento_id: cuerpo.evento_id || null,
    sesion_id: cuerpo.sesion_id || null,
    origen: 'cliente',
  };

  // Sin la columna kcal todavía (falta correr el SQL), se guarda igual sin ella.
  const conFila = async (f) => {
    try { return await f(fila); }
    catch (e) { const { kcal, ...sin } = fila; return await f(sin); }
  };
  try {
    // Editar en vez de duplicar: si manda el id de una que ya registró, se
    // corrige. Marcar dos veces la misma caminata la contaría dos veces en
    // el resumen del coach.
    if (cuerpo.id) {
      const mia = await sb(`actividades?select=id&id=eq.${encodeURIComponent(cuerpo.id)}&cliente_id=eq.${cliente.id}&limit=1`);
      if (!Array.isArray(mia) || !mia[0]) return { ok: false, motivo: 'no_es_suya' };
      const upd = await conFila(f => sb(`actividades?id=eq.${mia[0].id}`, {
        method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(f),
      }));
      return { ok: true, actividad: Array.isArray(upd) ? upd[0] : upd, actualizada: true };
    }
    const ins = await conFila(f => sb('actividades', {
      method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(f),
    }));
    return { ok: true, actividad: Array.isArray(ins) ? ins[0] : ins, actualizada: false };
  } catch (e) {
    return { ok: false, motivo: 'sin_tabla' };
  }
}

async function borrarActividad(cliente, cuerpo) {
  if (!cuerpo.id) return { ok: false, motivo: 'sin_id' };
  try {
    const mia = await sb(`actividades?select=id&id=eq.${encodeURIComponent(cuerpo.id)}&cliente_id=eq.${cliente.id}&limit=1`);
    if (!Array.isArray(mia) || !mia[0]) return { ok: false, motivo: 'no_es_suya' };
    await sb(`actividades?id=eq.${mia[0].id}`, { method: 'DELETE' });
    return { ok: true };
  } catch (e) {
    return { ok: false, motivo: 'error' };
  }
}

// ══════════════════════════════════════════════════════════════════════════
// EL RESUMEN DE LA SEMANA  ·  entrenamiento + alimentación
// ══════════════════════════════════════════════════════════════════════════
// Las dos mitades viven en bases distintas: el entrenamiento en el Supabase
// del CRM, la alimentación en `user_data` de esta misma app. Se juntan aquí
// y no en el navegador porque el módulo de entrenamiento corre dentro de un
// iframe y no tiene acceso al historial del padre.
async function verResumen(cliente, hoy) {
  const lunes = lunesDe(hoy);
  const domingo = (() => {
    const t = new Date(Date.parse(lunes + 'T00:00:00Z'));
    t.setUTCDate(t.getUTCDate() + 6);
    return t.toISOString().slice(0, 10);
  })();

  const fase = await faseVigente(sb, cliente.id, 'id,nombre,semanas,fecha_inicio,dias_semana,visible_cliente,orden', hoy);

  const [ses, act] = await Promise.all([
    sb(`sesiones?select=id,fecha,estado,rpe,duracion_seg`
      + `&cliente_id=eq.${cliente.id}&fecha=gte.${lunes}&fecha=lte.${domingo}`),
    sb(`actividades?select=id,fecha,tipo,duracion_min,distancia_km`
      + `&cliente_id=eq.${cliente.id}&fecha=gte.${lunes}&fecha=lte.${domingo}`).catch(() => []),
  ]);
  const sesiones = (Array.isArray(ses) ? ses : []);
  const hechas = sesiones.filter(s => s.estado === 'completada');
  const actividades = Array.isArray(act) ? act : [];
  const rpes = hechas.map(s => Number(s.rpe)).filter(n => Number.isFinite(n) && n > 0);

  return {
    ok: true,
    semana: { desde: lunes, hasta: domingo, iso: semanaISO(hoy) },
    entreno: {
      planeados: fase ? (fase.dias_semana || []).length : 0,
      hechos: hechas.length,
      saltados: sesiones.filter(s => s.estado === 'saltada').length,
      en_curso: sesiones.filter(s => s.estado === 'en_curso').length,
      minutos: Math.round(hechas.reduce((a, s) => a + (Number(s.duracion_seg) || 0), 0) / 60),
      rpe_promedio: rpes.length ? Math.round(rpes.reduce((a, b) => a + b, 0) / rpes.length * 10) / 10 : null,
      fase: fase ? { nombre: nombreFase(fase.nombre), semana_actual: semanaDeFase(fase, hoy), semanas: fase.semanas } : null,
    },
    complementaria: {
      veces: actividades.length,
      minutos: actividades.reduce((a, x) => a + (Number(x.duracion_min) || 0), 0),
      km: Math.round(actividades.reduce((a, x) => a + (Number(x.distancia_km) || 0), 0) * 10) / 10,
      tipos: [...new Set(actividades.map(x => x.tipo))],
    },
    alimentacion: await resumenAlimentacion(cliente.nombre, lunes, domingo),
  };
}

// La mitad de alimentación sale de `user_data`, que es de ESTA app, no del
// CRM. `history[fecha]` ya trae el total del día calculado por el
// mealtracker: aquí solo se promedia, para no tener una segunda forma de
// sumar macros que se desvíe de la que el cliente ve en su pantalla.
async function resumenAlimentacion(nombre, lunes, domingo) {
  const URL = process.env.SUPABASE_URL;
  const KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!URL || !KEY) return null;
  try {
    const r = await fetch(
      `${URL}/rest/v1/user_data?select=name,history:data->history,goals:data->goals`,
      { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
    if (!r.ok) return null;
    const filas = await r.json();
    const buscado = normalizeName(nombre);
    const fila = (Array.isArray(filas) ? filas : []).find(x => normalizeName(x.name) === buscado);
    if (!fila) return null;

    const history = fila.history || {};
    const dias = [];
    for (let t = new Date(Date.parse(lunes + 'T00:00:00Z'));
         t.toISOString().slice(0, 10) <= domingo;
         t.setUTCDate(t.getUTCDate() + 1)) {
      const f = t.toISOString().slice(0, 10);
      const tot = history[f];
      if (tot && typeof tot === 'object') {
        dias.push({ kcal: Number(tot.kcal || 0), p: Number(tot.p || 0), c: Number(tot.c || 0), g: Number(tot.g || 0) });
      }
    }
    const prom = (k) => dias.length ? Math.round(dias.reduce((a, b) => a + b[k], 0) / dias.length) : null;
    const goals = fila.goals || {};
    return {
      dias: dias.length,
      kcal: prom('kcal'), proteina: prom('p'), carbos: prom('c'), grasas: prom('g'),
      meta_kcal: Number(goals.kcal) || null,
      meta_proteina: Number(goals.p) || null,
    };
  } catch (e) {
    return null;
  }
}

// ══════════════════════════════════════════════════════════════════════════
// MIS MEDIDAS  ·  peso y % de grasa que registra el propio cliente
// ══════════════════════════════════════════════════════════════════════════
// Van a la MISMA tabla que las mediciones que registra el coach en el CRM
// (mediciones_corporales), así la gráfica de Composición y el aviso de "la
// meta quedó vieja" las usan sin cambiar nada. Se marcan `origen='cliente'`
// para distinguirlas; lo importado o lo del coach no lleva esa marca.
//
// Nunca se da por buena para cambiar la meta: el CRM la enseña y el coach
// decide, como con cualquier medición.
const MEDIDA_LIMITES = { peso: [25, 350], grasa: [2, 70] };

// ── «Tu caso» en las cápsulas ───────────────────────────────────────────
// Lo justo de sus registros para que una cápsula muestre su propio caso en
// vez del ejemplo general: su peso y sus pesajes recientes, y el ejercicio
// con carga que más ha repetido (sus últimas 4 sesiones y el rango de
// repeticiones de su rutina). Solo lectura; si algo falta, va vacío y la
// cápsula muestra el ejemplo de siempre.
const rangoDe = (txt) => {
  const m = String(txt || '').match(/(\d+)\s*(?:-|–|a|al)\s*(\d+)/i);
  if (m && +m[1] > 0 && +m[2] >= +m[1]) return [+m[1], +m[2]];
  return null;
};
async function listosParaSubir(por) {
  const hace21 = new Date(Date.now() - 21 * 864e5).toISOString().slice(0, 10);
  const vivos = Object.entries(por).map(([id, e]) => {
    const f = Object.keys(e.dias).sort().pop();
    if (!f || f < hace21 || e.unidades.size !== 1 || !e.re) return null;
    const ss = e.dias[f], max = Math.max(...ss.map(x => x.peso));
    const reps = ss.filter(x => x.peso === max).map(x => x.reps);
    return reps.length >= 2 ? { id, re: e.re, fecha: f, peso: max, reps, unidad: [...e.unidades][0] } : null;
  }).filter(Boolean);
  if (!vivos.length) return [];
  const [fichas, res] = await Promise.all([
    sb(`ejercicios?select=id,nombre,alias&id=in.(${vivos.map(v => v.id).join(',')})`).catch(() => []),
    sb(`rutina_ejercicios?select=id,reps&id=in.(${[...new Set(vivos.map(v => v.re))].join(',')})`).catch(() => []),
  ]);
  const nom = new Map((Array.isArray(fichas) ? fichas : []).map(f => [String(f.id), f.alias || f.nombre]));
  const rng = new Map((Array.isArray(res) ? res : []).map(r => [String(r.id), rangoDe(r.reps)]));
  return vivos.map(v => ({ ...v, rango: rng.get(String(v.re)) || null, nombre: nom.get(String(v.id)) || null }))
    .filter(v => v.rango && v.nombre && v.reps.every(n => n >= v.rango[1]))
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, 3)
    .map(v => ({ nombre: v.nombre, fecha: v.fecha, peso: v.peso, unidad: v.unidad, reps: v.reps, rango: v.rango, sugerido: Math.round((v.peso + (v.unidad === 'lb' ? 5 : 2.5)) * 100) / 100 }));
}
// En qué fase del programa va: clientes.journey._etapa, la que el coach lleva
// en el Journey del CRM (journey.js, misma regla). Sin etapa guardada: quien
// entró desde JOURNEY_DESDE empieza en la primera; los de antes, en la última.
const JOURNEY_DESDE = '2026-12-14', JOURNEY_ULTIMA = 5;
export function faseDe(c) {
  const e = c && c.journey && typeof c.journey === 'object' ? c.journey._etapa : null;
  if (Number.isInteger(e) && e >= 0 && e <= JOURNEY_ULTIMA) return e;
  const nuevo = [c && c.fecha_inicio, c && c.created_at].some(f => String(f || '').slice(0, 10) >= JOURNEY_DESDE);
  return nuevo ? 0 : JOURNEY_ULTIMA;
}
async function faseDelTrayecto(cliente) {
  const r = await sb(`clientes?select=journey,fecha_inicio,created_at&id=eq.${cliente.id}&limit=1`).catch(() => null);
  return { ok: true, fase: Array.isArray(r) && r[0] ? faseDe(r[0]) : null };
}

async function datosAprende(cliente) {
  const out = { ok: true, peso: null, pesos: [], ejercicio: null, sexo: null, pedidas: [], subir: [] };
  // Lo que su coach le dejó leer (para «Para ti esta semana»).
  try { out.pedidas = await lecturasDelCoach(cliente); } catch (e) { out.pedidas = []; }
  // Su sexo (ficha del CRM): elige la versión de algunas portadas.
  const ficha = await sb(`clientes?select=sexo&id=eq.${cliente.id}&limit=1`).catch(() => null);
  if (Array.isArray(ficha) && ficha[0] && (ficha[0].sexo === 'F' || ficha[0].sexo === 'M')) out.sexo = ficha[0].sexo;
  const med = await sb(`mediciones_corporales?select=fecha,peso&cliente_id=eq.${cliente.id}&peso=not.is.null&order=fecha.desc&limit=28`).catch(() => []);
  if (Array.isArray(med) && med.length) {
    out.pesos = med.map(m => ({ fecha: String(m.fecha).slice(0, 10), peso: Number(m.peso) })).filter(m => m.peso > 25 && m.peso < 300);
    out.peso = out.pesos.length ? out.pesos[0].peso : null;
  }
  const ses = await sb(`sesiones?select=id,fecha&cliente_id=eq.${cliente.id}&order=fecha.desc&limit=24`).catch(() => []);
  if (!Array.isArray(ses) || !ses.length) return out;
  const fechaDe = {}; ses.forEach(x => { fechaDe[x.id] = String(x.fecha).slice(0, 10); });
  const logs = await sb(`series_log?select=sesion_id,ejercicio_id,rutina_ejercicio_id,serie_num,reps,peso,unidad`
    + `&sesion_id=in.(${ses.map(x => x.id).join(',')})&completada=is.true&order=serie_num.asc&limit=1000`).catch(() => []);
  if (!Array.isArray(logs) || !logs.length) return out;
  // Por ejercicio y día; solo series con peso y repeticiones.
  const por = {};
  logs.forEach(l => {
    const f = fechaDe[l.sesion_id], peso = Number(l.peso), reps = Number(l.reps);
    if (!f || !(peso > 0) || !(reps > 0)) return;
    const e = por[l.ejercicio_id] || (por[l.ejercicio_id] = { dias: {}, re: l.rutina_ejercicio_id, unidades: new Set() });
    (e.dias[f] || (e.dias[f] = [])).push({ peso, reps });
    e.unidades.add(l.unidad || 'kg');
  });
  // El que más días tiene (al menos 3), con una sola unidad.
  const cand = Object.entries(por).filter(([, e]) => Object.keys(e.dias).length >= 3 && e.unidades.size === 1)
    .sort((a, b) => Object.keys(b[1].dias).length - Object.keys(a[1].dias).length);
  // Los ejercicios en los que ya cerró el tope de su rango en todas las series
  // de la última vez (últimos 21 días): «Tu paso» de «Cuándo subir el peso».
  try { out.subir = await listosParaSubir(por); } catch (err) { out.subir = []; }
  if (!cand.length) return out;
  const [ejId, e] = cand[0];
  const [fichaEj, re] = await Promise.all([
    sb(`ejercicios?select=nombre,alias&id=eq.${ejId}&limit=1`).catch(() => []),
    e.re ? sb(`rutina_ejercicios?select=reps&id=eq.${e.re}&limit=1`).catch(() => []) : [],
  ]);
  const fechas = Object.keys(e.dias).sort().slice(-4);
  out.ejercicio = {
    nombre: (Array.isArray(fichaEj) && fichaEj[0] && (fichaEj[0].alias || fichaEj[0].nombre)) || null,
    unidad: [...e.unidades][0],
    rango: rangoDe(Array.isArray(re) && re[0] ? re[0].reps : null),
    sesiones: fechas.map(f => {
      const ss = e.dias[f], max = Math.max(...ss.map(x => x.peso));
      // Las series con el peso de trabajo (el más alto de ese día).
      return { fecha: f, peso: max, reps: ss.filter(x => x.peso === max).map(x => x.reps) };
    }),
  };
  return out;
}

async function verMedidas(cliente) {
  const filas = await sb(`mediciones_corporales?select=id,fecha,peso,grasa_pct`
    + `&cliente_id=eq.${cliente.id}&order=fecha.desc&limit=24`).catch(() => null);
  if (!Array.isArray(filas)) return { ok: false, motivo: 'sin_tabla' };
  return { ok: true, medidas: filas.map(m => ({ id: m.id, fecha: m.fecha, peso: m.peso, grasa_pct: m.grasa_pct })) };
}

async function guardarMedida(cliente, cuerpo, hoy) {
  const peso = aNumero(cuerpo.peso);
  const grasa = aNumero(cuerpo.grasa_pct);
  const [pMin, pMax] = MEDIDA_LIMITES.peso, [gMin, gMax] = MEDIDA_LIMITES.grasa;
  if (peso == null && grasa == null) return { ok: false, motivo: 'vacia' };
  if (peso != null && (peso < pMin || peso > pMax)) return { ok: false, motivo: 'peso_fuera_de_rango' };
  if (grasa != null && (grasa < gMin || grasa > gMax)) return { ok: false, motivo: 'grasa_fuera_de_rango' };
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(cuerpo.fecha || '')) ? String(cuerpo.fecha) : hoy;
  // El mismo día de margen que la actividad: el teléfono pone su fecha.
  if (fecha > sumarDiasISO(hoy, 1)) return { ok: false, motivo: 'fecha_futura' };

  // La anterior, para decirle al coach cuánto cambió.
  const previas = await sb(`mediciones_corporales?select=fecha,peso,grasa_pct&cliente_id=eq.${cliente.id}`
    + `&fecha=lte.${fecha}&order=fecha.desc&limit=1`).catch(() => []);
  const previa = Array.isArray(previas) ? previas[0] : null;

  const fila = {
    user_id: cliente.user_id,
    cliente_id: cliente.id,
    fecha,
    peso,
    grasa_pct: grasa,
    notas: cuerpo.nota ? String(cuerpo.nota).slice(0, 300) : null,
  };
  const ins = await sb('mediciones_corporales', {
    method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ ...fila, origen: 'cliente' }),
  }).catch(() => sb('mediciones_corporales', {   // sin la columna `origen` todavía
    method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(fila),
  }));
  const m = Array.isArray(ins) ? ins[0] : ins;
  if (!m) return { ok: false, motivo: 'no_se_guardo' };

  const dif = (a, b, u) => (a != null && b != null ? ` (${a - b > 0 ? '+' : ''}${(a - b).toFixed(1)} ${u})` : '');
  const partes = [
    peso != null ? `${peso} kg${dif(peso, previa ? Number(previa.peso) : null, 'kg')}` : null,
    grasa != null ? `${grasa}% grasa${dif(grasa, previa && previa.grasa_pct != null ? Number(previa.grasa_pct) : null, 'pts')}` : null,
  ].filter(Boolean);
  await alertarCoach({ title: `${cliente.nombre} registró su medida`, body: partes.join(' · '), tag: 'ecm-medida', ir: `?seg=${cliente.id}` });
  return { ok: true, medida: { id: m.id, fecha: m.fecha, peso: m.peso, grasa_pct: m.grasa_pct } };
}

// ══════════════════════════════════════════════════════════════════════════
// NOTAS PARA EL COACH  ·  sobre la rutina entera o sobre un ejercicio
// ══════════════════════════════════════════════════════════════════════════
// «El press me molesta en el hombro», «la rutina del jueves me queda larga».
// Llegan a la Bandeja del CRM y al teléfono del coach. La tabla
// `notas_entreno` llega con carga/migracion-bandeja.sql.
// ── ENCUESTA DE LA APP ─────────────────────────────────────────────────
// Una sola vez por cliente, a los 15 días de su primer uso de la app y con
// al menos 5 días de uso (ver encuestaPorUso). Si ya la respondió, nunca más. «Ahora no» lo
// guarda el teléfono (vuelve a salir la semana siguiente). Tabla:
// CRM_entrenaconmetodo/migraciones/encuesta-app.sql.
export const ENCUESTA_ID = 'app-1';
// No sale antes de esta fecha (decisión del coach: desde el lunes 2 de
// noviembre). Las pruebas la apagan con ENCUESTA_DESDE vacío.
export const ENCUESTA_DESDE = '2026-11-02';
const encuestaDesde = () => (process.env.ENCUESTA_DESDE ?? ENCUESTA_DESDE);
export function semanaCliente(inicio, hoy) {
  const d = String(inicio || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d > hoy) return null;
  return Math.floor((Date.parse(hoy) - Date.parse(d)) / 86400000 / 7) + 1;
}
async function inicioCliente(cliente) {
  const r = await sb(`clientes?select=fecha_inicio,created_at&id=eq.${cliente.id}&limit=1`).catch(() => null);
  const c = Array.isArray(r) ? r[0] : null;
  return c ? (c.fecha_inicio || String(c.created_at || '').slice(0, 10) || null) : null;
}
// Cuándo sale: a los 15 días de su PRIMER uso de la app (no de su inicio en
// el CRM: quien empezó el programa hace meses y recién instala la app no
// tiene nada que opinar todavía) y con al menos 5 días de uso. El uso sale de
// `app_uso` (una fila por cliente y por día, la de Enganche), en la base de
// ESTA app. Si no se puede saber, no sale.
export const ENCUESTA_DIAS = 15;
export const ENCUESTA_MIN_DIAS_USO = 5;
async function usoDeLaApp(nombres, hoy) {
  const URL = process.env.SUPABASE_URL;
  const KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!URL || !KEY) return null;
  const buscados = new Set(nombres.filter(Boolean).map(normalizeName));
  const desde = new Date(Date.parse(hoy) - 400 * 86400000).toISOString().slice(0, 10);
  try {
    const r = await fetch(`${URL}/rest/v1/app_uso?select=name,fecha&fecha=gte.${desde}&limit=50000`,
      { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
    if (!r.ok) return null;
    const filas = await r.json();
    const dias = [...new Set((Array.isArray(filas) ? filas : []).filter(x => buscados.has(normalizeName(x.name))).map(x => String(x.fecha).slice(0, 10)))].sort();
    return { primero: dias[0] || null, dias: dias.length };
  } catch (e) { return null; }
}
export function encuestaPorUso(uso, hoy) {
  if (!uso || !uso.primero) return { toca: false, motivo: 'sin_uso' };
  const desdePrimerUso = Math.floor((Date.parse(hoy) - Date.parse(uso.primero)) / 86400000);
  if (desdePrimerUso < ENCUESTA_DIAS) return { toca: false, motivo: 'antes_de_15_dias', desdePrimerUso, diasUso: uso.dias };
  if (uso.dias < ENCUESTA_MIN_DIAS_USO) return { toca: false, motivo: 'poco_uso', desdePrimerUso, diasUso: uso.dias };
  return { toca: true, desdePrimerUso, diasUso: uso.dias };
}
async function verEncuesta(cliente, hoy, nombrePedido) {
  if (String(cliente.estado || 'activo').toLowerCase() !== 'activo') return { ok: true, toca: false, motivo: 'no_activo' };
  if (encuestaDesde() && hoy < encuestaDesde()) return { ok: true, toca: false, motivo: 'antes_de_fecha', desde: encuestaDesde() };
  const semana = semanaCliente(await inicioCliente(cliente), hoy);
  const porUso = encuestaPorUso(await usoDeLaApp([nombrePedido, cliente.nombre], hoy), hoy);
  if (!porUso.toca) return { ok: true, toca: false, semana, ...porUso };
  let ya;
  try { ya = await sb(`encuesta_app?select=id&cliente_id=eq.${cliente.id}&encuesta=eq.${ENCUESTA_ID}&limit=1`); }
  catch (e) { return { ok: false, toca: false, motivo: 'sin_tabla' }; }
  if (Array.isArray(ya) && ya.length) return { ok: true, toca: false, semana, motivo: 'respondida' };
  return { ok: true, toca: true, semana };
}
async function responderEncuesta(cliente, cuerpo, hoy) {
  const n = (v, min, max) => { const x = Number(v); return Number.isInteger(x) && x >= min && x <= max ? x : null; };
  const fila = {
    user_id: cliente.user_id, cliente_id: cliente.id, encuesta: ENCUESTA_ID, fecha: hoy,
    semana: semanaCliente(await inicioCliente(cliente), hoy),
    util: n(cuerpo.util, 1, 5), facil: n(cuerpo.facil, 1, 5), agradable: n(cuerpo.agradable, 1, 5), recomienda: n(cuerpo.recomienda, 0, 10),
  };
  if ([fila.util, fila.facil, fila.agradable, fila.recomienda].some(v => v === null)) return { ok: false, motivo: 'incompleta' };
  // La quinta, abierta y opcional: «¿Qué mejorarías?».
  const mejoraria = String(cuerpo.mejoraria || '').trim().slice(0, 600);
  const guardar = (f) => sb('encuesta_app?on_conflict=cliente_id,encuesta', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify(f) });
  try {
    // Una sola por cliente: si ya estaba (dos toques), no se duplica ni se pisa.
    await guardar(mejoraria ? { ...fila, mejoraria } : fila);
  } catch (e) {
    // Tabla creada antes de la pregunta abierta: se guardan las 4 de todos modos.
    try { if (!mejoraria) throw e; await guardar(fila); } catch (e2) { return { ok: false, motivo: 'sin_tabla' }; }
  }
  return { ok: true };
}

async function guardarNota(cliente, cuerpo, hoy) {
  const texto = String(cuerpo.texto || '').trim().slice(0, 600);
  if (!texto) return { ok: false, motivo: 'vacia' };

  // Todo lo que se referencia tiene que ser SUYO.
  let rutina = null, ejercicioNombre = null, ejercicioLargo = null;
  if (cuerpo.rutina_id) {
    const rr = await sb(`rutinas?select=id,nombre&id=eq.${encodeURIComponent(cuerpo.rutina_id)}&cliente_id=eq.${cliente.id}&limit=1`);
    rutina = Array.isArray(rr) ? rr[0] : null;
    if (!rutina) return { ok: false, motivo: 'no_es_suya' };
  }
  let reId = null, ejId = null;
  if (cuerpo.rutina_ejercicio_id && rutina) {
    const re = await sb(`rutina_ejercicios?select=id,ejercicio_id&id=eq.${encodeURIComponent(cuerpo.rutina_ejercicio_id)}&rutina_id=eq.${rutina.id}&limit=1`);
    const x = Array.isArray(re) ? re[0] : null;
    if (x) {
      reId = x.id; ejId = x.ejercicio_id;
      const ej = await sb(`ejercicios?select=nombre,alias&id=eq.${ejId}&limit=1`)
        .catch(() => sb(`ejercicios?select=nombre&id=eq.${ejId}&limit=1`)).catch(() => []);
      const x0 = Array.isArray(ej) ? ej[0] : null;
      ejercicioNombre = x0 ? x0.nombre : null;
      // En el WhatsApp va como en la app: inglés primero, español entre paréntesis.
      ejercicioLargo = x0 ? (x0.alias && x0.alias !== x0.nombre ? `${x0.alias} (${x0.nombre})` : x0.nombre) : null;
    }
  }
  let sesionId = null;
  if (cuerpo.sesion_id) {
    const s = await sb(`sesiones?select=id&id=eq.${encodeURIComponent(cuerpo.sesion_id)}&cliente_id=eq.${cliente.id}&limit=1`);
    sesionId = Array.isArray(s) && s[0] ? s[0].id : null;
  }

  let ins;
  try {
    ins = await sb('notas_entreno', {
      method: 'POST', headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        user_id: cliente.user_id, cliente_id: cliente.id, fecha: hoy,
        rutina_id: rutina ? rutina.id : null, rutina_ejercicio_id: reId, ejercicio_id: ejId,
        sesion_id: sesionId, texto,
      }),
    });
  } catch (e) {
    return { ok: false, motivo: 'sin_tabla' };
  }
  const sobre = ejercicioNombre || (rutina ? rutina.nombre : null);
  await alertarCoach({ title: `${cliente.nombre}${sobre ? ` · ${sobre}` : ''}`, body: texto, tag: 'ecm-nota' });
  // Y a tu WhatsApp: con quién, qué ejercicio (o que es general) y la nota.
  await whatsappCoach(textoNotaWhatsapp({
    cliente: cliente.nombre, ejercicio: ejercicioLargo, rutina: rutina ? rutina.nombre : null, texto,
  }));
  const n = Array.isArray(ins) ? ins[0] : ins;
  return { ok: true, nota: { id: n && n.id, texto, creado_en: (n && n.created_at) || new Date().toISOString(), ejercicio_id: ejId } };
}


// ══════════════════════════════════════════════════════════════════════════
// DASH · las últimas 12 semanas en números
// ══════════════════════════════════════════════════════════════════════════
// Lo que la pantalla de Dash dibuja del entrenamiento. La comida no pasa por
// aquí: la app ya la tiene en el teléfono, con los mismos totales que el
// cliente ve en su día.
//
// La FUERZA se mide con el 1RM estimado (Epley: kg × (1 + reps/30)) de la
// mejor serie de cada sesión. Es lo que deja comparar 60 × 10 con 65 × 6: el
// peso solo, o las reps solas, dicen «igual» o «peor» cuando se progresó.
// Series de más de 15 reps no cuentan: ahí la fórmula ya no significa nada.
const DASH_SEMANAS = 12;
const DASH_EJERCICIOS = 4;
const E1RM_MAX_REPS = 15;

export const e1rm = (kg, reps) => {
  const r = Number(reps);
  if (!(kg > 0) || !Number.isFinite(r) || r <= 0 || r > E1RM_MAX_REPS) return null;
  return Math.round(kg * (1 + r / 30) * 10) / 10;
};

// Puro, para poder probarlo sin base: recibe las filas ya leídas.
// `alias`: el nombre original en inglés, que la app muestra chico debajo.
// Las actividades de cardio, por si la tabla del catálogo no está.
const CARDIO_BASE = ['cinta', 'eliptica', 'remo_maquina', 'escaladora', 'bici_estatica', 'running', 'caminata', 'bici', 'ciclismo', 'spinning', 'trote', 'hiit', 'cuerda'];
// Lo del calendario que el coach le pide HACER (no citas ni notas).
const EVENTOS_QUE_SE_HACEN = ['actividad', 'medidas', 'peso', 'fotos', 'medicion'];

export function armarDash({ hoy, fases = [], sesiones = [], series = [], nombres = {}, alias = {}, actividades = [], medidas = [],
  eventosSemana = {}, registros = [], categorias = {}, programa = null, pendientes = [], ausentes = new Set() }) {
  const lunesHoy = lunesDe(hoy);
  const semanas = [];
  for (let i = DASH_SEMANAS - 1; i >= 0; i--) {
    const desde = sumarDiasISO(lunesHoy, -7 * i);
    semanas.push({ desde, hasta: sumarDiasISO(desde, 6), planeados: 0, hechos: 0, volumen_kg: 0, cardio_min: 0 });
  }
  const semanaDe = (f) => semanas.find(w => f >= w.desde && f <= w.hasta) || null;

  // Lo planeado: los días de la fase que cubría esa semana. Sin fase, cero —
  // no se inventa una meta que el coach no puso. Los días que estuvo fuera
  // (viaje, enfermedad…) no se cuentan.
  const LETRAS_SEM = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  semanas.forEach(w => {
    const f = fases.find(x => x.fecha_inicio && x.fecha_inicio <= w.hasta && finDeFase(x) >= w.desde);
    const total = f ? (f.dias_semana || []).length : 0;
    const dias = new Set((f?.dias_semana || []).map(String));
    let fuera = 0;
    for (let i = 0; i < 7 && f && ausentes.size; i++) if (dias.has(LETRAS_SEM[i]) && ausentes.has(sumarDiasISO(w.desde, i))) fuera++;
    w.planeados = Math.max(0, total - fuera);
  });

  const fechaDe = {};
  sesiones.forEach(ses => {
    fechaDe[ses.id] = ses.fecha;
    if (ses.estado !== 'completada' || ses.bloque) return;
    const w = semanaDe(ses.fecha);
    if (w) w.hechos++;
  });

  // La semana en curso, día por día (lunes a domingo): si le tocaba fuerza y
  // si entrenó. Es lo que dibujan los 7 círculos de «Tu semana» en el Dash.
  {
    const w = semanas[semanas.length - 1];
    const f = fases.find(x => x.fecha_inicio && x.fecha_inicio <= w.hasta && finDeFase(x) >= w.desde);
    const dias = new Set((f?.dias_semana || []).map(String));
    const conEntreno = new Set(sesiones.filter(x => x.estado === 'completada' && !x.bloque).map(x => x.fecha));
    w.dias_fuerza = LETRAS_SEM.map((letra, i) => {
      const fecha = sumarDiasISO(w.desde, i);
      const enFase = !!f && fecha >= f.fecha_inicio && fecha <= finDeFase(f);
      return { fecha, plan: enFase && dias.has(letra) && !ausentes.has(fecha), hecho: conEntreno.has(fecha) };
    });
  }

  // Mejor e1RM de cada ejercicio en cada fecha, y el peso más alto que movió
  // ese día (con sus reps): lo segundo es la gráfica de «Progreso de pesos».
  const mejor = {};
  const masPesado = {};
  series.forEach(l => {
    const fecha = fechaDe[l.sesion_id];
    if (!fecha) return;
    const kg = aKg(l.peso, l.unidad);
    const reps = Number(l.reps);
    if (kg > 0) {
      const dia = masPesado[l.ejercicio_id] || (masPesado[l.ejercicio_id] = {});
      if (!dia[fecha] || kg > dia[fecha].kg || (kg === dia[fecha].kg && reps > (dia[fecha].reps || 0))) dia[fecha] = { kg, reps: reps > 0 ? reps : null };
    }
    const w = semanaDe(fecha);
    if (w && kg > 0 && reps > 0) w.volumen_kg += kg * reps;
    const est = e1rm(kg, reps);
    if (est == null) return;
    const porFecha = mejor[l.ejercicio_id] || (mejor[l.ejercicio_id] = {});
    if (!porFecha[fecha] || est > porFecha[fecha]) porFecha[fecha] = est;
  });
  semanas.forEach(w => { w.volumen_kg = Math.round(w.volumen_kg); });

  actividades.forEach(a => {
    const w = semanaDe(a.fecha);
    if (w) w.cardio_min += Number(a.duracion_min) || 0;
  });

  // Los que más ha hecho, que son los que tienen una tendencia que leer. Con
  // una sola sesión no hay línea: se quedan fuera.
  const ejercicios = Object.entries(mejor)
    .map(([id, porFecha]) => {
      const puntos = Object.keys(porFecha).sort().map(fecha => ({ fecha, e1rm: porFecha[fecha] }));
      return { id, nombre: nombres[id] || 'Ejercicio', alias: alias[id] || null, puntos };
    })
    .filter(e => e.puntos.length >= 2)
    .sort((a, b) => b.puntos.length - a.puntos.length || a.nombre.localeCompare(b.nombre))
    .slice(0, DASH_EJERCICIOS)
    .map(e => ({ ...e, inicio: e.puntos[0].e1rm, actual: e.puntos[e.puntos.length - 1].e1rm }));

  // PROGRESO DE PESOS: cada ejercicio de su programa (el ciclo de hoy) con lo
  // más pesado que movió en cada sesión. Sin programa, los que más ha hecho.
  const filaPesos = (id) => {
    const dias = masPesado[id] || {};
    const puntos = Object.keys(dias).sort().map(fecha => ({ fecha, kg: Math.round(dias[fecha].kg * 10) / 10, reps: dias[fecha].reps }));
    return { id, nombre: nombres[id] || 'Ejercicio', alias: alias[id] || null, puntos,
      inicio: puntos.length ? puntos[0].kg : null, actual: puntos.length ? puntos[puntos.length - 1].kg : null };
  };
  const pesos = (Array.isArray(programa) && programa.length
    ? programa.filter(id => masPesado[id]).map(filaPesos)
    : Object.keys(masPesado).map(filaPesos).filter(e => e.puntos.length >= 2)
      .sort((a, b) => b.puntos.length - a.puntos.length).slice(0, DASH_EJERCICIOS));

  // ── LA SEMANA EN CURSO, de lunes a domingo ──────────────────────────────
  //   fuerza  — entrenos hechos contra los días de la fase
  //   cardio  — días con cardio (caminadora, elíptica, running…)
  //   coach   — lo que el coach le puso en el calendario y ya hizo
  //   extra   — días con actividad que se puso él solo (deporte u otra),
  //             sin contar el cardio, que va aparte
  const actual = semanas[semanas.length - 1];
  const deLaSemana = (f) => f >= actual.desde && f <= actual.hasta;
  const esCardio = (tipo) => (categorias[tipo] ? categorias[tipo] === 'cardio' : CARDIO_BASE.includes(tipo));
  const actSemana = actividades.filter(a => deLaSemana(a.fecha));
  const diasCon = (lista) => new Set(lista.map(a => a.fecha)).size;
  // Días con cardio de cada semana (para comparar la semana con la pasada).
  semanas.forEach(w => { w.cardio_dias = diasCon(actividades.filter(a => a.fecha >= w.desde && a.fecha <= w.hasta && esCardio(a.tipo))); });
  const hechoRegistro = new Set(registros.filter(r => r.estado === 'hecho').map(r => `${r.evento_id}:${r.fecha}`));
  const hechoActividad = new Set(actSemana.filter(a => a.evento_id).map(a => `${a.evento_id}:${a.fecha}`));
  let coachTotal = 0, coachHechos = 0;
  Object.entries(eventosSemana).forEach(([fecha, evs]) => {
    if (!deLaSemana(fecha)) return;
    evs.filter(ev => EVENTOS_QUE_SE_HACEN.includes(ev.tipo)).forEach(ev => {
      coachTotal++;
      if (hechoRegistro.has(`${ev.id}:${fecha}`) || hechoActividad.has(`${ev.id}:${fecha}`)) coachHechos++;
    });
  });
  const semana = {
    desde: actual.desde, hasta: actual.hasta,
    fuerza: { hechos: actual.hechos, planeados: actual.planeados },
    cardio: { dias: diasCon(actSemana.filter(a => esCardio(a.tipo))) },
    coach: { hechos: coachHechos, total: coachTotal },
    extra: { dias: diasCon(actSemana.filter(a => !a.evento_id && a.tipo && !esCardio(a.tipo))) },
    // La actividad extra de la semana por tipo y los puntos que suma a la
    // performance (la misma regla del CRM, _actividad.js).
    actividad_extra: actividadExtra(actSemana),
    bono: bonoExtra(actividadExtra(actSemana)),
  };
  // SIN DEUDA: lo planeado HASTA HOY. Los días de la fase que ya pasaron
  // cuentan (hechos o no); hoy cuenta solo si ya entrenó. Así el martes con
  // el lunes hecho va al 100 %, no al 33 % por lo que aún no toca; y el
  // domingo es lo hecho contra la semana entera.
  const faseActual = fases.find(x => x.fecha_inicio && x.fecha_inicio <= actual.hasta && finDeFase(x) >= actual.desde);
  const LETRAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const diasFase = new Set((faseActual?.dias_semana || []).map(String));
  const hechosHoy = sesiones.filter(x => x.fecha === hoy && x.estado === 'completada' && !x.bloque).length;
  let planeadosHoy = 0;
  for (let i = 0; i < 7; i++) {
    const f = sumarDiasISO(actual.desde, i);
    if (f > hoy || !diasFase.has(LETRAS[i]) || ausentes.has(f)) continue;
    if (f < hoy || hechosHoy > 0) planeadosHoy++;
  }
  semana.fuerza.planeados_hoy = Math.max(planeadosHoy, Math.min(actual.hechos, actual.planeados));
  // Lo que el coach le puso HOY (cardio, pesarse, fotos, medición) y si ya está.
  // Lo que dijo que no puede hacer («no tengo cómo pesarme») no se pide.
  const saltadoRegistro = new Set(registros.filter(r => r.estado === 'saltado').map(r => `${r.evento_id}:${r.fecha}`));
  semana.hoy = (eventosSemana[hoy] || []).filter(ev => EVENTOS_QUE_SE_HACEN.includes(ev.tipo) && !saltadoRegistro.has(`${ev.id}:${hoy}`))
    .map(ev => ({ id: ev.id, tipo: ev.tipo, titulo: ev.titulo, duracion_min: ev.duracion_min || null,
      hecho: hechoRegistro.has(`${ev.id}:${hoy}`) || hechoActividad.has(`${ev.id}:${hoy}`),
      ...((pendientes && pendientes.desdeHoy && pendientes.desdeHoy[ev.tipo === 'fotos' ? 'fotos' : 'comp']) ? { desde: pendientes.desdeHoy[ev.tipo === 'fotos' ? 'fotos' : 'comp'] } : {}) }));
  // Y lo que quedó pendiente de días pasados (pesarse, fotos, medición):
  // sigue en Hoy, con su fecha, hasta que lo haga.
  (Array.isArray(pendientes) ? pendientes : []).forEach(p => {
    semana.hoy.push({ id: p.id, tipo: p.tipo, titulo: p.titulo, duracion_min: null, hecho: false, atrasado: true, fecha: p.fecha, desde: p.desde || p.fecha, dias: p.dias });
  });
  // Lo que el coach programó (cardio, caminata, deporte) en días que ya
  // pasaron y no marcó: resta poquito (_actividad.js, penalSinMarcar).
  semana.cardio_coach = cardioDelCoach(eventosSemana, hechoActividad, actual.desde, hoy);
  semana.penal = penalSinMarcar(semana.cardio_coach);

  // INTENSIDAD · lo duro que se sintió cada entreno (1 a 10, lo marca al
  // terminar). Promedio y acumulado (la suma) del día, la semana y el mes.
  const conRpe = sesiones.filter(x => x.estado === 'completada' && !x.bloque && Number(x.rpe) >= 1 && Number(x.rpe) <= 10);
  const resumenRpe = (lista) => {
    const n = lista.length, suma = lista.reduce((a, x) => a + Number(x.rpe), 0);
    return { n, suma, prom: n ? Math.round((suma / n) * 10) / 10 : null };
  };
  semanas.forEach(w => {
    const r = resumenRpe(conRpe.filter(x => x.fecha >= w.desde && x.fecha <= w.hasta));
    w.rpe_n = r.n; w.rpe_suma = r.suma; w.rpe_prom = r.prom;
  });
  const porDia = {};
  conRpe.forEach(x => { (porDia[x.fecha] || (porDia[x.fecha] = [])).push(x); });
  const desde28 = sumarDiasISO(hoy, -27);
  const intensidad = {
    semana: resumenRpe(conRpe.filter(x => x.fecha >= actual.desde && x.fecha <= actual.hasta)),
    mes: resumenRpe(conRpe.filter(x => String(x.fecha).slice(0, 7) === hoy.slice(0, 7))),
    // Los últimos 28 días, uno por uno (solo los que tuvieron entreno).
    dias: Object.keys(porDia).filter(f => f >= desde28).sort().map(f => ({ fecha: f, ...resumenRpe(porDia[f]) })),
  };
  semana.intensidad = intensidad.semana;

  // ── EL MES PASADO (el resumen que se abre una vez al empezar el mes) ────
  //   rutinas — hechas contra los días de la fase de cada fecha del mes
  //   fuerza  — el ejercicio que más subió su 1RM estimado: lo mejor del mes
  //             contra lo mejor de antes (o, sin antes, contra su primera
  //             sesión del mes). Si ninguno subió, no se muestra.
  const iniMes = `${hoy.slice(0, 7)}-01`;
  const mesDesde = `${sumarDiasISO(iniMes, -1).slice(0, 7)}-01`, mesHasta = sumarDiasISO(iniMes, -1);
  let mesPlaneados = 0;
  for (let f = mesDesde; f <= mesHasta; f = sumarDiasISO(f, 1)) {
    const fase = fases.find(x => x.fecha_inicio && x.fecha_inicio <= f && finDeFase(x) >= f);
    const letra = LETRAS[(new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7];
    if (fase && (fase.dias_semana || []).map(String).includes(letra) && !ausentes.has(f)) mesPlaneados++;
  }
  const mesHechos = sesiones.filter(x => x.estado === 'completada' && !x.bloque && x.fecha >= mesDesde && x.fecha <= mesHasta).length;
  let mesFuerza = null;
  Object.entries(mejor).forEach(([id, porFecha]) => {
    const fechas = Object.keys(porFecha).sort();
    const delMes = fechas.filter(f => f >= mesDesde && f <= mesHasta);
    if (!delMes.length) return;
    const antes = fechas.filter(f => f < mesDesde);
    const base = antes.length ? Math.max(...antes.map(f => porFecha[f])) : (delMes.length >= 2 ? porFecha[delMes[0]] : null);
    if (base == null) return;
    const tope = Math.max(...delMes.map(f => porFecha[f]));
    const sube = Math.round((tope - base) * 10) / 10;
    if (sube > 0 && (!mesFuerza || sube > mesFuerza.sube)) mesFuerza = { id, nombre: nombres[id] || 'Ejercicio', alias: alias[id] || null, antes: base, mejor: tope, sube };
  });
  const mes = { desde: mesDesde, hasta: mesHasta, rutinas: { hechos: mesHechos, planeados: mesPlaneados }, fuerza: mesFuerza };

  // ── EL CICLO QUE ACABA DE TERMINAR (el cierre que se abre una vez al
  //    empezar el ciclo nuevo) ────────────────────────────────────────────
  //   rutinas  — hechas contra los días del ciclo (sin los días que estuvo fuera)
  //   semanas  — cuántas semanas del ciclo cumplió completas
  //   records  — los ejercicios en que superó su mejor marca de antes del
  //              ciclo (1RM estimado), con el peso y las reps de su mejor serie
  // Solo mientras el ciclo nuevo lleva menos de 3 semanas.
  let ciclo = null;
  const previa = fases.filter(x => x.fecha_inicio && x.semanas && finDeFase(x) < hoy)
    .sort((x, y) => finDeFase(y).localeCompare(finDeFase(x)))[0];
  const nueva = previa && fases.find(x => x.fecha_inicio && x.fecha_inicio > previa.fecha_inicio && x.fecha_inicio <= hoy);
  if (previa && nueva && nueva.fecha_inicio >= sumarDiasISO(hoy, -20)) {
    const ini = previa.fecha_inicio, fin = finDeFase(previa);
    const dias = new Set((previa.dias_semana || []).map(String));
    const hechasEn = (d, h) => sesiones.filter(x => x.estado === 'completada' && !x.bloque && x.fecha >= d && x.fecha <= h).length;
    let planeados = 0, completas = 0;
    for (let w = 0; w < previa.semanas; w++) {
      const d = sumarDiasISO(ini, 7 * w), h = sumarDiasISO(d, 6);
      let plan = 0;
      for (let i = 0; i < 7; i++) {
        const f = sumarDiasISO(d, i);
        if (f <= fin && dias.has(LETRAS[(new Date(`${f}T12:00:00Z`).getUTCDay() + 6) % 7]) && !ausentes.has(f)) plan++;
      }
      planeados += plan;
      if (plan > 0 && hechasEn(d, h) >= plan) completas++;
    }
    const records = [];
    Object.entries(mejor).forEach(([id, porFecha]) => {
      const fechas = Object.keys(porFecha).sort();
      const enCiclo = fechas.filter(f => f >= ini && f <= fin);
      const antes = fechas.filter(f => f < ini);
      if (!enCiclo.length || !antes.length) return;
      const base = Math.max(...antes.map(f => porFecha[f])), tope = Math.max(...enCiclo.map(f => porFecha[f]));
      const sube = Math.round((tope - base) * 10) / 10;
      if (!(sube > 0)) return;
      const pesado = masPesado[id] || {};
      const serie = enCiclo.map(f => pesado[f]).filter(Boolean).sort((x, y) => y.kg - x.kg || y.reps - x.reps)[0] || null;
      records.push({ id, nombre: nombres[id] || 'Ejercicio', alias: alias[id] || null, antes: base, mejor: tope, sube,
        kg: serie ? Math.round(serie.kg * 10) / 10 : null, reps: serie ? serie.reps : null });
    });
    records.sort((x, y) => y.sube - x.sube);
    ciclo = { id: previa.id, desde: ini, hasta: fin, semanas: previa.semanas, nuevo_desde: nueva.fecha_inicio,
      rutinas: { hechos: hechasEn(ini, fin), planeados }, semanas_completas: completas,
      records: records.slice(0, 3), records_n: records.length };
  }

  return {
    ok: true, hoy, semanas, ejercicios, pesos, semana, intensidad, mes, ciclo,
    medidas: medidas.slice().sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
      .map(m => ({ fecha: m.fecha, peso: m.peso == null ? null : Number(m.peso), grasa_pct: m.grasa_pct == null ? null : Number(m.grasa_pct) })),
  };
}

// Todas las filas, de mil en mil: Supabase no devuelve más de 1.000 por
// consulta y un cliente de cinco días a la semana pasa de eso en 12 semanas.
async function todas(path) {
  const out = [];
  for (let offset = 0; offset < 50000; offset += 1000) {
    const pag = await sb(`${path}&limit=1000&offset=${offset}`);
    const filas = Array.isArray(pag) ? pag : [];
    out.push(...filas);
    if (filas.length < 1000) break;
  }
  return out;
}

async function delCoachHoy(cliente, hoy) {
  const medidas = await sb(`mediciones_corporales?select=fecha,peso,grasa_pct&cliente_id=eq.${cliente.id}&order=fecha.desc&limit=24`).catch(() => []);
  const lista = Array.isArray(medidas) ? medidas : [];
  const fases = await sb(`fases?select=*&cliente_id=eq.${cliente.id}&estado=in.(activa,finalizada)&visible_cliente=is.true`).catch(() => []);
  const [pedidos, cierre] = await Promise.all([
    pedidosDelCoach(cliente, lista).catch(() => []),
    cierreDeCiclo(cliente, Array.isArray(fases) ? fases : [], lista, hoy).catch(() => null),
  ]);
  return {
    pedidos,
    medida_mes: lista.length > 0 && !lista.some(m => String(m.fecha || '').slice(0, 7) === hoy.slice(0, 7)),
    cierre: cierre && !cierre.composicion ? { fotos: !!cierre.fotos } : null,
  };
}

// Lo que el coach le pidió leer desde Toques › Cápsulas («Enviar con
// pregunta»): sale en Hoy como pendiente hasta que la lea (eso lo sabe la app
// con el avance del centro de recursos). Las retiradas, las que leyó por su
// cuenta y las de hace más de 60 días no salen.
async function lecturasDelCoach(cliente) {
  const desde = new Date(Date.now() - 60 * 864e5).toISOString();
  const base = 'id,capsula_id,capsula_titulo,enviada_en,recordada_en,respondio_en,retirado_en,por_su_cuenta';
  const q = (cols) => sb(`capsulas_pedidas?select=${cols}&cliente_id=eq.${cliente.id}&enviada_en=gte.${encodeURIComponent(desde)}&order=enviada_en.desc&limit=20`).catch(() => null);
  // Con las columnas nuevas (mensaje, fuera_app); sin ellas todavía, como antes.
  let p = await q(`${base},mensaje,motivo,fuera_app`);
  if (!Array.isArray(p)) p = await q(base);
  if (!Array.isArray(p)) return [];
  const visto = new Set();
  // fuera_app: se la recomendó por su WhatsApp y no la dejó en la app.
  return p.filter(x => !x.retirado_en && !x.por_su_cuenta && !x.fuera_app && !x.respondio_en && x.capsula_id && !visto.has(x.capsula_id) && visto.add(x.capsula_id))
    .map(x => ({ id: x.id, capsula: x.capsula_id, titulo: x.capsula_titulo || null, mensaje: x.mensaje || null, motivo: x.motivo || null, desde: String(x.recordada_en || x.enviada_en).slice(0, 10) }));
}

async function pedidosDelCoach(cliente, medidas) {
  const p = await sb(`pedidos_cliente?select=id,tipo,pedido_en&cliente_id=eq.${cliente.id}&entregado_en=is.null&tipo=in.(fotos,peso,medidas)&order=pedido_en.desc&limit=20`).catch(() => []);
  if (!Array.isArray(p) || !p.length) return [];
  const fotos = p.some(x => x.tipo === 'fotos')
    ? await sb(`fotos_progreso?select=fecha&cliente_id=eq.${cliente.id}&order=fecha.desc&limit=1`).catch(() => []) : [];
  const ultFoto = Array.isArray(fotos) && fotos[0] ? String(fotos[0].fecha).slice(0, 10) : null;
  const visto = new Set(), out = [];
  p.forEach(x => {
    if (visto.has(x.tipo)) return;   // el más reciente de cada tipo
    visto.add(x.tipo);
    const desde = String(x.pedido_en).slice(0, 10);
    const hecho = x.tipo === 'fotos' ? !!(ultFoto && ultFoto >= desde)
      : medidas.some(m => String(m.fecha).slice(0, 10) >= desde && (x.tipo !== 'peso' || m.peso != null));
    if (!hecho) out.push({ id: x.id, tipo: x.tipo, desde });
  });
  return out;
}

// PRIMEROS PASOS · solo para clientes nuevos (sus primeros 30 días). A los
// demás no se les manda nada, y sin esto la app no muestra ninguna tarea.
// Nuevo = empezó hace 30 días o menos Y no tiene entrenos más viejos que eso
// (quien vuelve con una fecha de inicio nueva no es nuevo).
// Antes de su día de inicio no se le pide nada: puede entrar y ver todo. Ese
// día es el de su ficha o, si es después, el de su primer ciclo.
export const PRIMEROS_DIAS = 30;
async function primerosPasos(cliente, hoy) {
  const inicio = String(await inicioCliente(cliente) || '').slice(0, 10);
  const limite = sumarDiasISO(hoy, -PRIMEROS_DIAS);
  if (!inicio || inicio < limite || inicio > hoy) return null;
  const [hechas, videos, ciclos, fotos] = await Promise.all([
    todas(`sesiones?select=id,fecha&cliente_id=eq.${cliente.id}&estado=eq.completada&order=fecha.asc`),
    sb(`videos_tecnica?select=id&cliente_id=eq.${cliente.id}&limit=1`).catch(() => []),
    sb(`fases?select=fecha_inicio&cliente_id=eq.${cliente.id}&fecha_inicio=not.is.null&order=fecha_inicio.asc&limit=1`).catch(() => []),
    sb(`fotos_progreso?select=id&cliente_id=eq.${cliente.id}&limit=1`).catch(() => null),
  ]);
  if (hechas.length && hechas[0].fecha < limite) return null;
  const ciclo = Array.isArray(ciclos) && ciclos[0] ? String(ciclos[0].fecha_inicio).slice(0, 10) : '';
  if (!hechas.length && ciclo > hoy) return null;
  // El ejercicio para el primer video: el primero de fuerza de su último entreno.
  let ejercicio = null;
  if (hechas.length >= 2 && !(Array.isArray(videos) && videos.length)) {
    const s = await sb(`series_log?select=ejercicio_id&sesion_id=eq.${hechas[hechas.length - 1].id}&completada=is.true&peso=gt.0&order=id.asc&limit=1`).catch(() => []);
    const id = Array.isArray(s) && s[0] && s[0].ejercicio_id;
    const e = id ? await sb(`ejercicios?select=id,nombre&id=eq.${id}&limit=1`).catch(() => []) : [];
    if (Array.isArray(e) && e[0]) ejercicio = { id: e[0].id, nombre: e[0].nombre };
  }
  return { desde: inicio, entrenos: hechas.length, video: !!(Array.isArray(videos) && videos.length), ejercicio,
    ...(Array.isArray(fotos) ? { fotos: fotos.length } : {}) };
}

// «Graba un video de técnica» (primeros pasos): deja el pedido puesto, igual
// que si lo pidiera el coach, para que salga en ese ejercicio la próxima vez.
async function pedirPrimerVideo(cliente, cuerpo, hoy) {
  const p = await primerosPasos(cliente, hoy);
  if (!p) return { ok: false, motivo: 'no_es_nuevo' };
  if (p.video) return { ok: true, ya: true };
  if (!p.ejercicio) return { ok: false, motivo: 'sin_ejercicio' };
  await sb('videos_tecnica', { method: 'POST', headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ user_id: cliente.user_id, cliente_id: cliente.id, ejercicio_id: p.ejercicio.id, ejercicio_nombre: p.ejercicio.nombre, estado: 'pedido', pedido_en: hoy }) });
  return { ok: true, ejercicio: p.ejercicio.nombre };
}

const NO_ES_SERIE = /movil|cardio|estir/i;
async function verDash(cliente, hoy) {
  const desde = sumarDiasISO(lunesDe(hoy), -7 * (DASH_SEMANAS - 1));
  const lunes = lunesDe(hoy), domingo = sumarDiasISO(lunesDe(hoy), 6);
  const [fases, sesiones, actividades, medidas, eventos, registros, catalogo] = await Promise.all([
    // Las fases pasadas también cuentan (la de hace dos meses ya está
    // finalizada): lo planeado de cada semana sale de la que la cubría.
    sb(`fases?select=*`
      + `&cliente_id=eq.${cliente.id}&estado=in.(activa,finalizada)&visible_cliente=is.true&order=orden.desc`).catch(() => []),
    todas(`sesiones?select=id,fecha,estado,rpe,rutina_id&cliente_id=eq.${cliente.id}&fecha=gte.${desde}&fecha=lte.${hoy}&order=fecha.asc`),
    sb(`actividades?select=fecha,duracion_min,tipo,evento_id&cliente_id=eq.${cliente.id}&fecha=gte.${desde}&fecha=lte.${hoy}`)
      .catch(() => sb(`actividades?select=fecha,duracion_min&cliente_id=eq.${cliente.id}&fecha=gte.${desde}&fecha=lte.${hoy}`)).catch(() => []),
    sb(`mediciones_corporales?select=fecha,peso,grasa_pct&cliente_id=eq.${cliente.id}&order=fecha.desc&limit=24`).catch(() => []),
    // Lo que el coach le puso en el calendario ESTA semana, y lo que ya marcó.
    eventosDelCliente(cliente.id),
    sb(`evento_registros?select=evento_id,fecha,estado&cliente_id=eq.${cliente.id}&fecha=gte.${lunes}&fecha=lte.${domingo}`).catch(() => []),
    sb('actividades_catalogo?select=slug,categoria').catch(() => []),
  ]);
  // Los días que estuvo o estará fuera (también el mes pasado, por el resumen).
  const desdeFuera = `${sumarDiasISO(`${hoy.slice(0, 7)}-01`, -1).slice(0, 7)}-01` < desde ? `${sumarDiasISO(`${hoy.slice(0, 7)}-01`, -1).slice(0, 7)}-01` : desde;
  const ausentes = diasAusente(await leerAusencias(sb, cliente.id, desdeFuera, domingo), desdeFuera, domingo);

  // Las series solo de las sesiones hechas, en tandas: una lista de cientos
  // de ids en la URL la corta el servidor.
  const ids = sesiones.filter(x => x.estado === 'completada').map(x => x.id);
  const series = [];
  for (let i = 0; i < ids.length; i += 80) {
    const tanda = ids.slice(i, i + 80).join(',');
    series.push(...await todas(`series_log?select=sesion_id,ejercicio_id,reps,peso,unidad`
      + `&sesion_id=in.(${tanda})&completada=is.true&order=id.asc`));
  }

  const ejIds = [...new Set(series.map(x => x.ejercicio_id).filter(Boolean))];
  const nombres = {}, alias = {}, fichasMus = {};
  for (let i = 0; i < ejIds.length; i += 80) {
    const ejs = await sb(`ejercicios?select=id,nombre,alias,tipo,musculos_primarios,musculos_secundarios&id=in.(${ejIds.slice(i, i + 80).join(',')})`)
      .catch(() => sb(`ejercicios?select=id,nombre,alias&id=in.(${ejIds.slice(i, i + 80).join(',')})`)).catch(() => sb(`ejercicios?select=id,nombre&id=in.(${ejIds.slice(i, i + 80).join(',')})`));
    (Array.isArray(ejs) ? ejs : []).forEach(e => { nombres[e.id] = e.nombre; alias[e.id] = e.alias || null; fichasMus[e.id] = completarMusculos(e); });
  }
  // Las series de ESTA semana por músculo (principal 1, de apoyo 0,5), para la
  // figura «Tu cuerpo esta semana». La movilidad no cuenta como serie.
  const deSemana = new Set(sesiones.filter(x => x.estado === 'completada' && x.fecha >= lunes).map(x => x.id));
  const musculosSemana = {};
  series.forEach(x => {
    const e = deSemana.has(x.sesion_id) ? fichasMus[x.ejercicio_id] : null;
    if (!e || NO_ES_SERIE.test(e.tipo || '')) return;
    (e.musculos_primarios || []).forEach(m => { musculosSemana[m] = (musculosSemana[m] || 0) + 1; });
    (e.musculos_secundarios || []).forEach(m => { musculosSemana[m] = (musculosSemana[m] || 0) + 0.5; });
  });

  const listaFases = Array.isArray(fases) ? fases : [];
  const faseHoy = listaFases.find(x => x.fecha_inicio && x.fecha_inicio <= hoy && finDeFase(x) >= hoy) || null;
  const cierre = await cierreDeCiclo(cliente, listaFases, Array.isArray(medidas) ? medidas : [], hoy);
  // Los bloques complementarios (un recovery diario) no cuentan como días de
  // fuerza: si no, el «3 de 3» se volvería «10 de 3».
  let bloques = new Set();
  try {
    const bq = await sb(`rutinas?select=id&cliente_id=eq.${cliente.id}&complementaria=is.true`);
    bloques = new Set((Array.isArray(bq) ? bq : []).map(r => r.id));
  } catch (e) { /* sin la columna, ninguno lo es */ }
  // Los ejercicios de su programa (las rutinas del ciclo de hoy), en el
  // orden de las rutinas: son los de la gráfica de progreso de pesos.
  let programa = null;
  const musculosRutina = {};
  if (faseHoy) {
    try {
      const rs = await sb(`rutinas?select=id,dia_orden&fase_id=eq.${faseHoy.id}&order=dia_orden.asc`);
      const rids = (Array.isArray(rs) ? rs : []).map(r => r.id);
      if (rids.length) {
        const res = await sb(`rutina_ejercicios?select=rutina_id,ejercicio_id,orden&rutina_id=in.(${rids.join(',')})&order=orden.asc`);
        const orden = new Map(rids.map((id, i) => [id, i]));
        programa = [...new Set((Array.isArray(res) ? res : [])
          .slice().sort((a, b) => (orden.get(a.rutina_id) - orden.get(b.rutina_id)) || ((a.orden || 0) - (b.orden || 0)))
          .map(x => x.ejercicio_id).filter(Boolean))];
        // Lo que trabaja cada rutina del ciclo, de más a menos ejercicios: la
        // figura marca los músculos de la de hoy.
        const faltan = programa.filter(id => !fichasMus[id]);
        const mas = faltan.length ? await sb(`ejercicios?select=id,nombre,alias,tipo,musculos_primarios&id=in.(${faltan.join(',')})`).catch(() => []) : [];
        (Array.isArray(mas) ? mas : []).forEach(e => { fichasMus[e.id] = completarMusculos(e); });
        const cuenta = {};
        (Array.isArray(res) ? res : []).forEach(x => {
          const e = fichasMus[x.ejercicio_id];
          if (!e || NO_ES_SERIE.test(e.tipo || '')) return;
          const c = (cuenta[x.rutina_id] ||= {});
          (e.musculos_primarios || []).forEach(m => { c[m] = (c[m] || 0) + 1; });
        });
        Object.entries(cuenta).forEach(([id, c]) => { musculosRutina[id] = Object.keys(c).sort((a, b) => c[b] - c[a]); });
      }
    } catch (e) { programa = null; }
  }
  // El sexo de su ficha: la tabla de referencia del % de grasa va por sexo.
  const ficha = await sb(`clientes?select=sexo&id=eq.${cliente.id}&limit=1`).catch(() => null);
  const sexo = Array.isArray(ficha) && ficha[0] && (ficha[0].sexo === 'F' || ficha[0].sexo === 'M') ? ficha[0].sexo : null;
  // Lo que el coach le pidió desde Toques («Pedir» fotos, peso o medidas):
  // sale en Hoy hasta que lo haga (una medición o unas fotos con fecha desde
  // el pedido) o el coach lo marque entregado en el CRM.
  const pedidosCoach = await pedidosDelCoach(cliente, Array.isArray(medidas) ? medidas : []).catch(() => []);
  const lecturasCoach = await lecturasDelCoach(cliente).catch(() => []);
  // Pausas que su coach aprobó (las de hace poco o en curso): le sale el
  // aviso en la campanita con cuántos días de ciclo le quedan al volver.
  const pausas = (await leerAusencias(sb, cliente.id, sumarDiasISO(hoy, -7), sumarDiasISO(hoy, 400)).catch(() => []))
    .filter(a => a.pausa === 'aprobada' && a.pausa_resuelta_en && String(a.pausa_resuelta_en).slice(0, 10) >= sumarDiasISO(hoy, -21))
    .map(a => ({ id: a.id, desde: a.desde, hasta: a.hasta, dias: a.pausa_dias || diasDe(a), restantes: restantesAlVolver(a), aprobada_en: a.pausa_resuelta_en }));
  const primeros = await primerosPasos(cliente, hoy).catch(() => null);
  const dash = armarDash({
    hoy, fases: listaFases, sesiones: sesiones.map(x => (bloques.has(x.rutina_id) ? { ...x, bloque: true } : x)), series, nombres, alias, programa,
    actividades: Array.isArray(actividades) ? actividades : [],
    medidas: Array.isArray(medidas) ? medidas : [],
    eventosSemana: await eventosPorDia(cliente, Array.isArray(eventos) ? eventos : [], faseHoy,
      faseHoy ? ((await contextoCalendario(cliente).catch(() => null)) || {}).rutinaDe : null),
    pendientes: await pendientesRegistro(cliente, hoy, Array.isArray(eventos) ? eventos : [], faseHoy, catalogo).catch(() => []),
    registros: await conCargaDelCoach(registros, cliente, Array.isArray(eventos) ? eventos : [], faseHoy, lunes, hoy),
    categorias: Object.fromEntries((Array.isArray(catalogo) ? catalogo : []).map(c => [c.slug, c.categoria])),
    ausentes,
  });
  if (dash.semana) { dash.semana.musculos = musculosSemana; dash.semana.musculos_rutina = musculosRutina; }
  return { ...(primeros ? { primeros } : {}), cierre, sexo, pedidos_coach: pedidosCoach, lecturas_coach: lecturasCoach, pausas, ...dash };
}

// Lo del Dash que el CRM muestra al coach en Seguimiento (coach-data,
// action=puntos): la semana en curso y las últimas 8, con la misma regla
// con la que el cliente ve sus aros. Sin la sesión del cliente: la llamada
// ya viene autenticada como coach.
export async function dashParaCoach(nombre) {
  if (!CRM_URL || !CRM_KEY) return null;
  const cliente = await buscarCliente(nombre);
  if (!cliente) return null;
  const hoy = hoyBogota();
  const d = await verDash(cliente, hoy);
  const s = d.semana || {};
  return {
    hoy,
    semana: { desde: s.desde, hasta: s.hasta, fuerza: s.fuerza || null, bono: s.bono || 0, penal: s.penal || 0 },
    semanas: (d.semanas || []).slice(-8).map(w => ({ desde: w.desde, planeados: w.planeados, hechos: w.hechos })),
  };
}

// ── Fin de ciclo: composición corporal y fotos ────────────────────────────
// El primer día de la última semana de cada ciclo le toca actualizar su
// composición y su registro fotográfico (los pone el sistema en su
// calendario: carga/migracion-cierre-ciclo.sql). Desde ese día, el
// recordatorio del Dash queda activo HASTA QUE REGISTRE su composición (o
// hasta 4 semanas después, si ya empezó otro ciclo y nunca lo hizo).
export function fechaCierreCiclo(f) {
  if (!f || !f.fecha_inicio || !(Number(f.semanas) >= 1)) return null;
  return sumarDiasISO(String(f.fecha_inicio).slice(0, 10), (Number(f.semanas) - 1) * 7);
}
async function cierreDeCiclo(cliente, fases, medidas, hoy) {
  const fechas = fases.map(fechaCierreCiclo).filter(f => f && f <= hoy && f >= sumarDiasISO(hoy, -27)).sort();
  const fecha = fechas[fechas.length - 1];
  if (!fecha) return null;
  let registros = [];
  try {
    const evs = await sb(`eventos?select=id,auto&cliente_id=eq.${cliente.id}&auto=in.(cierre_composicion,cierre_fotos)&fecha=eq.${fecha}`);
    const ids = (Array.isArray(evs) ? evs : []).map(e => e.id);
    if (ids.length) {
      const r = await sb(`evento_registros?select=evento_id,estado&evento_id=in.(${ids.join(',')})&estado=eq.hecho`);
      const hechos = new Set((Array.isArray(r) ? r : []).map(x => x.evento_id));
      registros = (Array.isArray(evs) ? evs : []).filter(e => hechos.has(e.id)).map(e => e.auto);
    }
  } catch (e) { registros = []; }
  return {
    fecha,
    composicion: registros.includes('cierre_composicion') || medidas.some(m => String(m.fecha || '').slice(0, 10) >= fecha),
    fotos: registros.includes('cierre_fotos'),
  };
}

// ── COMUNIDAD ─────────────────────────────────────────────────────────────
// Lo que publica SU coach (solo él publica). Cada publicación con el total
// de cada reacción, las que puso esta persona y sus comentarios. Los
// comentarios los leen todos los del programa, pero a nadie se le avisa:
// solo le llegan al coach (en el CRM). Los demás del programa salen como
// «Nombre I.», sin apellido completo ni nada más. Sin la tabla (migración
// sin correr) responde ok:false y la app dice que aún no hay nada.
export const REACCIONES = ['fuego', 'fuerza', 'aplauso', 'corazon'];
const MAX_COMENTARIO = 600;

// «Laura Méndez Ruiz» → «Laura M.»; «Laura» → «Laura».
export function nombreMiembro(nombre) {
  const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return 'Alguien';
  const primero = partes[0].charAt(0).toUpperCase() + partes[0].slice(1).toLowerCase();
  return partes[1] ? `${primero} ${partes[1].charAt(0).toUpperCase()}.` : primero;
}
const iniciales = (corto) => corto.replace('.', '').split(' ').map(x => x.charAt(0)).join('').toUpperCase().slice(0, 2);

// Cliente nuevo: lo que publicó el coach ANTES de que empezara no le cae de
// golpe (40 «nuevas» que nadie lee). Le va saliendo una por semana, de la
// más antigua a la más reciente, como nueva; la primera, el día que empieza.
// Lo publicado desde que empezó y lo fijado salen normal. Función pura.
export function comunidadParaCliente(posts, inicio, hoy) {
  const ini = /^\d{4}-\d{2}-\d{2}$/.test(String(inicio || '').slice(0, 10)) ? String(inicio).slice(0, 10) : null;
  if (!ini || ini > hoy) return posts.slice(0, 40);
  const dia = (p) => String(p.publicado_en || '').slice(0, 10);
  const normales = posts.filter(p => p.fijado || dia(p) >= ini);
  const antes = posts.filter(p => !p.fijado && dia(p) < ini).sort((a, b) => String(a.publicado_en).localeCompare(String(b.publicado_en)));
  const semanas = Math.floor((Date.parse(hoy) - Date.parse(ini)) / 86400000 / 7);
  const liberadas = antes.slice(0, Math.max(0, semanas + 1)).map((p, i) => {
    const d = new Date(`${ini}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 7 * i);
    return { ...p, publicado_en: d.toISOString(), publicado_original: p.publicado_en, para_ti: true };
  });
  return [...normales, ...liberadas].sort((a, b) => (Number(!!b.fijado) - Number(!!a.fijado)) || String(b.publicado_en).localeCompare(String(a.publicado_en))).slice(0, 40);
}

async function verComunidad(cliente) {
  if (!cliente.user_id) return { ok: true, posts: [], miembros: [] };
  let posts;
  try {
    posts = await sb(`comunidad_posts?select=id,texto,imagen_url,enlace_url,fijado,publicado_en,editado_en`
      + `&user_id=eq.${cliente.user_id}&borrado_en=is.null&order=fijado.desc,publicado_en.desc&limit=100`);
  } catch (e) {
    // Sin la columna editado_en (migración vieja), igual se lee.
    try {
      posts = await sb(`comunidad_posts?select=id,texto,imagen_url,enlace_url,fijado,publicado_en`
        + `&user_id=eq.${cliente.user_id}&borrado_en=is.null&order=fijado.desc,publicado_en.desc&limit=100`);
    } catch (e2) { return { ok: false, motivo: 'sin_tabla' }; }
  }
  posts = comunidadParaCliente(Array.isArray(posts) ? posts : [], await inicioCliente(cliente), hoyBogota());
  // La bienvenida (la escribe el coach en el CRM): le sale a cada quien la
  // primera vez que entra. Sin la tabla (migración aún no corrida), nada.
  const bv = await sb(`comunidad_bienvenida?select=titulo,texto,activa,editado_en&user_id=eq.${cliente.user_id}&limit=1`).catch(() => null);
  const bienvenida = Array.isArray(bv) && bv[0] && bv[0].activa !== false ? { titulo: bv[0].titulo, texto: bv[0].texto, editado_en: bv[0].editado_en } : null;
  // Los del programa: los clientes activos de su coach, solo nombre corto.
  const gente = await sb(`clientes?select=id,nombre,estado&user_id=eq.${cliente.user_id}`).catch(() => []);
  const lista = Array.isArray(gente) ? gente : [];
  const corto = new Map(lista.map(c => [c.id, nombreMiembro(c.nombre)]));
  const miembros = lista.filter(c => (c.estado || 'activo') === 'activo')
    .map(c => ({ nombre: corto.get(c.id), iniciales: iniciales(corto.get(c.id)), tu: c.id === cliente.id }))
    .sort((a, b) => (b.tu - a.tu) || a.nombre.localeCompare(b.nombre, 'es'));
  if (!posts.length) return { ok: true, posts: [], miembros, bienvenida };
  const ids = posts.map(p => p.id).join(',');
  const rx = await sb(`comunidad_reacciones?select=post_id,cliente_id,tipo&post_id=in.(${ids})`).catch(() => []);
  const vistos = await sb(`comunidad_vistas?select=post_id&cliente_id=eq.${cliente.id}&post_id=in.(${ids})`).catch(() => []);
  const coms = await sb(`comunidad_comentarios?select=id,post_id,cliente_id,texto,creado_en&post_id=in.(${ids})&borrado_en=is.null&order=creado_en.asc&limit=1000`).catch(() => []);
  const visto = new Set((Array.isArray(vistos) ? vistos : []).map(v => v.post_id));
  return {
    ok: true,
    miembros,
    bienvenida,
    posts: posts.map(p => {
      const delPost = (Array.isArray(rx) ? rx : []).filter(r => r.post_id === p.id);
      const reacciones = Object.fromEntries(REACCIONES.map(t => [t, delPost.filter(r => r.tipo === t).length]));
      const comentarios = (Array.isArray(coms) ? coms : []).filter(c => c.post_id === p.id).map(c => {
        const autor = c.cliente_id ? (corto.get(c.cliente_id) || 'Alguien') : null;
        return { id: c.id, texto: c.texto, creado_en: c.creado_en, coach: !c.cliente_id, mio: c.cliente_id === cliente.id,
          autor: autor || 'Mauro · coach', iniciales: autor ? iniciales(autor) : 'M' };
      });
      return { ...p, reacciones, mias: delPost.filter(r => r.cliente_id === cliente.id).map(r => r.tipo), visto: visto.has(p.id), comentarios };
    }),
  };
}

// Comentar: solo en publicaciones de su coach. No avisa a nadie más; el
// coach lo ve en el CRM (Comunidad · lo nuevo).
async function comentarComunidad(cliente, cuerpo) {
  const texto = String(cuerpo.texto || '').replace(/\s+$/g, '').trim();
  if (!texto) return { ok: false, motivo: 'vacio' };
  if (texto.length > MAX_COMENTARIO) return { ok: false, motivo: 'largo' };
  const post = await postDeSuCoach(cliente, cuerpo.post_id);
  if (!post) return { ok: false, motivo: 'no_es_de_su_coach' };
  const r = await sb('comunidad_comentarios', { method: 'POST', headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ post_id: post.id, cliente_id: cliente.id, texto }) });
  const fila = Array.isArray(r) ? r[0] : r;
  const autor = nombreMiembro(cliente.nombre);
  return { ok: true, comentario: { id: fila && fila.id, texto, creado_en: (fila && fila.creado_en) || new Date().toISOString(), coach: false, mio: true, autor, iniciales: iniciales(autor) } };
}

// Borrar un comentario: solo los suyos (los demás los modera el coach).
async function borrarComentario(cliente, cuerpo) {
  const id = String(cuerpo.id || '');
  if (!id) return { ok: false };
  const r = await sb(`comunidad_comentarios?select=id&id=eq.${encodeURIComponent(id)}&cliente_id=eq.${cliente.id}&borrado_en=is.null&limit=1`).catch(() => []);
  if (!Array.isArray(r) || !r[0]) return { ok: false, motivo: 'no_es_suyo' };
  await sb(`comunidad_comentarios?id=eq.${encodeURIComponent(id)}&cliente_id=eq.${cliente.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ borrado_en: new Date().toISOString() }) });
  return { ok: true };
}

// La publicación tiene que ser de SU coach y no estar borrada.
async function postDeSuCoach(cliente, id) {
  if (!id || !cliente.user_id) return null;
  const r = await sb(`comunidad_posts?select=id&id=eq.${encodeURIComponent(id)}&user_id=eq.${cliente.user_id}&borrado_en=is.null&limit=1`).catch(() => null);
  return Array.isArray(r) && r[0] ? r[0] : null;
}

// Poner o quitar una reacción (un toque la pone, otro la quita).
async function reaccionarComunidad(cliente, cuerpo) {
  const tipo = String(cuerpo.tipo || '');
  if (!REACCIONES.includes(tipo)) return { ok: false, motivo: 'tipo' };
  const post = await postDeSuCoach(cliente, cuerpo.post_id);
  if (!post) return { ok: false, motivo: 'no_es_de_su_coach' };
  const filtro = `post_id=eq.${post.id}&cliente_id=eq.${cliente.id}&tipo=eq.${tipo}`;
  const ya = await sb(`comunidad_reacciones?select=tipo&${filtro}&limit=1`).catch(() => []);
  const tiene = Array.isArray(ya) && ya.length > 0;
  const quiere = cuerpo.quitar ? false : true;
  if (quiere && !tiene) await sb('comunidad_reacciones', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ post_id: post.id, cliente_id: cliente.id, tipo }) });
  if (!quiere && tiene) await sb(`comunidad_reacciones?${filtro}`, { method: 'DELETE' });
  return { ok: true, tipo, puesta: quiere };
}

// Lo que vio (para el alcance en el CRM). Solo publicaciones de su coach.
async function vistoComunidad(cliente, cuerpo) {
  const pedidos = (Array.isArray(cuerpo.ids) ? cuerpo.ids : []).map(String).slice(0, 40);
  if (!pedidos.length || !cliente.user_id) return { ok: true, nuevos: 0 };
  const lista = pedidos.map(encodeURIComponent).join(',');
  const suyos = await sb(`comunidad_posts?select=id&user_id=eq.${cliente.user_id}&id=in.(${lista})`).catch(() => []);
  const ya = await sb(`comunidad_vistas?select=post_id&cliente_id=eq.${cliente.id}&post_id=in.(${lista})`).catch(() => []);
  const vistos = new Set((Array.isArray(ya) ? ya : []).map(v => v.post_id));
  const nuevos = (Array.isArray(suyos) ? suyos : []).map(p => p.id).filter(id => !vistos.has(id));
  if (nuevos.length) {
    await sb('comunidad_vistas', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(nuevos.map(id => ({ post_id: id, cliente_id: cliente.id }))) }).catch(() => {});
  }
  return { ok: true, nuevos: nuevos.length };
}

