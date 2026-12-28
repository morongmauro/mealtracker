import { useEffect } from 'react';
// ─────────────────────────────────────────────────────────────────────────
// ENTRENAMIENTO · capa de datos y utilidades
//
// Todo pasa por /api/training, que es del mismo dominio: no hay CORS que
// configurar ni un segundo despliegue que mantener. El endpoint tiene la
// service_role key (que nunca puede bajar al navegador), acota todo al
// cliente_id de quien pregunta y nunca devuelve `notas_coach`.
//
// FAIL-SAFE: nada de aquí lanza. Ante un error de red o un 500 se devuelve
// `{ ok:false, motivo }` y la pantalla enseña su estado vacío. Un cliente en
// el gimnasio con mala señal tiene que ver "no pude cargar, reintenta", no
// una pantalla en blanco.
// ─────────────────────────────────────────────────────────────────────────

// ── SIN SEÑAL · lo último que respondió el servidor, guardado en el teléfono ──
// Las lecturas (plan, mes, rutinas, galería, resumen, dash, catálogo,
// comunidad, medidas) se guardan al llegar. Si después no hay red (o el
// servidor falla), se devuelve esa copia marcada con `deCache: true`: la
// pantalla pinta lo último visto en vez de «No pude cargar», y al volver la
// red se refresca sola (ver `useAlVolverRed`). Las fotos no se guardan: sus
// enlaces caducan a los 5 minutos.
const LECTURAS_CACHE = new Set(['plan', 'rutina', 'mes', 'rutinas', 'resumen', 'dash', 'catalogo', 'comunidad', 'medidas']);
const CACHE_PREFIJO = 'mt:cache:';
const CACHE_MAX = 60;
const claveCache = (b) => `${CACHE_PREFIJO}${b.accion}:${String(b.name || '').toLowerCase()}:${b.id || b.ym || ''}`;
function leerCache(b) {
  try { const r = JSON.parse(localStorage.getItem(claveCache(b)) || 'null'); return r && r.d ? r.d : null; } catch (e) { return null; }
}
function guardarCache(b, d) {
  try {
    localStorage.setItem(claveCache(b), JSON.stringify({ t: Date.now(), d }));
    // Que no crezca sin fin: se quedan las 60 más recientes.
    const claves = Object.keys(localStorage).filter(k => k.startsWith(CACHE_PREFIJO));
    if (claves.length > CACHE_MAX) {
      claves.map(k => { try { return [k, JSON.parse(localStorage.getItem(k) || '{}').t || 0]; } catch (e) { return [k, 0]; } })
        .sort((x, y) => x[1] - y[1]).slice(0, claves.length - CACHE_MAX).forEach(([k]) => localStorage.removeItem(k));
    }
  } catch (e) { /* sin espacio: se sigue sin guardar */ }
}
export const hayCache = (accion, name, extra = '') => !!leerCache({ accion, name, id: extra });
// Lo último que se vio (guardado en el teléfono): las pantallas lo pintan al
// instante y lo cambian cuando llega lo nuevo, en vez de mostrar «cargando»
// cada vez que se abren. `deEstaSemana`: solo si es de la semana de hoy (el
// plan y el Dash de la semana pasada confundirían).
export const guardado = (accion, name, extra = '') => (name ? leerCache({ accion, name, id: extra }) : null);
export function guardadoDeEstaSemana(accion, name) {
  const r = guardado(accion, name);
  if (!r || !r.hoy) return null;
  const lunes = (f) => { const d = new Date(`${f}T12:00:00`); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toDateString(); };
  return lunes(String(r.hoy).slice(0, 10)) === lunes(hoyLocal()) ? r : null;
}

// El pase de la cuenta (correo + contraseña) viaja con cada petición: el
// servidor lo exige a quien ya tiene contraseña. En «ver como cliente» (el
// coach desde el CRM) viaja el pase del CRM en su lugar. Si no hay nada
// guardado, va solo el nombre, como siempre.
export function conPase(body) {
  try {
    const s = localStorage.getItem('mt:sesion') || '';
    if (s === 'ver-como') { const t = sessionStorage.getItem('mt:verComo'); return t ? { ...body, pase: t } : body; }
    return s ? { ...body, sesion: s } : body;
  } catch (e) { return body; }
}
// El servidor dijo que el pase no vale: la app lo suelta y vuelve a pedir
// la contraseña (la misma pantalla de entrar de siempre).
export function siPaseInvalido(r) {
  if (r && r.ok === false && r.motivo === 'sesion') {
    try { window.dispatchEvent(new CustomEvent('mt:sesionInvalida')); } catch (e) { /* nada */ }
  }
  return r;
}

