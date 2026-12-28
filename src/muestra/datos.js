// ─────────────────────────────────────────────────────────────────────────
// EL CLIENTE DE LA MUESTRA (inventado de principio a fin)
//
// «Sofía Muestra» lleva 16 semanas en el programa: dos ciclos cerrados y uno en
// curso. index.html pone la fecha en el jueves de esta semana a media tarde, y
// todo se calcula desde ahí, así que se abra el día que se abra:
//   · hoy hay una rutina asignada y sin hacer,
//   · el desayuno, la media mañana y el almuerzo ya están anotados,
//   · las gráficas (fuerza, peso, proteína, calorías, cumplimiento) tienen historia.
// Ningún dato sale de un cliente real. Las marcas suben como en la vida real:
// semanas que sube, semanas que se mantiene y alguna que afloja.
// ─────────────────────────────────────────────────────────────────────────
export const NOMBRE = 'Sofía Muestra';
const C = 'mu-cliente', COACH = 'mu-coach';
const LETRAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const mas = (f, dias) => { const [a, m, d] = f.split('-').map(Number); return iso(new Date(a, m - 1, d + dias, 12)); };
const diaSem = (f) => { const [a, m, d] = f.split('-').map(Number); return (new Date(a, m - 1, d, 12).getDay() + 6) % 7; };   // 0 = lunes
const media = (kg) => Math.round(kg * 2) / 2;

// alias, nombre, tipo, video, músculos, secundarios, [kg al empezar, kg hoy, reps] · descanso
const EJ = {
  bike: ['Glute Bridge', 'Puente de glúteo', 'activacion', 'wACebloZ1Nk', ['gluteo_mayor'], []],
  gato: ['Cat to Cow', 'Gato-camello', 'movilidad', '-zfItYp9Mic', [], []],
  torax: ['Table Top Half Arm Thoracic Rotation', 'Rotación torácica en cuadrupedia', 'movilidad', 'iWxGRsCGURM', [], []],
  sent: ['Smith Machine Back Squat', 'Sentadilla trasera en multipower', 'fuerza', 'fnTAsFzVcr4', ['cuadriceps', 'gluteo_mayor'], ['aductores', 'isquiotibiales'], [30, 52.5, 8], 'rodilla'],
  prensa: ['Angled Machine Leg Press', 'Prensa inclinada', 'fuerza', 'IqjbBRNqJps', ['cuadriceps', 'gluteo_mayor'], ['aductores'], [70, 125, 12], 'rodilla'],
  exten: ['Machine Seated Leg Extension', 'Extensión de cuádriceps en máquina', 'fuerza', 'WAMwZLxhGd4', ['cuadriceps'], [], [25, 40, 12], 'rodilla'],
  bulg: ['Dumbbell Bulgarian Split Squat', 'Sentadilla búlgara con mancuernas', 'fuerza', 'vFC4azOUdW8', ['cuadriceps', 'gluteo_mayor'], ['isquiotibiales'], [6, 14, 10], 'rodilla'],
  hip: ['Barbell Hip Thrust', 'Hip thrust con barra', 'fuerza', 'OgDxMvKDiZY', ['gluteo_mayor'], ['isquiotibiales'], [40, 85, 10], 'cadera'],
  rdl: ['Barbell Romanian Deadlift', 'Peso muerto rumano con barra', 'fuerza', 'ueg9QHdnGbo', ['isquiotibiales', 'gluteo_mayor'], ['erectores'], [25, 47.5, 10], 'cadera'],
  femoral: ['Machine Lying Leg Curl', 'Curl femoral tumbado en máquina', 'fuerza', 'Zhnhz1r_u-Y', ['isquiotibiales'], [], [17.5, 30, 12], 'cadera'],
  banca: ['Dumbbell Bench Press', 'Press banca con mancuernas', 'fuerza', '5mSgcopzGo4', ['pectoral_mayor', 'triceps'], [], [8, 14, 10], 'push'],
  hombro: ['Dumbbell Seated Shoulder Press', 'Press de hombro sentado con mancuernas', 'fuerza', '96xeqjYXkT4', ['deltoide_anterior', 'triceps'], [], [6, 10, 10], 'push'],
  lateral: ['Dumbbell Lateral Raise', 'Elevación lateral con mancuernas', 'fuerza', 'Gqd7wZANxVo', ['deltoide_lateral'], [], [3, 6, 14], 'push'],
  jalon: ['Wide Grip Lat Pulldown', 'Jalón al pecho agarre ancho', 'fuerza', 'JFLJq4Ah23A', ['dorsal_ancho', 'biceps'], [], [25, 42.5, 10], 'pull'],
  remo: ['Dumbbell Single Arm Row', 'Remo a una mano con mancuerna', 'fuerza', 'P4_xxq_Im_w', ['dorsal_ancho'], ['biceps'], [10, 18, 10], 'pull'],
  biceps: ['Dumbbell Hammer Curl', 'Curl martillo con mancuernas', 'fuerza', 'qyEPpBgQ7Gc', ['biceps'], [], [5, 9, 12], 'pull'],
  bug: ['Bodyweight Deadbug', 'Dead bug', 'core', 'XkTtXA3-IqU', ['recto_abdominal'], []],
  pallof: ['Pallof Press', 'Press Pallof', 'core', 'CxjQR4sbn5s', ['oblicuos'], []],
};
const RUTINAS = [
  { k: 'A', nombre: 'Lower Body · Cuádriceps', min: 55, ej: ['sent', 'prensa', 'bulg', 'exten'], core: 'bug' },
  { k: 'B', nombre: 'Upper Body · Empuje y jalón', min: 50, ej: ['banca', 'jalon', 'hombro', 'remo'], core: 'pallof' },
  { k: 'C', nombre: 'Lower Body · Glúteo y femoral', min: 55, ej: ['hip', 'rdl', 'femoral', 'bulg'], core: 'bug' },
  { k: 'D', nombre: 'Upper Body · Hombro y brazo', min: 45, ej: ['jalon', 'banca', 'lateral', 'biceps'], core: 'pallof' },
];
const SEMANAS = 16;
// Cómo se mueve la fuerza semana a semana: sube, se queda, afloja y vuelve.
const CURVA = [0, 0.06, 0.13, 0.13, 0.21, 0.3, 0.27, 0.36, 0.44, 0.44, 0.53, 0.62, 0.7, 0.7, 0.82, 0.91, 1];
const FALTO = new Set(['13-3', '10-1', '6-2', '4-3']);   // semanas atrás - día del plan

