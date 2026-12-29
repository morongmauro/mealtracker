// ─────────────────────────────────────────────────────────────────────────
// APRENDIZAJE · cuánto ha visto del Centro de Recursos
//
// El centro registra cada lectura en su Supabase (vista `reading_state`) con
// el nombre del cliente: onboarding, capítulos de la guía, cápsulas y
// episodios del podcast. Aquí se lee lo SUYO con la llave pública de solo
// lectura (la misma que usan el centro y el CRM) y se cruza con lo publicado.
//
// Los catálogos son copia de los del CRM (app.js · CENTRO_*). Si se publica
// algo nuevo en el centro, se añade en los dos lados.
// ─────────────────────────────────────────────────────────────────────────

const CENTRO_URL = 'https://kkoayfexdhpazufmyeoj.supabase.co';
const CENTRO_KEY = 'sb_publishable_9UimuwTGp2aIhe-4oSwJpw_ORwmzzhn';

// «Acerca del programa» (visual nueva): el método, el trayecto, las dudas y
// el recorrido de la app. Las claves son las del centro (programa, journey,
// faq), así lo que ya leyó allá cuenta aquí; «recorrido» se marca al
// terminar el recorrido guiado. Las piezas viejas de «cómo usar cada app»
// ya no existen: es una sola app y la explica el recorrido.
const HUB = [
  ['programa',  'El método y sus pilares'],
  ['journey',   'Tu trayecto: las 6 fases'],
  ['faq',       'Preguntas frecuentes'],
  ['recorrido', 'Recorrido de la app'],
];

const CAPSULAS = [
  { id: 'ent-01-capacidades',   cat: 'Entrenamiento',     title: 'Las cinco capacidades' },
  { id: 'ent-02-crece-musculo', cat: 'Entrenamiento',     title: 'Cómo crece el músculo' },
  { id: 'ent-03-lenguaje-rutina', cat: 'Entrenamiento',   title: 'El lenguaje de tu rutina' },
  { id: 'ent-04-subir-peso',    cat: 'Entrenamiento',     title: 'Cuándo subir el peso' },
  { id: 'ent-05-orden-sesion',  cat: 'Entrenamiento',     title: 'El orden de la sesión' },
  { id: 'ent-06-entiende-rutina', cat: 'Entrenamiento',   title: 'Entiende tu rutina' },
  { id: 'nut-07-cada-macro',    cat: 'Nutrición',         title: 'Cuánto de cada macro' },
  { id: 'nut-08-grasa-y-musculo', cat: 'Nutrición',       title: 'Perder grasa y ganar músculo' },
  { id: 'nut-09-comer-sin-pesar', cat: 'Nutrición',       title: 'Comer bien sin pesar' },
  { id: 'bie-10-dormir-mejor',  cat: 'Bienestar general', title: 'Dormir mejor con lo que tienes' },
  { id: 'bie-11-muevete-fuera', cat: 'Bienestar general', title: 'Muévete fuera del gimnasio' },
  { id: 'ent-12-fases-repeticion', cat: 'Entrenamiento', title: 'Las tres fases de cada repetición' },
  { id: 'ent-13-dolor-bueno-malo', cat: 'Entrenamiento', title: 'Dolor bueno y dolor malo' },
  { id: 'ent-14-respirar-al-levantar', cat: 'Entrenamiento', title: 'Respira y aprieta al levantar' },
  { id: 'ent-15-graba-tu-video', cat: 'Entrenamiento', title: 'Graba tu video para que te corrija' },
  { id: 'nut-16-peso-sube-baja', cat: 'Nutrición', title: 'Por qué tu peso sube y baja' },
  { id: 'ent-17-calentamiento', cat: 'Entrenamiento', title: 'El calentamiento que sí sirve' },
  { id: 'ent-18-descanso-series', cat: 'Entrenamiento', title: 'Cuánto descansar entre series' },
  { id: 'ent-19-semana-descarga', cat: 'Entrenamiento', title: 'La semana de descarga' },
  { id: 'ent-20-cardio-y-pesas', cat: 'Entrenamiento', title: 'Cardio y pesas juntos' },
  { id: 'ent-21-poco-tiempo', cat: 'Entrenamiento', title: 'Poco tiempo o un día perdido' },
  { id: 'nut-22-comer-fuera', cat: 'Nutrición', title: 'Comer fuera y fines de semana' },
  { id: 'nut-23-hambre-saciedad', cat: 'Nutrición', title: 'Hambre y saciedad' },
  { id: 'nut-24-agua-y-sal', cat: 'Nutrición', title: 'Agua y sal cuando entrenas' },
  { id: 'bie-25-estres-progreso', cat: 'Bienestar general', title: 'Estrés y progreso' },
  { id: 'bie-26-ciclo-menstrual', cat: 'Bienestar general', title: 'Entrenar con tu ciclo menstrual', soloMujeres: true },
  { id: 'bie-27-semana-mala', cat: 'Bienestar general', title: 'La semana mala' },
];
// En el orden del centro: Nutrición, Entrenamiento y Bienestar general (la
// siguiente que se le sugiere es la primera sin leer en ese orden).
const ORDEN_CAT = ['Nutrición', 'Entrenamiento', 'Bienestar general'];
const rangoCat = (c) => { const i = ORDEN_CAT.indexOf(c); return i < 0 ? 2 : i; };
CAPSULAS.splice(0, CAPSULAS.length, ...CAPSULAS.map((x, i) => [x, i]).sort((a, b) => rangoCat(a[0].cat) - rangoCat(b[0].cat) || a[1] - b[1]).map(x => x[0]));