async function pedir(body) {
  const cachear = LECTURAS_CACHE.has(body.accion);
  let r;
  // Con señal muy débil una petición puede quedarse colgada sin contestar
  // nunca: a los 20 s se da por «sin señal» (lo marcado queda guardado y se
  // reintenta solo), en vez de dejar la pantalla esperando para siempre.
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const reloj = ctl ? setTimeout(() => ctl.abort(), 20000) : null;
  try {
    const res = await fetch('/api/training', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(conPase(body)),
      ...(ctl ? { signal: ctl.signal } : {}),
    });
    r = res.ok ? siPaseInvalido(await res.json()) : { ok: false, motivo: `http_${res.status}` };
  } catch (e) {
    r = { ok: false, motivo: 'sin_red' };
  } finally {
    if (reloj) clearTimeout(reloj);
  }
  // Sin pase válido no se muestra la copia guardada: hay que entrar.
  if (r && r.ok === false && r.motivo === 'sesion') return r;
  if (!cachear) return r;
  if (r && r.ok) { guardarCache(body, r); return r; }
  const guardado = leerCache(body);
  return guardado ? { ...guardado, deCache: true, motivoRed: r.motivo } : r;
}

// Al volver la señal, las pantallas que estaban mostrando su copia guardada
// se refrescan solas. `fn` se llama una vez por reconexión.
export function useAlVolverRed(fn) {
  useEffect(() => {
    const alVolver = () => { try { fn(); } catch (e) { /* nada */ } };
    window.addEventListener('online', alVolver);
    return () => window.removeEventListener('online', alVolver);
    /* eslint-disable-next-line */
  }, []);
}