// `nuevo`: empieza hoy. Su primer ciclo, sin nada hecho ni medido todavía.
export function tablasMuestra(ahora = new Date(), nuevo = false) {
  const hoy = iso(ahora), lunes = mas(hoy, -diaSem(hoy));
  // Lunes, martes, jueves y viernes. Hoy (jueves) siempre toca.
  const w = diaSem(hoy), dias = [0, 1, 3, 4];
  const turno = (dia) => RUTINAS[dias.indexOf(dia)];
  const letras = dias.map(d => LETRAS[d]);
  const fases = [
    { id: 'mu-f1', nombre: 'Ciclo 1 · Aprender los movimientos', estado: 'finalizada', orden: 1, ini: 16, semanas: 7, objetivo: 'Técnica limpia y crear el hábito de entrenar 4 días.' },
    { id: 'mu-f2', nombre: 'Ciclo 2 · Construir base', estado: 'finalizada', orden: 2, ini: 9, semanas: 6, objetivo: 'Más series en glúteo y espalda, subiendo peso cuando toca.' },
    { id: 'mu-f3', nombre: 'Ciclo 3 · Ganar fuerza', estado: 'activa', orden: 3, ini: 3, semanas: 6, objetivo: 'Subir la fuerza en hip thrust, sentadilla y jalón, y mantener la movilidad de cadera.' },
  ].slice(0, nuevo ? 1 : 3).map(f => ({ ...f, ...(nuevo ? { estado: 'activa', ini: 0, semanas: 6 } : {}) })).map(f => ({ id: f.id, cliente_id: C, user_id: COACH, nombre: f.nombre, estado: f.estado, orden: f.orden, visible_cliente: true, fecha_inicio: mas(lunes, -7 * f.ini), semanas: f.semanas, dias_semana: letras, objetivo: f.objetivo }));
  if (nuevo) fases[0].fecha_inicio = hoy;
  const faseDe = (sem) => (sem > 9 ? fases[0] : sem > 3 ? fases[1] : fases[2]);

  const rutinas = [], rutina_bloques = [], rutina_ejercicios = [];
  fases.forEach(f => dias.forEach((d, i) => {
    const r = turno(d), id = `${f.id}-${r.k}`;
    rutinas.push({ id, cliente_id: C, user_id: COACH, fase_id: f.id, nombre: r.nombre, descripcion: null, dia_orden: i + 1, dias_semana: [LETRAS[d]], archivada: false, visible_cliente: true, tipo_sesion: 'fuerza', duracion_estimada_min: r.min });
    rutina_bloques.push({ id: `${id}-b`, rutina_id: id, nombre: 'Prepárate', tipo: 'circuito', vueltas: 2, descanso_seg: 20, orden: 1 });
    const filas = [
      { ej: 'gato', bloque_id: `${id}-b`, series: 1, reps: '8', descanso_seg: 0 },
      { ej: 'torax', bloque_id: `${id}-b`, series: 1, reps: '6 por lado', descanso_seg: 0 },
      { ej: 'bike', bloque_id: `${id}-b`, series: 1, reps: '12', descanso_seg: 20 },
      ...r.ej.map((k, j) => ({ ej: k, series: j < 2 ? 4 : 3, reps: `${EJ[k][6][2] - 2}-${EJ[k][6][2] + 2}`, descanso_seg: j < 2 ? 120 : 75, rir: j < 2 ? 2 : 1,
        notas: k === 'hip' ? 'Mentón abajo y pausa de un segundo arriba.' : k === 'jalon' ? 'Lleva los codos al bolsillo.' : k === 'sent' ? 'Baja en 3 segundos.' : null })),
      { ej: r.core, series: 3, reps: '10 por lado', descanso_seg: 45 },
      // Estirar: dos de movilidad otra vez, al final.
      { ej: 'torax', fin: true, series: 1, reps: '6 por lado', descanso_seg: 0 },
      { ej: 'gato', fin: true, series: 1, reps: '8', descanso_seg: 0 },
    ];
    filas.forEach((x, j) => { const { ej, fin, ...o } = x; rutina_ejercicios.push({ id: `${id}-${ej}${fin ? '-fin' : ''}`, rutina_id: id, ejercicio_id: `mu-${ej}`, orden: j + 1, bloque_id: null, ...o }); });
  }));

  // El entreno de respaldo (Plan B) del ciclo de ahora: corto y en casa, para
  // el día que no alcanza a ir al gimnasio. Sin día: se elige en «Cambiar o añadir».
  {
    const f = fases[fases.length - 1], id = `${f.id}-R`;
    rutinas.push({ id, cliente_id: C, user_id: COACH, fase_id: f.id, nombre: 'Full Body en casa', descripcion: 'Con un par de mancuernas, para el día que no alcanzas a ir al gimnasio.', dia_orden: 9, dias_semana: [], archivada: false, visible_cliente: true, respaldo: true, tipo_sesion: 'fuerza', duracion_estimada_min: 30 });
    [['bulg', 3, '10 por lado', 60], ['remo', 3, '10 por lado', 60], ['banca', 3, '12', 60], ['bike', 3, '15', 45], ['bug', 2, '10 por lado', 30]]
      .forEach(([k, series, reps, descanso_seg], j) => rutina_ejercicios.push({ id: `${id}-${k}`, rutina_id: id, ejercicio_id: `mu-${k}`, orden: j + 1, bloque_id: null, series, reps, descanso_seg }));
  }

  const ejercicios = Object.entries(EJ).map(([k, [alias, nombre, tipo, video, mus, sec, , patron]]) => ({
    id: `mu-${k}`, user_id: COACH, nombre, alias, tipo, patron: patron || null, musculos_primarios: mus, musculos_secundarios: sec,
    video_fuente: 'youtube', video_ref: video, video_url: `https://www.youtube.com/watch?v=${video}`, archivado: false, en_galeria: true,
    articulaciones: { torax: ['columna_toracica', 'hombro'], gato: ['columna_toracica'] }[k] || [], cualidades: tipo === 'movilidad' ? ['movilidad'] : [],
  }));

  const sesiones = [], series_log = [];
  let nl = 0;
  for (let sem = nuevo ? -1 : SEMANAS; sem >= 0; sem--) {
    dias.forEach((d, i) => {
      const fecha = mas(lunes, -7 * sem + d);
      if (fecha >= hoy || FALTO.has(`${sem}-${i}`)) return;
      const f = faseDe(sem), r = turno(d), rid = `${f.id}-${r.k}`, id = `mu-s${sem}-${i}`;
      const min = r.min - 6 + ((sem * 3 + i * 5) % 13);
      sesiones.push({ id, cliente_id: C, user_id: COACH, rutina_id: rid, fase_id: f.id, fecha, estado: 'completada', origen: 'cliente', rpe: 6 + ((sem + i) % 3),
        iniciada_en: `${fecha}T22:10:00Z`, finalizada_en: new Date(Date.parse(`${fecha}T22:10:00Z`) + min * 60000).toISOString(), duracion_seg: min * 60, notas_cliente: null });
      r.ej.forEach((k, j) => {
        const [de, a, reps] = EJ[k][6];
        // Cada ejercicio tiene su propio ritmo: no todos suben la misma semana.
        const paso = CURVA[Math.max(0, SEMANAS - sem - (j % 2))];
        const kg = de > 20 ? Math.round((de + (a - de) * paso) / 2.5) * 2.5 : media(de + (a - de) * paso);
        const n = j < 2 ? 4 : 3;
        for (let s = 1; s <= n; s++) series_log.push({ id: `mu-l${String(nl++).padStart(5, '0')}`, user_id: COACH, sesion_id: id, ejercicio_id: `mu-${k}`, rutina_ejercicio_id: `${rid}-${k}`, serie_num: s,
          reps: reps + (paso === CURVA[Math.max(0, SEMANAS - sem - (j % 2) - 1)] ? 1 : 0) - (s === n ? 1 : 0), peso: kg, unidad: 'kg', completada: true });
      });
    });
  }

  const actividades = [15, 13, 12, 10, 9, 8, 6, 5, 3, 2, 1, 0].map((sem, i) => ({ id: `mu-a${i}`, cliente_id: C, user_id: COACH, fecha: mas(lunes, -7 * sem + 2), tipo: i % 3 ? 'caminata' : 'eliptica', duracion_min: [30, 25, 40][i % 3], creado_en: `${mas(lunes, -7 * sem)}T12:00:00Z` }));
  const mediciones_corporales = [[16, 69.8, 33.4, 81], [14, 69.1, 32.8, 80], [12, 68.3, 32.0, 78.5], [10, 67.9, 31.3, 77.5], [8, 67.0, 30.4, 76], [6, 66.4, 29.6, 75], [4, 66.1, 28.9, 74.5], [2, 65.2, 28.2, 73.5], [0, 64.8, 27.3, 72.5]]
    .map(([sem, peso, grasa, cintura], i) => ({ id: `mu-m${i}`, cliente_id: C, user_id: COACH, fecha: sem ? mas(lunes, -7 * sem) : mas(hoy, -1), peso, grasa_pct: grasa, cintura, musculo_kg: Math.round((peso * (1 - grasa / 100)) * 0.56 * 10) / 10 }));

  return {
    clientes: [{ id: C, user_id: COACH, nombre: NOMBRE, estado: 'activo', sexo: 'F', journey: { _etapa: nuevo ? 0 : 3 }, fecha_inicio: nuevo ? hoy : mas(lunes, -112), dias_entreno: letras, dias_entreno_cantidad: 4, lugar_entreno: 'Gimnasio', dia_pago: 1 }],
    fases, rutinas, rutina_bloques, rutina_ejercicios, ejercicios, sesiones, series_log, actividades: nuevo ? [] : actividades, mediciones_corporales: nuevo ? [] : mediciones_corporales,
    actividades_catalogo: [
      ['caminata', 'Caminata', 'cardio', '🚶', true], ['cinta', 'Caminadora', 'cardio', '🏃', true], ['eliptica', 'Elíptica', 'cardio', '🌀', false], ['running', 'Running en calle', 'cardio', '👟', true],
      ['bici', 'Bicicleta', 'cardio', '🚴', true], ['natacion', 'Natación', 'deporte', '🏊', true], ['tenis', 'Tenis', 'deporte', '🎾', false], ['yoga', 'Yoga', 'movilidad', '🧘', false], ['otro', 'Otra actividad', 'otro', '✨', false],
    ].map(([slug, nombre, categoria, icono, dist], i) => ({ slug, nombre, categoria, icono, remate: categoria === 'cardio', pide_distancia: dist, orden: i * 10, activo: true })),
    eventos: [
      // Lo que acompaña la fuerza: el cardio de hoy para después de entrenar,
      // la caminata del día libre y un deporte el fin de semana.
      { id: 'mu-ev0', cliente_id: C, fase_id: null, tipo: 'actividad', titulo: 'Cardio después de entrenar', detalle: '', duracion_min: 15, fecha: hoy, visible_cliente: true },
      { id: 'mu-ev1', cliente_id: C, fase_id: null, tipo: 'actividad', titulo: 'Caminata suave', detalle: 'A un ritmo en el que puedas conversar', duracion_min: 30, fecha: mas(hoy, 6), visible_cliente: true },
      { id: 'mu-ev3', cliente_id: C, fase_id: null, tipo: 'actividad', titulo: 'Tenis', detalle: 'Cuenta como tu cardio de la semana', duracion_min: 60, fecha: mas(hoy, 2), visible_cliente: true },
      { id: 'mu-ev2', cliente_id: C, fase_id: null, tipo: 'medidas', titulo: 'Medición corporal', fecha: mas(hoy, 6), visible_cliente: true },
    ],
    evento_registros: [], notas_entreno: [], ausencias: [], comentarios_coach: [], respuestas_coach: nuevo ? [] : [{ id: 'mu-rc1', cliente_id: C, nota_clave: 'semana:muestra', contexto: 'Nota de la semana', nota: null, texto: 'Tu cadera ya está más estable. Esta semana sube 2,5 kg en hip thrust.', created_at: `${mas(hoy, -1)}T12:00:00Z`, visto_en: null }], pedidos_cliente: [], videos_tecnica: [], fotos_progreso: [], encuesta_app: [], trainerize_resumen: [],
    capsulas_pedidas: nuevo ? [] : [{ id: 'mu-cp1', cliente_id: C, capsula_id: 'ent-04-subir-peso', capsula_titulo: 'Cuándo subir el peso', enviada_en: `${mas(hoy, -1)}T15:00:00Z`, recordada_en: null, respondio_en: null, retirado_en: null, por_su_cuenta: false, fuera_app: false,
      mensaje: 'Vas a llegar al tope de repeticiones en hip thrust. Aquí está cómo decidir cuánto subir.', motivo: null }],
    comunidad_bienvenida: [], comunidad_vistas: [{ id: 'mu-cv', cliente_id: C, vista_en: new Date().toISOString() }],
    comunidad_posts: [
      { id: 'mu-p1', user_id: COACH, texto: 'Esta semana: tus entrenos completos y 8 horas de sueño. Lo demás se acomoda.', fijado: false, publicado_en: `${mas(hoy, -1)}T12:00:00Z`, borrado_en: null },
      { id: 'mu-p2', user_id: COACH, texto: 'Bienvenidos a la comunidad del programa. Aquí comparto tips, retos y novedades.', fijado: true, publicado_en: `${mas(hoy, -40)}T12:00:00Z`, borrado_en: null },
    ],
    comunidad_reacciones: [{ id: 'mu-r1', post_id: 'mu-p1', cliente_id: C, tipo: 'fuego' }],
    comunidad_comentarios: [],
  };
}