const GUIA = [
  { id: 'no-es-una-decision-aislada-es-un-sistema', cat: 'Apertura', title: 'No es una decisión aislada, es un sistema' },
  { id: 'como-leer-esta-guia', cat: 'Apertura', title: 'Cómo leer esta guía' },
  { id: 'capitulo-1-antes-de-cambiar-tu-alimentacion-entiende-tu-cuer', cat: 'Capítulos', title: 'Cap. 1 · Antes de cambiar tu alimentación, entiende tu cuerpo' },
  { id: 'capitulo-2-nutrientes-y-alimentos-como-tomar-buenas-decision', cat: 'Capítulos', title: 'Cap. 2 · Nutrientes y alimentos: cómo tomar buenas decisiones' },
  { id: 'capitulo-3-como-gestionar-tu-alimentacion-en-la-vida-real', cat: 'Capítulos', title: 'Cap. 3 · Cómo gestionar tu alimentación en la vida real' },
  { id: 'capitulo-4-adherencia-lo-que-sostiene-los-resultados', cat: 'Capítulos', title: 'Cap. 4 · Adherencia: lo que sostiene los resultados' },
  { id: 'capitulo-5-dormir-y-recuperar-el-motor-de-tu-progreso', cat: 'Capítulos', title: 'Cap. 5 · Dormir y recuperar: el motor de tu progreso' },
  { id: 'capitulo-6-salud-digestiva-funcional', cat: 'Capítulos', title: 'Cap. 6 · Salud digestiva funcional' },
  { id: 'capitulo-7-suplementos-menos-ruido-mas-criterio', cat: 'Capítulos', title: 'Cap. 7 · Suplementos: menos ruido, más criterio' },
  { id: 'bonus-1-alcohol-la-variable-subestimada', cat: 'Bonus', title: 'Bonus 1 · Alcohol: la variable subestimada' },
  { id: 'bonus-2-ayuno-cuando-tiene-sentido', cat: 'Bonus', title: 'Bonus 2 · Ayuno: cuándo tiene sentido' },
  { id: 'bonus-3-como-leer-etiquetas-y-no-caer-en-marketing', cat: 'Bonus', title: 'Bonus 3 · Cómo leer etiquetas y no caer en marketing' },
  { id: 'cierre-criterio-metodo-y-aplicacion', cat: 'Cierre', title: 'Cierre: criterio, método y aplicación' },
  { id: 'aviso-legal-y-uso-del-material', cat: 'Cierre', title: 'Aviso legal y uso del material' },
  { id: 'referencias-y-fuentes', cat: 'Cierre', title: 'Referencias y fuentes' },
];