export const api = {
  plan:     (name)     => pedir({ accion: 'plan', name }),
  rutina:   (name, id) => pedir({ accion: 'rutina', name, id }),
  // Lo que hizo en una rutina un día que ya pasó (solo lectura).
  hecha:    (name, rutina_id, fecha) => pedir({ accion: 'hecha', name, rutina_id, fecha }),
  mes:      (name, ym) => pedir({ accion: 'mes', name, ym }),
  rutinas:  (name)     => pedir({ accion: 'rutinas', name }),
  resumen:  (name)     => pedir({ accion: 'resumen', name }),
  dash:     (name)     => pedir({ accion: 'dash', name }),
  conteo:   (name)     => pedir({ accion: 'conteo', name }),
  // Lo que la cápsula usa para mostrar «Tu caso» (peso, pesajes y series).
  aprendeDatos: (name) => pedir({ accion: 'aprende_datos', name }),
  // En qué fase del programa va (0–5): la del Journey del CRM.
  trayecto: (name)     => pedir({ accion: 'trayecto', name }),
  catalogo: (name)     => pedir({ accion: 'catalogo', name }),

  // `crear:false` solo consulta: devuelve la sesión de hoy si ya existe, sin
  // crearla. Mirar una rutina no es entrenarla.
  // `retomar` + `fecha`: la sesión que dejó a medias otro día (solo si existe).
  // `atrasada` + `fecha`: la hizo un día que ya pasó (hasta 7 días) y no la anotó.
  abrir:  (name, rutina_id, { crear = true, fecha, retomar = false, atrasada = false } = {}) => pedir({ accion: 'abrir', name, rutina_id, crear, fecha, ...(retomar ? { retomar: true } : {}), ...(atrasada ? { atrasada: true } : {}) }),
  serie:  (name, datos)     => pedir({ accion: 'serie', name, ...datos }),
  cerrar: (name, datos)     => pedir({ accion: 'cerrar', name, ...datos }),
  // Deshacer el «Terminar» de hoy (3 h): la sesión vuelve a en curso con sus series.
  reabrir: (name, rutina_id, fecha) => pedir({ accion: 'reabrir', name, rutina_id, fecha }),
  actividad:       (name, datos) => pedir({ accion: 'actividad', name, ...datos }),
  borrarActividad: (name, id)    => pedir({ accion: 'borrar_actividad', name, id }),
  // Mover una rutina a otro día (solo esa fecha; si el destino tenía rutina, se intercambian).
  mover:     (name, datos) => pedir({ accion: 'mover', name, ...datos }),
  agregarRutina: (name, datos) => pedir({ accion: 'agregar_rutina', name, ...datos }),
  quitarRutina:  (name, datos) => pedir({ accion: 'quitar_rutina', name, ...datos }),
  // «Cambiar por otra rutina» (hoy Lower en vez de Upper; ¿y Upper?) y
  // «Esta semana no la hago».
  cambiarRutina: (name, datos) => pedir({ accion: 'cambiar_rutina', name, ...datos }),
  quitarDia:     (name, datos) => pedir({ accion: 'quitar_dia', name, ...datos }),
  // Primeros pasos: dejar pedido el primer video de técnica.
  primerVideo:   (name) => pedir({ accion: 'primer_video', name }),
  // Medición corporal, peso y fotos que puso el coach: «ya lo hice».
  registrar: (name, datos) => pedir({ accion: 'registrar', name, ...datos }),

  // Peso y % de grasa que registra el propio cliente (van a la misma tabla
  // que las mediciones del coach en el CRM).
  medidas: (name)        => pedir({ accion: 'medidas', name }),
  medida:  (name, datos) => pedir({ accion: 'medida', name, ...datos }),
  // Nota para el coach, sobre la rutina o sobre un ejercicio.
  nota:    (name, datos) => pedir({ accion: 'nota', name, ...datos }),
  comentariosLeidos: (name, ids) => pedir({ accion: 'comentarios_leidos', name, ids }),
  // Comunidad: lo que publica el coach, reaccionar, comentar y marcar visto.
  comunidad: (name)        => pedir({ accion: 'comunidad', name }),
  reaccionar: (name, datos) => pedir({ accion: 'reaccionar', name, ...datos }),
  comunidadVisto: (name, ids) => pedir({ accion: 'comunidad_visto', name, ids }),
  respuestas: (name) => pedir({ accion: 'respuestas', name }),
  respuestaVista: (name, id) => pedir({ accion: 'respuesta_vista', name, id }),
  comentar: (name, post_id, texto) => pedir({ accion: 'comentar', name, post_id, texto }),
  borrarComentario: (name, id) => pedir({ accion: 'borrar_comentario', name, id }),

  // Fotos de progreso. Subir son DOS pasos a propósito: `fotoSubir` pide un
  // enlace firmado y el navegador manda el archivo directo al storage, sin
  // pasar por la función serverless. Una foto de 8 MB por ahí se comería el
  // límite de cuerpo de la petición.
  // La encuesta de la app (una vez, desde la segunda semana).
  encuesta:          (name)        => pedir({ accion: 'encuesta', name }),
  encuestaResponder: (name, datos) => pedir({ accion: 'encuesta_responder', name, ...datos }),
  // Bienestar cada 15 días (sueño, energía, estrés) y ausencias (viaje, enfermedad…).
  bienestar:          (name)        => pedir({ accion: 'bienestar', name }),
  bienestarResponder: (name, datos) => pedir({ accion: 'bienestar_responder', name, ...datos }),
  ausencias:          (name)        => pedir({ accion: 'ausencias', name }),
  // Mi ciclo (ciclo menstrual, opcional).
  ciclo:              (name, desde, hasta) => pedir({ accion: 'ciclo', name, desde, hasta }),
  cicloActivar:       (name, activo) => pedir({ accion: 'ciclo_activar', name, activo }),
  cicloGuardar:       (name, datos) => pedir({ accion: 'ciclo_guardar', name, ...datos }),
  ausenciaGuardar:    (name, datos) => pedir({ accion: 'ausencia_guardar', name, ...datos }),
  ausenciaQuitar:     (name, id)    => pedir({ accion: 'ausencia_quitar', name, id }),
  fotos:       (name)        => pedir({ accion: 'fotos', name }),
  fotoSubir:   (name, datos) => pedir({ accion: 'foto_subir', name, ...datos }),
  fotoGuardar: (name, datos) => pedir({ accion: 'foto_guardar', name, ...datos }),
  fotoBorrar:  (name, id)    => pedir({ accion: 'foto_borrar', name, id }),
};