// Lo que ya vio en el Centro de Recursos.
export const LECTURAS = [
  ...['programa', 'journey', 'faq', 'recorrido'].map(k => ['hub', k]),
  ...['ent-01-capacidades', 'ent-02-crece-musculo', 'ent-03-lenguaje-rutina', 'ent-12-fases-repeticion', 'ent-17-calentamiento', 'ent-18-descanso-series', 'nut-07-cada-macro', 'nut-08-grasa-y-musculo', 'nut-09-comer-sin-pesar', 'nut-22-comer-fuera', 'bie-10-dormir-mejor'].map(k => ['capsula', `cap:${k}`]),
  ...['no-es-una-decision-aislada-es-un-sistema', 'como-leer-esta-guia', 'capitulo-1-antes-de-cambiar-tu-alimentacion-entiende-tu-cuer'].map(k => ['guia', k]),
  ...['compra-cafe', 'hub-esencial-grasa', 'hub-walker-sueno'].map(k => ['podcast', `pod:${k}`]),
].map(([source, section_key]) => ({ client_name: NOMBRE, source, section_key }));

// ── Lo que comió ─────────────────────────────────────────────────────────
const A = (name, amount, kcal, p, c, g, fiber = 0, sugar = 0, omega3 = 0) => ({ name, amount, kcal, p, c, g, fiber, sugar, omega3, needs_quantity: false });
const MENU = {
  desayuno: [
    [A('Huevo', '2 unidades', 156, 12.6, 1.1, 10.6), A('Arepa', '1 mediana', 150, 3, 31, 1.2, 2.4), A('Café con leche', '1 taza', 70, 4, 6, 3, 0, 5)],
    [A('Yogur griego', '200 g', 146, 20, 8, 3.8, 0, 7), A('Avena', '40 g', 152, 5.3, 26, 2.8, 4), A('Fresas', '100 g', 32, 0.7, 7.7, 0.3, 2, 4.9)],
    [A('Huevo', '3 unidades', 234, 18.9, 1.6, 15.9), A('Pan integral', '1 tajada', 80, 4, 14, 1.1, 2.2, 1.4), A('Papaya', '1 taza', 62, 0.7, 15.7, 0.4, 2.5, 11)],
  ],
  snack: [
    [A('Proteína en polvo', '1 scoop', 120, 24, 3, 1.5), A('Banano', '1 mediano', 105, 1.3, 27, 0.4, 3.1, 14)],
    [A('Queso campesino', '40 g', 98, 7, 1.2, 7.2), A('Manzana', '1 mediana', 95, 0.5, 25, 0.3, 4.4, 19)],
  ],
  almuerzo: [
    [A('Pechuga de pollo', '150 g', 248, 46, 0, 5.4), A('Arroz blanco', '1 taza', 205, 4.3, 45, 0.4, 0.6), A('Aguacate', '¼ unidad', 80, 1, 4.3, 7.4, 3.4), A('Ensalada verde', '1 plato', 45, 2, 7, 1.4, 2.8, 3)],
    [A('Carne magra de res', '140 g', 294, 38, 0, 15), A('Papa criolla', '200 g', 150, 4, 34, 0.2, 3.6), A('Ensalada de tomate', '1 plato', 60, 1.6, 8, 2.8, 2.2, 5)],
    [A('Salmón', '140 g', 291, 31, 0, 18, 0, 0, 3), A('Quinoa', '¾ taza', 167, 6, 29, 2.7, 3.9), A('Brócoli', '1 taza', 55, 3.7, 11, 0.6, 5.1, 2.2)],
    [A('Lentejas', '1 taza', 230, 18, 40, 0.8, 15.6, 3.6), A('Arroz blanco', '½ taza', 103, 2.1, 22, 0.2, 0.3), A('Huevo', '1 unidad', 78, 6.3, 0.6, 5.3)],
  ],
  cena: [
    [A('Atún en agua', '1 lata', 130, 28, 0, 1), A('Tortilla de maíz', '3 unidades', 156, 4, 32, 2, 4), A('Aguacate', '¼ unidad', 80, 1, 4.3, 7.4, 3.4)],
    [A('Pechuga de pollo', '130 g', 215, 40, 0, 4.7), A('Verduras salteadas', '1 plato', 110, 4, 14, 4.5, 5, 6)],
    [A('Tilapia', '170 g', 218, 44, 0, 4.6), A('Yuca', '120 g', 192, 1.6, 45, 0.3, 2.2), A('Ensalada verde', '1 plato', 45, 2, 7, 1.4, 2.8, 3)],
  ],
};
// nombre, cómo se dice la cantidad, kcal · P · C · G de una porción, tope de porciones, azúcar
const porcion = (g) => (n) => `${Math.round(g * n)} g`;
const ONCES = [
  ['Yogur griego', porcion(150), 110, 15, 6, 2.9, 2, 5], ['Almendras', porcion(20), 116, 4.2, 4.3, 10, 1.5, 0.9], ['Batido de proteína con leche', (n) => `${n} vaso${n > 1 ? 's' : ''}`, 210, 28, 14, 4.5, 1, 11],
  ['Pan integral con mantequilla de maní', (n) => `${n} tajada${n > 1 ? 's' : ''}`, 165, 7, 17, 8, 2, 3], ['Arroz blanco', (n) => `${n / 2} taza`, 103, 2.1, 22, 0.2, 2, 0], ['Queso cottage', porcion(120), 98, 13, 4, 2.7, 2, 3],
  ['Chocolate oscuro', porcion(20), 120, 1.6, 9, 8.6, 1, 5],
];
const META = { kcal: 1750, p: 125, c: 180, g: 55 };
const HORAS = { desayuno: '07:20', snack: '10:15', almuerzo: '13:05', cena: '19:30' };
const r1 = (x) => Math.round(x * 10) / 10;
const comida = (id, meal, items, time) => {
  const t = (k) => items.reduce((a, x) => a + (x[k] || 0), 0);
  return { id, meal, items, kcal: Math.round(t('kcal')), p: r1(t('p')), c: r1(t('c')), g: r1(t('g')), time, rawInput: items.map(x => x.name.toLowerCase()).join(', '), hasMissingQuantity: false };
};