const PODCASTS = [
  { id: 'etiquetas-leer-1', cat: 'Nutrición', title: 'Leer etiquetas sin que te engañen (1 de 2)' },
  { id: 'etiquetas-leer-2', cat: 'Nutrición', title: 'Leer etiquetas: el tutorial (2 de 2)' },
  { id: 'compra-yogures', cat: 'Nutrición', title: 'Kéfir, griego, proteico o desnatado: cuál elegir' },
  { id: 'compra-cafe', cat: 'Nutrición', title: 'Qué café comprar y cuál no' },
  { id: 'cafe-beneficios', cat: 'Nutrición', title: 'Los beneficios del café, uno por uno' },
  { id: 'vinagre-manzana', cat: 'Nutrición', title: 'Vinagre de manzana: ¿es para tanto?' },
  { id: 'suple-colageno', cat: 'Nutrición', title: 'Qué colágeno elegir, según para qué lo quieres' },
  { id: 'suple-creatina-mayores', cat: 'Nutrición', title: 'Creatina después de los 70' },
  { id: 'suple-magnesio-senales', cat: 'Nutrición', title: 'Calambres, insomnio y antojos de dulce: ¿te falta magnesio?' },
  { id: 'suple-magnesio-cual', cat: 'Nutrición', title: 'Qué magnesio tomar y cuál no' },
  { id: 'nutricion-ayuno', cat: 'Nutrición', title: '¿Qué rompe el ayuno intermitente?' },
  { id: 'ayuno-siete-dias', cat: 'Nutrición', title: 'Qué pasa en el cuerpo con siete días de ayuno' },
  { id: 'hormona-hambre', cat: 'Nutrición', title: 'La hormona del hambre: por qué no paras de comer' },
  { id: 'nutricion-grasas', cat: 'Nutrición', title: 'Las grasas, más allá de las calorías' },
  { id: 'salud-metabolica-inmune', cat: 'Nutrición', title: 'Salud metabólica y sistema inmune' },
  { id: 'hub-esencial-grasa', cat: 'Nutrición', title: 'Perder grasa: lo que de verdad mueve la aguja' },
  { id: 'hub-norton-comer', cat: 'Nutrición', title: 'Comer para perder grasa y ganar músculo' },
  { id: 'hub-lustig-azucar', cat: 'Nutrición', title: 'Qué le hace el azúcar añadido a tu cuerpo' },
  { id: 'deportistas', cat: 'Entrenamiento', title: 'Si entrenas en serio, esto va para ti' },
  { id: 'hub-cavaliere-plan', cat: 'Entrenamiento', title: 'Cómo se arma un plan de entrenamiento que sirve' },
  { id: 'dormir-descanso', cat: 'Bienestar general', title: 'Duermes ocho horas y sigues cansado' },
  { id: 'dolor-menstrual', cat: 'Bienestar general', title: 'Dolor menstrual: alimentos y suplementos que ayudan' },
  { id: 'hormonas-testosterona', cat: 'Bienestar general', title: 'Testosterona: qué la baja y qué la sostiene' },
  { id: 'hub-walker-sueno', cat: 'Bienestar general', title: 'Cuántas horas necesitas dormir tú' },
  { id: 'hub-calor-sauna', cat: 'Bienestar general', title: 'Sauna y calor: qué gana el cuerpo' },
  { id: 'hub-goggins-fuerza', cat: 'Bienestar general', title: 'De dónde sale la fuerza mental' },
  { id: 'hub-conti-salud-mental', cat: 'Bienestar general', title: 'Cuidar tu salud mental, en concreto' },
  { id: 'hub-suzuki-memoria', cat: 'Bienestar general', title: 'Atención y memoria: cómo se entrenan' },
  { id: 'hub-ferriss-aprender', cat: 'Bienestar general', title: 'Aprender mejor y elegir tu rumbo' },
  { id: 'hub-musica-animo', cat: 'Bienestar general', title: 'La música como palanca de ánimo' },
];

export const BLOQUES = [
  // `cuenta`: entra en el número de «Material visto»: solo las cápsulas (lo
  // esencial, finito). La guía y los videos son para profundizar, y «Sobre el
  // programa» es el onboarding: se ven aparte y no pesan en el número.
  { k: 'hub', titulo: 'Acerca del programa', bajada: 'El método, tu trayecto y la app', fuentes: ['hub'], prefijo: /^$/,
    catalogo: HUB.map(([id, title]) => ({ id, title })) },
  { k: 'guia', titulo: 'Guía de alimentación', bajada: 'Los capítulos de la guía', fuentes: ['guia', 'ga'], prefijo: /^$/, catalogo: GUIA },
  { k: 'capsula', cuenta: true, titulo: 'Cápsulas', bajada: 'Láminas cortas de entrenamiento, nutrición y bienestar', fuentes: ['capsula'], prefijo: /^cap:/, catalogo: CAPSULAS },
  { k: 'podcast', titulo: 'Videos', bajada: 'Episodios y videos recomendados', fuentes: ['podcast'], prefijo: /^pod:/, catalogo: PODCASTS },
];