// ─────────────────────────────────────────────────────────────────────────
// CATÁLOGO DE RESPALDO
// ─────────────────────────────────────────────────────────────────────────
// Si la migración de actividades no se ha corrido, el endpoint devuelve el
// catálogo vacío. Antes que dejar al cliente sin nada que marcar, se ofrece
// esta lista corta. Los slugs son los mismos que los de la tabla, así que
// cuando la migración se corra no hay que migrar nada de lo ya registrado.
export const CATALOGO_MINIMO = [
  { slug: 'cinta',     nombre: 'Caminadora',       categoria: 'cardio',  icono: '🏃', remate: true,  pide_distancia: true },
  { slug: 'eliptica',  nombre: 'Elíptica',         categoria: 'cardio',  icono: '🌀', remate: true,  pide_distancia: false },
  { slug: 'running',   nombre: 'Running en calle', categoria: 'cardio',  icono: '👟', remate: false, pide_distancia: true },
  { slug: 'caminata',  nombre: 'Caminata',         categoria: 'cardio',  icono: '🚶', remate: false, pide_distancia: true },
  { slug: 'natacion',  nombre: 'Natación',         categoria: 'deporte', icono: '🏊', remate: false, pide_distancia: true },
  { slug: 'otro',      nombre: 'Otra actividad',   categoria: 'otro',    icono: '✨', remate: false, pide_distancia: false },
];