// Lo que el teléfono de Sofía tiene guardado.
export function almacenMuestra(ahora = new Date(), nuevo = false) {
  const hoy = iso(ahora), base = Date.parse(`${hoy}T12:00:00`);
  if (nuevo) return { 'mt:name': JSON.stringify(NOMBRE), 'mt:goals': JSON.stringify(META), 'mt:sexo': 'F', 'mt:lastDay': JSON.stringify(hoy) };
  const history = {}, historyDetail = {}, frecuentes = {}, bienestar = {}, perfectos = [];
  const contar = (es) => es.forEach(e => e.items.forEach(x => { const f = frecuentes[x.name] || (frecuentes[x.name] = { count: 0, lastSeen: base, kcal: x.kcal, p: x.p, c: x.c, g: x.g, amount: x.amount }); f.count++; }));
  for (let i = 112; i >= 1; i--) {
    // Al principio se le olvidaba más: el registro mejora con las semanas.
    if (i > 75 ? i % 3 === 0 : i > 35 ? i % 6 === 0 : i % 13 === 0) continue;
    const f = mas(hoy, -i), comidas = ['desayuno', 'snack', 'almuerzo', 'cena'];
    const es = comidas.map((m, j) => comida(base - i * 864e5 + j, m, MENU[m][(i * (j + 1) + j) % MENU[m].length], HORAS[m]));
    // Lo que falta para que el día quede cerca de su meta, con altibajos.
    const antes = es.reduce((a, e) => a + e.kcal, 0), quiere = Math.round(META.kcal - 40 + Math.sin(i * 1.7) * 130 + (i % 7 === 2 ? 190 : 0));
    // Se completa con una o dos onces normales, de porción normal.
    let falta = quiere - antes;
    for (let k = 0; falta > 80 && k < 3; k++) {
      const [n, uni, kcal, p, c, g, tope, sugar] = ONCES[(i * 3 + k * 2) % ONCES.length];
      const cant = Math.max(0.5, Math.min(tope, Math.round((falta / kcal) * 2) / 2));
      const x = A(n, uni(cant), Math.round(kcal * cant), r1(p * cant), r1(c * cant), r1(g * cant), 0, r1(sugar * cant));
      es.splice(3, 0, comida(base - i * 864e5 + 8 + k, 'snack', [x], k ? '17:40' : '16:00'));
      falta -= x.kcal;
    }
    historyDetail[f] = es; contar(es);
    const t = (k) => es.reduce((a, e) => a + e[k], 0);
    history[f] = { kcal: Math.round(t('kcal')), p: r1(t('p')), c: r1(t('c')), g: r1(t('g')), water: 1500 + ((i * 7) % 5) * 250 };
    if (Math.abs(history[f].kcal - META.kcal) < 90 && history[f].p >= META.p - 8) perfectos.push(f);
    if (i % 3 !== 0) bienestar[f] = { energy: 3 + (i % 3 === 1 ? 1 : 0), hunger: 2 + (i % 2), mood: 3 + (i % 2), ts: base - i * 864e5 };
  }
  // Hoy: tres comidas anotadas y la cena por delante.
  const dia = [
    comida(base + 1, 'desayuno', MENU.desayuno[0], '07:20'),
    comida(base + 2, 'snack', MENU.snack[0], '10:15'),
    comida(base + 3, 'almuerzo', MENU.almuerzo[0], '13:05'),
  ];
  contar(dia);
  const fav = (id, name, meal, items) => { const c = comida(id, meal, items, null); return { id, name, autoName: name, meal, items, kcal: c.kcal, p: c.p, c: c.c, g: c.g }; };
  const ts = Date.now();
  const opcion = (items) => { const t = (k) => Math.round(items.reduce((a, x) => a + x[k], 0)); return { items: items.map(({ name, amount, kcal, p, c, g }) => ({ name, amount, kcal, p, c, g })), subtotal: { kcal: t('kcal'), p: t('p'), c: t('c'), g: t('g') } }; };
  const J = JSON.stringify;
  return {
    'mt:name': J(NOMBRE), 'mt:goals': J(META), 'mt:sexo': 'F', 'mt:lastDay': J(hoy),
    'mt:history': J(history), 'mt:historyDetail': J(historyDetail), [`mt:day:${hoy}`]: J(dia), [`mt:water:${hoy}`]: '1250',
    'mt:frequentItems': J(frecuentes), 'mt:wellbeing': J(bienestar), 'mt:perfectDays': J(perfectos),
    'mt:favorites': J([fav(1, 'Pollo, arroz y aguacate', 'almuerzo', MENU.almuerzo[0]), fav(2, 'Yogur con avena y fresas', 'desayuno', MENU.desayuno[1]), fav(3, 'Tacos de atún', 'cena', MENU.cena[0])]),
    'mt:messages': J([
      { role: 'user', content: 'Desayuné 2 huevos, una arepa y café con leche', ts: ts - 9e6 },
      { role: 'assistant', content: 'logged', isLogged: true, entryId: base + 1, quantityWarning: null, ts: ts - 8.99e6 },
      { role: 'user', content: 'De media mañana, proteína y un banano', ts: ts - 6e6 },
      { role: 'assistant', content: 'logged', isLogged: true, entryId: base + 2, quantityWarning: null, ts: ts - 5.99e6 },
      { role: 'user', content: 'Almorcé pollo, una taza de arroz, aguacate y ensalada', ts: ts - 3e6 },
      { role: 'assistant', content: 'logged', isLogged: true, entryId: base + 3, quantityWarning: null, ts: ts - 2.99e6 },
      { role: 'user', content: '¿Qué ceno con lo que me queda?', ts: ts - 6e5 },
      { role: 'assistant', isMealSuggestion: true, ts: ts - 5.9e5, data: { mealType: 'cena', options: [opcion(MENU.cena[2]), opcion(MENU.cena[1])] } },
    ]),
  };
}