const normal = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Puro: de las filas del centro al avance por bloque.
export function avanceAprendizaje(filas, nombre) {
  const yo = normal(nombre);
  const mias = (filas || []).filter(f => normal(f.client_name) === yo);
  const bloques = BLOQUES.map(b => {
    const vistos = new Set(mias.filter(f => b.fuentes.includes(f.source)).map(f => String(f.section_key || '').replace(b.prefijo, '')));
    // Lo que es solo para mujeres no cuenta (ni aparece) si su ficha no dice F.
    let sx = null; try { sx = localStorage.getItem('mt:sexo'); } catch (e) {}
    const piezas = b.catalogo.filter(c => !c.soloMujeres || sx === 'F').map(c => ({ ...c, vista: vistos.has(c.id) }));
    const vistas = piezas.filter(p => p.vista).length;
    return { k: b.k, cuenta: !!b.cuenta, titulo: b.titulo, bajada: b.bajada, piezas, vistas, total: piezas.length };
  });
  const esenciales = bloques.filter(b => b.cuenta);
  const vistas = esenciales.reduce((a, b) => a + b.vistas, 0);
  const total = esenciales.reduce((a, b) => a + b.total, 0);
  return { bloques, vistas, total, pct: total ? Math.round((vistas / total) * 100) : 0 };
}

// Lee solo sus filas. `ilike` sin comodines: mismo nombre sin importar
// mayúsculas; las tildes se comparan después, en avanceAprendizaje.
export async function leerAprendizaje(nombre) {
  if (!nombre) return null;
  const h = { apikey: CENTRO_KEY, Authorization: `Bearer ${CENTRO_KEY}` };
  const q = `select=client_name,source,section_key&client_name=ilike.${encodeURIComponent(nombre)}`;
  try {
    let r = await fetch(`${CENTRO_URL}/rest/v1/reading_state?${q}`, { headers: h });
    if (!r.ok) r = await fetch(`${CENTRO_URL}/rest/v1/reading_events?${q}`, { headers: h });
    if (!r.ok) return null;
    return avanceAprendizaje(await r.json(), nombre);
  } catch (e) {
    return null;
  }
}

// Cuándo leyó cada cápsula (para «Lo que leíste, en tu entreno»). Si falla, null.
export async function leerLecturas(nombre) {
  if (!nombre) return null;
  try {
    const r = await fetch(`${CENTRO_URL}/rest/v1/reading_events?select=client_name,section_key,created_at&source=eq.capsula&client_name=ilike.${encodeURIComponent(nombre)}&order=created_at.desc&limit=300`,
      { headers: { apikey: CENTRO_KEY, Authorization: `Bearer ${CENTRO_KEY}` } });
    if (!r.ok) return null;
    const yo = normal(nombre), l = await r.json();
    return (Array.isArray(l) ? l : []).filter(f => normal(f.client_name) === yo && f.created_at).map(f => ({ id: String(f.section_key || '').replace(/^cap:/, ''), fecha: String(f.created_at).slice(0, 10) }));
  } catch (e) { return null; }
}

// ── Lo próximo por leer, ver o escuchar ──────────────────────────────────
// Puro. Del avance a una lista ordenada de recomendaciones:
//   1. lo que falte del onboarding, en su orden: es la base;
//   2. seguir lo empezado: en cada bloque a medias (el más avanzado
//      primero), la siguiente pieza sin ver, del tema que más ha visto;
//   3. algo nuevo de cada bloque que aún no ha tocado;
//   4. el resto de lo que falta, en orden.
// `destino` es lo que entiende openLearning de la app para abrir la pieza.
const DESTINO = {
  hub: (p) => `hub:${p.id}`,
  guia: () => 'guia',
  capsula: (p) => `cap:${p.id}`,
  podcast: (p) => `pod:${p.id}`,
};
const temaFavorito = (b) => {
  const cuenta = {};
  b.piezas.filter(p => p.vista && p.cat).forEach(p => { cuenta[p.cat] = (cuenta[p.cat] || 0) + 1; });
  return Object.entries(cuenta).sort((a, c) => c[1] - a[1])[0]?.[0] || null;
};
const siguienteDe = (b) => {
  const pendientes = b.piezas.filter(p => !p.vista);
  if (!pendientes.length) return null;
  if (b.k === 'guia') {
    // En la guía se sigue el orden: la primera sin leer después de la
    // última leída (y si no, la primera sin leer).
    const ult = b.piezas.map(p => p.vista).lastIndexOf(true);
    return b.piezas.slice(ult + 1).find(p => !p.vista) || pendientes[0];
  }
  const tema = temaFavorito(b);
  return (tema && pendientes.find(p => p.cat === tema)) || pendientes[0];
};