// ─────────────────────────────────────────────────────────────────────────
// FECHAS · siempre en local, nunca en UTC
// ─────────────────────────────────────────────────────────────────────────
// `toISOString()` convierte a UTC: en Colombia (UTC-5) a partir de las 7pm
// devolvería el día siguiente, y "la rutina de hoy" cambiaría a media tarde.
export const hoyLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const aFecha = (iso) => {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const sumarDias = (iso, n) => {
  const d = aFecha(iso);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
                      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const DIAS_LARGO = { L: 'Lunes', M: 'Martes', X: 'Miércoles', J: 'Jueves', V: 'Viernes', S: 'Sábado', D: 'Domingo' };
export const DIAS_CORTO = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export const CODIGOS_DIA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
// getDay() numera el domingo como 0, lo que descuadra la semana española
// entera si se usa tal cual.
export const codigoDia = (iso) => CODIGOS_DIA[(aFecha(iso).getDay() + 6) % 7];

export const fechaLarga = (iso) => {
  const d = aFecha(iso);
  return `${d.getDate()} de ${MESES[d.getMonth()]}`;
};

// ─────────────────────────────────────────────────────────────────────────
// VIDEO
// ─────────────────────────────────────────────────────────────────────────
// La miniatura sale del propio video de YouTube. `mqdefault` (320×180) y no
// `maxresdefault`: la grande no existe para todos los videos y cuando falta
// deja un hueco roto en la lista.
export const miniatura = (ej) => {
  if (!ej) return null;
  // El coach puede elegir en el CRM cuál de las 4 imágenes de YouTube se ve
  // (portada, ¼, mitad, ¾). La elección vale para SU video: si después se
  // cambió el video, el mismo cuadro del video nuevo es otra imagen (y podía
  // mostrar otro ejercicio), así que se ignora. Misma regla que el CRM.
  const yt = ej.video_fuente === 'youtube' && ej.video_ref ? ej.video_ref : null;
  const idPoster = (/^https:\/\/i\.ytimg\.com\/vi\/([^/]+)\//.exec(ej.poster_url || '') || [])[1] || null;
  const deOtro = !!idPoster && idPoster !== yt;
  const cuadro = deOtro ? null : (/^https:\/\/i\.ytimg\.com\/vi\/[^/]+\/(mqdefault|mq[123])\.jpg$/.exec(ej.poster_url || '') || [])[1];
  if (ej.poster_url && !deOtro && !cuadro) return ej.poster_url;
  if (cuadro && yt) return `https://i.ytimg.com/vi/${yt}/${cuadro}.jpg`;
  // Un video que empieza a mitad trae varios ejercicios: los cuadros
  // automáticos son del video entero, o sea de otro ejercicio. Mejor sin foto
  // que con una equivocada (hasta que el coach elija la buena en el CRM).
  if (yt && Number(ej.video_inicio_seg) > 0) return null;
  if (ej.video_fuente === 'youtube' && ej.video_ref) {
    // La PORTADA del video, también en la visual nueva. Los cuadros
    // automáticos (¼, mitad, ¾) los saca YouTube al subir el video y no los
    // vuelve a sacar: si el canal después lo recortó o lo editó, muestran lo
    // que había antes (otro ejercicio). La portada es la que el video tiene
    // puesta hoy. El coach puede elegir otro cuadro en el CRM si la ve mejor.
    return `https://i.ytimg.com/vi/${ej.video_ref}/mqdefault.jpg`;
  }
  return null;
};

// `youtube-nocookie` a propósito: el cliente está viendo esto dentro de su
// app de entrenamiento, no hay razón para dejarle cookies de publicidad.
export const urlVideo = (ej) => {
  if (!ej || ej.video_fuente !== 'youtube' || !ej.video_ref) return null;
  const t = Number(ej.video_inicio_seg) || 0;
  return `https://www.youtube-nocookie.com/embed/${ej.video_ref}?rel=0&modestbranding=1${t ? `&start=${t}` : ''}`;
};

// Visual nueva: el video «limpio», como un GIF del ejercicio. Arranca solo,
// sin sonido, en bucle, sin controles ni videos sugeridos. YouTube no deja
// quitar del todo su título y su logo; por eso el reproductor se muestra un
// poco ampliado (y recortado) y con una capa encima que no deja tocarlo.
export const urlVideoLimpio = (ej) => {
  if (!ej || ej.video_fuente !== 'youtube' || !ej.video_ref) return null;
  const t = Number(ej.video_inicio_seg) || 0;
  const id = ej.video_ref;
  // Sin loop=1/playlist: el bucle lo hace VideoLimpio (volviendo al inicio
  // justo antes del final), así nunca sale la pantalla final de YouTube con
  // «más videos» ni el ícono de repetir.
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&controls=0&playsinline=1`
    + `&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&fs=0&cc_load_policy=0${t ? `&start=${t}` : ''}`;
};

// ─────────────────────────────────────────────────────────────────────────
// LO QUE PASÓ ESE DÍA, en un carácter
// ─────────────────────────────────────────────────────────────────────────
export const MARCAS = {
  completada: { simbolo: '✓', color: '#7A9579', titulo: 'Lo hiciste' },
  saltada:    { simbolo: '✕', color: '#C75A4A', titulo: 'La saltaste' },
  en_curso:   { simbolo: '◐', color: '#B8732B', titulo: 'La empezaste' },
};

// ─────────────────────────────────────────────────────────────────────────
// AL MARCAR UNA SERIE
// ─────────────────────────────────────────────────────────────────────────
// "22,5" es como escribe el peso medio país: el teclado decimal en español
// pone coma. Number('22,5') es NaN y la serie se guardaba sin peso.
export const numero = (v) => {
  const t = String(v ?? '').trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

// En un circuito hay dos descansos: el corto entre una estación y la
// siguiente (`descanso_entre_seg`) y el largo al terminar la vuelta
// (`descanso_seg`). Tras la última estación de la última vuelta, ninguno.
// Antes el coach los ponía en el CRM y la app no usaba ninguno de los dos.
export function descansoEnCircuito(bloque, estacion, estaciones, vuelta, vueltas) {
  if (!bloque) return null;
  if (estacion < estaciones - 1) return Number(bloque.descanso_entre_seg) > 0 ? Number(bloque.descanso_entre_seg) : null;
  if (vuelta < vueltas - 1) return Number(bloque.descanso_seg) > 0 ? Number(bloque.descanso_seg) : null;
  return null;
}

// ── LA RUTINA ABIERTA Y LO TECLEADO, A SALVO ──────────────────────────────
// Un cliente contó que al minimizar la app «perdía» series: la página se
// recargaba (actualización automática, o el teléfono la mata en segundo
// plano) y volvía al Dash con la rutina cerrada y las cajitas en blanco. Lo
// MARCADO siempre estuvo en el servidor (o en la cola), pero había que
// volver a entrar a la rutina y lo tecleado sin marcar sí se perdía.
// Ahora: (1) la rutina abierta queda anotada y al arrancar se vuelve a abrir
// sola; (2) lo tecleado en cada cajita se guarda al escribir y vuelve; (3) la
// actualización automática espera a que la rutina se cierre (main.jsx).
const CLAVE_ABIERTA = 'mt:rutinaAbierta';
const HORAS_ABIERTA = 8;
export function rutinaAbierta() {
  try {
    const r = JSON.parse(localStorage.getItem(CLAVE_ABIERTA) || 'null');
    if (!r || !r.id || !r.fecha) return null;
    if (r.fecha !== hoyLocal() || Date.now() - (r.t || 0) > HORAS_ABIERTA * 3600 * 1000) return null;
    return r;
  } catch (e) { return null; }
}
// `planeada`: el día del calendario del que se abrió (si no era hoy), para
// preguntar si se pasa a hoy al marcar la primera serie.
export function guardarRutinaAbierta(id, fecha, planeada = null) {
  try { localStorage.setItem(CLAVE_ABIERTA, JSON.stringify({ id, fecha, planeada, t: Date.now() })); } catch (e) { /* sin almacenamiento */ }
}
// Un aviso del teléfono pide abrir una rutina (la que quedó abierta): se
// deja anotada hasta que Entrenamiento la toma.
const CLAVE_PEDIDA = 'mt:abrirRutinaPedida';
export function pedirAbrirRutina(id) {
  try { sessionStorage.setItem(CLAVE_PEDIDA, String(id)); } catch (e) { /* nada */ }
  try { window.dispatchEvent(new CustomEvent('mt:abrirRutinaPedida')); } catch (e) { /* nada */ }
}
export function tomarRutinaPedida() {
  try { const id = sessionStorage.getItem(CLAVE_PEDIDA); sessionStorage.removeItem(CLAVE_PEDIDA); return id || null; } catch (e) { return null; }
}
export function borrarRutinaAbierta() {
  try { localStorage.removeItem(CLAVE_ABIERTA); } catch (e) { /* nada */ }
}
// La rutina EMPEZADA hoy y sin terminar (ya marcó algo): aunque salga de ella
// a otra sección, Hoy le ofrece «Continuar rutina». Se borra al terminarla.
const CLAVE_EN_CURSO = 'mt:rutinaEnCurso';
export function rutinaEnCurso() {
  try {
    const r = JSON.parse(localStorage.getItem(CLAVE_EN_CURSO) || 'null');
    return r && r.id && r.fecha === hoyLocal() ? r : null;
  } catch (e) { return null; }
}
export function guardarRutinaEnCurso(r) {
  try { localStorage.setItem(CLAVE_EN_CURSO, JSON.stringify({ ...r, t: Date.now() })); } catch (e) { /* sin almacenamiento */ }
}
export function borrarRutinaEnCurso() {
  try { localStorage.removeItem(CLAVE_EN_CURSO); } catch (e) { /* nada */ }
}
// Lo tecleado sin marcar, por serie: { "reId:n": { reps, peso } }.
const claveTecleado = (clave) => `mt:tecleado:${clave}`;
let claveActual = null;
export const fijarClaveTecleado = (clave) => { claveActual = clave; };
export function leerTecleado(id) {
  if (!claveActual) return null;
  try { return (JSON.parse(localStorage.getItem(claveTecleado(claveActual)) || '{}') || {})[id] || null; } catch (e) { return null; }
}
export function guardarTecleado(id, valor) {
  if (!claveActual) return;
  try {
    const todo = JSON.parse(localStorage.getItem(claveTecleado(claveActual)) || '{}') || {};
    if (valor && (valor.reps || valor.peso)) todo[id] = valor; else delete todo[id];
    localStorage.setItem(claveTecleado(claveActual), JSON.stringify(todo));
  } catch (e) { /* sin almacenamiento */ }
}
export function borrarTecleado(clave) {
  try { localStorage.removeItem(claveTecleado(clave)); } catch (e) { /* nada */ }
}

// kg ⇄ lb, redondeado a lo que de verdad se puede cargar: medio kilo, o una
// libra. 50 lb → 22.5 kg; 20 kg → 44 lb.
export function convertir(peso, de, a) {
  const n = Number(peso);
  if (!Number.isFinite(n) || de === a) return peso;
  if (de === 'lb' && a === 'kg') return Math.round(n * 0.45359237 * 2) / 2;
  if (de === 'kg' && a === 'lb') return Math.round(n / 0.45359237);
  return peso;
}

// ¿Este ejercicio se hace con el propio cuerpo (o con banda) y no lleva
// kilos que anotar? Flexiones, dominadas, planchas, zancadas sin peso,
// bandas: se piden SOLO las reps. Pedir un peso ahí confunde («¿pongo mi
// peso?») y ensucia el historial.
//
// Manda lo que el coach marque en el CRM, en «Equipo»: cualquier equipo con
// carga (barra, mancuernas, máquina…) pide peso; «Peso corporal» sin nada de
// eso, no. Si el ejercicio no tiene equipo marcado, se deduce del nombre.
const EQUIPO_CON_CARGA = new Set(['barra', 'mancuerna', 'kettlebell', 'polea', 'maquina', 'smith', 'balon', 'disco', 'landmine', 'lastre']);
const EQUIPO_SIN_CARGA = new Set(['peso_corporal', 'banda', 'trx']);
// Equipo con kilos dicho en el nombre (inglés o español).
const CON_EQUIPO = /\b(dumbbells?|barbell|kettlebells?|cable|(?<!dip )machine|smith|landmine|plates?|weighted|medicine ball|leg press|pulldown|ez[- ]bar|trap bar|sled|sandbag|goblet)\b|mancuerna|con barra|polea|m[aá]quina|multipower|con disco|lastrad|bal[oó]n medicinal|prensa|jal[oó]n/i;
// Se hace con el cuerpo o con banda, dicho en el nombre.
const SIN_EQUIPO = /\bband(s|ed)?\b|superband|mini band|banda|\btrx\b|suspension|suspensi[oó]n|bodyweight|body weight|peso corporal|sin peso|sin carga/i;
// Movimientos que casi siempre llevan peso aunque el nombre no diga con qué
// («Press banca», «Remo», «Curl»): ante la duda se pide peso, que es lo que
// menos estorba (se puede dejar vacío; lo contrario no deja anotarlo).
const SUELE_LLEVAR_PESO = /\brow\b|\bremo\b|mu[ñn]eca|\bwrist\b|\bpress\b|\bcurl\b|\bbanca\b|peso muerto|\bdeadlift\b|\bshrug\b|encogimiento|\b(lateral|front|calf|shoulder) raises?\b|elevaci[oó]n (lateral|frontal)/i;
export function sinPeso(e) {
  if (!e) return false;
  const equipo = Array.isArray(e.equipo) ? e.equipo : [];
  if (equipo.some(x => EQUIPO_CON_CARGA.has(x))) return false;
  if (equipo.some(x => EQUIPO_SIN_CARGA.has(x))) return true;
  const texto = `${e.alias || ''} ${e.nombre || ''}`;
  if (CON_EQUIPO.test(texto)) return false;
  if (SIN_EQUIPO.test(texto)) return true;
  if (SUELE_LLEVAR_PESO.test(texto)) return false;
  return true;
}

// «Pull Training» → «Pull», «Lower Body + Core Training» → «Lower + Core».
// Espejo de nombreCorto() en api/_entreno.js (el mes ya lo trae calculado).
export const nombreCorto = (n) => {
  const s = String(n || '')
    .replace(/\b(training|workout|entrenamiento|entreno|session|sesi[oó]n)\b/gi, '')
    .replace(/\b(upper|lower)\s+body\b/gi, '$1')
    .replace(/\s*\+\s*/g, ' + ').replace(/\s{2,}/g, ' ').replace(/^[\s+·-]+|[\s+·-]+$/g, '').trim();
  return s.length >= 3 ? s : String(n || '');
};