export function recomendarAprendizaje(avance, n = 4) {
  if (!avance || !Array.isArray(avance.bloques)) return [];
  const out = [];
  const ya = new Set();
  const add = (b, p, motivo) => {
    if (!p) return;
    const k = `${b.k}:${p.id}`;
    if (ya.has(k)) return;
    ya.add(k);
    out.push({ bloque: b.k, bloqueTitulo: b.titulo, id: p.id, title: p.title, cat: p.cat || null, motivo, destino: DESTINO[b.k](p) });
  };
  const de = (k) => avance.bloques.find(b => b.k === k);
  const hub = de('hub');
  if (hub) hub.piezas.filter(p => !p.vista).forEach(p => add(hub, p, 'Empieza por aquí'));
  const resto = avance.bloques.filter(b => b.k !== 'hub');
  resto.filter(b => b.vistas > 0 && b.vistas < b.total)
    .sort((a, c) => c.vistas - a.vistas)
    .forEach(b => add(b, siguienteDe(b), 'Sigue donde ibas'));
  const orden = ['capsula', 'guia', 'podcast'].map(de).filter(Boolean);
  orden.filter(b => b.vistas === 0).forEach(b => add(b, b.piezas[0], 'Nuevo para ti'));
  orden.forEach(b => b.piezas.filter(p => !p.vista).forEach(p => add(b, p, 'Te falta')));
  return out.slice(0, n);
}

// Última lectura, por nombre, en esta visita: al volver a Aprendizaje se
// pinta al instante y se refresca por detrás.
const cacheAvance = new Map();
export const avanceGuardado = (nombre) => cacheAvance.get(nombre);
export async function leerAprendizajeConCache(nombre) {
  const r = await leerAprendizaje(nombre);
  if (r) cacheAvance.set(nombre, r);
  return r || cacheAvance.get(nombre) || null;
}

// Marca una pieza como vista en el centro (la misma tabla que usa el centro
// al leer: reading_events). Así cuenta en su avance y el coach la ve en el
// CRM. Si no hay red no pasa nada: se vuelve a marcar la próxima vez.
const marcadas = new Set();
// Lo que esta persona ya marcó como visto en esta sesión (aunque el centro
// todavía no lo devuelva al leer).
export const marcadaLocal = (nombre, source, key) => marcadas.has(`${nombre}|${source}|${key}`);
export function registrarLectura(nombre, source, key, label) {
  if (!nombre || !key) return;
  const id = `${nombre}|${source}|${key}`;
  if (marcadas.has(id)) return;
  marcadas.add(id);
  cacheAvance.delete(nombre);
  try {
    fetch(`${CENTRO_URL}/rest/v1/reading_events`, {
      method: 'POST', keepalive: true,
      headers: { apikey: CENTRO_KEY, Authorization: `Bearer ${CENTRO_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ client_name: nombre, source, section_key: key, section_label: label || key }),
    }).catch(() => { marcadas.delete(id); });
  } catch (e) { marcadas.delete(id); }
}

// Lo que el centro avisa que acaba de ver (em-visto), en esta sesión: el
// pendiente «te lo pidió tu coach» se marca hecho al momento, sin esperar a
// que el centro lo devuelva al leer.
const vistasAhora = new Set();
const oyentesVistas = new Set();
if (typeof window !== 'undefined') {
  window.addEventListener('message', (ev) => {
    const d = ev && ev.data;
    if (!d || d.tipo !== 'em-visto' || !d.key) return;
    vistasAhora.add(String(d.key));
    if (/^cap:/.test(String(d.key))) { try { localStorage.setItem('mt:ultimaCapsula', JSON.stringify({ id: String(d.key).slice(4), t: Date.now() })); } catch (e) { /* nada */ } }
    oyentesVistas.forEach(f => { try { f(); } catch (e) { /* nada */ } });
  });
}
// La última cápsula que leyó, si fue hace menos de un día.
export function capsulaReciente() {
  try { const u = JSON.parse(localStorage.getItem('mt:ultimaCapsula') || 'null'); return u && Date.now() - u.t < 864e5 ? u.id : null; } catch (e) { return null; }
}
export const vistaAhora = (key) => vistasAhora.has(String(key));
export function alVerAhora(f) { oyentesVistas.add(f); return () => oyentesVistas.delete(f); }
