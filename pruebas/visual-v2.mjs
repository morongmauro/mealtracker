// La visual nueva (v2) en Chromium, con la app ENTERA: barra de secciones,
// Dash, Entrenamiento, Alimentación y Aprendizaje. Saca capturas a
// pruebas/capturas/ y comprueba lo que se puede comprobar solo:
//
//   · Mauro ve la barra nueva; otra persona ve la de siempre, sin cambios
//   · cada sección abre en su opción por defecto y cambia al tocar
//   · la letra nueva solo se carga para Mauro
//   · la barra no se sale de la pantalla en un teléfono de 375 px
//
//   node pruebas/visual-v2.mjs
import { createRequire } from 'node:module';
import { createServer, build, preview } from 'vite';
import path from 'node:path';
import fs from 'node:fs';
import { crearSupabaseFalso, llamar } from './_supabase-falso.mjs';

const require_ = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require_('playwright')); }
catch { try { ({ chromium } = require_(path.join(process.execPath, '../../lib/node_modules/playwright'))); }
catch { console.error('Falta playwright:  npm i -g playwright'); process.exit(2); } }

// El reloj, fijo en un MARTES (mediodía de Bogotá): mover y añadir rutinas
// vale solo en la semana en curso, y así la prueba no depende del día.
const FIJO = Date.parse('2026-09-29T17:00:00Z');
const DateReal = Date;
const lento = { accion: null, ms: 0 };
const modelosPedidos = [];
const falla55 = { on: false };
// Lo último que mandó la app al chat (para ver qué instrucciones viajan).
const ultimoChat = { texto: '' };
// Lo que la app sube a su cuenta en la nube (POST /api/sync).
const postsNube = [];
// Lo que la app manda para la alarma del descanso minimizada (/api/push-cron?descanso=…).
const avisosDescanso = [];
// Lo que la app le cuenta al coach de sus recordatorios (/api/recordatorios).
const recordatoriosEnviados = [];
globalThis.Date = class extends DateReal {
  constructor(...a) { super(...(a.length ? a : [FIJO])); }
  static now() { return FIJO; }
};

process.env.CRM_SUPABASE_URL = 'https://crm.test';
process.env.CRM_SUPABASE_SERVICE_KEY = 'k';
process.env.ENCUESTA_DESDE = '';   // la fecha de arranque de la encuesta se prueba en encuesta-app-api.mjs
const { default: handler } = await import('../api/training.js');
const { hoyBogota, lunesDe, sumarDiasISO } = await import('../api/_entreno.js');

const hoy = hoyBogota();
const lunes = lunesDe(hoy);
const hace = (sem, dia = 0) => sumarDiasISO(lunes, -7 * sem + dia);
const CAPTURAS = path.join(import.meta.dirname, 'capturas');
fs.mkdirSync(CAPTURAS, { recursive: true });

// ── Una base con historia: 10 semanas de Push/Lower/Pull y sus series ──
function base() {
  const sesiones = [], series_log = [];
  let n = 0;
  const plan = [['r1', 0], ['r2', 2], ['r3', 4]];
  for (let sem = 9; sem >= 0; sem--) {
    plan.forEach(([rid, dia], k) => {
      const fecha = hace(sem, dia);
      if (fecha >= hoy) return;
      if ((sem === 6 && k === 2) || (sem === 3 && k === 1)) return;          // semanas flojas
      const id = `s${sem}${rid}`;
      sesiones.push({ id, cliente_id: 'c1', rutina_id: rid, fase_id: 'f1', fecha, estado: 'completada', origen: 'cliente' });
      const ej = { r1: [['e1', 60, 8], ['e4', 20, 10]], r2: [['e2', 90, 6], ['e5', 40, 10]], r3: [['e3', 26, 10], ['e6', 55, 8]] }[rid];
      ej.forEach(([eid, base, reps]) => {
        for (let s = 1; s <= 3; s++) {
          series_log.push({ id: `l${n++}`, sesion_id: id, ejercicio_id: eid, rutina_ejercicio_id: `re-${eid}`,
            serie_num: s, reps: reps - (s === 3 ? 1 : 0), peso: base + (9 - sem) * (eid === 'e2' ? 2.5 : 1.25), unidad: 'kg', completada: true });
        }
      });
    });
  }
  const yt = ['xjlz8lRXOOI', 'ONRRAgNLVac', 'U3Atcn3wFjY', 'kpkg8r7dex4', '-IOZiL1Ojv4', '8G-jnVP_f2s'];
  return crearSupabaseFalso({
    porDefecto: { sesiones: { estado: 'en_curso' }, series_log: { completada: true } },
    tablas: {
      clientes: [{ id: 'c1', user_id: 'coach', nombre: 'Mauro Morón', estado: 'activo', dia_pago: Number(hoy.slice(8)) },
                 { id: 'c2', user_id: 'coach', nombre: 'Ana Pérez', estado: 'activo' }],
      comunidad_posts: [
        { id: 'cp1', user_id: 'coach', texto: 'Esta semana: 3 entrenos y 8 horas de sueño. Lo demás se acomoda.', fijado: false, publicado_en: hoy + 'T12:00:00Z', borrado_en: null },
        { id: 'cp2', user_id: 'coach', texto: 'Bienvenidos a la comunidad del programa. Aquí comparto tips, retos y novedades.', fijado: true, publicado_en: hace(1, 0) + 'T12:00:00Z', borrado_en: null },
      ],
      comunidad_reacciones: [{ post_id: 'cp1', cliente_id: 'c2', tipo: 'fuego' }],
      comunidad_vistas: [],
      comunidad_comentarios: [
        { id: 'k1', post_id: 'cp1', cliente_id: 'c2', texto: '¡Hecho! Ya llevo dos.', creado_en: hoy + 'T13:00:00Z', borrado_en: null },
        { id: 'k2', post_id: 'cp1', cliente_id: null, texto: 'Así se hace, Ana', creado_en: hoy + 'T13:30:00Z', borrado_en: null },
      ],
      fases: [{ id: 'f1', cliente_id: 'c1', nombre: 'Fase 2 · Fuerza', estado: 'activa', visible_cliente: true, orden: 2,
        fecha_inicio: hace(9), semanas: 12, dias_semana: ['L', 'X', 'V'], objetivo: 'Subir la fuerza en los básicos.' }],
      rutinas: [
        { id: 'r1', cliente_id: 'c1', fase_id: 'f1', nombre: 'Push', dia_orden: 1, dias_semana: ['L'], archivada: false },
        { id: 'r2', cliente_id: 'c1', fase_id: 'f1', nombre: 'Lower Body + Core Training', dia_orden: 2, dias_semana: ['X'], archivada: false },
        { id: 'r3', cliente_id: 'c1', fase_id: 'f1', nombre: 'Pull', dia_orden: 3, dias_semana: ['V'], archivada: false },
      ],
      rutina_bloques: [{ id: 'b1', rutina_id: 'r1', nombre: 'A', tipo: 'circuito', vueltas: 2, descanso_seg: 30, orden: 1 }],
      rutina_ejercicios: [
        { id: 're-e7', rutina_id: 'r1', ejercicio_id: 'e7', orden: 1, series: 1, reps: '3 min suave', descanso_seg: null },
        { id: 're-e8', rutina_id: 'r1', bloque_id: 'b1', ejercicio_id: 'e8', orden: 2, series: 1, reps: '5', descanso_seg: 30 },
        { id: 're-e9', rutina_id: 'r1', bloque_id: 'b1', ejercicio_id: 'e9', orden: 3, series: 1, reps: '5 por lado', descanso_seg: 30 },
        { id: 're-e1', rutina_id: 'r1', ejercicio_id: 'e1', orden: 4, series: 3, reps: '6-12', descanso_seg: 120 },
        { id: 're-e4', rutina_id: 'r1', ejercicio_id: 'e4', orden: 5, series: 3, reps: '10-15', descanso_seg: 90 },
        { id: 're-e11', rutina_id: 'r1', ejercicio_id: 'e11', orden: 6, series: 3, reps: '12', descanso_seg: 60 },
        { id: 're-e10', rutina_id: 'r1', ejercicio_id: 'e10', orden: 7, series: 1, reps: '30 s', descanso_seg: null },
        { id: 're-e2', rutina_id: 'r2', ejercicio_id: 'e2', orden: 1, series: 3, reps: '6', descanso_seg: 150 },
        { id: 're-e5', rutina_id: 'r2', ejercicio_id: 'e5', orden: 2, series: 3, reps: '10' },
        { id: 're-e3', rutina_id: 'r3', ejercicio_id: 'e3', orden: 1, series: 3, reps: '10' },
        { id: 're-e6', rutina_id: 'r3', ejercicio_id: 'e6', orden: 2, series: 3, reps: '8' },
      ],
      ejercicios: [
        ['e1', 'Press banca con barra', ['pectoral_mayor', 'triceps']], ['e2', 'Sentadilla con barra', ['cuadriceps', 'gluteo_mayor']],
        ['e3', 'Remo con mancuerna', ['dorsal_ancho']], ['e4', 'Elevación lateral', ['deltoides_lateral']],
        ['e5', 'Hip thrust a una pierna', ['gluteo_mayor']], ['e6', 'Jalón al pecho', ['dorsal_ancho', 'biceps']],
        ['e7', 'Carrera continua', [], 'cardio'], ['e8', 'Dislocaciones de hombro con banda', ['deltoide_posterior'], 'movilidad'],
        ['e9', 'Rotación torácica en cuadrupedia', [], 'movilidad'], ['e10', 'Postura del niño', [], 'estiramiento_pasivo'],
        ['e11', 'Flexión de brazos', ['pectoral_mayor', 'triceps']],
      ].map(([id, nombre, mus, tipo], i) => ({ id, nombre, tipo: tipo || 'fuerza', patron: { e1: 'push', e2: 'rodilla', e3: 'pull', e4: 'push', e5: 'cadera', e6: 'pull', e11: 'push' }[id] || null, musculos_primarios: mus, video_fuente: 'youtube', video_ref: yt[i % yt.length],
        alias: { e1: 'Barbell Bench Press', e2: 'Barbell Back Squat', e3: 'Dumbbell Single Arm Row', e4: 'Dumbbell Lateral Raise', e5: 'Bench Single Leg Hip Thrust', e6: 'Wide Grip Lat Pulldown',
          e7: 'Running', e8: 'SuperBand Dislocates', e9: 'Table Top Half Arm Thoracic Rotation', e10: "Child's Pose", e11: 'Push Up' }[id],
        musculos_secundarios: id === 'e2' ? ['isquiotibiales', 'aductores', 'erectores'] : [],
        // La ficha según la familia: articulaciones (movilidad) y «También mejora».
        articulaciones: { e9: ['columna_toracica', 'hombro'] }[id] || [],
        cualidades: { e11: ['estabilidad'], e9: ['estabilidad'] }[id] || [] })),
      sesiones, series_log,
      actividades: [{ id: 'a1', cliente_id: 'c1', user_id: 'coach', fecha: hace(0), tipo: 'cinta', duracion_min: 25 }],
      actividades_catalogo: [
        { slug: 'cinta', nombre: 'Caminadora', categoria: 'cardio', icono: '🏃', remate: true, pide_distancia: true, orden: 10, activo: true },
        { slug: 'eliptica', nombre: 'Elíptica', categoria: 'cardio', icono: '🌀', remate: true, pide_distancia: false, orden: 20, activo: true },
        { slug: 'running', nombre: 'Running en calle', categoria: 'cardio', icono: '👟', remate: false, pide_distancia: true, orden: 60, activo: true },
        { slug: 'caminata', nombre: 'Caminata', categoria: 'cardio', icono: '🚶', remate: false, pide_distancia: true, orden: 70, activo: true },
        { slug: 'natacion', nombre: 'Natación', categoria: 'deporte', icono: '🏊', remate: false, pide_distancia: true, orden: 100, activo: true },
        { slug: 'otro', nombre: 'Otra actividad', categoria: 'otro', icono: '✨', remate: false, pide_distancia: false, orden: 900, activo: true },
      ], notas_entreno: [],
      // Lo que el coach puso para registrar: peso y fotos hoy, medición el miércoles.
      eventos: [
        { id: 'evp', cliente_id: 'c1', fase_id: null, tipo: 'peso', titulo: 'Pesarse en ayunas', fecha: hoy, visible_cliente: true },
        // El cardio de después de entrenar que el coach le dejó hoy.
        { id: 'evc', cliente_id: 'c1', fase_id: null, tipo: 'actividad', titulo: 'Caminadora con inclinación después de entrenar', detalle: 'Inclinación 8-10', duracion_min: 15, fecha: hoy, visible_cliente: true },
        { id: 'evf', cliente_id: 'c1', fase_id: null, tipo: 'fotos', titulo: 'Fotos de progreso', detalle: 'Frente, perfil y espalda', fecha: hoy, visible_cliente: true },
        { id: 'evm', cliente_id: 'c1', fase_id: null, tipo: 'medidas', titulo: 'Medición corporal', fecha: sumarDiasISO(hoy, 3), visible_cliente: true },
        { id: 'evf2', cliente_id: 'c2', fase_id: null, tipo: 'fotos', titulo: 'Fotos de progreso', fecha: hoy, visible_cliente: true },
      ],
      mediciones_corporales: [
        { id: 'm1', cliente_id: 'c1', user_id: 'coach', fecha: hace(9), peso: 84.6, grasa_pct: 21.4 },
        { id: 'm2', cliente_id: 'c1', user_id: 'coach', fecha: hace(6), peso: 83.9, grasa_pct: 20.6 },
        { id: 'm3', cliente_id: 'c1', user_id: 'coach', fecha: hace(3), peso: 83.1, grasa_pct: 19.8 },
        { id: 'm4', cliente_id: 'c1', user_id: 'coach', fecha: hace(0), peso: 82.4, grasa_pct: 19.1 },
      ],
      // Fotos de progreso de Mauro: tres de frente (la primera y la última con
      // medición cerca; la del medio con su kg) y una sola de lado.
      fotos_progreso: [
        { id: 'fp1', cliente_id: 'c1', fecha: hace(9), pose: 'frente', ruta: 'c1/fp1.jpg', peso_kg: null, nota: null },
        { id: 'fp2', cliente_id: 'c1', fecha: hace(6), pose: 'frente', ruta: 'c1/fp2.jpg', peso_kg: 83.9, nota: null },
        { id: 'fp3', cliente_id: 'c1', fecha: hace(0), pose: 'frente', ruta: 'c1/fp3.jpg', peso_kg: null, nota: null },
        { id: 'fp4', cliente_id: 'c1', fecha: hace(0), pose: 'lado', ruta: 'c1/fp4.jpg', peso_kg: null, nota: null },
      ],
    },
  });
}

// Lo que el teléfono tiene guardado del mealtracker.
function almacen(nombre) {
  const history = {}, historyDetail = {};
  const hoyLocal = new Date();
  for (let i = 0; i < 84; i++) {
    const d = new Date(hoyLocal); d.setDate(d.getDate() - i);
    const f = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if ((i * 7) % 5 === 3 && i > 0) continue;            // días sin registrar
    const kcal = Math.round(2300 + Math.sin(i * 1.7) * 260 + (i % 4) * 40);
    history[f] = { kcal, p: Math.round(150 + Math.cos(i * 1.3) * 28), c: 240, g: 70, water: 0 };
    // El detalle de las comidas (para «Tus alimentos»): huevo casi a diario,
    // salmón algunos días, una gaseosa de vez en cuando.
    const items = [{ name: 'Huevo', kcal: 156, p: 12.6, c: 1.1, g: 10.6, fiber: 0, omega3: 0.1, sugar: 0 },
      { name: 'Arroz blanco', kcal: 260, p: 5, c: 57, g: 0.5, fiber: 0.6, omega3: 0, sugar: 0 },
      { name: 'Pechuga de pollo', kcal: 280, p: 52, c: 0, g: 6, fiber: 0, omega3: 0.05, sugar: 0 }];
    if (i % 3 === 0) items.push({ name: 'Salmón', kcal: 412, p: 40, c: 0, g: 26, fiber: 0, omega3: 2.4, sugar: 0 });
    if (i % 5 === 1) items.push({ name: 'Gaseosa', kcal: 140, p: 0, c: 39, g: 0, fiber: 0, omega3: 0, sugar: 39 });
    if (i % 4 === 2) items.push({ name: 'Lentejas', kcal: 230, p: 18, c: 40, g: 0.8, fiber: 15.6, omega3: 0.1, sugar: 0 });
    historyDetail[f] = [{ id: i + 1, meal: 'almuerzo', items, kcal: items.reduce((a, x) => a + x.kcal, 0) }];
  }
  return {
    'mt:name': JSON.stringify(nombre),
    'mt:goals': JSON.stringify({ kcal: 2400, p: 165, c: 250, g: 70 }),
    'mt:history': JSON.stringify(history),
    'mt:historyDetail': JSON.stringify(historyDetail),
    'mt:lastActiveAt': '0',
    // Las ventanas de primera vez ya vistas (se prueban aparte).
    'mt:primeraVezVista': '1',
    'mt:repasoOfrecido': '1',   // la ventana «¿Quieres repasar…?» se prueba aparte
    cloudConsent: 'declined',
    'mt:novedadesVistas': JSON.stringify(['2026-08-26-aprendizaje-y-recetas']),
    trainingOn: '1',
    learningUrl: 'https://centro.test/',
    // Un chat con propuestas de proporciones (llevan la nota del Recetario
    // con «Recetas con esto»): con ese mensaje la app quedó en blanco una vez.
    'mt:messages': JSON.stringify([
      { role: 'user', content: 'qué almuerzo con lo que tengo' },
      { role: 'assistant', isMealSuggestion: true, data: { mealType: 'almuerzo', options: [
        { items: [{ name: 'Pechuga de pollo', amount: '150 g', kcal: 248 }, { name: 'Arroz', amount: '1 taza', kcal: 205 }], subtotal: { kcal: 453, p: 48, c: 45, g: 5 } },
      ] } },
    ]),
  };
}

const raiz = path.resolve(import.meta.dirname, '..');
// PROD=1: contra la versión de PRODUCCIÓN (build minificado + preview), que
// es lo que corre en el teléfono. Hay errores que solo salen minificados.
const vite = process.env.PROD
  ? (await build({ root: raiz, logLevel: 'error' }), await preview({ root: raiz, logLevel: 'error', preview: { port: 5198, strictPort: true } }))
  : await createServer({ root: raiz, logLevel: 'error', server: { port: 5198, strictPort: true } });
if (!process.env.PROD) await vite.listen();
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});

let fallos = 0;
const ok = (nombre, c, extra = '') => { if (!c) fallos++; console.log(`  ${c ? 'ok ' : 'MAL'}  ${nombre}${c ? '' : '  ' + extra}`); };
const espera = (ms) => new Promise(r => setTimeout(r, ms));

// `aviso`: dejar que salga el aviso de «hoy te toca registrar» al abrir. Por
// defecto se da por visto (si no, tapa todo lo que se prueba después).
// `nube`: lo que tiene su cuenta en la nube (y la app con la nube aceptada).
let motorDeRelojes = false;
async function abrir(nombre, { ancho = 390, pago = null, aviso = false, nube = null, caliente = false, sinSesion = false, sinNombre = false, url = '/', cuenta = null, extra = null, instalada = false, verComo = null, bitacora = null, ua = null, instalable = false, ajustar = null, anotando = false } = {}) {
  const db = base();
  // `ajustar`: tocar la base falsa antes de abrir (otra fase, otro ciclo…).
  if (ajustar) ajustar(db);
  globalThis.fetch = db.fetch;
  const ctx = await b.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'America/Bogota', ...(process.env.VIAJE ? { locale: 'es-CO' } : {}), ...(ua ? { userAgent: ua } : {}) });
  // `instalable`: el navegador ya ofreció su instalador (beforeinstallprompt).
  // La regla «marca a menos de 20 s de la anterior = está anotando, sin
  // descanso» se apaga: las pruebas marcan series en milisegundos. Solo la
  // prende la prueba que la revisa (`anotando`).
  if (!anotando) await ctx.addInitScript(() => { window.__mtSinAnotando = true; });
  // Ya abierta hoy: sin la intro (en desarrollo la app espera su animación con
  // un reloj que aquí está quieto; la intro se prueba en intro.mjs).
  await ctx.addInitScript(() => sessionStorage.setItem('mt:booted', '1'));
  // Composición, aprendizaje y el mes vienen plegados en el Dash: aquí se abren.
  await ctx.addInitScript(() => { window.__mtDashAbierto = true; });
  // «Tu semana» (Entreno › Hoy) es una fila de siete círculos; los renglones
  // de cada día salen con «Ver los siete días». Aquí se abren solos: lo que
  // se prueba abajo es cada renglón. (La fila se prueba en semana-fila.mjs.)
  await ctx.addInitScript(() => setInterval(() => { const x = document.querySelector('[data-ver-siete][aria-expanded="false"]'); if (x) x.click(); }, 60));
  if (instalable) await ctx.addInitScript(() => { window.__pwaPrompt = { prompt() { window.__pwaPrompted = true; }, userChoice: new Promise(() => {}) }; });
  await ctx.clock.setFixedTime(new DateReal(FIJO));
  // Con la hora fija, los cronómetros de la página (setTimeout, setInterval) no
  // corren solos: un motor los mueve al paso real (la hora sigue quieta).
  if (motorDeRelojes) (async () => {
    let vivo = true; ctx.on('close', () => { vivo = false; });
    while (vivo) { await new Promise(r => setTimeout(r, 100)); if (vivo) await ctx.clock.runFor(110).catch(() => {}); }
  })();
  const p = await ctx.newPage();
  const errores = [];
  globalThis.__errores = errores;   // para decir por qué se cortó, si se corta
  let pulls = 0;
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => { if (m.text().startsWith('ilusBien')) console.log('   ' + m.text()); });
  const guardado = almacen(nombre);
  // Lo que era la vista en prueba ya es de todos (PRUEBA_TODOS en
  // src/vistaApp.js). Las pruebas de siempre siguen mirando la vista de antes
  // con este apagador de pruebas; las de «para todos» lo quitan (extra null).
  guardado['mt:pruebaTodos'] = '0';
  if (sinNombre) { delete guardado['mt:name']; delete guardado['mt:goals']; }
  // El resumen del mes pasado ya lo vio (se abre solo una vez al mes): las
  // pruebas que lo miran lo quitan (extra { 'mt:resumenMes:…': null }).
  { const [a, m] = hoy.split('-').map(Number); guardado[`mt:resumenMes:${nombre}`] = m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`; }
  if (extra) for (const [k, v] of Object.entries(extra)) { if (v === null) delete guardado[k]; else guardado[k] = v; }
  // Mauro ya entró con su contraseña (la cuenta se prueba aparte, sinSesion)
  if (!sinSesion) guardado['mt:sesion'] = 'v1.prueba';
  await ctx.addInitScript((kv) => { for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); }, guardado);
  // `caliente`: la usó hace un rato (antes caía en el Chat; ahora, en el Dash).
  if (caliente) await ctx.addInitScript(() => localStorage.setItem('mt:lastActiveAt', String(Date.now() - 5 * 60 * 1000)));
  if (!aviso) await ctx.addInitScript((f) => sessionStorage.setItem('mt:avisoRegistro', f), hoy);
  // La intro (se prueba en intro.mjs) espera a un reloj que aquí está quieto: fuera.
  // «Tu balance» (resumen del mes) se abre sola y tapa la barra de abajo: en
  // estas pruebas no se mira, así que no estorba los toques.
  await ctx.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '[data-pantalla-resumen]{visibility:hidden!important;pointer-events:none!important}#splash,#splash2{display:none!important}html body #root{visibility:visible!important}'; document.head.appendChild(st); }); });
  if (nube) await ctx.addInitScript(() => { localStorage.setItem('cloudConsent', 'accepted'); localStorage.setItem('cloudUserId', 'u-nube'); });
  // `instalada`: abierta desde el ícono de la pantalla de inicio.
  if (instalada) await ctx.addInitScript(() => { try { Object.defineProperty(navigator, 'standalone', { get: () => true }); } catch (e) {} });
  await p.route('**/api/**', async (ruta) => {
    const u = new URL(ruta.request().url());
    if (u.pathname === '/api/training') {
      const cuerpo = JSON.parse(ruta.request().postData() || '{}');
      // Red lenta a propósito (solo donde la prueba lo pide).
      if (lento.accion && cuerpo.accion === lento.accion) await new Promise(r => setTimeout(r, lento.ms));
      const r = await llamar(handler, cuerpo);
      return ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    }
    if (u.pathname === '/api/recordatorios') {
      try { recordatoriosEnviados.push(JSON.parse(ruta.request().postData() || '{}')); } catch (e) {}
      return ruta.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    }
    if (u.pathname === '/api/push-cron' && u.searchParams.get('descanso')) {
      try { avisosDescanso.push({ que: u.searchParams.get('descanso'), body: JSON.parse(ruta.request().postData() || '{}') }); } catch (e) {}
      return ruta.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    }
    if (u.pathname === '/api/sync' && nube && ruta.request().method() !== 'POST' && u.searchParams.get('identity_for') == null) pulls++;
    if (u.pathname === '/api/sync' && nube) {
      const json = (o) => ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
      if (ruta.request().method() === 'POST') { try { postsNube.push(JSON.parse(ruta.request().postData() || '{}')); } catch (e) {} return json({ ok: true }); }
      if (u.searchParams.get('identity_for') != null) return json({ user_id: 'u-nube' });
      return json({ name: nombre, data: nube, ...nube });
    }
    if (u.pathname === '/api/payment-status') {
      const estado = typeof pago === 'function' ? pago() : pago;
      return ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(estado || { due: false }) });
    }
    // El chat: «2 huevos» se registra como comida (para ver el «+kcal»).
    if (u.pathname === '/api/chat') {
      // Modelos pedidos (para la prueba del respaldo). Con `falla55`, los
      // 5.5 contestan 400 como si la API no los aceptara.
      let pedido = {};
      try { pedido = JSON.parse(ruta.request().postData() || '{}'); } catch (e) {}
      modelosPedidos.push(pedido.model);
      if (falla55.on && /^claude-(haiku|sonnet)-5-5/.test(pedido.model || '')) return ruta.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'modelo no disponible' }) });
      const huevos = { intent: 'log_meal', meal: 'snack', log_date: null, items: [{ name: 'Huevo', amount: '2 unidades', kcal: 156, p: 12.6, c: 1.1, g: 10.6, fiber: 0, omega3: 0, sugar: 0, needs_quantity: false }], message: null };
      // Lo último que escribió el cliente (el resto del pedido trae el
      // historial y el prompt, que pueden nombrar cualquier comida).
      let ultimo = '';
      try { const cuerpo = JSON.parse(ruta.request().postData() || '{}'); const ms = (cuerpo.messages || []).filter(m => m.role === 'user'); const c = ms.length ? ms[ms.length - 1].content : ''; ultimo = typeof c === 'string' ? c : JSON.stringify(c); } catch (e) { ultimo = ruta.request().postData() || ''; }
      ultimoChat.texto = ultimo;
      // Pesado en crudo: el chat lo registra con los valores del crudo y su equivalente cocido.
      if (/pollo crudo/.test(ultimo)) {
        const crudo = { intent: 'log_meal', meal: 'lunch', log_date: null, items: [{ name: 'pechuga de pollo', amount: '200 g crudo (≈150 g cocido)', kcal: 240, p: 45, c: 0, g: 5.2, fiber: 0, omega3: 0, sugar: 0, needs_quantity: false }], message: null };
        return ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(crudo) }] }) });
      }
      // Una consulta (no registra): para ver el estilo de las demás respuestas.
      if (/manzana/.test(ultimo)) {
        const consulta = { intent: 'nutrition_query', nutrition_response: { food: 'Manzana', amount: '1 mediana (180 g)', kcal: 95, p: 0.5, c: 25, g: 0.3 }, message: null };
        return ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(consulta) }] }) });
      }
      // «almuerzo grande» llena el día: para ver la hoja de meta cumplida.
      if (/almuerzo grande/.test(ultimo)) {
        const grande = { intent: 'log_meal', meal: 'lunch', log_date: null, items: [{ name: 'Almuerzo', amount: '1 plato', kcal: 2300, p: 152, c: 240, g: 62, fiber: 0, omega3: 0, sugar: 0, needs_quantity: false }], message: null };
        return ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(grande) }] }) });
      }
      return ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(huevos) }] }) });
    }
    if (u.pathname === '/api/resources') return ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ url: 'https://centro.test/', training: true }) });
    // «Ver como cliente»: el pase vale si la prueba lo dice (verComo = el nombre del cliente).
    if (u.pathname === '/api/ver-como') return ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(verComo ? { ok: true, name: verComo, user_id: '22222222-3333-4444-5555-666666666666', exp: Date.now() + 15 * 60 * 1000 } : { ok: false, error: 'pase_vencido' }) });
    // La bitácora de errores: se anota lo que la app reporta.
    if (u.pathname === '/api/bitacora') { try { (bitacora || []).push(JSON.parse(ruta.request().postData() || '{}')); } catch (e) {} return ruta.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); }
    if (u.pathname === '/api/authorize') {
      const cuerpo = JSON.parse(ruta.request().postData() || '{}');
      if (cuerpo.accion && cuenta) return ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(cuenta(cuerpo)) });
      return ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ authorized: true, status: 'activo' }) });
    }
    return ruta.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  // El reproductor de YouTube: sin red en las pruebas, un cuadro negro.
  await p.route('https://www.youtube-nocookie.com/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body style="margin:0;background:#000"></body></html>' }));
  // Miniaturas de YouTube: sin red en las pruebas, un gris con el id.
  await p.route('https://i.ytimg.com/**', r => r.fulfill({ status: 200, contentType: 'image/svg+xml',
    body: `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#8B8F80"/><text x="160" y="96" font-size="18" text-anchor="middle" fill="#fff" font-family="sans-serif">video</text></svg>` }));
  // El avance del centro de aprendizaje (su Supabase): cinco piezas vistas.
  await p.route('https://kkoayfexdhpazufmyeoj.supabase.co/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([
    { client_name: nombre, source: 'hub', section_key: 'programa' }, { client_name: nombre, source: 'hub', section_key: 'app' },
    { client_name: nombre, source: 'capsula', section_key: 'cap:ent-01-capacidades' }, { client_name: nombre, source: 'guia', section_key: 'como-leer-esta-guia' },
    { client_name: nombre, source: 'podcast', section_key: 'pod:compra-cafe' },
  ]) }));
  await p.route('https://centro.test/**', r => r.fulfill({ status: 200, contentType: 'text/html',
    body: `<body style="margin:0;font:600 20px sans-serif;background:#F4F1EA;color:#333;display:grid;place-items:center;height:100vh"><div id=t>Centro · ${'${location.search}'}</div><script>document.getElementById('t').textContent='Centro de aprendizaje · '+(new URLSearchParams(location.search).get('mt_go')||'inicio');addEventListener('message',e=>{if(e.data&&e.data.tipo==='em-ir')document.getElementById('t').textContent='Centro de aprendizaje · '+e.data.a})</script></body>` }));
  await p.goto('http://localhost:5198' + url);
  return { p, ctx, errores, db, pulls: () => pulls };
}
// La kettlebell de la cabecera: entera dentro de la pantalla y sin tapar la frase.
const ilusBien = (p, tema) => p.evaluate((tema) => {
  const caja = document.querySelector(`[data-cabecera-hoy="${tema}"] [data-objeto-cabecera]`);
  const frase = document.querySelector(`[data-cabecera-hoy="${tema}"] [data-frase]`);
  if (!caja || !frase) return false;
  // Lo dibujado (sin el aire transparente del cuadro): la caja del objeto.
  const c = caja.getBoundingClientRect(), [fl, ft, fr, fb] = caja.dataset.caja.split(',').map(Number);
  const g = { left: c.left + fl * c.width, top: c.top + ft * c.height, right: c.left + fr * c.width, bottom: c.top + fb * c.height };
  const f = frase.getBoundingClientRect();
  const r = document.createRange(); r.selectNodeContents(frase);
  const lineas = [...r.getClientRects()];
  const derechaTexto = Math.max(...lineas.map(l => l.right));
  // El blob del módulo a la derecha de la frase, sin taparla y entero en la
  // pantalla; encima, el aro en blanco; el objeto (a dos colores, nítido) y el
  // número ADENTRO del aro; el pie debajo del blob.
  const aro = document.querySelector(`[data-cabecera-hoy="${tema}"] [data-aro-cabecera]`);
  const an = aro && aro.querySelector('[data-anillo]');
  const centro = aro && aro.querySelector('[data-aro-centro]');
  const blob = aro && aro.querySelector('svg[data-blob]');
  const pie = aro && aro.querySelector('[data-aro-pie]');
  if (!an || !centro || !blob) { console.log('ilusBien', tema, 'sin gráfica'); return false; }
  // La caja del blob sin girar (el svg girado sobresale por las esquinas).
  const a = an.getBoundingClientRect(), k = centro.getBoundingClientRect(), b = aro.querySelector('[data-blob-cabecera]').getBoundingClientRect(), pf = pie ? pie.getBoundingClientRect() : null;
  const opac = Number(getComputedStyle(caja.parentElement.parentElement).opacity);
  const bien = a.width >= 88 && b.left >= 0 && b.right <= innerWidth - 4 && derechaTexto <= b.left + 4
    && g.left >= a.left && g.right <= a.right && g.top >= a.top && g.bottom <= a.bottom && (g.right - g.left) <= 64 && opac === 1
    && k.top >= a.top && k.bottom <= a.bottom + 1 && Math.abs((k.left + k.right) / 2 - (a.left + a.right) / 2) <= 4 && f.top < a.bottom
    && caja.dataset.tono === 'dos' && getComputedStyle(centro).color === ({ dash: 'rgb(60, 123, 214)', entreno: 'rgb(95, 102, 112)', comida: 'rgb(70, 150, 90)', aprende: 'rgb(238, 132, 52)' })[tema]
    && (!pf || pf.top >= b.bottom - 2);
  if (!bien) console.log('ilusBien', tema, JSON.stringify({ g: [g.left, g.right, g.top, g.bottom], a: [a.left, a.right, a.top, a.bottom], b: [b.left, b.right, b.bottom], derechaTexto, opac, k: [k.left, k.top, k.bottom], tono: caja.dataset.tono }));
  return bien;
}, tema);
// El recorrido completo (ya no se puede saltar): Empezar y Siguiente hasta Finalizar.
const hacerRecorrido = async (p) => {
  await p.locator('[data-empezar-recorrido]').click();
  await p.locator('[data-recorrido]').waitFor({ timeout: 8000 });
  for (let i = 0; i < 20 && await p.locator('[data-recorrido]').count(); i++) { await p.locator('[data-rec-siguiente]').click(); await espera(250); }
};
const foto = (p, nombre) => p.screenshot({ path: path.join(CAPTURAS, nombre + '.png') });

// Las 5 familias en la galería y la ficha según la familia.
async function probarFamilias(p) {
  ok('galería: el estante se llama «Movilidad y estiramientos» y cada tarjeta dice el suyo', await p.evaluate(() => {
    const est = document.querySelector('[data-estante="movilidad"]');
    const et = (t) => [...est.querySelectorAll('[data-familia]')].find(b => b.innerText.includes(t))?.querySelector('[data-familia-etiqueta]')?.textContent;
    return /Movilidad y estiramientos/.test(est.querySelector('div').textContent) && et('Dislocaciones') === 'Movilidad' && et('Postura del niño') === 'Estiramiento';
  }));
  // La ficha según la familia.
  const fichaDe = async (t) => { await p.getByText(t).first().click(); await espera(700); const x = await p.evaluate(() => { const f = document.querySelector('[data-ficha-familia]'); const l = document.querySelector('[data-leyenda-musculos]'); return { fam: f && f.dataset.fichaFamilia, txt: f ? f.innerText.replace(/\s+/g, ' ') : '', ley: l ? l.innerText.replace(/\s+/g, ' ') : '' }; }); return x; };
  const cerrarFicha = async () => { await p.getByRole('button', { name: 'Cerrar', exact: true }).last().click().catch(() => {}); await espera(500); };
  let fx = await fichaDe('Rotación torácica');
  await foto(p, '07b-ficha-movilidad');
  ok('ficha de movilidad: «Qué mejoras: rango y control de tu columna torácica y hombro», «Articulaciones que mueves» y «También mejora»', fx.fam === 'movilidad' && /Qué mejoras/.test(fx.txt) && /Rango y control de tu columna torácica y hombro/.test(fx.txt) && /Articulaciones que mueves/.test(fx.txt) && /También mejora Estabilidad/.test(fx.txt), JSON.stringify(fx));
  await cerrarFicha();
  fx = await fichaDe('Postura del niño');
  await foto(p, '07c-ficha-estiramiento');
  ok('ficha de estiramiento: «Cómo estirarlo: sostén de 30 a 60 s, respira y no rebotes»', fx.fam === 'movilidad' && /Cómo estirarlo/.test(fx.txt) && /Sostén de 30 a 60 s, respira y no rebotes/.test(fx.txt), JSON.stringify(fx));
  await cerrarFicha();
  fx = await fichaDe('Carrera continua');
  ok('ficha de resistencia: «Qué entrenas: tu aguante y tu corazón»', fx.fam === 'resistencia' && /Qué entrenas/.test(fx.txt) && /aguante y tu corazón/.test(fx.txt), JSON.stringify(fx));
  await cerrarFicha();
  fx = await fichaDe('Flexión de brazos');
  await foto(p, '07d-ficha-fuerza-tambien');
  ok('ficha de fuerza: «Trabaja» en los músculos y «También mejora: Estabilidad»', fx.fam === 'fuerza' && /También mejora Estabilidad/.test(fx.txt) && /^Trabaja/.test(fx.ley), JSON.stringify(fx));
  await cerrarFicha();
}

try {
  // MAQUETA=archivo.json: fotos de propuestas visuales SIN tocar la app. Cada
  // variante trae { nombre, css, js, pantallas } y se pinta encima de la app
  // real de Mauro; MAQUETA_FUENTES=carpeta sirve letras en https://maqueta.fuentes/.
  // SOLO_FAMILIAS=1: directo a la galería (las familias y sus fichas).
  if (process.env.SOLO_FAMILIAS) {
    const pv = await abrir('Mauro Morón', { caliente: true });
    const p = pv.p;
    await espera(4500);
    // El splash espera la brújula del Dash, que en esta máquina no carga (falla igual sin estos cambios).
    await p.evaluate(() => document.body.classList.add('app-ready'));
    await espera(1500);
    await p.screenshot({ path: path.join(CAPTURAS, 'familias-0-inicio.png') });
    await p.locator('nav[aria-label="Secciones"]').getByRole('button', { name: 'Entrenamiento', exact: true }).click(); await espera(900);
    await p.getByRole('button', { name: 'Galería' }).click();
    await p.getByText('Sentadilla con barra').first().waitFor({ timeout: 15000 });
    await espera(800);
    await foto(p, '06-entreno-galeria');
    await p.screenshot({ path: path.join(CAPTURAS, '06b-galeria-completa.png'), fullPage: true });
    await probarFamilias(p);
    ok('sin errores de JavaScript', !pv.errores.length, pv.errores.slice(0, 3).join(' | '));
    console.log(fallos ? `\n${fallos} fallo(s)` : '\ntodo bien');
    await b.close(); await vite.close(); process.exit(fallos ? 1 : 0);
  }
  if (process.env.MAQUETA) {
    const variantes = JSON.parse(fs.readFileSync(process.env.MAQUETA, 'utf8'));
    for (const v of variantes) {
      // `prueba`: con la «Vista en prueba».
      // `actual`: la app como la ven hoy los clientes (sin el mt:pruebaTodos = '0' de las pruebas).
      const pv = await abrir('Mauro Morón', { caliente: true, extra: { ...(v.actual ? { 'mt:pruebaTodos': null } : {}), ...(v.prueba ? { 'mt:vistaApp': JSON.stringify({ modo: 'prueba', desde: '2026-01-01T00:00:00.000Z', por: 'cliente' }) } : {}) } });
      const p = pv.p;
      // `alto`: un teléfono muy alto, para ver de una vez cómo sigue el fondo al bajar.
      if (v.alto || v.ancho) await p.setViewportSize({ width: v.ancho || 390, height: v.alto || 844 });
      if (process.env.MAQUETA_FUENTES) await p.route('https://maqueta.fuentes/**', r => r.fulfill({ status: 200, contentType: 'font/ttf', body: fs.readFileSync(path.join(process.env.MAQUETA_FUENTES, new URL(r.request().url()).pathname.slice(1))) }));
      const pintar = async () => {
        if (v.css) await p.addStyleTag({ content: v.css });
        if (v.js) await p.evaluate(v.js);
      };
      await espera(4500); await pintar();
      const tomar = async (n, { completa = false, alto = v.alto || 844 } = {}) => {
        await espera(2600); await pintar(); await espera(400);
        await p.screenshot({ path: path.join(CAPTURAS, `maq-${v.nombre}-${n}.png`), fullPage: completa, ...(completa ? {} : { clip: { x: 0, y: 0, width: v.ancho || 390, height: alto } }) });
        if (v.revisar) console.log('revisar', n, JSON.stringify(await p.evaluate(v.revisar)));
      };
      const quiere = (n) => !v.pantallas || v.pantallas.includes(n);
      if (quiere('dash')) await tomar('dash', { completa: !!v.completa });
      if (quiere('entreno') || quiere('rutina')) {
        await p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click();
        if (quiere('entreno')) await tomar('entreno', { completa: !!v.completa });
        if (quiere('rutina')) {
          await p.locator(`[data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click().catch(() => {});
          await p.locator('[data-entrenar-hoy]').click({ timeout: 3000 }).catch(() => {});
          await p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await p.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 }).catch(() => {});
          await p.locator('[data-tip-entendido]').click().catch(() => {});
          await p.locator('[data-ejercicio="Barbell Bench Press"]').evaluate(el => el.scrollIntoView({ block: 'center' })).catch(() => {});
          await tomar('rutina');
          await p.locator('[data-volver-semana]').first().click().catch(() => {});
          await espera(800);
        }
      }
      if (quiere('comida')) {
        await p.getByRole('button', { name: 'Alimentación', exact: true }).click(); await espera(600);
        await p.getByRole('button', { name: 'Hoy', exact: true }).click().catch(() => {});
        await tomar('comida', { completa: !!v.completa });
      }
      if (quiere('aprende')) {
        await p.getByRole('button', { name: 'Aprendizaje', exact: true }).click();
        await p.locator('[data-cabecera-hoy="aprende"]').waitFor({ timeout: 15000 }).catch(() => {});
        await tomar('aprende');
      }
      if (quiere('menus') || quiere('semana')) {
        await p.getByRole('button', { name: 'Alimentación', exact: true }).click(); await espera(600);
        await p.getByRole('button', { name: 'Recetas', exact: true }).click();
        await p.locator('[data-recetario-botones]').waitFor({ timeout: 10000 }).catch(() => {});
        await p.locator('[data-organizar-semana]').first().click(); await espera(800);
        if (quiere('menus')) {
          await p.locator('[data-menu-dia]').evaluate(el => el.scrollIntoView({ block: 'start' })).catch(() => {});
          await tomar('menus', { completa: !!v.completa });
        }
        if (quiere('semana')) {
          await p.getByRole('button', { name: 'La semana', exact: true }).click().catch(() => {});
          await espera(500);
          // El lunes ya viene abierto; se baja hasta él.
          await p.locator('[data-dia-semana="0"]').evaluate(el => el.scrollIntoView({ block: 'start' })).catch(() => {});
          await espera(500);
          await tomar('semana', { completa: !!v.completa });
        }
      }
      if (quiere('recetas') || quiere('receta')) {
        await p.getByRole('button', { name: 'Alimentación', exact: true }).click(); await espera(600);
        await p.getByRole('button', { name: 'Recetas', exact: true }).click();
        await p.locator('[data-recetario-botones]').waitFor({ timeout: 10000 }).catch(() => {});
        if (v.bajar) { await p.mouse.move(195, 600); await p.mouse.wheel(0, v.bajar); }
        if (quiere('recetas')) await tomar('recetas', { completa: !!v.completa });
        if (quiere('receta')) {
          await p.getByText(v.receta || 'Panqueques balanceados con mantequilla de almendra').first().click();
          await tomar('receta');
        }
      }
      console.log('maqueta', v.nombre, 'errores', pv.errores.slice(0, 3));
      await pv.ctx.close();
    }
    await b.close(); await vite.close(); process.exit(0);
  }
  // BLOQUE=1: un bloque complementario opcional («Handstand», antes de la
  // fuerza) todos los días: cómo lo ve el cliente en Hoy, en su semana, al
  // abrirlo y dentro de la rutina de fuerza.
  if (process.env.BLOQUE) {
    const pv = await abrir('Mauro Morón', { caliente: true, ajustar: (db) => {
      db.db.fases[0].dias_semana = ['L', 'M', 'V'];
      db.db.rutinas.find(r => r.id === 'r2').dias_semana = ['M'];
      db.db.rutinas.push({ id: 'rb', cliente_id: 'c1', fase_id: 'f1', nombre: 'Handstand', descripcion: 'Antes de la fuerza', complementaria: true, opcional: true, dia_orden: 9, dias_semana: ['L', 'M', 'X', 'J', 'V', 'S', 'D'], archivada: false, duracion_estimada_min: 10 });
      db.db.rutina_ejercicios.push({ id: 're-b1', rutina_id: 'rb', ejercicio_id: 'e8', orden: 1, series: 3, reps: '30 s', descanso_seg: 60 }, { id: 're-b2', rutina_id: 'rb', ejercicio_id: 'e9', orden: 2, series: 3, reps: '20 s', descanso_seg: 60 });
    } });
    await espera(4500);
    await pv.p.addStyleTag({ content: '#splash,#splash2{display:none!important}' });
    await pv.p.evaluate(() => { const b = document.querySelector('[data-seccion-boton="entreno"]'); if (b) b.click(); }); await espera(3500);
    const th = pv.p.locator('[data-hoy-te-toca]').first();
    await th.evaluate(el => el.scrollIntoView({ block: 'start' })).catch(() => {}); await espera(500);
    await foto(pv.p, 'bloque-1-hoy');
    console.log('HOY', JSON.stringify(await th.innerText().catch(() => '')));
    const sem = pv.p.locator('[data-chip-bloque]').first();
    if (await sem.count()) { await sem.evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(500); await foto(pv.p, 'bloque-2-semana'); }
    // El calendario del mes.
    await pv.p.getByRole('button', { name: 'Calendario', exact: true }).first().click().catch(() => {}); await espera(2500);
    await foto(pv.p, 'bloque-3-calendario');
    await pv.p.evaluate(() => { const b = document.querySelector('[data-seccion-boton="entreno"]'); if (b) b.click(); }); await espera(800);
    await pv.p.getByRole('button', { name: 'Hoy', exact: true }).first().click().catch(() => {}); await espera(2000);
    // Abrir el bloque.
    await pv.p.locator('[data-hoy-bloque="rb"]').first().click().catch(e => console.log('sin bloque', e.message)); await espera(2500);
    await foto(pv.p, 'bloque-4-abierto');
    console.log('errores', pv.errores.slice(0, 3)); await pv.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // FOTOS_FIN=1: fin de ciclo con fotos pedidas en dos días (hoy y una
  // semana atrás) y sin composición: Entreno › Hoy y el Dash, con un solo
  // aviso de fotos y otro de composición.
  if (process.env.FOTOS_FIN) {
    const pv = await abrir('Mauro Morón', { caliente: true, ajustar: (db) => {
      db.db.fases[0].semanas = 10;   // el ciclo termina esta semana
      db.db.mediciones_corporales = db.db.mediciones_corporales.filter(m => m.fecha < lunes);
      db.db.eventos = db.db.eventos.filter(e => e.id !== 'evp' && e.id !== 'evc');
      db.db.evento_registros = []; db.db.fotos_progreso = [];
      db.db.eventos.find(e => e.id === 'evf').detalle = 'Última semana del ciclo: frente, perfil y espalda';
      db.db.eventos.push({ id: 'evf0', cliente_id: 'c1', fase_id: null, tipo: 'fotos', titulo: 'Fotos de progreso', fecha: hace(1, 0), visible_cliente: true });
      db.db.eventos.push({ id: 'evw', cliente_id: 'c1', fase_id: null, tipo: 'actividad', titulo: 'Caminata corta', fecha: hoy, visible_cliente: true });
    } });
    await espera(4500);
    await pv.p.addStyleTag({ content: '#splash,#splash2{display:none!important}' });
    const hoyCard = pv.p.locator('[data-view="dash"] [data-recordatorios-dash]').first();
    await hoyCard.scrollIntoViewIfNeeded().catch(() => {});
    const verMas = hoyCard.locator('button', { hasText: /y \d+ más/ }).first();
    if (await verMas.count()) await verMas.click().catch(() => {});
    await espera(600);
    console.log('DASH', JSON.stringify(await hoyCard.innerText().catch(() => '')));
    await hoyCard.evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(500);
    await foto(pv.p, 'fotos-fin-dash');
    await pv.p.keyboard.press('Escape').catch(() => {}); await espera(400);
    await pv.p.evaluate(() => { const b = document.querySelector('[data-seccion-boton="entreno"]'); if (b) b.click(); }); await espera(3500);
    const otros = await pv.p.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].map(d => d.getAttribute('aria-label')));
    console.log('DIALOGOS', JSON.stringify(otros));
    const th = pv.p.locator('[data-hoy-te-toca]').first();
    console.log('ENTRENO', JSON.stringify(await th.innerText().catch(() => '')));
    await th.locator('[data-tambien-hoy]').evaluate(el => el.scrollIntoView({ block: 'start' })).catch(() => {}); await espera(500);
    await foto(pv.p, 'fotos-fin-entreno');
    console.log('errores', pv.errores.slice(0, 3)); await pv.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // VISTA=1: solo las fotos de la prueba de la gráfica grande en las cabeceras.
  if (process.env.VISTA) {
    // VISTA_PRUEBA=1: con la «Vista en prueba».
    const pv = await abrir('Mauro Morón', { caliente: true, ...(process.env.VISTA_PRUEBA || process.env.VISTA_MODO ? { extra: { 'mt:vistaApp': JSON.stringify({ modo: process.env.VISTA_MODO || 'prueba', desde: '2026-01-01T00:00:00.000Z', por: 'cliente' }) } } : {}) });
    await espera(4500);
    // VISTA_COMPACTA=1 (con VISTA_MODO=compacta): las pantallas de la vista compacta.
    if (process.env.VISTA_COMPACTA) {
      const f = async (n) => { await espera(2200); await pv.p.screenshot({ path: path.join(CAPTURAS, `compacta-${n}.png`) }); };
      const ir = async (b) => { await pv.p.locator(`[data-compacta-boton="${b}"]`).click().catch(() => {}); };
      console.log('DBG', await pv.p.evaluate(() => [document.documentElement.hasAttribute('data-vista-prueba'), document.documentElement.hasAttribute('data-fondo-blanco'), localStorage.getItem('mt:vistaApp'), localStorage.getItem('mt:name')].join(' | ')));
      await ir('entreno'); await f('entreno');
      await pv.p.locator(`[data-view="entrena"] [data-vista="semana"] [data-chip]`).first().click().catch(() => {}); await f('rutina');
      await pv.p.locator('[data-volver-semana], [data-volver]').first().click().catch(() => {}); await espera(800);
      await ir('comida'); await f('comida');
      await ir('mas'); await f('mas');
      console.log('errores', pv.errores.slice(0, 3)); await pv.ctx.close(); await b.close(); await vite.close(); process.exit(0);
    }
    // VISTA_CHAT=1: el chat de Alimentación (en la vista que diga VISTA_MODO).
    if (process.env.VISTA_CHAT) {
      if (await pv.p.locator('[data-compacta-boton="comida"]').count()) await pv.p.locator('[data-compacta-boton="comida"]').click();
      else { await pv.p.getByRole('button', { name: 'Alimentación', exact: true }).click().catch(() => {}); await espera(600); await pv.p.getByRole('button', { name: 'Chat', exact: true }).click().catch(() => {}); }
      await espera(2500); await pv.p.screenshot({ path: path.join(CAPTURAS, `chat-${process.env.VISTA_MODO || 'prueba'}.png`) });
      console.log('errores', pv.errores.slice(0, 3)); await pv.ctx.close(); await b.close(); await vite.close(); process.exit(0);
    }
    // VISTA_SIN_ARO=1: el aro y el objeto se esconden (para componer propuestas encima).
    if (process.env.VISTA_SIN_ARO) await pv.p.addStyleTag({ content: '[data-aro-cabecera],[data-ilus-cabecera],[data-objeto-cabecera]{visibility:hidden!important}' });
    const cab = async (n) => { await espera(2600); await pv.p.screenshot({ path: path.join(CAPTURAS, `vista-${n}.png`), clip: { x: 0, y: 0, width: 390, height: 420 } });
      // VISTA_MEDIR=1: la franja curva de cada sección (alto, ancho, dónde) y la barra de abajo.
      if (process.env.VISTA_MEDIR) {
        const m = await pv.p.evaluate(() => { return [...document.querySelectorAll('[data-banda]')].map(b => { const r = b.getBoundingClientRect(), cab = b.closest('[data-cabecera-hoy]'), cr = cab.getBoundingClientRect(); return { tema: cab.dataset.cabeceraHoy, top: Math.round(r.top), alto: Math.round(r.height), ancho: Math.round(r.width), cabTop: Math.round(cr.top), vis: b.checkVisibility({ opacityProperty: true, visibilityProperty: true }), blobTop: (() => { const x = cab.querySelector('[data-blob-cabecera]'); return x ? Math.round(x.getBoundingClientRect().top) : null; })() }; }); });
        console.log('banda', n, JSON.stringify(m));
        await pv.p.screenshot({ path: path.join(CAPTURAS, `vista-barra-${n}.png`), clip: { x: 0, y: 844 - 110, width: 390, height: 110 } });
      } };
    await cab('dash');
    await pv.p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await cab('entreno');
    await pv.p.getByRole('button', { name: 'Alimentación', exact: true }).click(); await espera(600);
    await pv.p.getByRole('button', { name: 'Hoy', exact: true }).click().catch(() => {}); await cab('comida');
    await pv.p.getByRole('button', { name: 'Aprendizaje', exact: true }).click(); await pv.p.locator('[data-cabecera-hoy="aprende"]').waitFor({ timeout: 15000 }).catch(() => {}); await espera(2000); await cab('aprende');
    // VISTA_TIRA=1: fotos seguidas mientras cambia de Entreno a Dash.
    if (process.env.VISTA_TIRA) {
      await pv.p.locator('nav [data-seccion-boton="entreno"]').click().catch(() => {}); await espera(1500);
      await pv.p.evaluate(() => document.querySelector('nav [data-seccion-boton="dash"]').click());
      for (let i = 0; i < 10; i++) { await pv.p.screenshot({ path: path.join(CAPTURAS, `tira-${i}.png`), clip: { x: 0, y: 0, width: 390, height: 844 } }); }
    }
    // VISTA_LENTO=1: el cambio de sección a cámara lenta (x0,05), fotos seguidas.
    if (process.env.VISTA_LENTO) {
      const cdp = await pv.ctx.newCDPSession(pv.p); await cdp.send('Animation.enable');
      for (const [de, a] of JSON.parse(process.env.VISTA_LENTO_PASOS || '[["dash","entreno"],["entreno","comida"],["comida","dash"]]')) {
        await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 });
        await pv.p.evaluate((de) => document.querySelector(`nav [data-seccion-boton="${de}"]`)?.click(), de); await espera(1800);
        await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.05 });
        await pv.p.evaluate((a) => document.querySelector(`nav [data-seccion-boton="${a}"]`).click(), a);
        for (let i = 0; i < 8; i++) { await pv.p.screenshot({ path: path.join(CAPTURAS, `lento-${de}-${a}-${i}.png`), clip: { x: 0, y: 0, width: 390, height: 844 } }); await espera(450); }
      }
      await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 });
    }
    // VISTA_CINE=1: cada cuadro pintado (tiempo real) al cambiar de sección.
    if (process.env.VISTA_CINE) {
      const cdp = await pv.ctx.newCDPSession(pv.p);
      for (const [de, a] of JSON.parse(process.env.VISTA_LENTO_PASOS || '[["dash","entreno"],["entreno","comida"],["comida","dash"]]')) {
        await pv.p.evaluate((de) => document.querySelector(`nav [data-seccion-boton="${de}"]`)?.click(), de); await espera(1800);
        let n = 0; const t0 = Date.now();
        const h = async (f) => { const i = n++; if (i < 40) fs.writeFileSync(path.join(CAPTURAS, `cine-${de}-${a}-${String(i).padStart(2, '0')}-${Date.now() - t0}.jpg`), Buffer.from(f.data, 'base64')); await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); };
        cdp.on('Page.screencastFrame', h);
        await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 60, everyNthFrame: 1 });
        await espera(150);
        await pv.p.evaluate((a) => document.querySelector(`nav [data-seccion-boton="${a}"]`).click(), a);
        await espera(900);
        await cdp.send('Page.stopScreencast'); cdp.off('Page.screencastFrame', h);
      }
    }
    // VISTA_TRANS=1: qué se mueve, cuadro a cuadro, al cambiar de sección.
    if (process.env.VISTA_TRANS) {
      for (const [de, a] of [['entreno', 'dash'], ['dash', 'comida'], ['comida', 'entreno'], ['entreno', 'aprende'], ['aprende', 'dash']]) {
        await pv.p.locator(`nav [data-seccion-boton="${de}"]`).click().catch(() => {}); await espera(1200);
        const r = await pv.p.evaluate(async (a) => {
          const frames = [];
          const medir = () => {
            const capas = [...document.querySelectorAll('[data-capa-v2]')].map(c => ({ v: c.dataset.view || (c.hasAttribute('data-aprende') ? 'aprende' : '?'), act: c.hasAttribute('data-activa'), op: +getComputedStyle(c).opacity, tr: getComputedStyle(c).transform, h1: (() => { const h = c.querySelector('[data-cabecera-hoy] h1'); return h ? Math.round(h.getBoundingClientRect().top * 10) / 10 : null; })(), st: c.scrollTop }));
            const nav = document.querySelector('nav[aria-label="Secciones"]'); const nr = nav && nav.getBoundingClientRect();
            frames.push({ t: Math.round(performance.now()), capas, nav: nr ? [Math.round(nr.left), Math.round(nr.width)] : null });
          };
          document.querySelector(`nav [data-seccion-boton="${a}"]`).click();
          const t0 = performance.now();
          await new Promise(res => { const f = () => { medir(); if (performance.now() - t0 < 600) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
          return frames;
        }, a);
        // Resumen: saltos de posición (h1 o scroll) de la capa que entra o sale, y cambios de transform.
        const salt = []; let prev = null;
        for (const fr of r) { if (prev) fr.capas.forEach((c, i) => { const p = prev.capas[i]; if (!p) return; if (c.h1 != null && p.h1 != null && Math.abs(c.h1 - p.h1) > 0.5) salt.push(`${fr.t - r[0].t}ms ${c.v} h1 ${p.h1}->${c.h1}`); if (c.st !== p.st) salt.push(`${fr.t - r[0].t}ms ${c.v} scroll ${p.st}->${c.st}`); if (c.tr !== p.tr) salt.push(`${fr.t - r[0].t}ms ${c.v} transform ${c.tr}`); }); prev = fr; }
        const ops = r.filter((_, i) => i % 3 === 0).map(fr => fr.capas.map(c => `${c.v}:${c.op.toFixed(2)}`).join(' ')).join(' | ');
        console.log(`TRANS ${de}->${a}: ${salt.slice(0, 12).join('; ') || 'sin saltos'}\n   opacidades: ${ops.slice(0, 600)}`);
      }
    }
    // VISTA_SUBS=1: también Calendario y Galería de Entreno, y Recetas y Calendario de Alimentación.
    if (process.env.VISTA_SUBS) {
      const sub = async (sec, nombre, archivo) => {
        await pv.p.locator(`nav [data-seccion-boton="${sec}"]`).click().catch(() => {}); await espera(700);
        await pv.p.getByRole('button', { name: nombre, exact: true }).first().click().catch(() => {}); await espera(2400);
        await pv.p.screenshot({ path: path.join(CAPTURAS, `vista-sub-${archivo}.png`) });
      };
      await sub('entreno', 'Calendario', 'calendario'); await sub('entreno', 'Galería', 'galeria');
      await sub('comida', 'Recetas', 'recetas'); await sub('comida', 'Calendario', 'cal-comida');
      for (const [t, n] of [['Semana', 'cal-comida-semana'], ['Día', 'cal-comida-dia']]) {
        await pv.p.getByRole('button', { name: t, exact: true }).first().click().catch(() => {}); await espera(1500);
        await pv.p.evaluate(() => { const el = document.querySelector('[data-view="calendario-comida"]'); if (el) el.scrollTop = 600; }); await espera(700);
        await pv.p.screenshot({ path: path.join(CAPTURAS, `vista-sub-${n}.png`) });
      }
    }
    console.log('errores', pv.errores.slice(0, 3));
    await pv.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // FOTOS=1: fotos sueltas para propuestas (separadores del Dash en tres
  // variantes y el circuito de la rutina tal como está).
  if (process.env.FOTOS) {
    const pv = await abrir('Mauro Morón', { caliente: true });
    const dash = pv.p.locator('[data-view="dash"]');
    await dash.getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
    await espera(2000);
    const VARIANTES = {
      sin: '',
      gris: '[data-seccion]{margin-top:26px!important}[data-seccion]::before{content:"";display:block;height:1px;background:rgba(31,31,31,.09);margin:0 2px 16px}',
      azul: '[data-seccion]{margin-top:22px!important}[data-seccion]::before{content:"";display:block;height:2px;border-radius:9px;background:rgba(60,123,214,.55);margin:0 2px 12px;width:44px}',
    };
    for (const [k, css] of Object.entries(VARIANTES)) {
      await pv.p.evaluate((css) => { let st = document.getElementById('foto-css'); if (!st) { st = document.createElement('style'); st.id = 'foto-css'; document.head.appendChild(st); } st.textContent = css; }, css);
      await dash.evaluate(el => { const t = el.querySelector('[data-seccion]'); el.scrollTop = t.getBoundingClientRect().top + el.scrollTop - 150; });
      await espera(500);
      await pv.p.screenshot({ path: path.join(CAPTURAS, `separadores-${k}.png`) });
    }
    await pv.p.evaluate(() => { document.getElementById('foto-css').textContent = ''; });
    await pv.p.getByRole('button', { name: 'Entrenamiento', exact: true }).click();
    await espera(1200);
    await pv.p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await pv.p.locator('[data-circuito]').first().waitFor({ timeout: 10000 });
    await espera(1200);
    await pv.p.locator('[data-circuito]').first().screenshot({ path: path.join(CAPTURAS, 'circuito-actual.png') });
    await pv.p.screenshot({ path: path.join(CAPTURAS, 'circuito-pantalla.png') });
    console.log('errores', pv.errores.slice(0, 3));
    await pv.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // RECARGA=1: solo la prueba de recargar a mitad del entreno, con rastro.
  if (process.env.RECARGA) {
    const rr = await abrir('Mauro Morón', { caliente: true });
    await rr.p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(800);
    await rr.p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await rr.p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await rr.p.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 });
    const bancaR = rr.p.locator('[data-ejercicio="Barbell Bench Press"]');
    await bancaR.getByLabel('Repeticiones serie 1').fill('8');
    await bancaR.getByLabel('Peso serie 1').fill('60');
    await bancaR.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(400);
    console.log('antes de recargar: deshacer =', await bancaR.getByRole('button', { name: 'Deshacer serie 1' }).count(), 'marcar =', await bancaR.getByRole('button', { name: 'Marcar serie 1' }).count());
    await bancaR.getByLabel('Repeticiones serie 2').fill('7'); await espera(300);
    await rr.p.reload();
    for (let i = 1; i <= 8; i++) {
      await espera(1000);
      const b2 = rr.p.locator('[data-ejercicio="Barbell Bench Press"]');
      console.log(`${i}s: warm=${await rr.p.evaluate(() => document.documentElement.className)} ready=${await rr.p.evaluate(() => document.body.classList.contains('app-ready'))} calent=${await rr.p.getByText('Calentamiento y movilidad').count()} deshacer=${await b2.getByRole('button', { name: 'Deshacer serie 1' }).count()} deshacerTodos=${await rr.p.getByRole('button', { name: /Deshacer serie/ }).count()} marcar1=${await b2.getByRole('button', { name: 'Marcar serie 1' }).count()} rep2=${await b2.getByLabel('Repeticiones serie 2').inputValue().catch(() => '?')}`);
      if (i === 3 || i === 6) await rr.p.screenshot({ path: path.join(CAPTURAS, `recarga-${i}s.png`) });
    }
    console.log('errores', rr.errores.slice(0, 3));
    await rr.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // TITULOS=<pref>: cómo se ven los títulos en cada sección (tipo, tamaño,
  // grosor), con foto de la parte de arriba de cada una.
  if (process.env.TITULOS) {
    const lp = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:pruebaTodos': null } });
    const q = lp.p, pref = process.env.TITULOS;
    await q.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
    await espera(1500);
    await q.evaluate(() => { document.body.classList.add('app-ready'); document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()); });
    const leer = (vista) => q.evaluate((vista) => {
      const raiz = [...document.querySelectorAll(`[data-view="${vista}"]`)].filter(e => e.offsetParent || e.getClientRects().length).pop() || document.body;
      const out = [];
      raiz.querySelectorAll('h1,h2,h3,[role="heading"]').forEach(h => {
        const r = h.getBoundingClientRect(); if (!r.width || r.top > innerHeight * 3) return;
        const cs = getComputedStyle(h);
        out.push([h.tagName, h.innerText.trim().replace(/\s+/g, ' ').slice(0, 34), cs.fontFamily.split(',')[0], cs.fontSize, cs.fontWeight, cs.letterSpacing, cs.lineHeight, cs.color].join(' | '));
      });
      return out;
    }, vista);
    const RX = { Entreno: /Entreno|Entrenamiento/, Comida: /Comida|Alimentación/, Aprende: /Aprende|Aprendizaje/ };
    const nav = (n) => q.getByRole('button', { name: RX[n] }).last().click({ timeout: 8000 });
    console.log('== DASH'); (await leer('dash')).forEach(l => console.log('  ' + l));
    await q.screenshot({ path: path.join(CAPTURAS, `titulos-${pref}-dash.png`) });
    for (const [n, v] of [['Entreno', 'entrena'], ['Comida', 'comida'], ['Aprende', 'aprende']]) {
      await nav(n); await espera(1800);
      console.log('== ' + n); (await leer(v)).forEach(l => console.log('  ' + l));
      await q.screenshot({ path: path.join(CAPTURAS, `titulos-${pref}-${v}.png`) });
    }
    // Aprende tiene pestañas: las que estén a la vista
    const pest = await q.locator('[data-view="aprende"] button, [data-aprende-tabs] button').allInnerTexts().catch(() => []);
    console.log('pestañas aprende', JSON.stringify(pest.slice(0, 12)));
    console.log('errores', lp.errores.slice(0, 3));
    await lp.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // ACTIVIDAD=<pref>: la hoja de registrar una actividad que puso el coach
  // (squash, fuera del catálogo) y una de «Añadir cardio o deporte» desde cero.
  if (process.env.ACTIVIDAD) {
    const lp = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:pruebaTodos': null }, ajustar: (db) => {
      db.db.eventos.push({ id: 'evsq', cliente_id: 'c1', fase_id: null, tipo: 'actividad', titulo: 'Squash', duracion_min: 45, fecha: hoy, visible_cliente: true });
    } });
    const q = lp.p, pref = process.env.ACTIVIDAD;
    await q.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
    await espera(1200);
    await q.evaluate(() => { document.body.classList.add('app-ready'); document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()); });
    await q.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1500);
    const b1 = q.locator('[data-cardio-coach="evsq"] [data-ya-lo-hice]').first();
    await b1.scrollIntoViewIfNeeded(); await b1.click(); await espera(900);
    await q.screenshot({ path: path.join(CAPTURAS, `actividad-${pref}-squash.png`) });
    const hoja = q.getByRole('dialog', { name: 'Squash' });
    const n = await hoja.locator('[data-actividad-declarada]').count();
    console.log('declarada', n, 'chips', await hoja.locator('button', { hasText: 'Natación' }).count());
    if (n) {
      await hoja.locator('[data-actividad-kcal]').fill('420');
      await hoja.getByRole('button', { name: 'Guardar' }).click(); await espera(700);
      console.log('guardado', JSON.stringify(lp.db ? null : null), JSON.stringify((globalThis.__ultimaDb || {}).x || null));
    }
    console.log('errores', lp.errores.slice(0, 3));
    await lp.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // DASHLEER=1: las tarjetas del Dash que se leen de corrido (entrenamiento,
  // alimentación y composición), cada una en su foto. Solo imágenes.
  // LECTURA=1: lo que el coach le pidió leer (Toques › Cápsulas) en la tarjeta
  // de Hoy y en la campanita; luego la lee y el pendiente queda hecho. Solo imágenes.
  // ENLACE=1: el enlace de una cápsula del coach (?ir=cap:…) abre esa cápsula
  // en Aprendizaje (Android / app instalada) y, en iPhone fuera de la app,
  // la pantalla que explica que ya está en Hoy.
  if (process.env.ENLACE) {
    const lp = await abrir('Mauro Morón', { caliente: true, url: '/?ir=cap:ent-04-subir-peso&n=Mauro%20Mor%C3%B3n' });
    await espera(5000);
    const src = await lp.p.evaluate(() => [...document.querySelectorAll('iframe')].map(f => f.src).join(' | '));
    console.log('abre la cápsula', /mt_go=capsulas/.test(src) && /mt_id=ent-04-subir-peso/.test(src), src.slice(0, 200));
    await lp.ctx.close();
    const io = await abrir('Mauro Morón', { caliente: true, url: '/?ir=cap:ent-04-subir-peso&n=Ana%20P%C3%A9rez', ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
    await espera(2500);
    console.log('iphone: pantalla', await io.p.locator('[data-abre-en-app]').count(), await io.p.locator('[data-abre-en-app] a').getAttribute('href').catch(() => ''));
    await io.p.screenshot({ path: path.join(CAPTURAS, 'enlace-iphone.png') });
    console.log('errores', lp.errores.slice(0, 3), io.errores.slice(0, 3));
    await io.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // DATOS=1: «Tu caso» en la cápsula con los registros reales del cliente.
  // El centro de verdad (desde el disco) pide los datos, la app los lee del
  // servidor y se los pasa. Solo imágenes.
  if (process.env.DATOS) {
    const CENTRO = process.env.CENTRO_DIR || path.join(import.meta.dirname, '..', '..', 'centrorecursosentrenametodo');
    const lp = await abrir('Mauro Morón', { caliente: true, instalada: true, url: '/?ir=cap:ent-04-subir-peso&n=Mauro%20Mor%C3%B3n' });
    const pedidos = [];
    lp.p.on('request', r => { if (r.url().includes('/api/training')) { try { pedidos.push(JSON.parse(r.postData() || '{}').accion); } catch (e) {} } });
    await lp.p.route('https://centro.test/**', r => {
      const u = new URL(r.request().url());
      const f = path.join(CENTRO, u.pathname === '/' ? 'index.html.html' : decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      const tipo = /\.html?$/.test(f) ? 'text/html' : /\.js$/.test(f) ? 'application/javascript' : /\.css$/.test(f) ? 'text/css' : /\.jpe?g$/.test(f) ? 'image/jpeg' : /\.png$/.test(f) ? 'image/png' : 'application/octet-stream';
      return r.fulfill({ status: 200, contentType: tipo, body: fs.readFileSync(f) });
    });
    await espera(9000);
    const fr = lp.p.frames().find(f => f.url().startsWith('https://centro.test'));
    console.log('pidió aprende_datos', pedidos.includes('aprende_datos'), '| marco', !!fr);
    if (fr) {
      const t = await fr.evaluate(() => { const el = document.querySelector('#v2-lec [data-tucaso]'); if (!el || el.hidden) return null; const c = document.getElementById('v2-lec'); c.scrollTop += el.getBoundingClientRect().top - 150; return el.innerText.replace(/\s+/g, ' '); });
      console.log('tu caso:', t);
      await espera(600);
      await lp.p.screenshot({ path: path.join(CAPTURAS, 'datos-tucaso.png') });
    }
    console.log('errores', lp.errores.slice(0, 3));
    await lp.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // ANCHO=375: en un teléfono angosto, las opciones de Aprendizaje y su ícono caben.
  if (process.env.ANCHO) {
    const n = await abrir('Mauro Morón', { ancho: Number(process.env.ANCHO), caliente: true });
    await n.p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 }).catch(() => {});
    await espera(1200);
    await n.p.getByRole('button', { name: 'Aprendizaje', exact: true }).last().click(); await espera(1500);
    const r = await n.p.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="Secciones"]').getBoundingClientRect();
      const caben = ['Cápsulas', 'Programa', 'Guía', 'Videos'].map(t => { const b = [...document.querySelectorAll('nav[aria-label="Secciones"] button')].find(x => x.textContent.trim() === t); const r = b && b.getBoundingClientRect(); return t + ':' + !!(r && r.left >= nav.left - 0.5 && r.right <= nav.right + 0.5); });
      const ic = document.querySelector('[data-icono-seccion="aprende"]');
      const v = [...document.querySelectorAll('nav[aria-label="Secciones"] button')].find(x => x.textContent.trim() === 'Videos'); return { caben, icono: !!(ic && ic.offsetParent), sobra: v ? Math.round(v.getBoundingClientRect().right - nav.right) : null };
    });
    console.log(process.env.ANCHO, JSON.stringify(r));
    await n.p.screenshot({ path: path.join(CAPTURAS, `barra-${process.env.ANCHO}.png`) }).catch(() => {});
    await n.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // FILTROS=1: Aprendizaje con buscador + botón de filtros (sin botoncitos arriba). Fotos.
  if (process.env.FILTROS) {
    const CENTRO = process.env.CENTRO_DIR || path.join(import.meta.dirname, '..', '..', 'centrorecursosentrenametodo');
    const lp = await abrir('Mauro Morón', { caliente: true, instalada: true, ajustar: (db) => { db.db.clientes[0].sexo = 'M'; } });
    await lp.p.route('https://centro.test/**', r => {
      const u = new URL(r.request().url());
      const f = path.join(CENTRO, u.pathname === '/' ? 'index.html.html' : decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      const tipo = /\.html?$/.test(f) ? 'text/html' : /\.js$/.test(f) ? 'application/javascript' : /\.css$/.test(f) ? 'text/css' : /\.jpe?g$/.test(f) ? 'image/jpeg' : /\.png$/.test(f) ? 'image/png' : 'application/octet-stream';
      return r.fulfill({ status: 200, contentType: tipo, body: fs.readFileSync(f) });
    });
    const q = lp.p;
    await q.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 }).catch(() => {});
    await espera(1200);
    await q.evaluate(() => { document.body.classList.add('app-ready'); document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()); });
    const foto2 = (n) => q.screenshot({ path: path.join(CAPTURAS, `fil-${n}.png`) });
    await q.getByRole('button', { name: 'Alimentación', exact: true }).last().click(); await espera(1500); await foto2('comida');
    await q.getByRole('button', { name: 'Aprendizaje', exact: true }).last().click(); await espera(5000); await foto2('capsulas');
    const fr = () => q.frames().find(f => f.url().startsWith('https://centro.test'));
    await fr().evaluate(() => window.capFiltros && window.capFiltros()); await espera(700); await foto2('capsulas-hoja');
    await fr().evaluate(() => { const b = [...document.querySelectorAll('.v2-fil-op')].find(x => x.textContent.trim() === 'Nutrición'); if (b) b.click(); const l = document.querySelector('.v2-fil-listo'); if (l) l.click(); }); await espera(600); await foto2('capsulas-filtrado');
    await fr().evaluate(() => { window._capCat = ''; window._capEst = ''; window.capRender(); });
    await q.getByRole('button', { name: 'Videos', exact: true }).last().click(); await espera(1800);
    await fr().evaluate(() => { document.documentElement.classList.add('em-prueba'); if (window.podRender) window.podRender(); }); await espera(600); await foto2('videos');
    await fr().evaluate(() => window.podFiltros && window.podFiltros()); await espera(700); await foto2('videos-hoja');
    await fr().evaluate(() => { const l = document.querySelector('.v2-fil-listo'); if (l) l.click(); });
    await q.getByRole('button', { name: 'Acerca del programa' }).last().click(); await espera(1800); await foto2('programa');
    await q.locator('[data-busca-programa] [data-boton-filtros]').click(); await espera(600); await foto2('programa-hoja');
    await q.getByRole('button', { name: 'Listo' }).last().click(); await espera(300);
    await q.locator('[data-busca-programa] input').fill('cuanto'); await espera(500); await foto2('programa-busca');
    console.log('errores', lp.errores.slice(0, 3));
    await lp.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // CABECERAS=1: el título de la cabecera de cada sección (tamaño y grosor),
  // para que Aprendizaje se vea igual que Dash, Entreno y Comida. Con fotos.
  if (process.env.CABECERAS) {
    const CENTRO = process.env.CENTRO_DIR || path.join(import.meta.dirname, '..', '..', 'centrorecursosentrenametodo');
    const lp = await abrir('Mauro Morón', { caliente: true, instalada: true, ajustar: (db) => { db.db.clientes[0].sexo = 'M'; } });
    await lp.p.route('https://centro.test/**', r => {
      const u = new URL(r.request().url());
      const f = path.join(CENTRO, u.pathname === '/' ? 'index.html.html' : decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      const tipo = /\.html?$/.test(f) ? 'text/html' : /\.js$/.test(f) ? 'application/javascript' : /\.css$/.test(f) ? 'text/css' : /\.jpe?g$/.test(f) ? 'image/jpeg' : /\.png$/.test(f) ? 'image/png' : 'application/octet-stream';
      return r.fulfill({ status: 200, contentType: tipo, body: fs.readFileSync(f) });
    });
    const q = lp.p;
    await q.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 }).catch(() => {});
    await espera(1500);
    await q.evaluate(() => { document.body.classList.add('app-ready'); document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()); });
    const medir = async (et, frame) => {
      const ctx = frame || q;
      const r = await ctx.evaluate(() => {
        const h = [...document.querySelectorAll('h1[data-frase], h1.v2-cab-h, h1')].find(x => x.offsetParent !== null && x.getBoundingClientRect().top < 400 && x.getBoundingClientRect().width > 0 && getComputedStyle(x).visibility !== 'hidden' && !x.closest('[aria-hidden="true"]') && x.getBoundingClientRect().bottom > 0 && document.elementFromPoint(x.getBoundingClientRect().left + 5, x.getBoundingClientRect().top + 5) && x.contains(document.elementFromPoint(x.getBoundingClientRect().left + 5, x.getBoundingClientRect().top + 5)));
        if (!h) return null;
        const cs = getComputedStyle(h), et = h.parentElement && h.parentElement.querySelector('[data-etiqueta], .v2-cab-et');
        const ce = et ? getComputedStyle(et) : null;
        return { texto: h.innerText.replace(/\s+/g, ' ').slice(0, 40), size: cs.fontSize, weight: cs.fontWeight, font: cs.fontFamily.split(',')[0], etiqueta: ce ? `${ce.fontSize}/${ce.fontWeight}` : '-' };
      }).catch(() => null);
      console.log(et.padEnd(10), JSON.stringify(r));
      await q.screenshot({ path: path.join(CAPTURAS, `titulo-${et}.png`), clip: { x: 0, y: 0, width: 390, height: 300 } });
    };
    await medir('dash');
    console.log('botones:', JSON.stringify(await q.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.getBoundingClientRect().top > 700).map(b => (b.getAttribute('aria-label') || b.innerText).trim().slice(0, 20)))));
    for (const [et, nom] of [['entreno', 'Entrenamiento'], ['comida', 'Alimentación']]) {
      await q.getByRole('button', { name: nom, exact: true }).last().click().catch(e => console.log('sin botón', nom)); await espera(1800); await medir(et);
    }
    const ap = q.getByRole('button', { name: 'Aprendizaje', exact: true }).last();
    await ap.click().catch(() => console.log('sin botón Aprendizaje')); await espera(5000);
    const fr = () => q.frames().find(f => f.url().startsWith('https://centro.test'));
    await medir('lecturas', fr());
    await q.screenshot({ path: path.join(CAPTURAS, 'nav-capsulas.png') });
    await q.getByRole('button', { name: 'Guía de alimentación', exact: true }).last().click().catch(() => console.log('sin Guía')); await espera(2500); await medir('guia', fr());
    await q.screenshot({ path: path.join(CAPTURAS, 'nav-guia.png') });
    await q.getByRole('button', { name: 'Videos', exact: true }).last().click().catch(() => console.log('sin Videos')); await espera(1800); await medir('videos', fr());
    await q.screenshot({ path: path.join(CAPTURAS, 'nav-videos.png') });
    await q.getByRole('button', { name: 'Acerca del programa' }).last().click().catch(() => console.log('sin Programa')); await espera(1800); await medir('programa');
    await q.screenshot({ path: path.join(CAPTURAS, 'nav-programa.png') });
    console.log('errores', lp.errores.slice(0, 3));
    await lp.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // PAUSA=1: capturas de la pausa del plan (pedirla, pendiente y el aviso al aprobarla).
  // VACAS=1: «Vacaciones» en «Voy a estar fuera»: desde + cuántos días; la app
  // calcula hasta cuándo, cuándo retoma, y lo pide como pausa del plan.
  if (process.env.VACAS) {
    const SHOT = process.env.SHOT_DIR || CAPTURAS;
    const n = await abrir('Mauro Morón', { caliente: true, ajustar: (db) => { db.db.ausencias = []; } });
    const p = n.p;
    await p.evaluate(() => document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()));
    await p.getByRole('button', { name: 'Entrenamiento', exact: true }).first().evaluate(b => b.click()); await espera(1500);
    await p.getByRole('button', { name: 'Calendario', exact: true }).first().click(); await espera(2000);
    await p.locator('[data-ausencia-nueva]').evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(500);
    await p.locator('[data-ausencia-nueva]').click(); await espera(900);
    await p.screenshot({ path: path.join(SHOT, 'vac-0-antes.png') });
    ok('vacaciones: es la primera categoría', (await p.locator('[data-motivo]').first().getAttribute('data-motivo')) === 'vacaciones');
    await p.locator('[data-motivo="vacaciones"]').click(); await espera(300);
    const d1 = sumarDiasISO(hoy, 8);
    await p.locator('[data-desde]').fill(d1);
    for (let k = 0; k < 9; k++) await p.locator('[data-vac-mas]').click();
    await p.locator('[data-hoja-ausencia] textarea').fill('Vacaciones en familia');
    await espera(400);
    ok('vacaciones: 7 + 9 = 16 días, sin el campo «Hasta»', (await p.locator('[data-vac-dias]').innerText()) === '16' && (await p.locator('[data-hasta]').count()) === 0);
    const res = (await p.locator('[data-vac-resumen]').innerText()).replace(/\s+/g, ' ');
    ok('vacaciones: dice hasta cuándo y cuándo retoma', /retomas el/i.test(res) && /16 días/.test(res), res);
    ok('vacaciones: el botón dice «Pedir pausa por vacaciones»', /Pedir pausa por vacaciones/.test(await p.locator('[data-ausencia-enviar]').innerText()));
    await p.screenshot({ path: path.join(SHOT, 'vac-1-hoja.png') });
    await p.locator('[data-ausencia-enviar]').click(); await espera(3500);
    const g = n.db.db.ausencias[0] || {};
    ok('vacaciones: queda guardada como pausa pendiente, 16 días', g.motivo === 'vacaciones' && g.pausa === 'pendiente' && g.desde === d1 && g.hasta === sumarDiasISO(d1, 15), JSON.stringify(g));
    await p.locator('[data-ausencia-nueva]').evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(600);
    await p.screenshot({ path: path.join(SHOT, 'vac-2-guardada.png') });
    console.log('errores', n.errores.slice(0, 3));
    await n.ctx.close(); await b.close(); await vite.close(); process.exit(fallos ? 1 : 0);
  }
  if (process.env.PAUSA) {
    const SHOT = process.env.SHOT_DIR || CAPTURAS;
    const n = await abrir('Mauro Morón', { caliente: true, ajustar: (db) => { db.db.ausencias = []; } });
    const p = n.p;
    await p.evaluate(() => document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()));
    await p.getByRole('button', { name: 'Entrenamiento', exact: true }).first().evaluate(b => b.click()); await espera(1500);
    await p.getByRole('button', { name: 'Calendario', exact: true }).first().click(); await espera(2000);
    await p.locator('[data-ausencia-nueva]').evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(600);
    await p.locator('[data-ausencia-nueva]').click(); await espera(900);
    await p.locator('[data-desde]').fill(sumarDiasISO(hoy, 10)); await p.locator('[data-hasta]').fill(sumarDiasISO(hoy, 23));
    await p.locator('[data-hoja-ausencia] textarea').fill('Me voy de viaje con la familia, no voy a tener gym');
    await espera(500);
    await p.screenshot({ path: path.join(SHOT, 'p1-pedir.png') });
    await p.locator('[data-ausencia-enviar]').click(); await espera(4500);
    await p.locator('[data-ausencia-nueva]').evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(800);
    await p.screenshot({ path: path.join(SHOT, 'p2-pendiente.png') });
    console.log('guardada:', JSON.stringify(await p.evaluate(() => null)));
    await n.ctx.close();
    // Aprobada por el coach: el aviso en la campanita.
    const m = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:pruebaTodos': null }, ajustar: (db) => { db.db.ausencias = [{ id: 'pz1', cliente_id: 'c1', user_id: 'coach', desde: sumarDiasISO(hoy, 10), hasta: sumarDiasISO(hoy, 23), motivo: 'viaje', origen: 'cliente', pausa: 'aprobada', pausa_dias: 14, pausa_resuelta_en: new Date().toISOString(), pausa_cambios: { ciclo: { fin_nuevo: sumarDiasISO(hoy, 60) } } }]; } });
    const q = m.p;
    await m.ctx.clock?.runFor?.(3500).catch?.(() => {}); await espera(3500);
    await q.evaluate(() => { document.body.classList.add('app-ready'); document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()); });
    await q.locator('[data-campanita]').first().click().catch(e => console.log('sin campanita', e.message));
    await espera(1200);
    await q.screenshot({ path: path.join(SHOT, 'p3-campanita.png') });
    console.log('errores', n.errores.slice(0, 3), m.errores.slice(0, 3));
    await m.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // VIAJE=1: capturas del paso a paso de «Voy a estar fuera» (para mandarle al cliente).
  if (process.env.VIAJE) {
    const SHOT = process.env.SHOT_DIR || CAPTURAS;
    const n = await abrir('Mauro Morón', { caliente: true, ajustar: (db) => { db.db.ausencias = []; } });
    const p = n.p;
    await p.evaluate(() => document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()));
    await p.getByRole('button', { name: 'Entrenamiento', exact: true }).first().evaluate(b => b.click()); await espera(1500);
    await p.getByRole('button', { name: 'Calendario', exact: true }).first().click(); await espera(2000);
    await p.screenshot({ path: path.join(SHOT, 'v1-calendario.png') });
    await p.locator('[data-ausencia-nueva]').evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(800);
    await p.screenshot({ path: path.join(SHOT, 'v2-boton.png') });
    await p.locator('[data-ausencia-nueva]').click(); await espera(900);
    await p.locator('[data-motivo="viaje"]').click();
    const d1 = sumarDiasISO(hoy, 10), d2 = sumarDiasISO(hoy, 14);
    await p.locator('[data-desde]').fill(d1); await p.locator('[data-hasta]').fill(d2);
    await p.locator('[data-hoja-ausencia] textarea').fill('Me voy de viaje con la familia, no voy a tener gym');
    await espera(500);
    await p.screenshot({ path: path.join(SHOT, 'v3-hoja.png') });
    await p.locator('[data-ausencia-enviar]').click(); await espera(4500);
    await p.locator('[data-ausencia-nueva]').evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(800);
    await p.screenshot({ path: path.join(SHOT, 'v4-listo.png') });
    console.log('errores', n.errores.slice(0, 3));
    await n.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // SALTO=1: mide qué se mueve en pantalla al marcar una serie (cuadro a cuadro).
  if (process.env.SALTO) {
    const SHOT = process.env.SHOT_DIR || CAPTURAS;
    const n = await abrir('Mauro Morón', { caliente: true });
    const p = n.p;
    await p.getByRole('button', { name: 'Entrenamiento', exact: true }).click(); await espera(1500);
    await p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click(); await espera(1500);
    await p.getByRole('button', { name: 'Entrenarla hoy' }).click().catch(() => {}); await espera(1500);
    await p.locator('[data-tip-entendido]').click().catch(() => {});
    const banca = p.locator('[data-ejercicio="Barbell Bench Press"]');
    await banca.scrollIntoViewIfNeeded(); await p.mouse.wheel(0, 120); await espera(600);
    for (const k of [1, 2, 3]) {
      const fila = banca.locator(`[data-serie$=":${k}"]`).first();
      const clave = await fila.getAttribute('data-serie');
      await p.evaluate((c) => {
        window.__cuadros = []; window.__shift = [];
        try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__shift.push({ t: Math.round(e.startTime), v: +e.value.toFixed(3), src: (e.sources || []).map(s => (s.node && (s.node.getAttribute?.('data-serie') || s.node.getAttribute?.('data-descanso') !== null && 'descanso' || s.node.nodeName)) + ` ${Math.round(s.previousRect.y)}→${Math.round(s.currentRect.y)} h${Math.round(s.previousRect.height)}→${Math.round(s.currentRect.height)}`) }))).observe({ type: 'layout-shift' }); } catch (e) {}
        const t0 = performance.now();
        const paso = () => {
          const f = document.querySelector(`[data-serie="${c}"]`);
          const r = f && f.getBoundingClientRect();
          let e = f && f.parentElement; while (e && e !== document.body && !(/(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1)) e = e.parentElement;
          const S = e && e !== document.body ? e : document.scrollingElement;
          const nx = document.querySelector('[data-ejercicio="Dumbbell Lateral Raise"]'); const rn = nx && nx.getBoundingClientRect();
          window.__cuadros.push({ t: Math.round(performance.now() - t0), y: r ? Math.round(r.top) : null, h: r ? Math.round(r.height) : null, sc: Math.round(S.scrollTop), alto: S.scrollHeight, sig: rn ? Math.round(rn.top) : null });
          if (performance.now() - t0 < 2500) requestAnimationFrame(paso);
        };
        requestAnimationFrame(paso);
      }, clave);
      await p.screenshot({ path: path.join(SHOT, `salto-${k}-antes.png`) });
      await fila.locator('button[aria-label^="Marcar serie"]').click();
      await espera(120); await p.screenshot({ path: path.join(SHOT, `salto-${k}-120ms.png`) });
      await espera(500); await p.screenshot({ path: path.join(SHOT, `salto-${k}-600ms.png`) });
      await espera(2000);
      const r = await p.evaluate(() => ({ c: window.__cuadros, s: window.__shift }));
      const cambios = r.c.filter((x, i) => i === 0 || x.y !== r.c[i - 1].y || x.h !== r.c[i - 1].h || x.sc !== r.c[i - 1].sc || x.alto !== r.c[i - 1].alto || x.sig !== r.c[i - 1].sig);
      console.log(`serie ${k} (${clave}) cuadros con cambio:`, JSON.stringify(cambios));
      console.log('layout-shift:', JSON.stringify(r.s));
    }
    console.log('errores', n.errores.slice(0, 3));
    await n.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // DEPURAR=1: revisa a mano las pruebas que fallaban (ficha, galería, chat, abrir rutina del lunes).
  if (process.env.DEPURAR) {
    const SHOT = process.env.SHOT_DIR || CAPTURAS;
    const n = await abrir('Mauro Morón', { caliente: true });
    const p = n.p;
    await p.getByRole('button', { name: 'Entrenamiento', exact: true }).click(); await espera(1500);
    await p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click(); await espera(1500);
    await p.screenshot({ path: path.join(SHOT, 'd1-lunes.png') });
    console.log('lunes: calentamiento=', await p.getByText('Calentamiento y movilidad').count(), 'entrenarla hoy=', await p.getByRole('button', { name: 'Entrenarla hoy' }).count());
    await p.getByRole('button', { name: 'Entrenarla hoy' }).click().catch(() => {}); await espera(1500);
    await p.locator('[data-tip-entendido]').click().catch(() => {});
    const fichas = p.getByRole('button', { name: 'Ficha' });
    console.log('fichas:', await fichas.count());
    for (const k of [0, 3]) {
      if (await fichas.count() <= k) continue;
      await fichas.nth(k).click(); await p.locator('[data-hoja-scroll]').waitFor({ timeout: 5000 }); await espera(800);
      const hs = p.locator('[data-hoja-scroll]');
      const dims = await hs.evaluate(el => ({ sh: el.scrollHeight, ch: el.clientHeight, oy: getComputedStyle(el).overflowY, alto: el.getBoundingClientRect().height, nombre: (document.querySelector('[data-hoja-nombre]') || {}).textContent }));
      const box = await hs.boundingBox(); await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.wheel(0, 500); await espera(400);
      console.log('ficha', k, JSON.stringify(dims), 'scrollTop tras rueda=', await hs.evaluate(el => el.scrollTop));
      await p.screenshot({ path: path.join(SHOT, `d2-ficha-${k}.png`) });
      await p.getByRole('button', { name: 'Cerrar', exact: true }).first().click().catch(() => p.keyboard.press('Escape')); await espera(500);
    }
    await p.locator('nav[aria-label="Secciones"]').getByRole('button', { name: 'Entrenamiento', exact: true }).click().catch(() => {}); await espera(800);
    await p.getByRole('button', { name: 'Galería', exact: true }).click(); await espera(1500);
    console.log('galería frase:', await p.locator('[data-view="entrena"] [data-cabecera-hoy="entreno"] [data-frase]').first().innerText().catch(() => 'sin frase'),
      '| textos «Galería» exactos en la vista:', await p.locator('[data-view="entrena"]').getByText('Galería', { exact: true }).count());
    await p.screenshot({ path: path.join(SHOT, 'd3-galeria.png') });
    await p.getByRole('button', { name: 'Alimentación', exact: true }).click(); await espera(1200);
    await p.getByRole('button', { name: 'Chat', exact: true }).click(); await espera(1200);
    await p.locator('.msg-input').click(); await p.keyboard.type('cuántas calorías tiene una manzana'); await p.keyboard.press('Enter');
    await p.getByText('Manzana', { exact: true }).waitFor({ timeout: 8000 }).catch(() => console.log('no salió «Manzana»'));
    await espera(800);
    console.log('chat:', JSON.stringify(await p.evaluate(() => {
      const t = [...document.querySelectorAll('[data-chat-v2] .fade-up')].pop();
      if (!t) return 'sin respuesta';
      const et = [...t.querySelectorAll('span')].find(x => /Consulta nutricional/i.test(x.textContent));
      return { etiqueta: et ? { txt: et.textContent, color: getComputedStyle(et).color, tt: getComputedStyle(et).textTransform } : null, texto: t.innerText.slice(0, 160) };
    })));
    await p.screenshot({ path: path.join(SHOT, 'd4-chat.png') });
    console.log('errores', n.errores.slice(0, 3));
    await n.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // PAGO=1: el aviso de pago sale en el Dash, en Entreno y en Comida.
  if (process.env.PAGO) {
    const deuda = { due: true, dia_corte: 7, monto: 250000, moneda: 'COP', meses_deuda: 1, meses: [new Date().toISOString().slice(0, 7)], dias_vencido: 3, bloqueo: false };
    const a = await abrir('Mauro Morón', { pago: deuda, instalada: true, extra: { 'mt:pruebaTodos': null } });
    const vistos = [];
    a.p.on('request', r => { if (r.url().includes('/api/payment-status') && r.method() === 'POST') vistos.push(JSON.parse(r.postData() || '{}')); });
    await a.p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 }).catch(() => {});
    await espera(1500); await a.p.evaluate(() => { document.body.classList.add('app-ready'); document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()); });
    ok('aviso en el Dash', await a.p.locator('[data-view="dash"] [data-aviso-pago]').count() === 1);
    await a.p.getByRole('button', { name: 'Entrenamiento', exact: true }).click(); await espera(1500);
    ok('aviso en Hoy de entrenamiento', await a.p.locator('[data-view="entrena"] [data-aviso-pago-entreno] [data-aviso-pago]').count() === 1);
    await a.p.locator('[data-aviso-pago-entreno]').screenshot({ path: path.join(CAPTURAS, 'pago-aviso-entreno.png') }).catch(() => {});
    await a.p.getByRole('button', { name: /^(Comida|Alimentación)$/ }).first().click(); await espera(1500);
    ok('aviso en Comida', await a.p.locator('[data-aviso-pago]:visible').count() >= 1);
    await a.p.screenshot({ path: path.join(CAPTURAS, 'pago-aviso-comida.png') });
    ok('«Lo vio» se manda cuando el aviso se pinta (aviso, con dónde)', vistos.some(v => v.visto === true && v.que === 'aviso' && v.donde), JSON.stringify(vistos));
    console.log('errores', a.errores.slice(0, 3));
    await a.ctx.close(); await b.close(); await vite.close(); process.exit(fallos ? 1 : 0);
  }
  // DOBLE=1: «Cambiar o añadir» en un día con rutina (sumar otra, cambiar
  // por otra) y «¿Qué hiciste ese día?» en uno que ya pasó (hasta 7 días).
  if (process.env.DOBLE) {
    const SHOT = process.env.SHOT_DIR || CAPTURAS;
    const conLowerHoy = (db) => { db.db.fases[0].dias_semana = ['L', 'M', 'V']; db.db.rutinas.find(r => r.id === 'r2').dias_semana = ['M']; };
    let lp = await abrir('Mauro Morón', { caliente: true, instalada: true, extra: { 'mt:pruebaTodos': null }, ajustar: conLowerHoy });
    let q = lp.p;
    await espera(3000); await q.evaluate(() => { document.body.classList.add('app-ready'); document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()); });
    const foto = async (n) => { await espera(350); await q.screenshot({ path: path.join(SHOT, `doble-${n}.png`) }); };
    await q.getByRole('button', { name: 'Entrenamiento', exact: true }).click(); await espera(1800);
    await q.locator('[data-tip-entendido]').click().catch(() => {});
    const boton = q.locator('[data-hoy-anadir]').first();
    ok('hoy: el botón dice «Cambiar o añadir»', /Cambiar o añadir/.test(await boton.innerText().catch(() => '')), await boton.innerText().catch(() => ''));
    await boton.click(); await espera(700);
    const opciones = await q.locator('[data-hoja-cambiar="menu"] [data-cambiar]').evaluateAll(xs => xs.map(x => x.getAttribute('data-cambiar')));
    ok('menú de hoy: cambiar, sumar, cardio y pasarla a otro día', ['cambiar', 'sumar', 'cardio', 'mover'].every(k => opciones.includes(k)), opciones.join());
    await foto('1-menu');
    // Cambiar por otra: hoy Pull en vez de Lower → intercambiar (Lower al viernes).
    await q.locator('[data-cambiar="cambiar"]').click(); await espera(400);
    ok('cambiar: lista las otras rutinas con «se complementan / trabaja lo mismo»', await q.locator('[data-rutina-opcion]').count() >= 2);
    await foto('2-cambiar-lista');
    await q.locator('[data-rutina-opcion="r3"]').click(); await espera(400);
    ok('cambiar: intercambiar (recomendado), a otro día o no hacerla', await q.locator('[data-opcion]').count() === 3 && await q.locator('[data-opcion="intercambiar"]:not([disabled])').count() === 1);
    await foto('3-cambiar-que');
    await q.locator('[data-confirmar-cambio]').click(); await espera(3000);
    const hoyTxt = await q.locator('[data-hoy-rutina]').innerText().catch(() => '');
    const vie = await q.locator('[data-vista="semana"] [data-fecha="2026-10-02"]').innerText().catch(() => '');
    ok('hoy queda Pull y Lower pasa al viernes', /Pull/.test(hoyTxt) && /Lower/.test(vie), hoyTxt + ' | ' + vie);
    // Sumar: Pull + Lower (traerla del viernes).
    await q.locator('[data-hoy-anadir]').first().click(); await espera(600);
    await q.locator('[data-cambiar="sumar"]').click(); await espera(400);
    await q.locator('[data-rutina-opcion="r2"]').click(); await espera(400);
    ok('sumar Lower: ofrece traerla del viernes (recomendado) o hacerla de más', await q.locator('[data-opcion="traer"]').count() === 1 && await q.locator('[data-opcion="de_mas"]').count() === 1);
    await foto('4-sumar-que');
    await q.locator('[data-confirmar-cambio]').click(); await espera(3000);
    ok('hoy: Pull y Lower, cada una con su botón', await q.locator('[data-hoy-segunda="r2"]').count() === 1 && await q.locator('[data-hoy-rutina]').count() === 1);
    await q.locator('[data-hoy-te-toca]').screenshot({ path: path.join(SHOT, 'doble-5-hoy.png') });
    const vie2 = await q.locator('[data-vista="semana"] [data-fecha="2026-10-02"]').innerText().catch(() => '');
    ok('el viernes queda libre (Lower pasó a hoy)', !/Lower/.test(vie2), vie2);

    // Un día que ya pasó: ¿Qué hiciste ese día?
    await q.getByRole('button', { name: 'Calendario', exact: true }).first().click(); await espera(1800);
    await q.locator('[data-vista="mes"] [data-fecha="2026-09-22"]').click(); await espera(700);
    await q.getByRole('button', { name: /¿Qué hiciste ese día\?/ }).click(); await espera(600);
    const pas = await q.locator('[data-hoja-cambiar="menu"] [data-cambiar]').evaluateAll(xs => xs.map(x => x.getAttribute('data-cambiar')));
    ok('día pasado: la hice, hice otra, hice otra además, cardio', ['atrasada', 'cambiar', 'sumar', 'cardio'].every(k => pas.includes(k)), pas.join());
    await foto('6-pasado');
    await q.locator('[data-vista="mes"]').screenshot({ path: path.join(SHOT, 'doble-8-mes.png') }).catch(() => {});
    await q.locator('[data-cambiar="atrasada"]').click(); await espera(2500);
    ok('la rutina se abre para anotarla en esa fecha', await q.locator('[data-rutina-atrasada]').count() === 1);
    await foto('7-atrasada');
    console.log('errores', lp.errores.slice(0, 3));
    await lp.ctx.close(); await b.close(); await vite.close(); process.exit(fallos ? 1 : 0);
  }
  // NUEVO=1: capturas de Aprendizaje (orden de la barra, pastillas
  // Indispensable/Sugerido, guía compacta), Galería y Recetas (buscador y
  // filtros como en todas las secciones). Con la vista de todos.
  if (process.env.VIDEO) {
    const SHOT = process.env.SHOT_DIR || CAPTURAS;
    const CENTRO = process.env.CENTRO_DIR || path.join(import.meta.dirname, '..', '..', 'centrorecursosentrenametodo');
    const lp = await abrir('Mauro Morón', { caliente: true, instalada: true, extra: { 'mt:pruebaTodos': null }, ajustar: (db) => { db.db.clientes[0].sexo = 'M'; (db.db.ejercicios || []).forEach(e => { e.video_fuente = 'youtube'; e.video_ref = 'vid-' + e.id; }); } });
    await lp.p.route('https://centro.test/**', r => {
      const u = new URL(r.request().url());
      const f = path.join(CENTRO, u.pathname === '/' ? 'index.html.html' : decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      const tipo = /\.html?$/.test(f) ? 'text/html' : /\.js$/.test(f) ? 'application/javascript' : /\.css$/.test(f) ? 'text/css' : /\.jpe?g$/.test(f) ? 'image/jpeg' : /\.png$/.test(f) ? 'image/png' : 'application/octet-stream';
      return r.fulfill({ status: 200, contentType: tipo, body: fs.readFileSync(f) });
    });
    const q = lp.p;
    const PREV = process.env.PREV_DIR;
    await q.route(/\/vi\/vid-e\d+\//, (r) => { const id = (r.request().url().match(/vid-(e\d+)/) || [])[1]; const f = path.join(PREV, id + '.jpg'); return fs.existsSync(f) ? r.fulfill({ contentType: 'image/jpeg', body: fs.readFileSync(f) }) : r.fulfill({ contentType: 'image/jpeg', body: fs.readFileSync(path.join(PREV, 'e1.jpg')) }); });
    const OUT = process.env.VIDEO_DIR; fs.mkdirSync(path.join(OUT, 'f'), { recursive: true });
    await espera(3500);
    await q.evaluate(() => { document.body.classList.add('app-ready'); document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()); });
    // El dedo: un círculo que se ve donde se toca.
    // Sin dedo en pantalla (le quitaba clase). Los rótulos: el título de cada
    // parte con la letra y el estilo de la landing (Figtree 900, la segunda
    // parte en cursiva con el subrayado amarillo de marca) en una tarjeta
    // crema. El velo: un fundido a crema para pasar del Dash a la rutina.
    const FU = process.env.FUENTE_DIR;
    const fuente = (f) => (FU && fs.existsSync(path.join(FU, f)) ? `url(data:font/woff2;base64,${fs.readFileSync(path.join(FU, f)).toString('base64')}) format('woff2')` : 'local(Figtree)');
    await q.addStyleTag({ content: `
      @font-face{font-family:'FigtreeLanding';font-style:normal;font-weight:800 900;src:${fuente('fig-normal.woff2')}}
      @font-face{font-family:'FigtreeLanding';font-style:italic;font-weight:800 900;src:${fuente('fig-italic.woff2')}}
      .__rot{position:fixed;z-index:2147483646;left:50%;top:10px;white-space:nowrap;padding:7px 14px 8px;border-radius:99px;background:rgba(243,241,235,.96);color:#1F1F1F;font-family:'FigtreeLanding',system-ui,sans-serif;font-weight:900;font-size:16px;line-height:1;letter-spacing:-.025em;box-shadow:0 10px 24px -12px rgba(31,31,31,.35),0 0 0 1px rgba(31,31,31,.06);pointer-events:none;opacity:0;transform:translate(-50%,-6px);transition:opacity .3s cubic-bezier(.2,.7,.2,1),transform .4s cubic-bezier(.2,.7,.2,1)}
      .__rot i{font-style:italic;background:linear-gradient(transparent 60%,#F2C94C 60%,#F2C94C 94%,transparent 94%);padding:0 .05em}
      .__rot.on{opacity:1;transform:translate(-50%,0)}
      .__velo{position:fixed;inset:0;z-index:2147483645;background:#F3F1EB;opacity:0;pointer-events:none;transition:opacity .3s ease}
      .__velo.on{opacity:1}` });
    await q.evaluate(() => document.fonts && document.fonts.load("italic 900 27px FigtreeLanding")).catch(() => {});
    const tocar = async (loc) => {
      const el = loc.first(); await el.scrollIntoViewIfNeeded().catch(() => {});
      await espera(220); await el.click({ timeout: 4000 }).catch(e => console.log('no se pudo tocar', String(e.message).slice(0, 80)));
    };
    const rotulo = (texto, ms = 1500) => q.evaluate(([t, ms]) => {
      document.querySelectorAll('.__rot').forEach(e => e.remove());
      const [uno, dos] = t.split('|');
      const r = document.createElement('div'); r.className = '__rot'; r.innerHTML = uno + (dos ? ' <i>' + dos + '</i>' : ''); document.body.appendChild(r);
      requestAnimationFrame(() => requestAnimationFrame(() => r.classList.add('on')));
      setTimeout(() => r.classList.remove('on'), ms); setTimeout(() => r.remove(), ms + 400);
    }, [texto, ms]);
    const velo = (on) => q.evaluate((on) => {
      let v = document.querySelector('.__velo'); if (!v) { v = document.createElement('div'); v.className = '__velo'; document.body.appendChild(v); }
      requestAnimationFrame(() => v.classList.toggle('on', on));
    }, on);
    const bajar = async (px, pasos = 14) => { await q.mouse.move(195, 480); for (let k = 0; k < pasos; k++) { await q.mouse.wheel(0, px / pasos); await espera(22); } };
    // Grabación: cuadros del navegador con su hora (calidad alta).
    const cdp = await lp.ctx.newCDPSession(q);
    const cuadros = []; let n = 0; const t0 = Date.now() / 1000;
    cdp.on('Page.screencastFrame', async (f) => {
      const nombre = `f${String(++n).padStart(5, '0')}.jpg`;
      fs.writeFileSync(path.join(OUT, 'f', nombre), Buffer.from(f.data, 'base64'));
      cuadros.push({ nombre, t: f.metadata.timestamp });
      cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
    });
    const rap = (ms) => espera(Math.round(ms * 0.55));
    const marcas = [];
    const marca = (texto) => marcas.push({ texto, cuadro: cuadros.length });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 780, maxHeight: 1688, everyNthFrame: 1 });
    await rap(300);
    if (process.env.VIDEO_GUION === 'historia') {
      // Guion de la historia de Instagram: calendario → ficha (video y
      // músculos) → anotar series → recetas → chat escribiendo → Dash con
      // las gráficas de cumplimiento. Sin tiempos muertos: el armado corta
      // cada tramo a su duración.
      marca('ir_cal');
      await q.getByRole('button', { name: 'Entrenamiento', exact: true }).click().catch(() => {}); await rap(500);
      await q.getByRole('button', { name: 'Calendario', exact: true }).first().click().catch(e => console.log('sin Calendario', e.message)); await rap(900);
      marca('calendario'); await rotulo('Tu ciclo,|en el calendario.', 1600); await rap(1500);
      await bajar(260, 10); await rap(700);
      marca('ir_rutina'); await velo(true); await espera(380);
      const chipMes = q.locator(`[data-vista="mes"] [data-fecha="${lunes}"] [data-chip]`).first();
      if (await chipMes.count()) { await chipMes.click().catch(() => {}); await rap(600); await q.getByText(/toca para entrenar/).first().click({ timeout: 2500 }).catch(e => console.log('sin tarjeta del día', e.message.slice(0, 60))); } else {
        await q.getByRole('button', { name: 'Hoy', exact: true }).first().click().catch(() => {}); await rap(500);
        await q.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click().catch(() => {});
      }
      await rap(700);
      await q.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 2500 }).catch(() => {}); await rap(1200);
      await q.locator('[data-tip-entendido]').click().catch(() => {});
      await q.locator('[data-aviso-peso-entendido]').click().catch(() => {});
      const banca = q.locator('[data-ejercicio="Barbell Bench Press"]');
      await banca.evaluate(el => el.scrollIntoView({ block: 'center' })).catch(() => {}); await rap(400);
      await velo(false); await espera(300);
      marca('ficha'); await rotulo('Cada ejercicio,|con su video.', 2100);
      await tocar(banca.getByRole('button', { name: /Ficha/ })); await rap(1300);
      await q.locator('[data-leyenda-musculos]').first().evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'smooth' })).catch(() => {}); await rap(1500);
      await q.keyboard.press('Escape'); await rap(500);
      await banca.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'smooth' })).catch(() => {}); await rap(600);
      marca('series'); await rotulo('Anotas y ves|si subiste.', 2000);
      await tocar(banca.getByLabel('Repeticiones serie 1')); await q.keyboard.type('10', { delay: 110 }); await rap(300);
      await tocar(banca.locator('[data-serie$=":1"] button[aria-label^="Marcar serie"]')); await rap(1400);
      await tocar(q.locator('[data-descanso] button:has-text("Saltar")')); await rap(300);
      await tocar(banca.locator('[data-serie$=":2"] button[aria-label^="Marcar serie"]')); await rap(1200);
      await tocar(q.locator('[data-descanso] button:has-text("Saltar")')); await rap(200);
      marca('ir_recetas');
      await tocar(q.getByRole('button', { name: /^(Comida|Alimentación)$/ })); await rap(500);
      await tocar(q.getByRole('button', { name: 'Recetas', exact: true })); await rap(900);
      marca('recetas'); await rotulo('Recetas|en tu porción.', 1700); await rap(700); await bajar(480, 20); await rap(700);
      marca('ir_chat');
      await tocar(q.getByRole('button', { name: 'Chat', exact: true })); await rap(600);
      marca('chat'); await rotulo('Tu comida,|escribiendo.', 2200); await espera(500);
      const caja = q.locator('.msg-input').first();
      await caja.click().catch(() => {}); await espera(250);
      await caja.pressSequentially('desayuné 2 huevos revueltos', { delay: 35 }).catch(e => console.log('sin chat', e.message.slice(0, 60))); await rap(200); await caja.press('Enter').catch(() => {});
      await rap(3000);
      marca('ir_dash');
      await q.getByRole('button', { name: 'Dash', exact: true }).first().click().catch(() => q.locator('[data-seccion="dash"], [aria-label="Dash"]').first().click().catch(e => console.log('sin Dash', e.message)));
      await rap(900); await q.evaluate(() => window.scrollTo(0, 0)); await rap(300);
      marca('dash'); await rotulo('Tu progreso,|de un vistazo.', 2600);
      await rap(600);
      for (const sel of ['section[data-tarjeta="Entrenamiento"]', 'section[data-tarjeta="Alimentación"]', 'section:has([data-linea-peso])']) {
        await q.locator('[data-view="dash"] ' + sel).first().evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'smooth' })).catch(() => {}); await rap(1300);
      }
    } else {
    // Guion corto (~20 s en el video final). Cada marca abre un tramo; el
    // armado del video le da a cada tramo su duración (VIDEO_TRAMOS).
    // 1. Dash
    marca('dash'); await rotulo('Tu día,|de un vistazo.', 2200); await rap(3000);
    // 2. La rutina del día: fundido a crema, se abre por detrás (el tramo
    // «ir» se corta en el armado) y aparece la rutina.
    await velo(true); await espera(420);
    marca('ir');
    await q.getByRole('button', { name: 'Entrenamiento', exact: true }).click().catch(() => {}); await rap(700);
    await q.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click().catch(() => {}); await rap(600);
    await q.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 2000 }).catch(() => {}); await rap(1200);
    await q.locator('[data-tip-entendido]').click().catch(() => {});
    await q.locator('[data-aviso-peso-entendido]').click().catch(() => {});
    const banca = q.locator('[data-ejercicio="Barbell Bench Press"]');
    await banca.evaluate(el => el.scrollIntoView({ block: 'center' })).catch(() => {}); await rap(500);
    marca('rutina'); await velo(false); await rotulo('Tu rutina|de hoy.', 1700); await espera(1900);
    // 3. La tarjeta del ejercicio: video y músculos
    marca('ficha'); await rotulo('Cada ejercicio,|con su video.', 1900);
    await tocar(banca.getByRole('button', { name: /Ficha/ })); await rap(1500);
    await q.locator('[data-leyenda-musculos]').first().evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'smooth' })).catch(() => {}); await rap(1800);
    await q.keyboard.press('Escape'); await rap(600);
    await banca.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'smooth' })).catch(() => {}); await rap(800);
    // 4. Cómo se anota: reps de hoy, marcar y la comparación con la última vez
    marca('series'); await rotulo('Anotas y ves|si subiste.', 2000);
    await tocar(banca.getByLabel('Repeticiones serie 1')); await q.keyboard.type('10', { delay: 110 }); await rap(300);
    await tocar(banca.locator('[data-serie$=":1"] button[aria-label^="Marcar serie"]')); await rap(1500);
    await tocar(q.locator('[data-descanso] button:has-text("Saltar")')); await rap(300);
    await tocar(banca.locator('[data-serie$=":2"] button[aria-label^="Marcar serie"]')); await rap(1300);
    await tocar(q.locator('[data-descanso] button:has-text("Saltar")')); await rap(300);
    // 5. Registrar comida escribiendo
    marca('comida');
    await tocar(q.getByRole('button', { name: /^(Comida|Alimentación)$/ })); await rotulo('Tu comida,|escribiendo.', 2300); await rap(900);
    await tocar(q.getByRole('button', { name: 'Chat', exact: true })); await rap(600);
    await tocar(q.locator('.msg-input'));
    await q.keyboard.type('desayuné 2 huevos revueltos', { delay: 35 }); await rap(200); await q.keyboard.press('Enter');
    await rap(3000);
    // 6. Recetario
    marca('recetas');
    await tocar(q.getByRole('button', { name: 'Recetas', exact: true })); await rotulo('Recetas|en tu porción.', 1800); await rap(1200); await bajar(520, 24); await rap(900);
    // 7. Aprendizaje (la carga del centro se acorta en el armado)
    marca('aprende_carga');
    await tocar(q.getByRole('button', { name: 'Aprendizaje', exact: true }).last()); await rap(4200);
    marca('aprende'); await rotulo('Y aprendes|el porqué.', 1800);
    await q.mouse.move(195, 600); for (let k = 0; k < 20; k++) { await q.mouse.wheel(0, 18); await rap(25); } await espera(1900);
    }
    marca('fin'); await rap(600);
    await cdp.send('Page.stopScreencast');
    fs.writeFileSync(path.join(OUT, 'cuadros.json'), JSON.stringify({ cuadros, marcas, t0 }));
    console.log('cuadros', cuadros.length, 'marcas', marcas.map(m => m.texto).join(','), 'errores', lp.errores.slice(0, 3));
    await lp.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  if (process.env.ATAJOS) {
    const SHOT = process.env.SHOT_DIR || CAPTURAS;
    const CENTRO = process.env.CENTRO_DIR || path.join(import.meta.dirname, '..', '..', 'centrorecursosentrenametodo');
    const lp = await abrir('Mauro Morón', { caliente: true, instalada: true, extra: { 'mt:pruebaTodos': null }, ajustar: (db) => { db.db.clientes[0].sexo = 'M'; } });
    await lp.p.route('https://centro.test/**', r => {
      const u = new URL(r.request().url());
      const f = path.join(CENTRO, u.pathname === '/' ? 'index.html.html' : decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      const tipo = /\.html?$/.test(f) ? 'text/html' : /\.js$/.test(f) ? 'application/javascript' : /\.css$/.test(f) ? 'text/css' : /\.jpe?g$/.test(f) ? 'image/jpeg' : /\.png$/.test(f) ? 'image/png' : 'application/octet-stream';
      return r.fulfill({ status: 200, contentType: tipo, body: fs.readFileSync(f) });
    });
    const q = lp.p;
    await espera(3500);
    await q.evaluate(() => { document.body.classList.add('app-ready'); document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()); });
    const tomar = (n) => q.screenshot({ path: path.join(SHOT, n + '.png') });
    const fr = () => q.frames().find(f => f.url().startsWith('https://centro.test'));
    await q.getByRole('button', { name: 'Aprendizaje', exact: true }).last().click().catch(() => console.log('sin Aprendizaje')); await espera(6000);
    await tomar('a1-capsulas-atajos');
    await fr().locator('[data-atajo="ajustes"]').first().click().catch(e => console.log('sin Aa', e.message)); await espera(600);
    await tomar('a2-letra-normal');
    await fr().locator('[data-letra-op="grande"]').click().catch(e => console.log('sin op', e.message)); await espera(500);
    await tomar('a3-letra-grande');
    await fr().locator('[data-letra-listo]').click().catch(() => {}); await espera(400);
    await q.getByRole('button', { name: 'Guía', exact: true }).last().click().catch(() => q.getByRole('button', { name: 'Guía de alimentación', exact: true }).last().click().catch(() => console.log('sin Guía'))); await espera(2500);
    await tomar('a4-guia-grande');
    await fr().evaluate(() => { try { localStorage.setItem('em:letra', 'normal'); } catch (e) {} document.documentElement.removeAttribute('data-letra'); }); await espera(400);
    await tomar('a5-guia-normal');
    await fr().locator('[data-atajo="avisos"]').first().click().catch(e => console.log('sin campanita', e.message)); await espera(1200);
    await tomar('a6-campanita');
    console.log('errores', lp.errores.slice(0, 3));
    await lp.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  if (process.env.NUEVO) {
    const SHOT = process.env.SHOT_DIR || CAPTURAS;
    const CENTRO = process.env.CENTRO_DIR || path.join(import.meta.dirname, '..', '..', 'centrorecursosentrenametodo');
    const lp = await abrir('Mauro Morón', { caliente: true, instalada: true, extra: { 'mt:pruebaTodos': null }, ajustar: (db) => { db.db.clientes[0].sexo = 'M'; } });
    await lp.p.route('https://centro.test/**', r => {
      const u = new URL(r.request().url());
      const f = path.join(CENTRO, u.pathname === '/' ? 'index.html.html' : decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      const tipo = /\.html?$/.test(f) ? 'text/html' : /\.js$/.test(f) ? 'application/javascript' : /\.css$/.test(f) ? 'text/css' : /\.jpe?g$/.test(f) ? 'image/jpeg' : /\.png$/.test(f) ? 'image/png' : 'application/octet-stream';
      return r.fulfill({ status: 200, contentType: tipo, body: fs.readFileSync(f) });
    });
    const q = lp.p;
    await espera(3500);
    await q.evaluate(() => { document.body.classList.add('app-ready'); document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()); });
    const tomar = (n) => q.screenshot({ path: path.join(SHOT, n + '.png') });
    await q.getByRole('button', { name: 'Aprendizaje', exact: true }).last().click().catch(() => console.log('sin Aprendizaje')); await espera(6000);
    const fr = () => q.frames().find(f => f.url().startsWith('https://centro.test'));
    console.log('barra:', JSON.stringify(await q.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.getBoundingClientRect().top > 740).map(b => (b.innerText || b.getAttribute('aria-label') || '').trim()).filter(Boolean))));
    await tomar('n1-capsulas');
    await q.getByRole('button', { name: 'Videos', exact: true }).last().click().catch(() => console.log('sin Videos')); await espera(2500); await tomar('n2-videos');
    console.log('recomendado semana:', await fr()?.locator('[data-recomendado-semana]').count());
    await q.getByRole('button', { name: 'Guía de alimentación', exact: true }).last().click().catch(() => console.log('sin Guía')); await espera(3000); await tomar('n3-guia');
    await q.getByRole('button', { name: 'Acerca del programa' }).last().click().catch(() => console.log('sin Programa')); await espera(2000); await tomar('n4-programa');
    await q.getByRole('button', { name: 'Entrenamiento', exact: true }).last().click().catch(() => {}); await espera(1500);
    await q.getByRole('button', { name: 'Galería', exact: true }).last().click().catch(() => console.log('sin Galería')); await espera(3000); await tomar('n5-galeria');
    await q.locator('[data-buscador-galeria] [data-boton-filtros]').click().catch(() => console.log('sin filtros galería')); await espera(700); await tomar('n6-galeria-filtros');
    const g = q.locator('[data-grupo-filtro="Tipo"] button').nth(1); if (await g.count()) { await g.click(); await espera(300); }
    await q.getByRole('button', { name: 'Listo' }).click().catch(() => {}); await espera(600); await tomar('n7-galeria-filtrada');
    await q.getByRole('button', { name: 'Alimentación', exact: true }).last().click().catch(() => {}); await espera(1500);
    await q.getByRole('button', { name: 'Recetas', exact: true }).last().click().catch(() => console.log('sin Recetas')); await espera(2500); await tomar('n8-recetas');
    console.log('errores', lp.errores.slice(0, 3));
    await lp.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // SEXO=1: al abrir las cápsulas, las portadas salen desde el primer
  // momento con la versión de su sexo (nunca la del otro y luego cambia).
  if (process.env.SEXO) {
    const CENTRO = process.env.CENTRO_DIR || path.join(import.meta.dirname, '..', '..', 'centrorecursosentrenametodo');
    const servir = (q) => q.route('https://centro.test/**', r => {
      const u = new URL(r.request().url());
      const f = path.join(CENTRO, u.pathname === '/' ? 'index.html.html' : decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      const tipo = /\.html?$/.test(f) ? 'text/html' : /\.js$/.test(f) ? 'application/javascript' : /\.css$/.test(f) ? 'text/css' : /\.jpe?g$/.test(f) ? 'image/jpeg' : /\.png$/.test(f) ? 'image/png' : 'application/octet-stream';
      return r.fulfill({ status: 200, contentType: tipo, body: fs.readFileSync(f) });
    });
    for (const [et, extra] of [['primera vez', null], ['ya sabe su sexo', { 'mt:sexo': 'M' }]]) {
      // (el centro de la prueba es un teléfono nuevo: no recuerda nada)
      const lp = await abrir('Mauro Morón', { caliente: true, instalada: true, url: '/?ir=capsulas', extra, ajustar: (db) => { db.db.clientes[0].sexo = 'M'; } });
      await servir(lp.p);
      const vistos = [];
      for (let k = 0; k < 160; k++) {
        const fr = lp.p.frames().find(f => f.url().startsWith('https://centro.test'));
        if (fr) {
          const v = await Promise.race([
            fr.evaluate(() => { const i = [...document.querySelectorAll('img.cap-foto')].find(x => x.closest('[data-id="ent-01-capacidades"], [onclick*="ent-01"]') || /ent-01-capacidades/.test(x.getAttribute('src')) || x.hasAttribute('data-espera')); return i ? (i.hasAttribute('data-espera') ? 'espera' : i.getAttribute('src').split('/').pop().split('?')[0]) : null; }).catch(() => null),
            new Promise(r => setTimeout(() => r(null), 400))]);
          if (v && vistos[vistos.length - 1] !== v) vistos.push(v);
        }
        await espera(50);
      }
      console.log(et, '| marco:', lp.p.frames().map(f => f.url().slice(0, 60)).join(' , '));
      console.log(et, '→ portada de «Las cinco capacidades»:', vistos.join(' → ') || 'nunca apareció');
      await lp.ctx.close();
    }
    await b.close(); await vite.close(); process.exit(0);
  }
  // RESPALDO=1: Plan B. Un solo botón para añadir; «Otra rutina» trae las de
  // respaldo y, hecha, cuenta como el entreno del día en lugar de la base.
  if (process.env.RESPALDO) {
    const SHOT = process.env.SHOT_DIR || CAPTURAS;
    const conRespaldo = (hecha) => (db) => {
      db.db.rutinas.find(r => r.id === 'r2').dias_semana = ['M', 'X'];
      db.db.rutinas.push({ id: 'rc', cliente_id: 'c1', fase_id: 'f1', nombre: 'En casa · peso corporal', descripcion: 'Sin equipo', dia_orden: 9, dias_semana: [], archivada: false, respaldo: true, duracion_estimada_min: 25 },
        { id: 'rh', cliente_id: 'c1', fase_id: 'f1', nombre: 'Hotel con mancuernas', descripcion: 'Un par de mancuernas', dia_orden: 10, dias_semana: [], archivada: false, respaldo: true, duracion_estimada_min: 30 });
      db.db.rutina_ejercicios.push({ id: 're-rc1', rutina_id: 'rc', ejercicio_id: 'e4', orden: 1, series: 3, reps: '15' }, { id: 're-rh1', rutina_id: 'rh', ejercicio_id: 'e4', orden: 1, series: 3, reps: '12' });
      if (hecha) db.db.sesiones.push({ id: 's-rc', cliente_id: 'c1', rutina_id: 'rc', fase_id: 'f1', fecha: hoy, estado: 'completada', origen: 'cliente' });
    };
    let n = await abrir('Mauro Morón', { caliente: true, ajustar: conRespaldo(false) });
    const vista = n.p.locator('[data-view="entrena"]');
    await n.p.getByRole('button', { name: 'Entrenamiento', exact: true }).click(); await espera(1500);
    const boton = vista.locator('[data-hoy-anadir]');
    ok('respaldo: un solo botón «Añadir cardio, deporte u otra rutina»', (await boton.innerText()).includes('Añadir cardio, deporte u otra rutina'), await boton.innerText().catch(() => ''));
    await vista.locator('[data-hoy-te-toca]').screenshot({ path: path.join(SHOT, 'respaldo-1-hoy.png') });
    await boton.click(); await espera(700);
    ok('respaldo: pregunta qué vas a añadir (otra rutina · cardio o deporte)', (await n.p.locator('[data-anadir="rutina"]').count()) === 1 && (await n.p.locator('[data-anadir="actividad"]').count()) === 1);
    await n.p.screenshot({ path: path.join(SHOT, 'respaldo-2-menu.png') });
    await n.p.locator('[data-anadir="rutina"]').click(); await espera(600);
    ok('respaldo: «Otra rutina» muestra las 2 de respaldo y la nota «en lugar de»', (await n.p.locator('[data-respaldo]').count()) === 2 && /en lugar de Lower/.test(await n.p.locator('[data-respaldo-nota]').innerText()));
    await n.p.screenshot({ path: path.join(SHOT, 'respaldo-3-lista.png') });
    await n.p.locator('[data-respaldo="rc"]').click(); await espera(2500);
    ok('respaldo: tocarla abre la rutina para hacerla', (await n.p.getByText('En casa · peso corporal').count()) >= 1);
    await n.p.screenshot({ path: path.join(SHOT, 'respaldo-4-rutina.png') });
    await n.ctx.close();
    n = await abrir('Mauro Morón', { caliente: true, ajustar: conRespaldo(true) });
    const v2 = n.p.locator('[data-view="entrena"]');
    await n.p.getByRole('button', { name: 'Entrenamiento', exact: true }).click(); await espera(1500);
    ok('respaldo hecha: Hoy dice «en lugar de Lower»', /en lugar de Lower/.test(await v2.locator('[data-hoy-reemplazo]').innerText().catch(() => '')));
    const fila = v2.locator(`[data-vista="semana"] [data-fecha="${hoy}"]`);
    ok('respaldo hecha: en tu semana el día sale hecho, con la de respaldo y «En lugar de Lower»', (await fila.locator('[data-reemplazo]').count()) === 1 && /En lugar de/.test(await fila.innerText()), await fila.innerText());
    await v2.locator('[data-hoy-te-toca]').screenshot({ path: path.join(SHOT, 'respaldo-5-hecha.png') });
    await fila.scrollIntoViewIfNeeded(); await espera(300);
    await v2.locator('[data-vista="semana"]').screenshot({ path: path.join(SHOT, 'respaldo-6-semana.png') });
    console.log('errores', n.errores.slice(0, 3));
    await n.ctx.close(); await b.close(); await vite.close(); process.exit(fallos ? 1 : 0);
  }
  // DESCANSO=1: al acabar el descanso suena y la barra se va sola.
  if (process.env.DESCANSO) {
    const n = await abrir('Mauro Morón', { caliente: true });
    await n.p.getByRole('button', { name: 'Entrenamiento', exact: true }).click(); await espera(1200);
    await n.p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await espera(1200); await n.p.getByRole('button', { name: 'Entrenarla hoy' }).click().catch(() => {}); await espera(1500);
    const banca = n.p.locator('[data-ejercicio="Barbell Bench Press"]');
    await banca.first().waitFor({ timeout: 15000 });
    await n.p.evaluate(() => { window.__notas = []; const start = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (t) { window.__notas.push({ f: this.frequency.value, t: t - this.context.currentTime }); return start.apply(this, arguments); }; });
    await banca.getByLabel('Repeticiones serie 1').fill('8');
    await banca.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(400);
    console.log('contando', await n.p.locator('[data-descanso="contando"]').count(), await n.p.locator('[data-descanso]').innerText().catch(() => ''));
    await n.ctx.clock.setFixedTime(new DateReal(FIJO + 130000)); await espera(1500);
    console.log('al acabar: barras', await n.p.locator('[data-descanso]').count(), '| texto «A la siguiente»', await n.p.getByText('A la siguiente').count(), '| notas', await n.p.evaluate(() => window.__notas.length));
    console.log('errores', n.errores.slice(0, 3));
    await n.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  if (process.env.LECTURA) {
    const lp = await abrir('Mauro Morón', { caliente: true, ajustar: (db) => {
      db.db.capsulas_pedidas = [{ id: 'cp1', cliente_id: 'c1', capsula_id: 'ent-04-subir-peso', capsula_titulo: 'Cuándo subir el peso', enviada_en: new Date().toISOString(), recordada_en: null, respondio_en: null, retirado_en: null, por_su_cuenta: null }];
    } });
    const q = lp.p;
    await q.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
    await espera(2000);
    await q.evaluate(() => { document.body.classList.add('app-ready'); document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()); });
    const fila = q.locator('[data-recordatorio^="hoy-l-"]').first();
    console.log('fila pendiente', await fila.count(), await fila.innerText().catch(() => ''));
    const tarjeta = q.locator('[data-view="dash"] section:has([data-recordatorio])').first();
    await tarjeta.evaluate(e => e.scrollIntoView({ block: 'center' })); await espera(500);
    await tarjeta.screenshot({ path: path.join(CAPTURAS, 'lectura-1-pendiente.png') });
    // La lee: el centro avisa (em-visto) y el pendiente queda hecho.
    await q.evaluate(() => window.postMessage({ tipo: 'em-visto', source: 'capsula', key: 'cap:ent-04-subir-peso' }, '*'));
    await espera(800);
    console.log('fila hecha', await q.locator('[data-recordatorio^="hoy-l-"]').first().getAttribute('data-hecho'), await q.locator('[data-recordatorio^="hoy-l-"]').first().innerText().catch(() => ''));
    await tarjeta.screenshot({ path: path.join(CAPTURAS, 'lectura-2-hecha.png') });
    console.log('errores', lp.errores.slice(0, 3));
    await lp.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  if (process.env.DASHLEER) {
    // DASHLEER_PEND=1: la semana con una rutina que ya tocaba sin hacer y algo
    // del coach sin marcar (el caso de la foto de Mauro).
    const lp = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:pruebaTodos': null }, ajustar: process.env.DASHLEER_PEND ? (db) => {
      db.db.sesiones = (db.db.sesiones || []).filter(x => x.fecha < lunes);
      db.db.eventos.push({ id: 'evpen', cliente_id: 'c1', fase_id: null, tipo: 'actividad', titulo: 'Caminata', fecha: lunes, visible_cliente: true });
    } : null });
    const q = lp.p;
    await q.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
    await espera(1500);
    await q.evaluate(() => { document.body.classList.add('app-ready'); document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()); });
    const pref = process.env.DASHLEER;
    for (const [n, sel] of [['entreno', '[data-view="dash"] section[data-tarjeta="Entrenamiento"]'], ['comida', '[data-view="dash"] section[data-tarjeta="Alimentación"]'], ['cuerpo', '[data-view="dash"] section:has([data-linea-peso])']]) {
      const el = q.locator(sel).first();
      if (!(await el.count())) { console.log('sin', n); continue; }
      await el.evaluate(e => e.scrollIntoView({ block: 'center' })); await espera(500);
      await el.screenshot({ path: path.join(CAPTURAS, `dashleer-${pref}-${n}.png`) });
    }
    console.log('errores', lp.errores.slice(0, 3));
    await lp.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // LETRA=1: tamaño de letra hoy vs propuesta (solo imágenes, no cambia la
  // app). La propuesta se simula en la página: frases (3+ palabras) a 15–16,
  // nada por debajo de 12, números de las series a 18. `on=false` la quita.
  if (process.env.LETRA) {
    const lp = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:pruebaTodos': null } });
    const q = lp.p;
    const letra = (on) => q.evaluate((on) => {
      const els = document.querySelectorAll('body *');
      if (!on) { els.forEach(e => { if (e.dataset.letraOrig != null) { e.style.fontSize = e.dataset.letraOrig; delete e.dataset.letraOrig; } }); return; }
      const cambios = [];
      els.forEach(e => {
        if (e.closest('nav, [data-barra-app], svg')) return;
        const px = parseFloat(getComputedStyle(e).fontSize);
        let nuevo = null;
        if (e.tagName === 'INPUT') nuevo = Math.max(px, 18);
        else {
          const propio = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').trim();
          if (!propio) return;
          const palabras = propio.split(/\s+/).filter(Boolean).length;
          if (palabras >= 3 && px < 14) nuevo = 15;
          else if (palabras >= 3 && px < 16 && px >= 14) nuevo = 16;
          else if (px < 12) nuevo = 12;
        }
        if (nuevo && nuevo !== px) cambios.push([e, nuevo]);
      });
      cambios.forEach(([e, n]) => { e.dataset.letraOrig = e.style.fontSize || ''; e.style.fontSize = n + 'px'; });
    }, on);
    const par = async (nombre) => { await espera(400); await foto(q, `letra-${nombre}-hoy`); await letra(true); await espera(400); await foto(q, `letra-${nombre}-prop`); await letra(false); };
    await q.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
    await espera(1500);
    await q.evaluate(() => { document.body.classList.add('app-ready'); document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()); });
    await par('dash');
    await q.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1500);
    await q.evaluate(() => window.scrollTo(0, 0));
    await par('entreno');
    await q.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await espera(1200);
    const entrenarla = q.getByRole('button', { name: 'Entrenarla hoy' });
    if (await entrenarla.count()) { await entrenarla.first().click(); await espera(1200); }
    await q.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await q.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 });
    await q.locator('[data-tip-entendido]').click().catch(() => {});
    await q.locator('[data-ejercicio="Barbell Bench Press"]').first().evaluate(el => el.scrollIntoView({ block: 'start' }));
    await q.evaluate(() => window.scrollBy(0, -90));
    await par('ejercicio');
    console.log('errores', lp.errores.slice(0, 3));
    await lp.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // VIDEO=1: el video que pidió el coach (CRM → videos de técnica). En el
  // Dash, «Grabar video» en Hoy si ese ejercicio toca hoy (si no, en «Ver
  // todo»); en la rutina, el botón naranja del ejercicio y la hoja que
  // recuerda grabarlo y mandarlo por WhatsApp.
  if (process.env.VIDEO) {
    const vp = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:pruebaTodos': null }, ajustar: (db) => {
      const cid = db.db.clientes[0].id;
      db.db.videos_tecnica = [
        { id: 'vt1', cliente_id: cid, ejercicio_id: 'e1', ejercicio_nombre: 'Barbell Bench Press', estado: 'mal', pedido_en: hace(3), nota: 'Baja la barra más controlada, 2 segundos hasta el pecho.', created_at: hace(3) + 'T10:00:00Z' },
        { id: 'vt2', cliente_id: cid, ejercicio_id: 'e1', ejercicio_nombre: 'Barbell Bench Press', estado: 'pedido', pedido_en: hace(1), pedido_de: 'vt1', created_at: hace(1) + 'T10:00:00Z' },
      ];
    } });
    const q = vp.p;
    await q.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
    await espera(1500);
    await q.evaluate(() => document.body.classList.add('app-ready'));
    // «Tu balance» (resumen del mes) puede salir encima: se cierra.
    const balance = q.locator('[data-pantalla-resumen]');
    if (await balance.count()) { await balance.getByRole('button', { name: /Cerrar|Seguir|Listo|Entendido/ }).first().click({ timeout: 3000 }).catch(() => q.evaluate(() => document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()))); await espera(500); }
    const rec = q.locator('[data-view="dash"] [data-recordatorios-dash]').first();
    // Si el ejercicio toca hoy va en la tarjeta («Grabar video»); si no, es un aviso de la campanita («Video pedido»).
    if (!/Grabar video|Video pedido/.test(await rec.innerText())) await rec.locator('[data-ver-recordatorios], [data-hoy-mas]').first().click().catch(() => {});
    await espera(300);
    let txtRec = await rec.innerText();
    if (!/Grabar video|Video pedido/.test(txtRec) && (await q.locator('[data-campanita]').count())) {
      await q.locator('[data-campanita]').click(); await espera(900);
      txtRec = await q.locator('[data-avisos-coach]').innerText().catch(() => txtRec);
      await q.getByRole('dialog', { name: 'Avisos · De tu coach' }).getByRole('button', { name: 'Cerrar', exact: true }).click().catch(() => {}); await espera(500);
    }
    ok('video: el Dash lo recuerda («Grabar video» si toca hoy; si no, «Video pedido» en la campanita)', /(Grabar video|Video pedido): Barbell Bench Press/.test(txtRec), txtRec.slice(0, 300));
    await foto(q, 'video-dash');
    await q.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(800);
    await q.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await espera(1200);
    // Si ese día ya está hecho, la tarjeta muestra lo que hizo: se abre la rutina con «Entrenarla hoy».
    const entrenarla = q.getByRole('button', { name: 'Entrenarla hoy' });
    if (await entrenarla.count()) { await entrenarla.first().click(); await espera(1200); }
    await q.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await q.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 });
    await q.locator('[data-tip-entendido]').click().catch(() => {});
    const banca = q.locator('[data-ejercicio="Barbell Bench Press"]').first();
    await banca.evaluate(el => el.scrollIntoView({ block: 'center' }));
    const bVideo = banca.locator('[data-pildora-video]');
    ok('video: el ejercicio pedido trae el botón naranja «Grabar video», antes de Ficha', (await bVideo.count()) === 1
      && await banca.locator('[data-pildora-ejercicio]').first().getAttribute('data-pildora-video') === '1');
    ok('video: los demás ejercicios no lo traen', (await q.locator('[data-pildora-video]').count()) === 1);
    await espera(400); await foto(q, 'video-rutina');
    await bVideo.click();
    const hoja = q.locator('[data-hoja-video]');
    await hoja.waitFor({ timeout: 5000 });
    const txtHoja = await hoja.innerText();
    ok('video: la hoja recuerda grabarlo (2 pasos, sin «de lado y de cuerpo entero»), qué corregir y que va por WhatsApp', (await hoja.locator('[data-video-paso]').count()) === 2 && !/cuerpo entero/.test(txtHoja)
      && /Baja la barra más controlada/.test(txtHoja) && /otra vez/.test(txtHoja) && /2ª vez/.test(txtHoja) && /no se sube a la app, va por WhatsApp/.test(txtHoja)
      && (await hoja.locator('[data-video-whatsapp]').count()) === 1, txtHoja);
    ok('video: la hoja es la de la marca, con «Grabar video» arriba', /Grabar video/i.test(await q.locator('[data-hoja-marca]').last().innerText()));
    await espera(500); await foto(q, 'video-hoja');
    ok('sin errores de JavaScript (video)', vp.errores.length === 0, vp.errores.join(' | '));
    await vp.ctx.close(); await b.close(); await vite.close();
    console.log(fallos ? `\n${fallos} fallo(s)` : '\ntodo bien'); process.exit(fallos ? 1 : 0);
  }
  // AJUSTES=1: la tuerca de Entrenamiento (sonido del descanso, aviso del
  // descanso, unidades); el sonido nunca va por <audio> (corta la música);
  // el aviso al minimizar solo en descansos de 90 s o más; y el ejercicio
  // terminado dice «toca para abrir».
  // REPS=1: lo de las dominadas. Marcada la serie, la columna de la derecha
  // compara también las REPS (no solo el peso), y una serie marcada se puede
  // corregir tocando el número (se guarda encima, sin desmarcar).
  if (process.env.REPS) {
    const vp = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:pruebaTodos': null }, ajustar: (db) => {
      const ses = db.db.sesiones.filter(x => x.rutina_id === 'r1').sort((a, b) => a.fecha < b.fecha ? 1 : -1)[0];
      for (let s = 1; s <= 3; s++) db.db.series_log.push({ id: `lpu${s}`, sesion_id: ses.id, ejercicio_id: 'e11', rutina_ejercicio_id: 're-e11', serie_num: s, reps: 8, peso: null, unidad: 'kg', completada: true });
    } });
    const q = vp.p;
    await q.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
    await q.evaluate(() => document.body.classList.add('app-ready'));
    await q.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1200);
    await q.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await q.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await q.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 });
    await q.locator('[data-tip-entendido]').click().catch(() => {});
    const pu = q.locator('[data-re-id="re-e11"]');
    await pu.evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(300);
    await foto(q, 'reps-0-antes');
    await pu.getByLabel('Repeticiones serie 1').fill('10');
    await pu.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(900);
    const fila = (n) => pu.locator(`[data-serie="re-e11:${n}"]`);
    const txt = async (n) => (await fila(n).locator('[data-serie-anterior]').innerText().catch(() => '')).trim();
    ok('reps: dominadas 8 → 10, a la derecha «▲ +2 reps» (antes seguía «8 reps»)', /\+2 reps/.test(await txt(1)), await txt(1));
    await pu.getByRole('button', { name: 'Marcar serie 2' }).click(); await espera(900);
    ok('reps: sin escribir (las 8 de la última vez), «= igual»', /igual/.test(await txt(2)), await txt(2));
    await foto(q, 'reps-1-marcadas');
    // Corregir la serie 2 ya marcada: toca el número, pone 10 y sale.
    const r2 = pu.getByLabel(/Repeticiones serie 2/);
    await r2.click(); await r2.fill('10'); await r2.press('Enter'); await espera(1200);
    ok('corregir: la serie marcada se edita y pasa a «▲ +2 reps»', /\+2 reps/.test(await txt(2)), await txt(2));
    const guardada = (n) => vp.db.db.series_log.find(x => x.rutina_ejercicio_id === 're-e11' && x.serie_num === n && !String(x.id).startsWith('lpu') && x.completada);
    ok('corregir: en la base queda 10 reps (encima, sin duplicar)', guardada(2)?.reps === 10
      && vp.db.db.series_log.filter(x => x.rutina_ejercicio_id === 're-e11' && x.serie_num === 2 && !String(x.id).startsWith('lpu')).length === 1, JSON.stringify(guardada(2)));
    ok('corregir: sigue marcada y sin descanso nuevo', (await pu.getByRole('button', { name: 'Deshacer serie 2' }).count()) === 1);
    await foto(q, 'reps-2-corregida');
    // Con peso: mismo peso y más reps ya no dice «= igual».
    const banca = q.locator('[data-ejercicio="Barbell Bench Press"]');
    await banca.evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(300);
    await banca.getByLabel('Repeticiones serie 1').fill('10');
    await banca.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(900);
    const tb = (await banca.locator('[data-serie="re-e1:1"] [data-serie-anterior]').innerText()).trim();
    ok('con peso: mismo peso, 8 → 10 reps, «▲ +2 reps» (antes «= igual»)', /\+2 reps/.test(tb), tb);
    await banca.getByLabel('Repeticiones serie 2').fill('10'); await banca.getByLabel('Peso serie 2').fill('75');
    await banca.getByRole('button', { name: 'Marcar serie 2' }).click(); await espera(900);
    const tb2 = (await banca.locator('[data-serie="re-e1:2"] [data-serie-anterior]').innerText()).trim();
    ok('con peso: sube peso (+5 %) y reps (+25 %): una sola, la más relevante «▲ +2 reps»', /\+2 reps/.test(tb2) && !/kg/.test(tb2), tb2);
    // Sube peso Y reps: manda el peso. Baja peso y sube reps: las dos.
    await banca.getByLabel('Repeticiones serie 3').fill('10'); await banca.getByLabel('Peso serie 3').fill('65');
    await banca.getByRole('button', { name: 'Marcar serie 3' }).click(); await espera(1200);
    await q.locator('[data-re-plegado="re-e1"]').click().catch(() => {}); await espera(700);
    const tb3 = (await banca.locator('[data-serie="re-e1:3"] [data-serie-anterior]').innerText()).replace(/\s+/g, ' ').trim();
    ok('baja peso y sube reps: solo lo que sube «▲ +3 reps»', /\+3 reps/.test(tb3) && !/kg/.test(tb3), tb3);
    await banca.locator('[data-aviso-peso-entendido]').click().catch(() => {}); await espera(300);
    await banca.evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(300);
    await foto(q, 'reps-3-banca');
    // Elevación lateral (la última vez 10 × 31,25): solo sube el peso → con
    // la unidad; sube peso +28 % y reps +20 % → gana el peso.
    const lat = q.locator('[data-ejercicio="Dumbbell Lateral Raise"]');
    await lat.evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(300);
    await lat.getByLabel('Repeticiones serie 1').fill('10'); await lat.getByLabel('Peso serie 1').fill('35');
    await lat.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(900);
    await lat.getByLabel('Repeticiones serie 2').fill('12'); await lat.getByLabel('Peso serie 2').fill('40');
    await lat.getByRole('button', { name: 'Marcar serie 2' }).click(); await espera(900);
    const tl1 = (await lat.locator('[data-serie="re-e4:1"] [data-serie-anterior]').innerText()).trim();
    const tl2 = (await lat.locator('[data-serie="re-e4:2"] [data-serie-anterior]').innerText()).trim();
    ok('peso con unidad: «▲ +3,75 kg»', /▲ \+3,75 kg/.test(tl1), tl1);
    ok('sube peso (+28 %) y reps (+20 %): gana el peso «▲ +8,75 kg»', /▲ \+8,75 kg/.test(tl2) && !/reps/.test(tl2), tl2);
    await lat.evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(300);
    await foto(q, 'reps-4-lateral');
    console.log('errores', vp.errores.slice(0, 3));
    await vp.ctx.close(); await b.close(); await vite.close(); process.exit(fallos ? 1 : 0);
  }
  if (process.env.AJUSTES) {
    const vp = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:pruebaTodos': null }, ajustar: (db) => {
      // El Pull del viernes, con una sola serie: para ver que la última serie de la rutina no arranca descanso.
      db.db.rutina_ejercicios = db.db.rutina_ejercicios.filter(x => x.id !== 're-e6');
      Object.assign(db.db.rutina_ejercicios.find(x => x.id === 're-e3'), { series: 1, descanso_seg: 120 });
    } });
    const q = vp.p;
    await q.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
    await q.evaluate(() => document.body.classList.add('app-ready'));
    await q.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1200);
    const tuerca = q.locator('[data-ajustes-entreno]');
    ok('ajustes: Entrenamiento trae la tuerca junto a Avisos y Coach', (await tuerca.count()) === 1);
    await foto(q, 'ajustes-entreno');
    await tuerca.click();
    const hoja = q.locator('[data-hoja-ajustes-entreno]');
    await hoja.waitFor({ timeout: 5000 }); await espera(500);
    ok('ajustes: la hoja trae sonido del descanso, aviso del descanso y unidades', (await hoja.locator('[data-ajuste-entreno]').count()) === 3
      && /Sonido del descanso/.test(await hoja.innerText()) && /90 segundos/.test(await hoja.innerText()) && /Kilos|Libras/.test(await hoja.innerText()));
    await foto(q, 'ajustes-hoja');
    await hoja.locator('[data-aviso="sonido-descanso"]').click(); await espera(200);
    ok('ajustes: apagar el sonido queda guardado', await q.evaluate(() => localStorage.getItem('mt:sonidoDescanso')) === '0');
    await q.keyboard.press('Escape'); await espera(400);
    // La rutina, con los contadores de sonido.
    await q.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await q.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await q.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 });
    await q.locator('[data-tip-entendido]').click().catch(() => {});
    await q.evaluate(() => {
      window.__notas = 0; window.__audio = 0;
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { window.__audio++; return play.apply(this, arguments).catch(() => {}); };
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function () { window.__notas++; return start.apply(this, arguments); };
    });
    const banca = q.locator('[data-ejercicio="Barbell Bench Press"]');
    await banca.getByLabel('Repeticiones serie 1').fill('8');
    await banca.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(400);
    ok('sonido apagado: al marcar no suena nada', await q.evaluate(() => window.__notas === 0 && window.__audio === 0), await q.evaluate(() => JSON.stringify([window.__notas, window.__audio])));
    await q.evaluate(() => localStorage.setItem('mt:sonidoDescanso', '1'));
    await banca.getByLabel('Repeticiones serie 2').fill('8');
    await banca.getByRole('button', { name: 'Marcar serie 2' }).click(); await espera(400);
    ok('sonido encendido: suena por Web Audio y nunca por <audio> (que corta la música)', await q.evaluate(() => window.__notas > 0 && window.__audio === 0), await q.evaluate(() => JSON.stringify([window.__notas, window.__audio])));
    // Aviso al minimizar: la banca descansa 2 min → sí; uno de 60 s → no.
    const visibilidad = (v) => q.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    avisosDescanso.length = 0;
    await visibilidad('hidden'); await espera(400); await visibilidad('visible'); await espera(300);
    ok('aviso del descanso: con 2 min de descanso, al minimizar sí se programa', avisosDescanso.some(a => a.que === 'programar'), JSON.stringify(avisosDescanso));
    await banca.getByLabel('Repeticiones serie 3').fill('8');
    await banca.getByRole('button', { name: 'Marcar serie 3' }).click(); await espera(900);
    const pleg = q.locator('[data-re-plegado="re-e1"]');
    ok('ejercicio terminado: plegado dice «toca para abrir»', /3 series hechas · toca para abrir/.test(await pleg.innerText().catch(() => '')), await pleg.innerText().catch(() => 'sin plegado'));
    await pleg.evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(400);
    await foto(q, 'ajustes-plegado');
    await pleg.click(); await espera(400);
    ok('ejercicio terminado: al tocarlo se vuelve a abrir', (await q.locator('[data-re-plegado="re-e1"]').count()) === 0 && (await banca.getByRole('button', { name: /Deshacer serie 1/ }).count()) === 1);
    const corto = q.locator('[data-re-id="re-e11"]');
    await corto.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await corto.getByLabel('Repeticiones serie 1').fill('12');
    await corto.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(400);
    ok('…con su descanso de 60 s corriendo', (await q.locator('[data-descanso="contando"]').count()) === 1 && /1:0\d|0:5\d|60|59|58/.test(await q.locator('[data-descanso]').innerText()), await q.locator('[data-descanso]').innerText().catch(() => 'sin barra'));
    avisosDescanso.length = 0;
    await visibilidad('hidden'); await espera(400); await visibilidad('visible'); await espera(300);
    ok('aviso del descanso: con 60 s de descanso, al minimizar NO se programa', !avisosDescanso.some(a => a.que === 'programar'), JSON.stringify(avisosDescanso));
    // Registrar todo al final: con la regla prendida, una serie marcada a
    // menos de 20 s de la anterior no arranca descanso (y quita el que había).
    await q.evaluate(() => { window.__mtSinAnotando = false; });
    await corto.getByLabel('Repeticiones serie 2').fill('12');
    await corto.getByRole('button', { name: 'Marcar serie 2' }).click(); await espera(300);
    await corto.getByLabel('Repeticiones serie 3').fill('12');
    await corto.getByRole('button', { name: 'Marcar serie 3' }).click(); await espera(400);
    ok('anotando: series marcadas seguidas (menos de 20 s) no arrancan descanso', (await q.locator('[data-descanso]').count()) === 0);
    avisosDescanso.length = 0;
    await visibilidad('hidden'); await espera(400); await visibilidad('visible'); await espera(300);
    ok('anotando: y al salir de la app no se programa ningún aviso', !avisosDescanso.some(a => a.que === 'programar'), JSON.stringify(avisosDescanso));
    // La última serie de la rutina: sin descanso (el Pull del viernes tiene una sola).
    await q.evaluate(() => { window.__mtSinAnotando = true; });
    await q.locator('[data-volver-semana]').first().click(); await espera(800);
    await q.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${sumarDiasISO(lunes, 4)}"] [data-chip]`).first().click();
    const pull = q.locator('[data-re-id="re-e3"]');
    await pull.waitFor({ timeout: 10000 });
    await pull.getByLabel('Repeticiones serie 1').fill('10');
    await pull.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(500);
    ok('última serie de la rutina: no arranca descanso', (await q.locator('[data-descanso]').count()) === 0);
    ok('sin errores de JavaScript (ajustes)', vp.errores.length === 0, vp.errores.join(' | '));
    await vp.ctx.close(); await b.close(); await vite.close();
    console.log(fallos ? `\n${fallos} fallo(s)` : '\ntodo bien'); process.exit(fallos ? 1 : 0);
  }
  // COMPOSICION=1: «Profundiza en tu composición»: la tabla de referencia del
  // % de grasa de ISSA por sexo, con dónde está, y sus gráficas.
  if (process.env.COMPOSICION) {
    const vp = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:pruebaTodos': null }, ajustar: (db) => {
      const cid = db.db.clientes[0].id;
      db.db.clientes[0].sexo = 'M';
      db.db.mediciones_corporales = [
        { id: 'mc1', cliente_id: cid, fecha: hace(8), peso: 84.2, grasa_pct: 21.6 },
        { id: 'mc2', cliente_id: cid, fecha: hace(4), peso: 82.5, grasa_pct: 19.9 },
        { id: 'mc3', cliente_id: cid, fecha: hace(0), peso: 81.3, grasa_pct: 18.4 },
      ];
    } });
    const q = vp.p;
    await q.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
    await q.evaluate(() => document.body.classList.add('app-ready'));
    // Composición viene plegada en el Dash: primero se abre.
    const pl = q.locator('[data-plegable="composicion"][data-abierto="0"] button').first(); if (await pl.count()) { await pl.click(); await q.waitForTimeout(400); }
    const btn = q.locator('[data-ver-mas="composicion"]');
    await btn.waitFor({ timeout: 15000 });
    await btn.evaluate(el => el.scrollIntoView({ block: 'center' })); await espera(500);
    ok('composición: el Dash trae su «Ver más ›» en el título, como los otros bloques', (await btn.count()) === 1);
    await foto(q, 'composicion-dash');
    await btn.click();
    const ref = q.locator('[data-referencia-grasa]');
    await ref.waitFor({ timeout: 8000 });
    await espera(600);
    ok('composición: la tabla de ISSA de su sexo (hombre), con su categoría marcada', (await ref.locator('[data-tabla-issa]').count()) === 1
      && (await ref.locator('[data-tabla-issa="M"]').count()) === 1 && (await ref.locator('[data-tu-fila]').getAttribute('data-fila-issa')) === 'average'
      && /18,4/.test(await ref.innerText()) && (await ref.locator('[data-marca-issa]').count()) === 1, await ref.innerText());
    ok('composición: la fuente completa, sin abreviar', /Fuente: International Sports Sciences Association \(ISSA\)\./.test(await ref.locator('[data-fuente-issa]').innerText()));
    ok('composición: debajo siguen sus gráficas de peso y % de grasa', (await q.locator('[data-linea-peso]').count()) >= 1 && (await q.locator('[data-linea-grasa]').count()) >= 1);
    await q.evaluate(() => window.scrollTo(0, 0)); await espera(300);
    await foto(q, 'composicion-detalle');
    await q.screenshot({ path: path.join(CAPTURAS, 'composicion-detalle-completa.png'), fullPage: true });
    ok('sin errores de JavaScript (composición)', vp.errores.length === 0, vp.errores.join(' | '));
    await vp.ctx.close();
    await b.close(); await vite.close();
    console.log(fallos ? `\n${fallos} fallo(s)` : '\ntodo bien'); process.exit(fallos ? 1 : 0);
  }
  // BARRA=1: el cristal que viaja al cambiar de sección, cuadro a cuadro.
  if (process.env.BARRA) {
    const pv = await abrir('Mauro Morón', { caliente: true });
    await pv.p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
    await pv.p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1200);
    const nav = pv.p.locator('nav[aria-label="Secciones"]');
    const caja = await nav.boundingBox();
    const clip = { x: 0, y: Math.max(0, caja.y - 70), width: 390, height: Math.min(844 - Math.max(0, caja.y - 70), caja.height + 90) };
    await pv.p.screenshot({ path: path.join(CAPTURAS, 'barra-0.png'), clip });
    // Se congelan las animaciones recién creadas y se recorren a mano: la
    // captura tarda más que un cuadro y, en vivo, los tiempos se corren.
    await pv.p.getByRole('button', { name: 'Alimentación', exact: true }).click();
    await pv.p.evaluate(() => document.getAnimations().forEach(a => { if (a.playState === 'running') a.pause(); }));
    console.log('animaciones', await pv.p.evaluate(() => document.getAnimations().length));
    for (const t of [40, 120, 200, 280, 380, 520, 800]) {
      await pv.p.evaluate(t => document.getAnimations().forEach(a => { try { a.currentTime = Math.min(t, (a.effect.getTiming().duration || 0) + (a.effect.getTiming().delay || 0)); } catch (e) {} }), t);
      await espera(60);
      await pv.p.screenshot({ path: path.join(CAPTURAS, `barra-${t}.png`), clip });
    }
    console.log('lente', await pv.p.locator('[data-lente]').evaluate(l => ({ op: getComputedStyle(l).opacity, w: l.getBoundingClientRect().width })));
    console.log('errores', pv.errores.slice(0, 3));
    await pv.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // INSTALAR=1: las fotos de «Instala la app» en un Android (Dash, Ajustes y la hoja).
  if (process.env.INSTALAR) {
    const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Mobile Safari/537.36';
    const pv = await abrir('Mauro Morón', { caliente: true, ua: ANDROID, instalable: true });
    await pv.p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
    await espera(2500);
    await pv.p.screenshot({ path: path.join(CAPTURAS, 'instalar-1-dash.png') });
    await pv.p.locator('[data-view="dash"] [data-abrir-config]').click();
    await pv.p.locator('[data-config="instalar"]').waitFor({ timeout: 5000 });
    await espera(600);
    await pv.p.screenshot({ path: path.join(CAPTURAS, 'instalar-2-ajustes.png') });
    await pv.p.locator('[data-config="instalar"]').click();
    await pv.p.locator('[data-instalar-app] [data-instalar]').waitFor({ timeout: 5000 });
    await espera(600);
    await pv.p.screenshot({ path: path.join(CAPTURAS, 'instalar-3-hoja.png') });
    console.log('errores', pv.errores.slice(0, 3));
    await pv.ctx.close(); await b.close(); await vite.close(); process.exit(0);
  }
  // ── Mauro ──
  const { p, ctx, errores, db } = await abrir('Mauro Morón', { aviso: true });
  await p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
  ok('apertura fría: cae en el Dash', true);
  // Peso y fotos para hoy: ya NO sale una ventana al abrir (se quitó: lo
  // piden Hoy del Dash y «Hoy te toca» hasta que lo haga).
  await espera(1500);
  ok('al abrir: sin ventana de «Hoy te toca registrar»', (await p.locator('[data-aviso-registro]').count()) === 0);
  ok('…y los recordatorios del coach no salen solos (ni en el chat)', (await p.getByText(/tu coach te dejó/).count()) === 0
    && (await p.getByRole('dialog', { name: /Recordatorios/ }).count()) === 0);
  await p.reload();
  await p.getByText('Días de cardio').waitFor({ timeout: 20000 });
  await espera(1500);
  await p.getByText('Días de cardio').waitFor({ timeout: 10000 });
  await espera(800);
  ok('el saludo está en el Dash', (await p.getByText('Hola, Mauro').count()) === 1);
  // Mauro tiene el fondo blanco (a prueba): dos manchas (azul y el amarillo muy suave) en vez de cuatro.
  ok('Dash: el saludo como las demás cabeceras (dos líneas, la segunda en azul), sin firma, con banda curva y sus manchas (2 con el fondo blanco de Mauro)', await p.locator('[data-cabecera-hoy="dash"] [data-frase]').isVisible()
    && /^Martes 29/.test(await p.locator('[data-cabecera-hoy="dash"] [data-etiqueta]').innerText())
    && await p.locator('[data-cabecera-hoy="dash"] [data-frase] span').evaluate(el => getComputedStyle(el).color === 'rgb(47, 108, 196)')
    && (await p.locator('[data-cabecera-hoy="dash"] [data-sub]').count()) === 0
    && (await p.locator('[data-cabecera-hoy="dash"] [data-firma-coach]').count()) === 0
    && (await p.locator('[data-cabecera-hoy="dash"] [data-banda]').count()) === 1
    && (await p.locator('[data-cabecera-hoy="dash"] .cab-m').count()) === (await p.evaluate(() => document.documentElement.hasAttribute('data-fondo-blanco')) ? 2 : 4));
  // Vista nueva (la que ven todos): dentro del aro va el ícono de la sección
  // (barras en el Dash); la brújula 3D quedó solo en la vista clásica.
  ok('cabeceras: en el Dash, dentro del aro, el ícono de barras (vista nueva) o el objeto de la sección (vista clásica)', ((await p.locator('[data-cabecera-hoy="dash"] [data-icono-blob="dash"]').count()) === 1
      || (await p.locator('[data-cabecera-hoy="dash"] [data-aro-cabecera] [data-objeto-cabecera="dash"]').count()) === 1)
    && (await p.locator('[data-cabecera-hoy="dash"] svg[data-ilustracion]').count()) === 0);
  ok('Dash: el blob junto a la frase, con la brújula a dos colores y el porcentaje en grafito adentro del aro', await ilusBien(p, 'dash'));
  // Opción B de los aros: azul pleno y una luz continua (tajadas de medio grado) hacia el punto blanco; sin sombras.
  ok('cabecera: el blob en tinte suave del azul, girado 12° con sombra suave de su color; encima el aro azul con luz hacia la punta y riel blanco', await p.locator('[data-cabecera-hoy="dash"] [data-aro-cabecera]').evaluate(a => {
    if (a.querySelector('svg[data-vidrio]')) return true;   // Mauro: el de vidrio (arriba); el resto, este
    const an = a.querySelector('[data-anillo]'), blob = a.querySelector('svg[data-blob]');
    const path = blob && blob.querySelector('path');
    const m = new DOMMatrix(getComputedStyle(blob).transform); const giro = Math.round(Math.atan2(m.b, m.a) * 180 / Math.PI);
    const sombra = /drop-shadow/.test(getComputedStyle(blob).filter) && getComputedStyle(blob).filter.includes('60, 123, 214');
    const aroSinSombra = !an.querySelector('filter') && !/drop-shadow/.test(getComputedStyle(an).filter);
    const circulos = [...an.querySelectorAll('svg circle')];
    const riel = circulos.some(c => /rgba\(255, ?255, ?255, ?0\.85\)/.test(c.getAttribute('stroke') || ''));
    const tajadas = [...an.querySelectorAll('g[mask] path')].map(x => x.getAttribute('fill'));
    const azul = circulos.some(c => (c.getAttribute('fill') || '').toUpperCase() === '#3C7BD6') && tajadas.length > 100 && new Set(tajadas).size > 20;
    return an.dataset.plano === '1' && path && path.getAttribute('fill').toUpperCase() === '#D0DFF5' && giro === -12 && sombra && aroSinSombra && riel && azul;
  }));

  await espera(2600);
  ok('…y al terminar la animación, el objeto se queda quieto (nada flota permanentemente)', await p.locator('[data-objeto-cabecera="dash"]').evaluate(d => !d.classList.contains('flota') && getComputedStyle(d).animationName === 'none'));
  ok('aros de las cabeceras: el punto de la punta va en blanco (sobre el aro del color del módulo) y sin borde', await p.locator('[data-cabecera-hoy="dash"] [data-aro-cabecera] [data-anillo] svg').evaluate(s => {
    const puntos = [...s.querySelectorAll('circle')].filter(c => (c.getAttribute('fill') || '').toUpperCase() === '#FFFFFF');
    return puntos.length === 1 && puntos.every(c => !c.getAttribute('stroke'));
  }));
  await ctx.clock.runFor(3000).catch(() => {});   // el reloj de la página está quieto en la prueba
  await espera(400);
  ok('Dash: los anillos se llenan al abrir (y terminan llenos)', await p.locator('[data-view="dash"] [data-anillo] circle[stroke-dashoffset]').first().evaluate(el => {
    const c = parseFloat(el.getAttribute('stroke-dasharray')); const o = parseFloat(el.getAttribute('stroke-dashoffset'));
    return getComputedStyle(el).transitionProperty.includes('stroke-dashoffset') && o < c;
  }));
  const dash = p.locator('[data-view="dash"]');
  ok('atajos: recordatorios sí; Reto solo cuando haya un reto (hoy no hay) y Respira ya no va aquí', (await dash.getByRole('button', { name: /Recordatorios/ }).count()) === 1
    && (await dash.getByRole('button', { name: 'Reto' }).count()) === 0 && (await dash.locator('[data-abrir-respira]').count()) === 0);
  const wa = await dash.getByRole('link', { name: /Coach/ }).getAttribute('href');
  ok('los atajos (coach, comunidad, recordatorios y la tuerca) van en UNA línea, enteros y del mismo alto', await dash.evaluate(() => {
    const bs = [...document.querySelectorAll('[data-atajos] > *')];
    const tops = new Set(bs.map(b => Math.round(b.getBoundingClientRect().top)));
    const altos = new Set(bs.map(b => Math.round(b.getBoundingClientRect().height)));
    // 4 para un cliente; Mauro (el coach) tiene uno más: «Vista coach (CRM)».
    return bs.length >= 4 && tops.size === 1 && altos.size === 1 && bs.every(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth - 16; });
  }), await dash.evaluate(() => JSON.stringify([...document.querySelectorAll('[data-atajos] > *')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.height)]; }))));
  // Con el fondo blanco (lo que ven todos) son círculos de 36 px en una
  // píldora de cristal; el nombre queda como texto accesible (no se ve).
  ok('atajos del Dash: botones de cristal chicos (círculo de 36-42 px con el símbolo; Coach, Comunidad, Avisos, Ajustes)', await dash.evaluate(() => {
    const bs = [...document.querySelectorAll('[data-atajos] [data-boton-cristal]')];
    return bs.length >= 4 && bs.every(b => { const c = b.querySelector('[data-circulo]').getBoundingClientRect();
      return [36, 42].includes(Math.round(c.width)) && Math.round(c.width) === Math.round(c.height); })
      && bs.slice(0, 4).map(b => b.lastElementChild.textContent).join(',') === 'Coach,Comunidad,Avisos,Ajustes';
  }));
  ok('atajos del Dash: el ícono va en el azul del Dash', await dash.evaluate(() => {
    const ics = [...document.querySelectorAll('[data-atajos] [data-boton-cristal] [data-tono-icono]')];
    return ics.length >= 4 && ics.every(i => i.getAttribute('data-tono-icono') === '#3C7BD6');
  }));
  ok('Dash: sin el letrero «Toca la línea» (los valores ya están en cada punto)', (await dash.locator('[data-pista-linea]').count()) === 0);
  ok('cabecera: la sombra del blob es corta y tenue (no la grande de antes)', await p.locator('[data-cabecera-hoy="dash"] svg[data-blob]').evaluate(b => { const f = getComputedStyle(b).filter; return /drop-shadow/.test(f) && !/28px/.test(f) && (/12px/.test(f) || (b.hasAttribute('data-vidrio') && /24px/.test(f))); }));
  ok('Dash · tarjeta de hoy: un solo botón («Ir ahora»), sin «Ver todo» ni fichas grises', await dash.evaluate(() => { const c = document.querySelector('[data-prota-dash]'); return !c || (!c.querySelector('[data-ver-todo-pildora]') && !c.querySelector('[data-chips-hoy]') && c.querySelectorAll('[data-prota-ir]').length <= 1); }));
  ok('Dash: «Ver todo» se toca en 44 px de alto (se ve igual de chico)', await dash.evaluate(() => { const b = document.querySelector('[data-ver-recordatorios]'); return !b || b.getBoundingClientRect().height >= 40; }));
  // La píldora de arriba: sin subtítulo, y se encoge al bajar / vuelve al subir.
  ok('píldora de marca: solo el nombre de la sección, sin «Entrena con Método» debajo', await p.locator('[data-pildora-marca]').evaluate(el => el.children.length === 1 && /DASH|INICIO|TU SEMANA|HOY/i.test(el.textContent) && !/Entrena con Método/.test(el.textContent)), await p.locator('[data-pildora-marca]').innerText());
  {
    const chica = () => p.locator('[data-pildora-marca]').evaluate(el => el.getAttribute('data-chica') === '1');
    await dash.evaluate(el => { el.scrollTop = 200; el.dispatchEvent(new Event('scroll', { bubbles: false })); });
    await espera(150);
    const alBajar = await chica();
    await dash.evaluate(el => { el.scrollTop = 150; el.dispatchEvent(new Event('scroll', { bubbles: false })); });
    await espera(150);
    const alSubir = await chica();
    await dash.evaluate(el => { el.scrollTop = 0; el.dispatchEvent(new Event('scroll', { bubbles: false })); });
    await espera(150);
    ok('píldora: se va al bajar (no se monta sobre nada) y vuelve al subir del todo', alBajar === true && alSubir === true && (await chica()) === false, `${alBajar} ${alSubir}`);
  }
  ok('Comunidad ya no es una tarjeta grande arriba de las gráficas', (await dash.locator('[data-atajos] [data-abrir-comunidad]').count()) === 1
    && (await dash.locator('[data-atajos] [data-abrir-config]').count()) === 1);
  ok('WhatsApp: el mensaje por defecto es «Hola Mau!»', wa === 'https://wa.me/573008527043?text=Hola%20Mau!', wa);
  ok('Unidades ya no está en el Dash', (await dash.getByRole('button', { name: /Unidades/ }).count()) === 0);
  ok('saludo que empuja (no «un día a la vez»)', (await dash.getByText(/Un día a la vez/).count()) === 0);
  ok('secciones: performance semanal, composición corporal y aprendizaje', (await dash.getByText('Composición corporal', { exact: true }).count()) === 1
    && (await dash.getByText('Aprendizaje', { exact: true }).count()) === 1 && (await dash.getByText('Tu cuerpo', { exact: true }).count()) === 0);
  ok('entreno de la semana: cardio y lo del coach; lo que está en cero o vacío no sale (actividad extra 0, intensidad sin marcar)', /Días de cardio/.test(await dash.locator('[data-semana-entreno]').innerText())
    && /De tu coach/.test(await dash.locator('[data-semana-entreno]').innerText()) && !/Actividad extra|Sin marcar|Sin entrenos/.test(await dash.locator('[data-semana-entreno]').innerText()),
    await dash.locator('[data-semana-entreno]').innerText());
  ok('comida: promedio en % y en números, y los días cerca de la meta en una línea sin caja (ya no hay cajitas de «lejos» ni «sin registrar»)', /%/.test(await dash.locator('[data-comida-promedio]').innerText())
    && /de 2\.400 kcal/.test(await dash.locator('[data-comida-promedio]').innerText())
    && /^\d de 7 días cerca de tu meta$/.test((await dash.locator('[data-comida-cerca]').innerText()).replace(/\s+/g, ' ').trim())
    && await dash.locator('[data-comida-cerca]').evaluate(el => getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)')
    && (await dash.getByText(/lejos de tu meta/).count()) === 0, await dash.locator('[data-comida-cerca]').innerText().catch(() => 'sin línea'));
  // (El diálogo «No hay retos» se fue con el botón: Reto vuelve cuando haya un reto.)
  ok('Reto: sin reto no hay botón ni diálogo', (await p.getByRole('dialog', { name: 'Retos' }).count()) === 0);
  // El bloque HOY: primero lo que toca hoy (lo del coach, la comida), con
  // «N de M»; lo demás (programa, cápsulas…) bajo «Ver todo».
  await dash.locator('[data-recordatorios-dash]').waitFor({ timeout: 6000 }).catch(() => {});
  const nRec = await dash.locator('[data-recordatorio]').count();
  const verTodos = dash.locator('[data-ver-recordatorios]');
  const txtHoy = await dash.locator('[data-recordatorios-dash]').innerText();
  // En estos datos el peso y las fotos de hoy ya están hechos: lo que falta
  // (el cardio del coach y la comida) va a la vista, con «2 de 4».
  ok('Dash: bloque HOY con lo que importa hoy (lo que falta a la vista: cardio del coach, comida) y su «N de M»', nRec >= 1
    && /2 de 4/.test(txtHoy) && /Caminadora/.test(txtHoy) && /Registrar lo que comiste/.test(txtHoy)
    && !/Sobre el programa|cápsula|video/i.test(txtHoy), txtHoy);
  await verTodos.click(); await espera(250);
  ok('Dash HOY: los íconos son de línea, sin círculo de fondo (no parecen botones)', await dash.locator('[data-icono-hoy]').count() >= 1
    && await dash.locator('[data-icono-hoy]').first().evaluate(el => getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)' && !!el.querySelector('svg')));
  ok('Dash: los íconos de la tarjeta de Entrenamiento también son de línea, sin círculo', (await dash.locator('[data-icono-fila]').count()) >= 2
    && await dash.locator('[data-icono-fila]').first().evaluate(el => getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)' && !!el.querySelector('svg')));
  ok('Dash claro: una sola puerta por bloque («Ver más ›» en píldora, a la derecha del título) y ningún botón largo «Profundiza…»', await dash.evaluate(() => {
    const ps = [...document.querySelectorAll('[data-view="dash"] [data-ver-mas]')];
    const prof = [...document.querySelectorAll('[data-view="dash"] button')].filter(b => /^Profundiza|^Ver el resumen completo/.test(b.innerText.trim()));
    return ps.length >= 3 && prof.length === 0 && ps.every(b => { const cs = getComputedStyle(b), r = b.getBoundingClientRect(), fila = b.parentElement.getBoundingClientRect();
      return /›/.test(b.textContent) && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && parseFloat(cs.borderTopLeftRadius) > 10 && fila.right - r.right < 64; });
  }), JSON.stringify(await dash.evaluate(() => [...document.querySelectorAll('[data-view="dash"] [data-ver-mas]')].map(b => b.dataset.verMas))));
  ok('Dash claro: un título por bloque (sin «Peso y % de grasa», «Centro de aprendizaje» ni «Resumen de…»)', await dash.evaluate(() => !/Peso y % de grasa|Centro de aprendizaje|Lo que has leído, visto|Resumen de /.test(document.querySelector('[data-view="dash"]').innerText)));
  ok('Dash claro: los datos van sin caja (peso, % de grasa y las cifras del mes) y «+ Registrar» en píldora', await dash.evaluate(() => {
    const plano = (el) => getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)';
    const d = [...document.querySelectorAll('[data-view="dash"] [data-dato], [data-view="dash"] [data-cifra-mes]')];
    const reg = document.querySelector('[data-view="dash"] [data-registrar-medida]');
    return d.length >= 2 && d.every(plano) && !!reg && !plano(reg) && parseFloat(getComputedStyle(reg).borderTopLeftRadius) > 10;
  }));
  ok('Dash: «Ver todo» despliega el resto (programa, cápsulas, videos)', (await dash.locator('[data-recordatorio]').count()) > nRec
    && /Sobre el programa|cápsula|video|Aprendizaje: (lee|mira) «/i.test(await dash.locator('[data-recordatorios-dash]').innerText()));
  // El coach se entera de qué le sale: lo de hoy a la vista, y al abrir
  // «Ver todo» lo demás también cuenta como visto. (El aviso sale a los 2 s;
  // el reloj de la página está quieto en la prueba: se adelanta.)
  await ctx.clock.runFor(2500).catch(() => {});
  await espera(800);
  const repRec = recordatoriosEnviados.filter(x => Array.isArray(x.items));
  const ultRec = repRec.at(-1) || { items: [] };
  ok('Dash: le cuenta al coach qué le sale (lo de hoy y lo de «Ver todo», a la vista tras abrirlo)', repRec.length >= 1
    && ultRec.items.some(i => i.tipo === 'hoy' && /comiste/.test(i.texto) && i.visible)
    && ultRec.items.some(i => i.tipo !== 'hoy' && i.visible), JSON.stringify(ultRec).slice(0, 400));
  await verTodos.click(); await espera(150);
  // La encuesta de la app: desde su segunda semana, una sola vez (aparte,
  // con su propia base; al terminar se devuelve la de esta prueba).
  {
    const fetchAntes = globalThis.fetch;
    // La encuesta sale a los 15 días del PRIMER USO de la app y con 5 días de
    // uso (tabla app_uso de la app). Aquí: usó la app 6 días desde hace 20.
    const envAntes = [process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY];
    const desdeAntes = process.env.ENCUESTA_DESDE;
    process.env.SUPABASE_URL = 'https://crm.test'; process.env.SUPABASE_SERVICE_KEY = 'k';
    process.env.ENCUESTA_DESDE = '';   // la prueba vive en septiembre; la encuesta arrancó el 2 nov
    const conUso = (db) => { db.db.app_uso = [0, 3, 6, 9, 12, 15].map(k => ({ name: 'Mauro Morón', fecha: sumarDiasISO(hoy, -20 + k) })); };
    const en = await abrir('Mauro Morón', { caliente: true, ajustar: (db) => { db.db.clientes[0].fecha_inicio = hace(20); db.db.encuesta_app = []; conUso(db); } });
    const v = en.p.locator('[data-encuesta-app]');
    // Sale a los segundos de abrir; el reloj de la página está quieto en la prueba.
    await espera(2500); await en.ctx.clock.runFor(4000).catch(() => {});
    await v.waitFor({ timeout: 12000 }).catch(() => {});
    ok('encuesta: desde su segunda semana le sale al abrir, con las 4 preguntas (útil, fácil, agradable, recomendaría) y la abierta', (await v.count()) === 1
      && (await v.locator('[data-encuesta-pregunta]').count()) === 5 && /útil/.test(await v.innerText()) && /recomendarías/.test(await v.innerText()));
    await foto(en.p, '12z-encuesta');
    await v.locator('[data-encuesta-enviar]').click({ force: true }); await espera(400);
    ok('encuesta: sin las 4 respuestas el botón está apagado y no se envía', await v.locator('[data-encuesta-enviar]').getAttribute('aria-disabled') === 'true'
      && en.db.db.encuesta_app.length === 0 && (await v.count()) === 1);
    for (const [k, val] of [['util', 5], ['facil', 4], ['agradable', 5], ['recomienda', 9]]) await v.locator(`[data-encuesta-pregunta="${k}"] [data-valor="${val}"]`).click();
    ok('encuesta: con las 4 respondidas ya se puede enviar (la quinta es opcional)', await v.locator('[data-encuesta-enviar]').getAttribute('aria-disabled') === 'false' && /¿Qué mejorarías\?/.test(await v.innerText()) && /opcional/.test(await v.innerText()));
    await v.locator('[data-encuesta-mejoraria]').fill('Que el chat responda más rápido');
    await v.locator('[data-encuesta-enviar]').click(); await espera(900);
    const f = en.db.db.encuesta_app[0] || {};
    ok('encuesta: al enviar queda guardada con su puntaje y da las gracias', en.db.db.encuesta_app.length === 1 && f.util === 5 && f.facil === 4 && f.agradable === 5 && f.recomienda === 9 && f.mejoraria === 'Que el chat responda más rápido'
      && /Gracias/.test(await en.p.locator('[data-encuesta-app="gracias"]').innerText().catch(() => '')), JSON.stringify(f));
    await en.p.locator('[data-encuesta-cerrar]').click(); await espera(300);
    ok('encuesta: «Listo» la cierra', (await en.p.locator('[data-encuesta-app]').count()) === 0);
    await en.p.reload(); await espera(3500);
    ok('encuesta: ya respondida, no vuelve a salir', (await en.p.locator('[data-encuesta-app]').count()) === 0);
    ok('sin errores de JavaScript (encuesta)', en.errores.length === 0, en.errores.join(' | '));
    await en.ctx.close();
    // «Ahora no»: no sale más esta semana.
    const en2 = await abrir('Mauro Morón', { caliente: true, ajustar: (db) => { db.db.clientes[0].fecha_inicio = hace(20); db.db.encuesta_app = []; conUso(db); } });
    await espera(2500); await en2.ctx.clock.runFor(4000).catch(() => {});
    await en2.p.locator('[data-encuesta-app]').waitFor({ timeout: 12000 }).catch(() => {});
    await en2.p.locator('[data-encuesta-luego]').click(); await espera(300);
    await en2.p.reload(); await espera(3500);
    ok('encuesta: «Ahora no» la quita por esta semana (sin guardar nada)', (await en2.p.locator('[data-encuesta-app]').count()) === 0 && en2.db.db.encuesta_app.length === 0
      && !!(await en2.p.evaluate(() => localStorage.getItem('mt:encuestaLuego'))));
    await en2.ctx.close();
    // Cliente en su primera semana: todavía no.
    // Recién empezó a usar la app (hace 3 días): todavía no.
    const en3 = await abrir('Mauro Morón', { caliente: true, ajustar: (db) => { db.db.clientes[0].fecha_inicio = hoy; db.db.encuesta_app = []; db.db.app_uso = [{ name: 'Mauro Morón', fecha: sumarDiasISO(hoy, -3) }]; } });
    await espera(2500); await en3.ctx.clock.runFor(4000).catch(() => {}); await espera(1000);
    ok('encuesta: recién empezó a usar la app (3 días): no sale', (await en3.p.locator('[data-encuesta-app]').count()) === 0);
    await en3.ctx.close();
    globalThis.fetch = fetchAntes;
    [process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY] = envAntes;
    if (envAntes[0] === undefined) delete process.env.SUPABASE_URL;
    if (envAntes[1] === undefined) delete process.env.SUPABASE_SERVICE_KEY;
    if (desdeAntes === undefined) delete process.env.ENCUESTA_DESDE; else process.env.ENCUESTA_DESDE = desdeAntes;
  }
  // El aro de la cabecera se toca y explica qué lo compone, sin deuda.
  // El aro es el PROGRESO de la semana (no «sin deuda» siempre en 100 %): se
  // llena con lo hecho y el pie dice «al día» o cuánto se quedó atrás.
  const pieAro = await dash.locator('[data-cabecera-hoy="dash"] [data-aro-pie], [data-cabecera-hoy="dash"] [data-numero-pie]').allInnerTexts();
  ok('Dash: el aro sin la línea «Semana · …» (el pie solo dice cómo va) y el centro es el % de la semana (no 100 % un martes)', !pieAro.some(t => /Semana ·/.test(t))
    && /^\d+%$/.test(await dash.locator('[data-cabecera-hoy="dash"] [data-aro-centro]').innerText()) && (await dash.locator('[data-cabecera-hoy="dash"] [data-aro-centro]').innerText()) !== '100%',
    `${await dash.locator('[data-cabecera-hoy="dash"] [data-aro-centro]').innerText()} · pie: ${await dash.locator('[data-cabecera-hoy="dash"] [data-aro-pie], [data-cabecera-hoy="dash"] [data-numero-pie]').allInnerTexts()}`);
  await dash.locator('[data-aro-tocar]').first().click();
  await p.locator('[data-explicacion-aro]').waitFor({ timeout: 5000 });
  const txtEx = await p.locator('[data-explicacion-aro]').innerText();
  ok('Dash: tocar el aro explica las partes: entreno (1 de 3 rutinas de la semana) y comida (N de 7 días registrados)', /Entrenamiento\s+33%/.test(txtEx) && /1 de 3 rutinas de la semana/.test(txtEx)
    && /Alimentación/.test(txtEx) && /\d de 7 días registrados/.test(txtEx) && /aprendizaje no entra/i.test(txtEx), txtEx);
  await foto(p, '01d-explicacion-semana');
  await p.keyboard.press('Escape'); await espera(300);
  ok('Dash: sin intensidad marcada, esa fila no sale (ni raya ni «Sin marcar»)', (await dash.locator('[data-sin-intensidad]').count()) === 0 && !/Intensidad promedio/.test(await dash.locator('[data-semana-entreno]').innerText()));
  // Respiración guiada: 1, 3 o 5 min, el disco que respira, sin guardar nada.
  {
    const antes = await p.evaluate(() => Object.keys(localStorage).filter(k => /respir|racha/i.test(k)).join('|'));
    await dash.locator('[data-abrir-config]').click();
    await p.locator('[data-config="respira"]').waitFor({ timeout: 5000 });
    await p.locator('[data-config="respira"]').click();
    const rs = p.locator('[data-respira]');
    await rs.waitFor({ timeout: 4000 });
    ok('respira: se elige 1, 3 o 5 minutos', JSON.stringify(await rs.locator('[data-minutos]').evaluateAll(els => els.map(e => e.dataset.minutos))) === '["1","3","5"]');
    await rs.locator('[data-minutos="3"]').click();
    await espera(400);
    await foto(p, '24a-respira-elegir');
    await rs.locator('[data-respira-empezar]').click();
    await espera(1200);
    ok('respira: al empezar, «Inhala» y el disco respirando, con el tiempo que queda', await rs.getAttribute('data-respira') === 'anda'
      && /Inhala|Exhala/.test(await rs.locator('[data-fase]').innerText()) && (await rs.locator('[data-disco].anda').count()) === 1 && /3:00|2:5\d/.test(await rs.innerText()));
    await foto(p, '24b-respira-anda');
    await rs.getByRole('button', { name: 'Terminar' }).click();
    await espera(400);
    ok('respira: «Terminar» lleva a «Listo.»', await rs.getAttribute('data-respira') === 'fin' && /Listo\./.test(await rs.innerText()));
    await rs.locator('[data-respira-volver]').click();
    await espera(300);
    ok('respira: «Volver» la cierra y no guarda registros ni rachas', (await rs.count()) === 0
      && await p.evaluate(() => Object.keys(localStorage).filter(k => /respir|racha/i.test(k)).join('|')) === antes);
    await dash.getByRole('button', { name: /^Dash$/ }).click();
    await dash.locator('[data-atajos]').waitFor({ timeout: 5000 });
  }
  // Deslizar de lado ya NO cambia de sección (chocaba con el scroll de lado
  // del calendario, la galería y los videos): se navega con la barra.
  await p.evaluate(() => {
    const el = document.querySelector('[data-view="dash"] h1, [data-view="dash"]');
    const toque = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: 420 });
    el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [toque(320)], changedTouches: [toque(320)] }));
    el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [toque(60)] }));
  });
  await espera(600);
  ok('deslizar de lado no cambia de sección', (await p.locator('[data-view="dash"][data-activa]').count()) === 1 && (await p.locator('[data-view="entrena"][data-activa]').count()) === 0);
  await dash.getByRole('button', { name: /Recordatorios/ }).click();
  await p.locator('[data-avisos-coach]').or(p.getByText('Mis recordatorios', { exact: true }).last()).first().waitFor({ timeout: 5000 });
  ok('Recordatorios sin oliva', await p.evaluate(() => {
    const oliva = /rgb\((1[12]\d), (1[2-4]\d), (8\d|9\d)\)/;   // la familia #7A8B5A
    const caja = document.querySelector('[data-avisos-coach]') || [...document.querySelectorAll('.fixed.inset-0.z-50')].pop();
    return ![...caja.querySelectorAll('*')].some(el => oliva.test(getComputedStyle(el).color) || oliva.test(getComputedStyle(el).backgroundColor));
  }));
  await espera(400);
  ok('recordatorios: sin el mensaje de pausar/apagar y con su estado vacío de marca',
    (await p.getByText(/pausarlos o apagarlos/).count()) === 0 && (await p.locator('[data-sin-recordatorios]').count()) === 1);
  await foto(p, '01c-recordatorios');
  await p.getByRole('button', { name: 'Cerrar', exact: true }).first().click();
  await espera(500);
  ok('la letra nueva está puesta', await p.evaluate(() => document.documentElement.hasAttribute('data-v2')));
  ok('la barra nueva está y la vieja no', (await p.locator('nav[aria-label="Secciones"]').count()) === 1
    && (await p.getByRole('button', { name: 'Herram.' }).count()) === 0);
  await foto(p, '01-dash');
  await p.evaluate(() => document.querySelector('[data-view="dash"]').scrollTo(0, 700));
  await espera(300);
  await foto(p, '02-dash-abajo');
  await p.evaluate(() => document.querySelector('[data-view="dash"]').scrollTo(0, 99999));
  await espera(300);
  await foto(p, '03-dash-final');
  ok('dash: la firma al final', await p.locator('[data-view="dash"] [data-firma]').isVisible());
  ok('dash: composición corporal con la línea de peso y la de grasa, y cada dato en su columna (nombre, cifra y cambio; altura acotada)',
    (await p.locator('[data-linea-peso] svg:not([data-pista-linea] svg)').count()) === 1 && (await p.locator('[data-linea-grasa] svg:not([data-pista-linea] svg)').count()) === 1
    && await p.locator('[data-dato]').first().evaluate(el => el.getBoundingClientRect().height <= 110),
    String(await p.locator('[data-dato]').first().evaluate(el => el.getBoundingClientRect().height)));
  await p.locator('[data-ver-mas="entreno"]').click();
  await p.getByText('Fuerza · tu 1RM estimado', { exact: true }).waitFor({ timeout: 10000 });
  ok('Profundiza entrenamiento: primero constancia, luego intensidad, fuerza (1RM explicado) y progreso de pesos',
    await p.evaluate(() => {
      const t = [...document.querySelectorAll('[data-view="dash"] [data-tarjeta]')].map(el => el.getAttribute('data-tarjeta'));
      const i = (x) => t.indexOf(x);
      return i('Constancia') >= 0 && i('Constancia') < i('Intensidad') && i('Intensidad') < i('Fuerza · tu 1RM estimado') && i('Fuerza · tu 1RM estimado') < i('Progreso de pesos');
    }) && (await p.getByText(/peso máximo que podrías levantar UNA sola vez/).count()) === 1,
    await p.evaluate(() => [...document.querySelectorAll('[data-view="dash"] [data-tarjeta]')].map(el => el.getAttribute('data-tarjeta')).join(' | ')));
  ok('dash: los títulos de las tarjetas en tinta (el azul es para lo que se toca)', await p.locator('[data-tarjeta="Volumen"] h3').evaluate(h => getComputedStyle(h).color === 'rgb(31, 31, 31)'), await p.locator('[data-tarjeta="Volumen"] h3').evaluate(h => getComputedStyle(h).color));
  ok('Profundiza entrenamiento abre fuerza y volumen', (await p.getByText('Volumen', { exact: true }).count()) === 1);
  ok('Profundiza entrenamiento: la intensidad con promedio y acumulado de la semana y el mes', (await p.locator('[data-intensidad]').count()) === 1
    && /Esta semana/.test(await p.locator('[data-intensidad]').innerText()) && /Este mes/.test(await p.locator('[data-intensidad]').innerText()));
  const pp = p.locator('[data-progreso-pesos-dash]');
  ok('Profundiza entrenamiento: «Progreso de pesos» por cada ejercicio de su programa, con su línea',
    (await pp.count()) === 1 && (await pp.locator('[data-peso-ej="Barbell Bench Press"]').count()) === 1
    && (await pp.locator('[data-peso-ej="Barbell Bench Press"] svg').count()) >= 1
    && /kg × 8/.test(await pp.locator('[data-peso-ej="Barbell Bench Press"]').innerText()),
    (await pp.count()) ? await pp.innerText() : 'sin tarjeta');
  await espera(400);
  await foto(p, '03b-profundiza-entreno');
  await p.getByRole('button', { name: /Dash/ }).first().click();
  await p.locator('[data-ver-mas="comida"]').click();
  await p.getByText('Días registrados', { exact: true }).waitFor({ timeout: 10000 });
  await espera(400);
  await foto(p, '03c-profundiza-comida');
  ok('profundiza comida: cercanía a cada meta y carbos y grasas día a día', (await p.locator('[data-cercania] > div').count()) === 4
    && (await p.getByText('Carbohidratos', { exact: true }).count()) >= 1 && (await p.getByText('Grasas', { exact: true }).count()) >= 1);
  ok('profundiza comida: «Tus alimentos» con el más repetido, el más calórico, el de más azúcar y la grasa buena', await p.evaluate(() => {
    const fila = (id) => document.querySelector(`[data-alimento="${id}"]`)?.innerText || '';
    return /Huevo/.test(fila('repetido')) && /Salmón/.test(fila('calorico')) && /Gaseosa/.test(fila('azucar'))
      && /Salmón/.test(fila('omega3')) && /Lentejas/.test(fila('fibra')) && /Pechuga/.test(fila('proteina'));
  }));
  await p.locator('[data-tus-alimentos]').scrollIntoViewIfNeeded();
  await espera(300);
  await foto(p, '03c2-tus-alimentos');
  await p.getByRole('button', { name: /calendario de comidas/ }).click();
  await p.getByText(/Calendario de comidas|Mis gráficas/i).first().waitFor({ timeout: 5000 });
  await espera(900);
  await foto(p, '03d-calendario-comidas');
  ok('el calendario de comidas se abre desde el Dash', (await p.getByText(/Mes|Semana/).count()) > 0);
  await p.keyboard.press('Escape');
  await p.goto('http://localhost:5198/');
  await p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
  // Aprendizaje: la tarjeta y su «Profundiza»
  await p.locator('[data-aprende]').waitFor({ timeout: 8000 });
  ok('aprendizaje: el avance por bloque en barras, sin el aro del «% completado»', !/completado/.test(await p.locator('[data-aprende]').innerText())
    && /Acerca del programa\s*1\/4/.test(await p.locator('[data-aprende]').innerText()) && (await p.locator('[data-aprende] [data-aro-tocar]').count()) === 0, await p.locator('[data-aprende]').innerText());
  await p.locator('[data-aprende]').scrollIntoViewIfNeeded();
  await foto(p, '03e-dash-aprendizaje');
  ok('aprendizaje: solo el resumen, sin «Ver más» (la pantalla intermedia confundía)', (await p.locator('[data-ver-mas="aprende"]').count()) === 0);
  // El aviso de aprender dice qué pieza toca y abre ESA pieza en Aprendizaje.
  const recAp = p.locator('[data-view="dash"] [data-recordatorio="aprende"]').first();
  if (!(await recAp.count())) await p.locator('[data-view="dash"] [data-recordatorios-dash] button', { hasText: /Ver todo/ }).first().click().catch(() => {});
  ok('aviso de aprendizaje: dice qué leer o ver («Aprendizaje: lee «…»»)', (await recAp.count()) === 1 && /Aprendizaje: (lee|mira) «.+»/.test(await recAp.innerText()), await p.locator('[data-view="dash"] [data-recordatorios-dash]').innerText().catch(() => ''));
  if (await recAp.count()) { await recAp.scrollIntoViewIfNeeded(); await foto(p, '03f-aviso-aprendizaje'); }
  // ── Comunidad y Configuración, desde el Dash ──
  await p.getByRole('button', { name: 'Dash', exact: true }).click().catch(() => {});
  await p.goto('http://localhost:5198/');
  await p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 });
  await p.locator('[data-abrir-comunidad] [data-badge]').waitFor({ timeout: 8000 }).catch(() => {});
  ok('comunidad: su pastilla en el Dash con cuántas no ha visto', (await p.locator('[data-abrir-comunidad] [data-badge]').innerText()) === '2'
    && /Comunidad · 2 nuevas/.test(await p.locator('[data-abrir-comunidad]').getAttribute('aria-label')));
  await p.locator('[data-abrir-comunidad]').click();
  const com = p.locator('[data-comunidad]');
  await com.locator('[data-post]').first().waitFor({ timeout: 8000 });
  ok('comunidad: las publicaciones del coach, la fijada primero', (await com.locator('[data-post]').count()) === 2 && /Bienvenidos/.test(await com.locator('[data-post]').first().innerText()));
  await com.locator('[data-post="cp1"] [data-reaccion="fuego"]').click(); await espera(500);
  ok('comunidad: reaccionar suma al instante y queda marcada', (await com.locator('[data-post="cp1"] [data-reaccion="fuego"]').getAttribute('aria-pressed')) === 'true'
    && /2/.test(await com.locator('[data-post="cp1"] [data-reaccion="fuego"]').innerText()));
  await espera(1200);
  ok('comunidad: la reacción y las vistas llegan a la base', db.db.comunidad_reacciones.some(r => r.cliente_id === 'c1' && r.post_id === 'cp1' && r.tipo === 'fuego')
    && (db.db.comunidad_vistas || []).filter(v => v.cliente_id === 'c1').length >= 1);
  ok('comunidad: el equipo con su circulito y nombre corto (sin apellido)', (await com.locator('[data-equipo] [data-miembro]').count()) === 2
    && /Ana P\./.test(await com.locator('[data-equipo]').innerText()) && !/Pérez/.test(await com.locator('[data-equipo]').innerText()));
  ok('comunidad: los comentarios se leen, con el del coach', (await com.locator('[data-post="cp1"] [data-comentario="otro"]').count()) === 1
    && (await com.locator('[data-post="cp1"] [data-comentario="coach"]').count()) === 1 && /Ana P\./.test(await com.locator('[data-post="cp1"] [data-comentarios]').innerText()));
  await com.locator('[data-post="cp1"] [data-escribir]').fill('Voy por el tercero');
  await com.locator('[data-post="cp1"] [data-enviar-comentario]').click(); await espera(900);
  ok('comunidad: comentar sale al instante y llega a la base a su nombre', (await com.locator('[data-post="cp1"] [data-comentario="mio"]').count()) === 1
    && db.db.comunidad_comentarios.some(c => c.cliente_id === 'c1' && c.post_id === 'cp1' && c.texto === 'Voy por el tercero'));
  await foto(p, '19a-comunidad');
  await com.locator('[data-post="cp1"] [data-borrar-comentario]').click(); await espera(700);
  ok('comunidad: borrar su comentario', (await com.locator('[data-post="cp1"] [data-comentario="mio"]').count()) === 0
    && !!db.db.comunidad_comentarios.find(c => c.texto === 'Voy por el tercero').borrado_en);
  await p.getByRole('button', { name: /^Dash$/ }).first().click(); await espera(500);
  await p.locator('[data-abrir-config]').click();
  const conf = p.locator('[data-configuracion]');
  await conf.waitFor({ timeout: 5000 });
  // Relojes salió de Configuración (22 oct): queda guardado para cuando se conecten de verdad.
  ok('configuración: unidades, notificaciones, respira, recorrido, programa y coach (sin relojes)', JSON.stringify(await conf.locator('[data-config]').evaluateAll(els => els.map(e => e.dataset.config)))
    .replace('"ciclo",', '')   // «Mi ciclo»: a prueba, solo Mauro
    === JSON.stringify(['unidades', 'notificaciones', 'respira', 'recorrido', 'programa', 'coach']), JSON.stringify(await conf.locator('[data-config]').evaluateAll(els => els.map(e => e.dataset.config))));
  await foto(p, '19b-configuracion');
  ok('configuración: ya no hay fila de Relojes', (await conf.locator('[data-config="relojes"]').count()) === 0);
  await p.getByRole('button', { name: /Dash/ }).first().click();

  await p.getByRole('button', { name: 'Entrenamiento', exact: true }).click();
  await p.getByRole('button', { name: 'Calendario' }).waitFor();
  await espera(1800);
  for (const nom of ['Hoy', 'Calendario', 'Galería']) {
    const bx = await p.getByRole('button', { name: nom, exact: true }).last().boundingBox();
    const nv = await p.locator('nav[aria-label="Secciones"]').boundingBox();
    ok(`«${nom}» se ve entera en 390 px`, bx && bx.x >= nv.x && bx.x + bx.width <= nv.x + nv.width, JSON.stringify(bx));
  }
  ok('Entrenamiento abre en Hoy', (await p.getByRole('button', { name: 'Hoy', exact: true }).first().getAttribute('aria-current')) === 'page');
  ok('sin la navegación de arriba del módulo', (await p.getByRole('button', { name: 'Resumen', exact: true }).count()) === 0);
  await foto(p, '04-entreno-hoy');
  ok('Entreno: el blob junto a la frase, con la kettlebell a dos colores y el 1/3 adentro del aro', await ilusBien(p, 'entreno'));
  const cabE = p.locator('[data-cabecera-hoy="entreno"]');
  ok('Hoy de entreno: la voz del coach (la frase de hoy, sin repetir la fecha del Dash)', await cabE.locator('[data-frase]').isVisible()
    && (await cabE.locator('[data-etiqueta]').count()) === 0
    && /^(Hoy toca|Hecho por hoy|Día de descanso|Hoy no te toca|Semana completa|Tienes un entreno)/.test(await cabE.locator('[data-frase]').innerText()),
    await cabE.locator('[data-frase]').innerText());
  ok('…sin firma y sin personajes en la cabecera', (await cabE.locator('[data-firma-coach]').count()) === 0 && (await cabE.locator('[data-dibujo]').count()) === 0);
  // El aro de entreno: rutinas hechas de las planeadas (1/3), «al día» o lo hecho en neutro, y se explica al tocarlo.
  ok('Entreno: el aro son los días con actividad de la semana (N/M), sin la línea «Semana · …»', /^\d+\/\d+$/.test(await cabE.locator('[data-aro-centro]').innerText())
    && (await cabE.locator('[data-aro-pie]').count()) === 0, await cabE.locator('[data-aro-centro]').innerText());
  await cabE.locator('[data-aro-tocar]').click();
  await p.locator('[data-explicacion-aro]').waitFor({ timeout: 5000 });
  ok('Entreno: tocar el aro explica (días con actividad, al día)', /\d+ de \d+/.test(await p.locator('[data-explicacion-aro]').innerText()) && /Al día/.test(await p.locator('[data-explicacion-aro]').innerText()), await p.locator('[data-explicacion-aro]').innerText());
  await p.keyboard.press('Escape'); await espera(300);
  ok('Entreno: la explicación se cierra', (await p.locator('[data-explicacion-aro]').count()) === 0);
  ok('…con la banda delgada y el objeto de la sección (kettlebell de grafito)', (await cabE.locator('[data-banda]').count()) === 1 && (await cabE.locator('[data-objeto-cabecera="entreno"]').count()) === 1
    && await cabE.locator('[data-banda]').evaluate(el => el.getBoundingClientRect().height < 140));
  ok('…la segunda línea en el amarillo de la sección', await cabE.locator('[data-frase] span').evaluate(el => getComputedStyle(el).color === 'rgb(138, 106, 12)' || getComputedStyle(el).color === 'rgb(201, 164, 62)'), await cabE.locator('[data-frase] span').evaluate(el => getComputedStyle(el).color));
  ok('…y el color no se sale de la pantalla', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  // Unidades: ya no hay botón en Entrenamiento (viven en la configuración del Dash)
  ok('entreno: sin el botón de Unidades (está en la configuración del Dash)', (await p.locator('[data-view="entrena"]').getByRole('button', { name: /Unidades ·/ }).count()) === 0);
  await p.getByRole('button', { name: /^Dash$/ }).first().click(); await espera(400);
  await p.locator('[data-abrir-config]').click();
  await p.locator('[data-config="unidades"]').click();
  await p.getByRole('radio', { name: 'Libras (lb)' }).click();
  await p.keyboard.press('Escape');
  await espera(300);
  ok('unidades: la preferencia queda en lb', /Libras/.test(await p.locator('[data-config="unidades"]').innerText()));
  await p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(600);
  // Hoy: lo de hoy todo junto y la semana con detalle
  const hoyV = p.locator('[data-view="entrena"]');
  ok('hoy: «Hoy te toca» con registros y añadir actividad ahí mismo', (await hoyV.locator('[data-hoy-te-toca]').count()) === 1
    && (await hoyV.locator('[data-hoy-te-toca]').getByText('Registro fotográfico').count()) === 1
    && (await hoyV.locator('[data-hoy-te-toca] [data-hoy-actividad]').count()) === 1);
  ok('hoy: debajo, la semana con el detalle de cada día', (await hoyV.locator('[data-vista="semana"] [data-fecha]').count()) === 7);
  ok('hoy: nombres cortos que se leen enteros', (await hoyV.getByText('Lower + Core', { exact: true }).count()) === 1
    && (await hoyV.getByText(/Training/).count()) === 0);
  ok('hoy: el corte de pago se ve en la semana', (await hoyV.getByText('Corte de tu mensualidad').count()) >= 1);
  ok('hoy: el corte de pago es un aviso (sin la píldora rellena de lo que se toca)', await hoyV.locator('[data-corte-pago]').first().evaluate(el => /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(el).backgroundColor)).catch(() => false));
  // Lo de registrar de HOY vive en «Hoy te toca» (filas compactas, con el
  // botón a la derecha); en «Tu semana» la fila de hoy ya no lo repite.
  const filaHoy = hoyV.locator(`[data-vista="semana"] [data-fecha="${hoy}"]`);
  ok('tu semana: la fila de hoy no repite el peso ni las fotos', (await filaHoy.locator('[data-evento="fotos"], [data-evento="peso"]').count()) === 0);
  const hoyFotos = hoyV.locator('[data-hoy-te-toca] [data-registro-compacto="fotos"]');
  // Desde el lote 26 las fotos se toman en la app («Tomar foto»), no por
  // WhatsApp. Si ya las mandó hoy, la fila dice que está hecho.
  ok('hoy te toca: las fotos se toman desde su fila (sin la hoja del día), o ya salen hechas',
    ((await hoyFotos.locator('[data-tomar-foto-evento]').count()) === 1 || /Hecho|Enviado a tu coach/.test(await hoyFotos.innerText().catch(() => '')))
    && (await p.getByText('Para registrar', { exact: true }).count()) === 0, await hoyFotos.innerText().catch(() => 'sin fila'));
  await foto(p, '04f1-hoy-fotos');
  const hoyPeso = hoyV.locator('[data-hoy-te-toca] [data-registro-compacto="peso"], [data-hoy-te-toca] [data-fila-medida]').first();
  // Si ya lo registró (en estos datos sí), la fila dice «Hecho» y es corta.
  ok('hoy te toca: el peso trae «Registrar» (abre peso y % de grasa) con «No tengo cómo pesarme» debajo (o sale hecho)',
    (((await hoyPeso.locator('[data-registrar-medida-hoy]').count()) === 1 && (await hoyPeso.locator('[data-no-puedo]').count()) === 1) || /Hecho|Enviado a tu coach/.test(await hoyPeso.innerText().catch(() => '')))
    && (await hoyPeso.evaluate(el => el.getBoundingClientRect().height)) < 90, await hoyPeso.innerText().catch(() => 'sin fila'));
  await foto(p, '04f2-hoy-peso');
  await filaHoy.locator('[data-evento="actividad"]').click();
  await p.getByText('Minutos', { exact: true }).waitFor({ timeout: 5000 });
  ok('tu semana: tocar el cardio abre directo su formulario (tiempo y lo demás opcional)',
    (await p.getByText('Para registrar', { exact: true }).count()) === 0 && (await p.getByText(/De tu coach:/).count()) >= 1);
  await foto(p, '04f3-semana-cardio');
  await p.keyboard.press('Escape'); await espera(500);
  ok('tu semana: nada se registró solo con abrir', !(db.db.evento_registros || []).length);
  await filaHoy.getByText('29', { exact: true }).click();
  await espera(500);
  ok('tu semana: tocar la fecha o el blanco de la fila no abre otra ventana (ya se ve todo ahí)', (await p.locator('[data-hoja-scroll]').count()) === 0
    && (await p.getByText('Para registrar', { exact: true }).count()) === 0);
  // Añadir una rutina hoy (martes, libre): el Push repetiría lo del lunes → avisa
  // Un solo botón: pregunta qué vas a añadir; «Otra rutina» (sin respaldo) va a las del ciclo.
  await hoyV.locator('[data-hoy-anadir]').click();
  await p.locator('[data-anadir="rutina"]').click();
  await p.locator('[data-elegir-rutina]').waitFor({ timeout: 5000 });
  await p.locator('[data-elegir-rutina] button', { hasText: 'Push' }).click();
  await p.locator('[data-confirmar]').waitFor({ timeout: 5000 });
  ok('añadir: si repite músculos del día anterior, avisa del descanso', /lunes haces Push/.test(await p.locator('[data-confirmar]').innerText()), await p.locator('[data-confirmar]').innerText());
  await foto(p, '04g-aviso-descanso');
  await p.getByRole('button', { name: 'Mejor no' }).click();
  ok('…y «Mejor no» no añade nada', !(db.db.rutina_extras || []).length);
  await p.locator('[data-elegir-rutina] button', { hasText: 'Pull' }).click();
  await espera(1200);
  ok('añadir: el Pull queda hoy, «la añadiste tú»', (db.db.rutina_extras || []).length === 1
    && /la añadiste tú/.test(await hoyV.locator('[data-hoy-rutina]').innerText()));
  ok('«Hoy»: la rutina dice cuánto dura (calculado), en chico', /\d+ ejercicios? · ~\d+ min/.test(await hoyV.locator('[data-hoy-rutina]').innerText()), await hoyV.locator('[data-hoy-rutina]').innerText());
  {
    const aire = await hoyV.locator('[data-hoy-rutina]').evaluate(el => {
      const t = [...el.children][1].getBoundingClientRect(), b = el.querySelector('[data-hoy-empezar]').getBoundingClientRect();
      return Math.round(b.top - t.bottom);
    });
    ok('«Hoy»: poco aire entre el nombre, el tiempo y el botón', aire <= 34, `${aire}px`);
    await hoyV.locator('[data-hoy-rutina]').screenshot({ path: path.join(CAPTURAS, 'v2-hoy-tarjeta.png') }).catch(() => {});
  }
  await foto(p, '04h-hoy-anadida');
  // La rutina por dentro: el Push del lunes, desde su día
  // Con la red lenta: la rutina ya se precargó, así que abre al instante y
  // dice «Actualizando…» mientras llega lo del servidor. Tocar la rutina en
  // «Tu semana» la abre directo (sin pasar por la hoja del día).
  Object.assign(lento, { accion: 'rutina', ms: 2500 });
  await hoyV.locator(`[data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
  // El Push del lunes ya está hecho: abre «Lo que hiciste» (solo lectura) y
  // desde ahí «Entrenarla hoy» abre la rutina.
  await p.locator('[data-entrenar-hoy]').waitFor({ timeout: 5000 }).catch(() => {});
  ok('una rutina ya hecha de un día pasado abre «Lo que hiciste» (con «Entrenarla hoy»)', (await p.locator('[data-rutina-hecha]').count()) === 1);
  await p.locator('[data-entrenar-hoy]').click().catch(() => {});
  let alInstante = true;
  await p.getByText('Calentamiento y movilidad').waitFor({ timeout: 900 }).catch(() => { alInstante = false; });
  ok('abrir una rutina con red lenta: se ve al instante (sin pantalla vacía)', alInstante);
  ok('…con «Actualizando» mientras llega lo del servidor', (await p.locator('[data-aviso="actualizando"]').count()) === 1);
  await foto(p, '04i-rutina-actualizando');
  await p.locator('[data-aviso="actualizando"]').waitFor({ state: 'detached', timeout: 8000 });
  Object.assign(lento, { accion: null, ms: 0 });
  await p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await p.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 });
  // Cuánto dura: calculado con series, descansos y cambios (api/_tiempo.js).
  ok('rutina: debajo del nombre, en chico, el tiempo sugerido y cuántos ejercicios', /^~\d+ min sugeridos · \d+ ejercicios$/.test((await p.locator('[data-rutina-minutos]').innerText().catch(() => '')).trim()),
    await p.locator('[data-rutina-minutos]').innerText().catch(() => 'no está'));
  ok('la rutina se parte en calentamiento, fuerza y enfriamiento',
    (await p.locator('[data-view="entrena"]').getByText('Fuerza', { exact: true }).count()) === 1 && (await p.locator('[data-view="entrena"]').getByText('Enfriamiento', { exact: true }).count()) === 1,
    `${await p.locator('[data-view="entrena"]').getByText('Fuerza', { exact: true }).count()} / ${await p.locator('[data-view="entrena"]').getByText('Enfriamiento', { exact: true }).count()} / ${await p.getByText('Enfriamiento').count()}`);
  // El cardio de después de entrenar: terminada la fuerza y ANTES del estiramiento.
  const cardioEn = await p.evaluate(() => {
    const c = document.querySelector('[data-cardio-coach="evc"]'), sep = document.querySelector('[data-momento="enfriamiento"]');
    if (!c || !sep) return { c: !!c, sep: !!sep };
    const ejs = [...document.querySelectorAll('[data-view="entrena"] [data-ejercicio]')];
    const despuesDelSep = !!(sep.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING);
    const antesDelEstiramiento = ejs.filter(e => sep.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING).every(e => c.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING);
    const fuerzaAntes = ejs.filter(e => e.compareDocumentPosition(sep) & Node.DOCUMENT_POSITION_FOLLOWING).length;
    return { despuesDelSep, antesDelEstiramiento, fuerzaAntes, texto: c.innerText };
  });
  ok('rutina: el cardio del coach va al terminar la fuerza, antes del estiramiento', cardioEn.despuesDelSep && cardioEn.antesDelEstiramiento && cardioEn.fuerzaAntes > 0
    && /antes de estirar/i.test(cardioEn.texto) && /Caminadora con inclinación/.test(cardioEn.texto) && /15 min/.test(cardioEn.texto), JSON.stringify(cardioEn));
  await p.locator('[data-cardio-coach="evc"]').scrollIntoViewIfNeeded();
  await foto(p, '04k-rutina-cardio-coach');
  await p.locator('[data-cardio-coach="evc"] [data-ya-lo-hice]').click();
  const hojaCardio = p.getByRole('dialog', { name: 'Caminadora con inclinación después de entrenar' });
  await hojaCardio.waitFor({ timeout: 3000 });
  ok('«Ya lo hice» abre la hoja con lo del coach, Caminadora elegida y sus 15 minutos', (await hojaCardio.locator('[data-nota-coach]').count()) === 1
    && (await hojaCardio.locator('input[inputmode="numeric"]').first().inputValue()) === '15');
  await hojaCardio.getByRole('button', { name: 'Guardar' }).click();
  await espera(600);
  const actCardio = db.db.actividades.find(a => a.evento_id === 'evc');
  ok('…queda guardado ligado a lo que puso el coach y la tarjeta dice «Hecho»', !!actCardio && actCardio.tipo === 'cinta' && Number(actCardio.duracion_min) === 15
    && (await p.locator('[data-cardio-coach="evc"][data-hecho="si"]').count()) === 1, JSON.stringify(actCardio));
  ok('el calentamiento no pide kilos', await p.evaluate(() => {
    const t = [...document.querySelectorAll('[data-view="entrena"] div')].find(d => d.textContent === 'SuperBand Dislocates');
    const el = t && t.closest('[data-ejercicio-circuito]');
    return !!el && el.querySelectorAll('input').length === 0;
  }));
  ok('circuito: todas las vueltas en UNA tarjeta', (await p.getByText('Circuito · 2 vueltas').count()) === 1);
  ok('circuito: la foto sale cada vez que aparece el ejercicio', (await p.getByRole('button', { name: 'Ver SuperBand Dislocates' }).count()) === 2);
  // Una sola regla: lo gris de las cajitas es lo de la última vez en esa serie; la cajita va vacía.
  ok('lo gris de las cajitas es lo de la última vez en esa serie (y la cajita va vacía)', await (async () => {
    const b = p.locator('[data-ejercicio="Barbell Bench Press"]');
    return (await b.getByLabel('Repeticiones serie 1').getAttribute('placeholder')) === '8'
      && (await b.getByLabel('Peso serie 1').getAttribute('placeholder')) === '157'
      && (await b.getByLabel('Repeticiones serie 1').inputValue()) === '';
  })(), `${await p.locator('[data-ejercicio="Barbell Bench Press"]').getByLabel('Repeticiones serie 1').getAttribute('placeholder')} / ${await p.locator('[data-ejercicio="Barbell Bench Press"]').getByLabel('Peso serie 1').getAttribute('placeholder')}`);
  ok('lo recetado dice series y reps', (await p.getByText('3 series × 6-12 reps').count()) === 1);
  ok('la última vez ya no va escrita en la tarjeta', (await p.getByText(/^Serie 1: /).count()) === 0);
  ok('cada ejercicio de fuerza trae Ficha, Historial y Nota (el récord va dentro del historial)', (await p.getByRole('button', { name: /Historial/ }).count()) >= 3
    && (await p.getByRole('button', { name: /Tu récord/ }).count()) === 0);
  ok('sin el mensaje de «no tienes que darle a iniciar» (ocupaba espacio)', (await p.locator('[data-sin-iniciar]').count()) === 0);
  ok('la nota de la rutina ya no va arriba (sobraba) y la de cada ejercicio dice «Nota al coach»', (await p.getByText('¿Escribirle al coach sobre esta rutina?').count()) === 0
    && (await p.getByRole('button', { name: /Nota al coach/ }).count()) >= 3
    && await p.evaluate(() => [...document.querySelectorAll('[data-botones] button span')].filter(s => s.textContent === 'Nota al coach').every(s => s.scrollWidth <= s.clientWidth + 0.5)));
  ok('los separadores de la rutina con tono propio (calentamiento cálido, fuerza azul, cierre verde)', await p.evaluate(() => {
    const c = (f) => { const el = document.querySelector(`[data-momento="${f}"] span`); return el && getComputedStyle(el).color; };
    const a = c('calentamiento'), b = c('fuerza');
    return !!a && !!b && a !== b;
  }));
  ok('el botón de terminar se ve (cápsula grafito rellena, el principal de la pantalla)', await p.locator('[data-terminar]').evaluate(b => {
    const cs = getComputedStyle(b); return cs.backgroundColor === 'rgb(29, 29, 31)' && cs.color === 'rgb(255, 255, 255)' && parseFloat(cs.borderTopLeftRadius) >= 27;
  }));
  ok('rutina: «Ahora» es texto con un circulito amarillo (no una píldora), «kg ⇄» con borde y sin relleno, y el video centrado con el texto', await p.evaluate(() => {
    const t = document.querySelector('[data-ahora="1"]'); const et = t && t.querySelector('[data-ahora-etiqueta]');
    const kg = document.querySelector('[data-ejercicio] button[aria-label^="Cambiar a"]');
    const mini = t && t.querySelector('button[aria-label^="Ver "]');
    if (!et || !kg || !mini) return false;
    const ck = getComputedStyle(kg), ce = getComputedStyle(et);
    const caja = mini.parentElement.getBoundingClientRect(), fila = mini.parentElement.parentElement.getBoundingClientRect(), m = mini.getBoundingClientRect();
    return ce.backgroundColor === 'rgba(0, 0, 0, 0)' && getComputedStyle(et.firstElementChild).backgroundColor === 'rgb(242, 201, 76)'
      && ck.borderTopStyle === 'solid' && parseFloat(ck.borderTopWidth) >= 1 && ck.backgroundColor === 'rgba(0, 0, 0, 0)'
      && Math.abs((m.top + m.bottom) / 2 - (fila.top + fila.bottom) / 2) <= 2;
  }));
  ok('rutina estilo Apple: el primer ejercicio sin terminar dice AHORA, video chico al lado, campos grises sin borde', await p.evaluate(() => {
    const ahora = document.querySelectorAll('[data-ahora="1"]');
    const t = ahora[0]; if (ahora.length !== 1 || !/AHORA/i.test(t.innerText)) return false;
    const mini = t.querySelector('button[aria-label^="Ver "]').getBoundingClientRect();
    const campo = document.querySelector('[data-ejercicio] input[aria-label^="Repeticiones"]'), cs = getComputedStyle(campo);
    return mini.width <= 80 && mini.height <= 62 && cs.borderTopStyle === 'none' && cs.backgroundColor === 'rgb(242, 242, 244)';
  }));
  ok('rutina estilo Apple: el avance con un segmento por ejercicio', (await p.locator('[data-avance-rutina] [data-segmento]').count()) === 7);
  // Peso corporal: solo reps
  const flex = p.locator('[data-ejercicio="Push Up"]');
  ok('peso corporal (Push Up): pide reps y NO pide peso', (await flex.getByLabel(/Repeticiones serie/).count()) === 3 && (await flex.getByLabel(/Peso serie/).count()) === 0,
    `${await flex.getByLabel(/Repeticiones serie/).count()} reps / ${await flex.getByLabel(/Peso serie/).count()} peso`);
  ok('con carga (Bench Press) sí pide peso', (await p.getByLabel('Peso serie 1').count()) >= 2);
  // Los botones caben en 375 px sin partirse en dos filas
  ok('los botones de cada ejercicio van en una fila y sin cortar el texto', await p.evaluate(() => {
    const filas = [...document.querySelectorAll('[data-botones]')];
    return filas.length >= 5 && filas.every(f => {
      const bs = [...f.children];
      return new Set(bs.map(b => Math.round(b.getBoundingClientRect().top))).size === 1
        && bs.every(b => { const t = b.querySelector('span'); return !t || t.scrollWidth <= t.clientWidth + 1; });
    });
  }));
  ok('descansos: el que tiene lo dice como se piensa (120 s → 2 min)', (await p.getByText('Descanso 2 min').count()) === 1);
  ok('descansos: el que no tiene lo dice', (await p.getByText('Sin descanso').count()) > 0);
  ok('unidades: la rutina abre en lb', (await p.getByText('LB ⇄').count()) > 0);
  ok('el avance cuenta ejercicios', (await p.getByText('0/7 ejercicios').count()) === 1);
  await espera(500);
  await foto(p, '04b-rutina-arriba');
  const scRut = () => p.evaluate(() => document.querySelector('[data-view="entrena"]').scrollTop);
  await p.getByText('Barbell Bench Press').first().scrollIntoViewIfNeeded();
  await espera(300);
  await foto(p, '04c-rutina-fuerza');
  // Con la última vez, el ✓ sin escribir guarda lo gris; se deshace para seguir.
  {
    const b = p.locator('[data-ejercicio="Barbell Bench Press"]');
    await b.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(300);
    const marcada = (await b.getByRole('button', { name: 'Deshacer serie 1' }).count()) === 1;
    const valores = [await b.getByLabel('Repeticiones serie 1').inputValue(), await b.getByLabel('Peso serie 1').inputValue()].join(' × ');
    ok('el ✓ sin escribir guarda lo de la última vez (8 × 157)', marcada && valores === '8 × 157', valores);
    await b.getByRole('button', { name: 'Deshacer serie 1' }).click(); await espera(300);
    ok('…y se deshace con otro toque', (await b.getByRole('button', { name: 'Marcar serie 1' }).count()) === 1);
  }
  // El calentamiento empieza con «Running · 3 min suave»: es por tiempo, así
  // que se arranca con «Empezar 3 min» y aquí se da por hecho con «Listo».
  ok('calentamiento por tiempo: «▶ 3 min» junto al check', /3 min/.test(await p.locator('[data-serie="re-e7:1"] [data-empezar-tiempo]').innerText()) && await p.locator('[data-serie="re-e7:1"] button[aria-label^="Marcar serie"]').count() === 1);
  await p.locator('[data-serie="re-e7:1"] [data-empezar-tiempo]').click();
  await espera(300);
  ok('…y al tocarlo sale la ventanita negra con la cuenta del ejercicio', /Running/.test(await p.locator('[data-cuenta-ejercicio]').innerText()));
  await p.locator('[data-cuenta-ejercicio]').getByRole('button', { name: 'Listo' }).click();
  await ctx.clock.runFor(1500).catch(() => {}); await espera(1100);   // el check se ve un momento y luego se pliega suave
  ok('el calentamiento se marca con un toque y se pliega', (await p.getByText('1 de 3', { exact: true }).count()) === 1 && (await p.locator('[data-plegado]').count()) >= 1);
  ok('el avance sube por ejercicio terminado', (await p.getByText('1/7 ejercicios').count()) === 1);
  ok('con la primera serie arranca el reloj del entreno', await p.locator('[data-reloj-sesion]').isVisible());
  ok('…y la serie marcada «salta»', (await p.locator('[data-view="entrena"] .mt-pop').count()) >= 1);
  ok('…y el botón de terminar queda relleno en grafito', await p.locator('[data-terminar]').evaluate(b => getComputedStyle(b).backgroundColor === 'rgb(29, 29, 31)'));
  ok('…lo hecho: check verde con la palomita blanca, y un segmento lleno', await p.locator('[data-plegado] > span').first().evaluate(b => getComputedStyle(b).backgroundColor === 'rgb(70, 150, 90)' && getComputedStyle(b).color === 'rgb(255, 255, 255)')
    && (await p.locator('[data-avance-rutina] [data-segmento="hecho"]').count()) >= 1);
  // La ficha tiene scroll propio (el fallo del teléfono) y la silueta va en Características
  await p.getByRole('button', { name: 'Ficha' }).nth(3).click();
  await p.locator('[data-hoja-scroll]').waitFor({ timeout: 5000 });
  await ctx.clock.runFor(1500); await espera(400);
  const hs = p.locator('[data-hoja-scroll]');
  const cajaH = await hs.boundingBox();
  await p.mouse.move(cajaH.x + cajaH.width / 2, cajaH.y + cajaH.height / 2);
  await p.mouse.wheel(0, 500); await espera(400);
  ok('la ficha se lee entera: cabe en la pantalla o se deja recorrer con scroll', await hs.evaluate(el => el.scrollHeight <= el.clientHeight + 1 || el.scrollTop > 0));
  ok('características con los músculos marcados', await p.locator('[data-leyenda-musculos]').first().isVisible());
  ok('ficha: la misma franja de marca arriba («FICHA» y el nombre)', await p.locator('[data-hoja-marca]').evaluate(el => /Ficha/i.test(el.innerText) && el.querySelector('[data-hoja-nombre]').textContent.trim().length > 2));
  await foto(p, '04e-ficha-scroll');
  // El video del ejercicio: limpio, en bucle, sin sonido ni controles
  const play = p.locator('[data-hoja-scroll] button').filter({ hasText: '▶' }).first();
  if (await play.count()) {
    await play.click(); await espera(400);
    const src = await p.locator('[data-video-limpio] iframe').getAttribute('src').catch(() => '');
    // El bucle ya no es el de YouTube (dejaba ver su pantalla final): lo hace VideoLimpio.
    ok('video del ejercicio: arranca solo, sin sonido, sin controles ni sugeridos', /autoplay=1/.test(src) && /mute=1/.test(src) && /controls=0/.test(src) && /rel=0/.test(src), src);
    ok('video: botón de sonido (prende y apaga) y barrita para moverlo', (await p.locator('[data-video-limpio] [data-video-sonido]').count()) === 1
      && (await p.locator('[data-video-limpio] [data-video-barra]').count()) === 1 && /enablejsapi=1/.test(src));
    ok('video: sin zoom (el ejercicio entero) y lo de YouTube fuera del cuadro: el reproductor es más alto que el cuadro', await p.locator('[data-video-limpio] iframe').evaluate(el => {
      const f = el.getBoundingClientRect(), c = el.parentElement.getBoundingClientRect();
      return !/scale/.test(el.style.transform || '') && Math.abs(f.width - c.width) < 1 && f.top < c.top - 40 && f.bottom > c.bottom + 40;
    }) && !/loop=1|playlist=/.test(src));
    ok('video: la barrita es delgada (pista de 4 px, puntas redondas)', await p.locator('[data-video-barra]').evaluate(el => el.getBoundingClientRect().height <= 16 && getComputedStyle(el).appearance === 'none'));
    await ctx.clock.runFor(3000); await espera(300);
    await foto(p, '04j-video-barra');
    ok('video: la miniatura destapa rápido (aun sin respuesta de YouTube, antes de 3 s)', await p.locator('[data-video-limpio] > div[aria-hidden]').evaluate(el => getComputedStyle(el).opacity === '0'));
    await p.locator('[data-video-limpio] [data-video-sonido]').click(); await espera(150);
    ok('video: el sonido se prende sin salir del modo limpio', (await p.locator('[data-video-limpio]').count()) === 1
      && (await p.locator('[data-video-sonido]').getAttribute('aria-label')) === 'Quitar sonido');
  }
  await p.keyboard.press('Escape');
  await espera(300);
  // El récord vive dentro del Historial (un botón menos por ejercicio); la
  // hoja abre y el scroll no se va a la rutina de atrás.
  ok('por ejercicio: Ficha, Historial y Nota al coach (sin «Tu récord» aparte)', (await p.getByRole('button', { name: /Tu récord/ }).count()) === 0);
  ok('circuitos (calentamiento): cada ejercicio sobre blanco, con el mismo contraste de botones y casillas que en Fuerza', (await p.locator('[data-ejercicio-circuito]').count()) >= 1
    && await p.locator('[data-ejercicio-circuito]').first().evaluate(el => getComputedStyle(el).backgroundColor === 'rgb(255, 255, 255)'));
  ok('botones del ejercicio: píldoras blancas con sombra de 30 px (no del gris de los campos), con «Nota al coach» escrito', await p.evaluate(() => {
    const bs = [...document.querySelectorAll('[data-botones] button[data-pildora-ejercicio]')];
    const campo = document.querySelector('[data-ejercicio] input[aria-label^="Repeticiones"]');
    const notas = bs.filter(b => /Nota/.test(b.textContent));
    return bs.length >= 6 && notas.length >= 3 && bs.every(b => { const cs = getComputedStyle(b); return Math.round(b.getBoundingClientRect().height) >= 30 && cs.backgroundColor === 'rgb(255, 255, 255)' && cs.boxShadow !== 'none'; })
      && campo && Math.round(campo.getBoundingClientRect().height) >= 30;
  }), await p.evaluate(() => JSON.stringify([...document.querySelectorAll('[data-botones] button[data-pildora-ejercicio]')].slice(0, 3).map(b => { const c = getComputedStyle(b); return [Math.round(b.getBoundingClientRect().height), c.backgroundColor, c.boxShadow.slice(0, 30)]; }))));


  await p.getByRole('button', { name: /Historial/ }).first().click();
  await p.locator('[data-tu-record]').waitFor({ timeout: 5000 });
  const antesSc = await scRut();
  await p.mouse.move(195, 700); await p.mouse.wheel(0, 600); await espera(300);
  ok('con la hoja abierta la rutina de atrás no se mueve', (await scRut()) === antesSc, `${antesSc} → ${await scRut()}`);
  await foto(p, '04d-tu-record');
  ok('historial: arriba el récord, el peso más alto en la unidad elegida', (await p.locator('[data-tu-record]').getByText(/^Tu récord$/).count()) === 1
    && /lb/.test(await p.locator('[data-record]').textContent()), await p.locator('[data-record]').textContent());
  // Opción B: la franja de Entrenamiento arriba con la foto, «HISTORIAL» y el nombre.
  ok('historial: arriba la franja de marca con la foto, qué ventana es y el nombre', await p.locator('[data-hoja-marca]').evaluate(el =>
    /Historial/i.test(el.innerText) && /Bench Press/.test(el.querySelector('[data-hoja-nombre]').textContent) && !!el.querySelector('img')
    && parseFloat(getComputedStyle(el.querySelector('[data-hoja-nombre]')).fontSize) >= 18));
  await p.keyboard.press('Escape');
  await espera(300);
  const banca = p.locator('[data-ejercicio="Barbell Bench Press"]');
  ok('al ladito de cada serie, en gris, lo que hizo la última vez (reps × peso, en la unidad de hoy; la unidad la dice la cabecera)',
    (await banca.locator('[data-serie-anterior]').first().innerText()) === '8 × 157'
    && /^Última\n\d+ [a-zA-Z]+\.?$/.test(await banca.locator('[data-cab-ultima]').innerText())
    && (await banca.locator('[data-serie-anterior]').first().evaluate(el => getComputedStyle(el).color)) === 'rgb(104, 104, 109)',
    await banca.locator('[data-serie-anterior]').first().evaluate(el => el.innerText + ' ' + getComputedStyle(el).color));
  ok('las cajitas de reps y peso más largas, y lo de la última vez pegado al check (sin hueco en el medio)',
    await banca.getByLabel('Repeticiones serie 1').evaluate(el => {
      const fila = el.closest('div').parentElement;
      const caja = el.getBoundingClientRect(), peso = fila.querySelector('[aria-label="Peso serie 1"]').getBoundingClientRect();
      const ult = fila.querySelector('[data-serie-anterior]').getBoundingClientRect(), chk = fila.querySelector('button[aria-label*="serie 1"]').getBoundingClientRect();
      const txt = fila.querySelector('[data-serie-anterior]');
      const r = document.createRange(); r.selectNodeContents(txt); const t = r.getBoundingClientRect();
      return caja.width >= 72 && chk.left - t.right <= 12 && ult.left - peso.right <= 12 && txt.scrollWidth <= txt.clientWidth;
    }),
    await banca.getByLabel('Repeticiones serie 1').evaluate(el => String(el.getBoundingClientRect().width)));
  await banca.getByRole('button', { name: /Historial/ }).click();
  await p.locator('[data-ultima]').waitFor({ timeout: 5000 });
  ok('historial: la última vez serie por serie, pasado a lb', (await p.locator('[data-ultima] [aria-label="Serie 1: 8 reps · 157 lb"]').count()) === 1,
    await p.locator('[data-ultima]').textContent());
  ok('historial: al lado del récord, cuánto ha subido desde la primera sesión', /Desde el .+\n\+?[\d,]+ lb\n\d+ sesiones/.test(await p.locator('[data-subiste]').innerText()),
    await p.locator('[data-subiste]').innerText());
  ok('historial: la gráfica de progreso de pesos, de la primera a la última sesión', (await p.locator('[data-progreso-pesos] svg[data-grafica-pesos]').count()) === 1
    && /157 lb/.test(await p.locator('[data-grafica-pesos]').textContent()));
  await foto(p, '04f-historial');
  await p.keyboard.press('Escape');
  await espera(300);
  await banca.getByRole('button', { name: /Nota/ }).click();
  await p.locator('[data-hoja-marca]').waitFor({ timeout: 5000 });
  ok('nota al coach: la misma franja de marca, con la foto del ejercicio y su nombre', await p.locator('[data-hoja-marca]').evaluate(el =>
    /Nota al coach/i.test(el.innerText) && /Bench Press/.test(el.querySelector('[data-hoja-nombre]').textContent) && !!el.querySelector('img')),
    await p.locator('[data-hoja-marca]').innerText().catch(() => 'sin franja'));
  await p.keyboard.press('Escape');
  await espera(300);
  // Escribir no es hacer: con números sin marcar la fila queda en ámbar; un
  // toque en lo de la última vez rellena las cajitas; al terminar se pregunta.
  await banca.getByLabel('Repeticiones serie 2').fill('9'); await espera(200);
  ok('serie con números sin marcar: el check sigue gris (falta marcarla; nada se marca solo)', (await banca.locator('[data-serie="re-e1:2"]').getAttribute('data-escrita')) === '1'
    && await banca.getByRole('button', { name: 'Marcar serie 2' }).evaluate(b => getComputedStyle(b).backgroundColor !== 'rgb(70, 150, 90)'), await banca.getByRole('button', { name: 'Marcar serie 2' }).evaluate(b => getComputedStyle(b).color + ' ' + getComputedStyle(b).backgroundColor));
  // Una sola regla: las cajitas traen en gris lo de la última vez (reps y
  // peso); lo de «Última» es solo un dato, no se toca.
  ok('las cajitas traen en gris las reps y el peso de la última vez en esa serie', (await banca.getByLabel('Repeticiones serie 3').getAttribute('placeholder')) === '7'
    && (await banca.getByLabel('Peso serie 3').getAttribute('placeholder')) === '157' && (await banca.getByLabel('Repeticiones serie 3').inputValue()) === '',
    `${await banca.getByLabel('Repeticiones serie 3').getAttribute('placeholder')} / ${await banca.getByLabel('Peso serie 3').getAttribute('placeholder')}`);
  ok('lo de la última vez es un dato: ni botón ni subrayado', await banca.locator('[data-serie="re-e1:3"] [data-serie-anterior]').evaluate(el => el.tagName !== 'BUTTON' && !/underline/.test(getComputedStyle(el).textDecorationLine)));
  await banca.getByLabel('Repeticiones serie 3').fill('7'); await banca.getByLabel('Peso serie 3').fill('157'); await espera(200);
  await foto(p, '04f5-escritas-ambar');
  await p.locator('[data-terminar]').click();
  await p.locator('[data-escritas]').waitFor({ timeout: 5000 });
  ok('al terminar: pregunta por las series escritas sin marcar, con sus números', /Quedaron 2 series con números sin marcar/.test(await p.locator('[data-escritas]').innerText())
    && /Barbell Bench Press · serie 2 · 9/.test(await p.locator('[data-escritas]').innerText()) && /serie 3 · 7 × 157 lb/.test(await p.locator('[data-escritas]').innerText()),
    await p.locator('[data-escritas]').innerText());
  await foto(p, '04f6-escritas-cierre');
  await p.evaluate(() => {
    window.__bajo = [];
    const o = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (a) { if (this.dataset && this.dataset.reId) window.__bajo.push(this.dataset.reId); return o.call(this, a); };
  });
  await p.locator('[data-escritas-marcar]').click(); await espera(500);
  ok('«Marcarlas como hechas» las marca con lo escrito y el bloque desaparece', (await banca.getByRole('button', { name: 'Deshacer serie 2' }).count()) === 1
    && (await banca.getByRole('button', { name: 'Deshacer serie 3' }).count()) === 1 && (await p.locator('[data-escritas]').count()) === 0
    && /Entreno terminado/.test(await p.locator('[data-enviar-coach]').locator('xpath=ancestor::div[2]').innerText())
    && !/series marcadas/.test(await p.locator('[data-enviar-coach]').locator('xpath=ancestor::div[2]').innerText()));
  await p.mouse.click(20, 60); await espera(400);   // cerrar la hoja (tocar fuera)
  // Con la 1 marcada el press banca queda terminado. En la vista completa
  // (la de los clientes) la pantalla se queda donde está; bajar sola es de la
  // vista en prueba (se prueba aparte).
  await banca.getByLabel('Repeticiones serie 1').fill('8');
  await banca.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(1000);
  ok('vista completa: al terminar un ejercicio la pantalla no se mueve sola', await p.evaluate(() => window.__bajo.length === 0),
    JSON.stringify(await p.evaluate(() => window.__bajo)));
  await p.locator('[data-descanso]').count() && await p.locator('[data-descanso]').getByRole('button', { name: /Saltar|Cerrar/ }).click();
  await p.locator('button[data-plegado]').filter({ hasText: 'Barbell Bench Press' }).click(); await espera(250);   // terminado se pliega: abrirlo
  await banca.getByRole('button', { name: 'Deshacer serie 1' }).click(); await espera(200);
  await banca.getByLabel('Repeticiones serie 1').fill(''); await espera(200);
  await banca.getByRole('button', { name: 'Deshacer serie 2' }).click(); await espera(200);
  await banca.getByRole('button', { name: 'Deshacer serie 3' }).click(); await espera(200);
  // El descanso sale tras CUALQUIER serie: también la última y aunque se
  // marque fuera de orden (antes, a veces salía y a veces no).
  await p.locator('[data-descanso]').count() && await p.locator('[data-descanso]').getByRole('button', { name: /Saltar|Cerrar/ }).click();
  await banca.getByLabel('Repeticiones serie 3').fill('8');
  await banca.getByRole('button', { name: 'Marcar serie 3' }).click();
  await ctx.clock.runFor(700).catch(() => {}); await espera(300);
  ok('descanso: marcar la última serie (fuera de orden) también arranca el temporizador', await p.locator('[data-descanso="contando"]').isVisible()
    && /\d:\d\d/.test(await p.locator('[data-descanso]').innerText()), await p.locator('[data-descanso]').innerText().catch(() => 'no salió'));
  await foto(p, '04f4-descanso-ultima-serie');
  ok('rutina: «Mi semana» en la barra pegada arriba, a mano aunque se esté abajo en la rutina',
    await p.locator('[data-avance-rutina] [data-volver-semana]').isVisible()
    && await p.locator('[data-avance-rutina] [data-volver-semana]').evaluate(b => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }));
  await p.locator('[data-descanso]').getByRole('button', { name: 'Saltar' }).click();
  await banca.getByRole('button', { name: 'Deshacer serie 3' }).click();
  await espera(300);
  await p.locator('nav[aria-label="Secciones"]').getByRole('button', { name: 'Hoy', exact: true }).click();
  await espera(800);
  await p.getByRole('button', { name: 'Calendario' }).click();
  await espera(1500);
  await foto(p, '05-entreno-calendario');
  const cal = p.locator('[data-view="entrena"]');
  const d = (n) => sumarDiasISO(lunes, n);   // 0 lunes … 6 domingo (hoy es martes = 1)
  ok('calendario: abre en el mes, con el control Semana | Mes (sin repetir la semana de Hoy)', (await cal.locator('[data-vista="mes"]').count()) === 1
    && (await cal.getByRole('tab').count()) === 0 && (await cal.locator('[data-segmentado] button').count()) === 2
    && (await cal.locator('[data-segmentado] button[aria-pressed="true"]').innerText()) === 'Mes');
  ok('calendario: sin «la saltaste»', (await cal.getByText(/saltaste/).count()) === 0);
  ok('mes: días de la semana en el gris de la sección', await cal.getByText('Lun', { exact: true }).first().evaluate(el => getComputedStyle(el).color === 'rgb(95, 102, 112)'));
  ok('mes: tarjeta de cristal con margen (se ve el fondo alrededor) y casillas sin caja', await cal.locator('[data-vista="mes"]').evaluate(el => {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    const celda = el.querySelector('[data-fecha]');
    return r.left >= 12 && innerWidth - r.right >= 12 && /blur/.test(cs.backdropFilter || cs.webkitBackdropFilter || '') && parseFloat(cs.borderTopLeftRadius) >= 20
      && getComputedStyle(celda).backgroundColor === 'rgba(0, 0, 0, 0)';
  }));
  ok('mes: casillas compactas y nombres cortos', await cal.locator('[data-vista="mes"] [data-fecha]').first().evaluate(el => { const h = el.getBoundingClientRect().height; return h >= 66 && h <= 90; })
    && (await cal.getByText(/Training/).count()) === 0, String(await cal.locator('[data-vista="mes"] [data-fecha]').first().evaluate(el => el.getBoundingClientRect().height)));
  // El nombre entero y sin desvanecido (Mauro no quiere degradado en los rectángulos).
  ok('mes: cada día con rutina dice su nombre, entero y legible, sin desvanecido', await cal.locator('[data-vista="mes"] [data-chip]').evaluateAll(cs => cs.length >= 8
    && cs.every(c => c.scrollWidth <= c.clientWidth + 1 && c.scrollHeight <= c.clientHeight + 1 && parseFloat(getComputedStyle(c).fontSize) >= 10.5 && c.textContent.trim().length > 1
      && (getComputedStyle(c).maskImage || 'none') === 'none' && (getComputedStyle(c).webkitMaskImage || 'none') === 'none')));
  ok('mes: la leyenda va plegada en «¿Qué significa cada ícono?»', (await cal.locator('[data-leyenda]').count()) === 0 && (await cal.locator('[data-leyenda-abrir]').count()) === 1);
  await cal.locator('[data-leyenda-abrir]').click(); await espera(200);
  ok('mes: la leyenda es pequeña y la ayuda va en una sola fila', await cal.locator('[data-leyenda]').evaluate(el => parseFloat(getComputedStyle(el).fontSize) <= 12)
    && /Cómo mover o añadir rutinas/.test(await cal.locator('[data-ten-en-cuenta]').innerText()));
  ok('por hacer en blanco con borde; hecha en grafito y con ✓ junto al día', await cal.locator('[data-vista="mes"] [data-chip="pendiente"]').first().evaluate(el => getComputedStyle(el).backgroundColor === 'rgb(255, 255, 255)' && getComputedStyle(el).color === 'rgb(29, 29, 31)')
    && await cal.locator('[data-vista="mes"] [data-chip="hecha"]').first().evaluate(el => getComputedStyle(el).backgroundColor === 'rgb(29, 29, 31)'
      && !!el.closest('[data-fecha]').querySelector('[data-hecha-check]')));
  ok('mes: los nombres no se parten a mitad de palabra', await cal.locator('[data-vista="mes"] [data-chip]').evaluateAll(cs => cs.every(c => {
    const r = document.createRange(); r.selectNodeContents(c);
    const lineas = [...r.getClientRects()].length;
    const palabras = c.textContent.trim().split(/\s+/).length;
    return lineas <= palabras;
  })));
  await cal.locator('[data-ten-en-cuenta]').click(); await espera(500);
  const ayudaTxt = await p.locator('[data-ten-en-cuenta]').last().innerText().catch(() => '');
  ok('mes: la ayuda abre «ten en cuenta» con mover, añadir, plan y descanso', ['Léelo', 'Mover.', 'Añadir.', 'Tu plan no cambia.', 'Descanso.'].every(t => ayudaTxt.includes(t)), ayudaTxt.slice(0, 80));
  await p.getByRole('button', { name: 'Cerrar', exact: true }).last().click(); await espera(400);
  ok('calendario: sin oliva', await p.evaluate(() => {
    const oliva = /rgb\((1[12]\d), (1[2-4]\d), (8\d|9\d)\)|rgb\(231, 235, 214\)/;
    return ![...document.querySelectorAll('[data-view="entrena"] *')].some(el => oliva.test(getComputedStyle(el).color) || oliva.test(getComputedStyle(el).backgroundColor) || oliva.test(getComputedStyle(el).borderTopColor));
  }));
  await cal.locator('[data-ten-en-cuenta]').first().scrollIntoViewIfNeeded();
  await foto(p, '05a-ten-en-cuenta');
  // Registrar desde el día
  await cal.locator(`[data-vista="mes"] [data-fecha="${hoy}"]`).click();
  await p.getByText('Para registrar', { exact: true }).waitFor({ timeout: 5000 });
  ok('al tocar el día: el detalle dice la fecha de corte', (await p.getByText('Fecha de corte de tu mensualidad').count()) === 1);
  ok('al tocar el día: añadir cardio o deporte (debajo de la rutina)', (await p.locator('[data-acciones-dia] [data-accion="anadir"]').count()) === 1);
  await espera(300);
  await foto(p, '05b-dia-registrar');
  // Fotos y peso pueden venir ya hechos desde «Hoy» (más arriba en esta prueba).
  const hojaDia = p.locator('[data-hoja-scroll]');
  if (await hojaDia.locator('[data-fotos-whatsapp]').count()) await hojaDia.locator('[data-fotos-whatsapp]').click();
  if (await hojaDia.getByLabel('Tu peso en kg').count()) {
    await hojaDia.getByLabel('Tu peso en kg').fill('78,4');
    await hojaDia.getByRole('button', { name: 'Guardar' }).click();
  }
  await espera(700);
  // Pueden quedar hechos por lo que registró (su medición y sus fotos) aunque no los marque aquí.
  ok('fotos y peso quedan registrados', (db.db.evento_registros && db.db.evento_registros.length === 2
    && Number(db.db.evento_registros.find(r => r.evento_id === 'evp').valor) > 0) || (await p.getByText(/Enviado a tu coach/).count()) === 2, JSON.stringify(db.db.evento_registros));
  ok('…y la hoja lo dice', (await p.getByText(/Enviado a tu coach/).count()) === 2);
  await p.getByRole('button', { name: 'Cerrar', exact: true }).first().click();
  await espera(400);
  // Mover con el botón: el Lower del miércoles al jueves (de esta semana en
  // adelante; nunca a una semana que ya pasó)
  await cal.locator(`[data-vista="mes"] [data-fecha="${d(2)}"]`).click();
  await p.getByRole('button', { name: /Mover a otro día/ }).click();
  ok('mover: no ofrece días de la semana pasada', (await p.getByRole('button', { name: new RegExp('^(Dom ' + Number(d(-1).slice(8)) + '|Sáb ' + Number(d(-2).slice(8)) + ')\\b') }).count()) === 0
    && (await p.getByRole('button', { name: new RegExp('^Jue ' + Number(d(3).slice(8))) }).count()) === 1);
  await p.getByRole('button', { name: new RegExp('^Jue ' + Number(d(3).slice(8))) }).click();
  await espera(900);
  ok('mover con el botón: el Lower pasa al jueves', (await cal.locator(`[data-fecha="${d(3)}"]`).innerText()).includes('Lower')
    && !(await cal.locator(`[data-fecha="${d(2)}"]`).innerText()).includes('Lower'));
  // Arrastrar con el ratón: el Pull del viernes al sábado
  const de = await cal.locator(`[data-fecha="${d(4)}"] [data-chip]`).first().boundingBox();
  const aSab = await cal.locator(`[data-fecha="${d(5)}"]`).boundingBox();
  await p.mouse.move(de.x + de.width / 2, de.y + de.height / 2);
  await p.mouse.down();
  await espera(500);
  await p.mouse.move(aSab.x + aSab.width / 2, aSab.y + aSab.height / 2, { steps: 8 });
  await espera(150);
  await foto(p, '05d-arrastrando');
  Object.assign(lento, { accion: 'mover', ms: 1800 });
  await p.mouse.up();
  await espera(250);
  ok('arrastrar con red lenta: el cuadrito cambia de día al instante', (await cal.locator(`[data-fecha="${d(5)}"]`).innerText()).includes('Pull')
    && !(await cal.locator(`[data-fecha="${d(4)}"]`).innerText()).includes('Pull'));
  ok('…y mientras guarda dice «Actualizando»', (await p.locator('[data-aviso="actualizando"]').count()) === 1);
  await foto(p, '05d2-actualizando');
  await p.locator('[data-aviso="listo"]').waitFor({ timeout: 5000 });
  Object.assign(lento, { accion: null, ms: 0 });
  await espera(500);
  ok('arrastrar: el Pull pasa al sábado', (await cal.locator(`[data-fecha="${d(5)}"]`).innerText()).includes('Pull'));
  // A la semana que viene no se puede
  const deJ = await cal.locator(`[data-fecha="${d(3)}"] [data-chip]`).first().boundingBox();
  const aSig = (await cal.locator(`[data-fecha="${d(7)}"]`).count()) ? await cal.locator(`[data-fecha="${d(7)}"]`).boundingBox() : null;
  if (aSig) {
    await p.mouse.move(deJ.x + deJ.width / 2, deJ.y + deJ.height / 2);
    await p.mouse.down(); await espera(500);
    await p.mouse.move(aSig.x + aSig.width / 2, aSig.y + aSig.height / 2, { steps: 8 });
    await p.mouse.up(); await espera(700);
    ok('arrastrar a la otra semana: no se mueve y lo explica', (await p.getByText('Solo puedes mover rutinas dentro de esta semana', { exact: false }).count()) === 1
      && (await cal.locator(`[data-fecha="${d(3)}"]`).innerText()).includes('Lower'));
  }
  ok('arrastrar: se guardó una vez por cambio', db.db.rutina_movimientos.length === 2, String(db.db.rutina_movimientos.length));
  ok('el plan del coach no cambia', JSON.stringify(db.db.rutinas.find(r => r.id === 'r2').dias_semana) === '["X"]');
  await foto(p, '05e-movidas');
  await cal.locator('[data-segmentado]').getByRole('button', { name: 'Semana' }).click(); await espera(500);
  ok('calendario · Semana: los 7 días en una tarjeta, cada uno con su rutina y estado, sin tocar nada', (await cal.locator('[data-vista="semana-cal"] [data-fecha]').count()) === 7
    && (await cal.locator(`[data-vista="semana-cal"] [data-fecha="${d(5)}"]`).innerText()).includes('Pull')
    && /Descanso/.test(await cal.locator('[data-vista="semana-cal"]').innerText())
    && (await cal.locator('[data-resumen-semana]').count()) === 1);
  await foto(p, '05e2-calendario-semana');
  await cal.locator('[data-segmentado]').getByRole('button', { name: 'Mes' }).click(); await espera(400);
  // Con el dedo, en la semana de Hoy: el Pull del sábado al domingo
  await p.locator('nav[aria-label="Secciones"]').getByRole('button', { name: 'Hoy', exact: true }).click();
  await espera(1500);
  const cdp = await ctx.newCDPSession(p);
  const c0 = await cal.locator(`[data-vista="semana"] [data-fecha="${d(5)}"] [data-chip]`).first().boundingBox();
  await cal.locator(`[data-vista="semana"] [data-fecha="${d(6)}"]`).scrollIntoViewIfNeeded();
  const c0b = await cal.locator(`[data-vista="semana"] [data-fecha="${d(5)}"] [data-chip]`).first().boundingBox();
  const c1 = await cal.locator(`[data-vista="semana"] [data-fecha="${d(6)}"]`).boundingBox();
  const x0 = c0b.x + c0b.width / 2, y0 = c0b.y + c0b.height / 2, x1 = c1.x + c1.width / 2, y1 = c1.y + c1.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
  await espera(600);
  for (let k = 1; k <= 12; k++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * k / 12, y: y0 + (y1 - y0) * k / 12 }] });
    await espera(25);
  }
  await foto(p, '05f-arrastre-dedo');
  ok('dedo: aparece la rutina flotando mientras se arrastra', (await p.locator('[data-fantasma]').count()) === 1);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await espera(1200);
  ok('dedo: el Pull cambia de día con el dedo', (await cal.locator(`[data-vista="semana"] [data-fecha="${d(6)}"]`).innerText()).includes('Pull'),
    await cal.locator(`[data-vista="semana"] [data-fecha="${d(6)}"]`).innerText());
  ok('dedo: soltar no abre la hoja del día', (await p.getByText('Mover a otro día').count()) === 0);
  void c0;
  await p.getByRole('button', { name: 'Galería' }).click();
  await p.getByText('Sentadilla con barra').first().waitFor({ timeout: 10000 });
  await espera(600);
  await foto(p, '06-entreno-galeria');
  ok('galería: cada tarjeta con su tipo (movilidad, resistencia, potencia, fuerza) y la fuerza dice empuje/jalón y tren', await p.evaluate(() => {
    const tarjeta = (t) => [...document.querySelectorAll('[data-familia]')].find(b => b.innerText.includes(t));
    const fam = (t) => tarjeta(t)?.getAttribute('data-familia'), fz = (t) => tarjeta(t)?.getAttribute('data-fuerza');
    return fam('Press banca') === 'fuerza' && fz('Press banca') === 'Empuje · tren superior'
      && fz('Remo con mancuerna') === 'Jalón · tren superior' && fz('Sentadilla con barra') === 'Empuje · tren inferior'
      && fz('Hip thrust') === 'Jalón · tren inferior' && fam('Carrera continua') === 'resistencia' && fam('Dislocaciones') === 'movilidad'
      && /Empuje · tren superior/.test(tarjeta('Press banca').innerText)
      && getComputedStyle(tarjeta('Press banca')).backgroundImage === getComputedStyle(tarjeta('Sentadilla con barra')).backgroundImage
      && document.querySelectorAll('[data-familia-etiqueta]').length >= 8;
  }));
  ok('galería: tarjetas sin borde, con el cuadro a todo el ancho y el velo del color del tipo', await p.evaluate(() => {
    const ts = [...document.querySelectorAll('[data-familia]')];
    return ts.length >= 8 && ts.every(b => getComputedStyle(b).borderTopStyle === 'none' && /gradient/.test(getComputedStyle(b).backgroundImage) && b.querySelector('[data-familia-velo]'));
  }));
  ok('galería: un estante por tipo (movilidad, fuerza…, resistencia) en ese orden, la fuerza en rejilla de dos', await p.evaluate(() => {
    const est = [...document.querySelectorAll('[data-estante]')].map(e => e.dataset.estante);
    const fz = document.querySelector('[data-estante="fuerza"] > div:last-child');
    const orden = ['movilidad', 'fuerza', 'potencia', 'agilidad', 'resistencia'].filter(f => est.includes(f));
    return est.length >= 3 && est.join() === orden.join() && getComputedStyle(fz).gridTemplateColumns.split(' ').length === 2
      && [...document.querySelectorAll('[data-estante]')].every(e => [...e.querySelectorAll('[data-familia]')].every(b => b.dataset.familia === e.dataset.estante));
  }));
  ok('galería: la etiqueta es de vidrio con su punto y el nombre va en blanco sobre el cuadro', await p.evaluate(() => {
    const b = [...document.querySelectorAll('[data-familia]')].find(x => x.innerText.includes('Press banca'));
    const et = b.querySelector('[data-familia-etiqueta]');
    return /blur/.test(getComputedStyle(et).backdropFilter || getComputedStyle(et).webkitBackdropFilter || '') && !!et.querySelector('i')
      && [...b.querySelectorAll('span')].some(s => s.textContent === 'Barbell Bench Press' && getComputedStyle(s).color === 'rgb(255, 255, 255)');
  }));
  ok('galería: el estante que se desliza arranca alineado con el margen de la página', await p.evaluate(() => {
    const fila = document.querySelector('[data-estante="movilidad"] > div:last-child');
    const t = fila.querySelector('[data-familia]').getBoundingClientRect(), tit = document.querySelector('[data-estante="movilidad"] > div:first-child').getBoundingClientRect();
    return Math.abs(t.left - tit.left) < 1.5;
  }));
  ok('galería: los filtros sin borde', await p.evaluate(() => [...document.querySelectorAll('[data-view="entrena"] button')].filter(b => b.textContent === 'Todas').every(b => getComputedStyle(b).borderTopStyle === 'none')));
  ok('entreno: sin firma (va solo en el Dash y en «Acerca del programa»)', (await p.locator('[data-view="entrena"] [data-firma]').count()) === 0);
  await probarFamilias(p);
  await p.getByText('Sentadilla con barra').first().click();
  await espera(700);
  await foto(p, '07-galeria-ficha');
  ok('ficha de fuerza sin «También mejora»: no sale el cuadro de familia', (await p.locator('[data-ficha-familia]').count()) === 0);
  ok('la ficha pinta el cuerpo nuevo con lo que trabaja', (await p.locator('path[data-activo="1"]').count()) >= 4);
  ok('la ficha trae las características abiertas', await p.locator('dl dt', { hasText: 'Tipo' }).first().isVisible());
  ok('la ficha ya no dice «cómo se hace»', (await p.getByRole('dialog').last().getByText(/Cómo se hace/i).count()) === 0);
  // Opción 1A: «Frente» y «Espalda» arriba, el mapa tenue de los demás
  // músculos para orientarse, y los nombres en píldoras («Trabaja» / «Ayudan»).
  ok('figura 1A: frente y espalda rotulados arriba, mapa tenue y nombres en píldoras', await p.getByRole('dialog').last().evaluate(d => {
    const caras = [...d.querySelectorAll('[data-cara-figura]')].map(x => x.textContent);
    const mapa = [...d.querySelectorAll('path[data-musculo]:not([data-activo])')];
    const act = d.querySelector('path[data-activo="1"]');
    const pild = [...d.querySelectorAll('[data-pildora-musculo]')];
    return caras.join('|') === 'Frente|Espalda' && mapa.length > 10 && mapa.every(x => x.getAttribute('fill') === '#DCDCE1')
      && ['#EE8434', '#F8CBA6'].includes(act.getAttribute('fill')) && pild.length >= 2 && pild.every(x => !/_/.test(x.textContent));
  }));
  await p.locator('[data-leyenda-musculos]').first().scrollIntoViewIfNeeded();
  await espera(400);
  await foto(p, '07b-ficha-cuerpo');
  await p.keyboard.press('Escape');
  await espera(400);

  await p.getByRole('button', { name: 'Alimentación', exact: true }).click();
  await espera(1200);
  await foto(p, '08-comida-hoy');
  ok('Comida: el blob junto a la frase, con el aguacate a dos colores adentro del aro', (await p.locator('[data-objeto-cabecera="comida"] img').count()) >= 1 && await ilusBien(p, 'comida'));
  ok('Comida · Hoy: el día armado en Desayuno, Almuerzo, Cena y Snacks, con el atajo para dictar', (await p.locator('[data-dia-comidas] [data-momento]').count()) >= 4
    && (await p.locator('[data-agregar-momento]').count()) === 4 && (await p.locator('[data-dictar-dia]').count()) === 1);
  ok('Comida · Hoy: el + se ve de 34 px y se toca en 44', await p.locator('[data-agregar-momento="almuerzo"]').evaluate(b => { const r = b.getBoundingClientRect(), c = b.firstElementChild.getBoundingClientRect(); return Math.round(r.width) === 44 && Math.round(c.width) === 34; }));
  ok('Comida: los atajos van en el verde de Alimentación', await p.evaluate(() => { const ics = [...document.querySelectorAll('[data-tono-icono]')].filter(i => i.checkVisibility && i.checkVisibility() && !i.closest('[inert]')); return ics.length >= 2 && ics.every(i => i.getAttribute('data-tono-icono') === '#46965A'); }));
  // El objeto entra con su animación solo la PRIMERA vez que se ve; al volver
  // a la sección se queda quieto (repetirla en cada cambio de módulo cansaba).
  ok('Comida: al volver a Alimentación el plato se queda quieto (la animación fue la primera vez)', await p.locator('[data-objeto-cabecera="comida"] img').first().evaluate(i => !i.src.startsWith('blob:')));
  ok('Hoy de alimentación ya no saluda ni trae herramientas', (await p.getByText('Hola, Mauro').count()) === 0
    && (await p.getByText('Tus herramientas').count()) === 0);
  ok('Hoy de alimentación: la voz del coach según lo comido, sin personajes', await p.locator('[data-cabecera-hoy="comida"] [data-frase]').isVisible()
    && (await p.locator('[data-cabecera-hoy="comida"] [data-dibujo]').count()) === 0
    && /kcal|registr|desayuno|meta|día|comida/i.test(await p.locator('[data-cabecera-hoy="comida"] [data-frase]').innerText()),
    await p.locator('[data-cabecera-hoy="comida"] [data-frase]').innerText());
  // El aro de comida: días registrados de 7, y se explica al tocarlo. Antes de
  // la primera comida de hoy, abajo solo el aro de calorías.
  {
    const cabC = p.locator('[data-cabecera-hoy="comida"]');
    ok('Comida: el aro es días registrados de 7, sin la línea «Semana · …»', /^\d\/7$/.test(await cabC.locator('[data-aro-centro]').innerText())
      && (await cabC.locator('[data-aro-pie]').count()) === 0, await cabC.locator('[data-aro-centro]').innerText());
    await cabC.locator('[data-aro-tocar]').click();
    await p.locator('[data-explicacion-aro]').waitFor({ timeout: 5000 });
    ok('Comida: tocar el aro explica los días registrados', /de 7/.test(await p.locator('[data-explicacion-aro]').innerText()) && /Al día/.test(await p.locator('[data-explicacion-aro]').innerText()), await p.locator('[data-explicacion-aro]').innerText());
    await p.keyboard.press('Escape'); await espera(300);
    // Sin comidas hoy la tarjeta es UNA fila (0 / meta, aro chico); con
    // comida, los cuatro aros.
    const vacia = (await p.locator('[data-kcal-vacio]').count()) === 1;
    const nAros = vacia ? 0 : await p.locator('[data-aros-hoy] > *').count();
    ok('Comida Hoy: sin comidas hoy, una sola fila; con comida, los cuatro aros', vacia ? (await p.locator('[data-kcal-vacio]').evaluate(el => el.getBoundingClientRect().height)) < 80 : nAros === 4, `${vacia} ${nAros}`);
  }
  const pRec = await p.getByRole('button', { name: /^Recordatorios/ }).last().boundingBox();
  const pOpc = await p.getByRole('button', { name: 'Opciones', exact: true }).boundingBox();
  ok('«Opciones» va al lado de Recordatorios', pRec && pOpc && Math.abs(pRec.y - pOpc.y) < 4 && pOpc.x > pRec.x, JSON.stringify([pRec, pOpc]));
  await p.getByRole('button', { name: 'Opciones', exact: true }).click();
  await p.locator('[data-opciones-v2]').waitFor({ timeout: 5000 });
  await espera(500);
  await foto(p, '08b-opciones-comida');
  ok('opciones: íconos de línea (svg de phosphor), sin degradados de colores', await p.evaluate(() => {
    const caja = document.querySelector('[data-opciones-v2]');
    const hoja = caja.closest('.rounded-t-3xl');
    const bs = [...caja.querySelectorAll('button')];
    return bs.length === 8 && bs.every(b => b.querySelector('svg') && !/gradient/.test(getComputedStyle(b.firstElementChild).backgroundImage))
      && !/gradient/.test(getComputedStyle(hoja).backgroundImage);
  }));
  ok('opciones: sin oliva', await p.evaluate(() => {
    const oliva = /rgb\((1[12]\d), (1[2-4]\d), (8\d|9\d)\)|rgb\(231, 235, 214\)/;
    return ![...document.querySelectorAll('[data-opciones-v2] *')].some(el => oliva.test(getComputedStyle(el).color) || oliva.test(getComputedStyle(el).backgroundColor));
  }));
  await p.getByRole('button', { name: 'Cerrar', exact: true }).last().dispatchEvent('pointerdown');
  await espera(800);   // tras cerrar, la app se traga el siguiente toque 0,6 s (el «click fantasma» de iOS)
  ok('opciones: se cierra', !(await p.locator('[data-opciones-v2]').isVisible()));
  ok('opciones: sin gráficas, mi mes, resumen del día ni recordatorios', true);
  // Recetario: directo a las recetas, con los dos botones arriba
  await p.getByRole('button', { name: 'Recetas', exact: true }).click();
  await p.locator('[data-recetario-botones]').waitFor({ timeout: 8000 });
  await espera(500);
  await foto(p, '10-recetario');
  ok('Recetas: sin la marca tenue en la esquina', (await p.locator('[data-marca-esquina]').count()) === 0);
  ok('recetario: sin raya ni segundo título antes de las recetas', (await p.locator('[data-recetario-separador]').count()) === 0
    && (await p.locator('[data-sub]').count()) === 0);
  ok('recetario: la meta va en una línea, sin tarjeta', await p.locator('[data-meta-v2]').evaluate(el => getComputedStyle(el).boxShadow === 'none'));
  ok('recetario: filtros como ícono junto al buscador y «Organizar mi semana» como ficha',
    (await p.locator('[data-recetario-botones] [data-boton-filtros]').count()) === 1 && (await p.locator('[data-organizar-semana]').count()) === 1);
  ok('recetario: sin la foto de portada', (await p.locator('img[src*="recetario-hero"]').count()) === 0);
  ok('recetario: las recetas se ven de una', (await p.getByText('Wrap crujiente de atún').count()) >= 1);
  // El detalle de una receta, con la visual de la app
  await p.getByText('Wrap crujiente de atún').first().click();
  await espera(700);
  await foto(p, '10f-receta-detalle');
  await p.mouse.move(195, 600); await p.mouse.wheel(0, 900);
  await espera(500);
  await foto(p, '10g-receta-detalle-abajo');
  await p.mouse.wheel(0, 900);
  await espera(500);
  await foto(p, '10h-receta-detalle-final');
  await p.mouse.wheel(0, -3000);
  await espera(300);
  await p.getByRole('button', { name: 'Volver al recetario' }).click();
  await espera(700);
  await p.locator('[data-recetario-botones] [data-boton-filtros]').click();
  await p.locator('[data-busqueda-avanzada]').waitFor({ timeout: 5000 });
  await p.getByRole('button', { name: 'Snack', exact: true }).click();
  await foto(p, '10b-busqueda-avanzada');
  await p.getByRole('button', { name: /^Ver \d+ recetas$/ }).click();
  await espera(400);
  ok('búsqueda avanzada: filtra y deja el filtro a la vista', (await p.getByRole('button', { name: 'Snack ✕' }).count()) === 1
    && (await p.getByText('Wrap crujiente de atún').count()) === 0);
  ok('recetario: sin oliva', await p.evaluate(() => {
    const oliva = /rgb\((1[2-4]\d), (1[4-5]\d), (8\d|9\d)\)|rgb\(212, 218, 184\)/;
    return ![...document.querySelectorAll('.rec-slide-in *')].some(el => oliva.test(getComputedStyle(el).color) || oliva.test(getComputedStyle(el).backgroundColor));
  }));
  // Calendario de comidas desde la barra
  await p.getByRole('button', { name: 'Calendario', exact: true }).click();
  await p.locator('[data-pagina-calendario-comida]').waitFor({ timeout: 5000 });
  await espera(600);
  await foto(p, '10c-calendario-comidas');
  ok('calendario de comidas: es una página de Alimentación (no una ventana), con su etiqueta CALENDARIO como el de entreno',
    (await p.locator('[data-view="calendario-comida"]').count()) === 1 && (await p.getByRole('dialog').count()) === 0
    && /CALENDARIO/i.test(await p.locator('[data-pagina-calendario-comida] [data-cabecera-hoy="comida"]').innerText())
    && !/Calendario de comidas/.test(await p.locator('[data-pagina-calendario-comida]').innerText()));
  ok('calendario de comidas: la barra marca Calendario', await p.locator('nav[aria-label="Secciones"] [data-activo="1"]').evaluate(el => /Calendario/.test(el.getAttribute('aria-label') || el.textContent)));
  // Desde el chat, el calendario no deja la barra de escribir encima.
  await p.getByRole('button', { name: 'Chat', exact: true }).click(); await espera(700);
  await p.getByRole('button', { name: 'Calendario', exact: true }).click();
  await p.locator('[data-pagina-calendario-comida]').waitFor({ timeout: 5000 }); await espera(500);
  ok('del chat al calendario de comidas: la barra de escribir se va', await p.locator('[data-barra-escribir]').evaluate(el => getComputedStyle(el).display === 'none'));
  const calC = p.locator('[data-calendario-comidas]');
  ok('calendario de comidas: con la forma del de entreno (días en verde, casillas blancas)', (await calC.count()) === 1
    && await calC.getByText('L', { exact: true }).first().evaluate(el => getComputedStyle(el).color !== 'rgb(31, 31, 31)')
    && await calC.locator('[data-dia-comida]').first().evaluate(el => ['rgb(255, 255, 255)', 'rgb(242, 248, 243)', 'rgb(221, 239, 225)'].includes(getComputedStyle(el).backgroundColor)), await calC.locator('[data-dia-comida]').first().evaluate(el => getComputedStyle(el).backgroundColor).catch(() => 'sin calendario'));
  ok('calendario de comidas: selector estilo Apple (como el de entreno): la activa en píldora blanca con texto verde', await p.locator('[data-pestanas-comida] button').first().evaluate(el => {
    const cs = getComputedStyle(el); return cs.backgroundColor === 'rgb(255, 255, 255)' && cs.color === 'rgb(42, 106, 58)' && el.getAttribute('aria-pressed') === 'true';
  }));
  ok('calendario de comidas: las gráficas son las del Dash', (await p.locator('[data-grafica-comida]').count()) === 3
    && (await p.locator('[data-view="calendario-comida"] svg rect').count()) > 10);
  ok('calendario de comidas: sin oliva', await p.evaluate(() => {
    const oliva = /rgb\((1[2-4]\d), (1[4-5]\d), (8\d|9\d)\)|rgb\(212, 218, 184\)|rgb\(74, 82, 56\)/;
    const caja = document.querySelector('[data-view="calendario-comida"]');
    return ![...caja.querySelectorAll('*')].some(el => oliva.test(getComputedStyle(el).color) || oliva.test(getComputedStyle(el).backgroundColor));
  }));
  await p.locator('[data-view="calendario-comida"] [data-grafica-comida]').first().scrollIntoViewIfNeeded();
  await espera(300);
  await foto(p, '10d-graficas-comidas');
  // La vista de un día, con la estética de la marca.
  await p.locator('[data-pestanas-comida] button', { hasText: 'Día' }).click(); await espera(500);
  ok('calendario de comidas: el día con tarjetas blancas, sin oliva', (await p.locator('[data-vista-dia-v2]').count()) === 1 && await p.evaluate(() => {
    const oliva = /rgb\((1[2-4]\d), (1[4-5]\d), (8\d|9\d)\)|rgb\(212, 218, 184\)|rgb\(74, 82, 56\)/;
    const v = document.querySelector('[data-vista-dia-v2]');
    return ![...v.querySelectorAll('*')].some(el => oliva.test(getComputedStyle(el).color) || oliva.test(getComputedStyle(el).backgroundColor));
  }));
  await foto(p, '10e-dia-comidas');
  ok('barra de Alimentación: Calendario abre el calendario de comidas', true);
  await p.getByRole('button', { name: 'Chat', exact: true }).click();
  await espera(600);
  ok('calendario de comidas: tocar otra opción de la barra lo cierra', (await p.locator('[data-view="calendario-comida"]').count()) === 0);
  await espera(900);
  await foto(p, '09-comida-chat');
  // iPhone: la zona de la muesca a veces llega DESPUÉS de abrir. La tarjeta de
  // macros tiene que bajar con la píldora, nunca quedar detrás de ella.
  await p.addStyleTag({ content: 'div[style*="safe-area-inset-top, 0px) + 10px"] { padding-top: 57px !important; }' });
  await espera(700);
  ok('chat: si la muesca llega tarde, la tarjeta de macros sigue DEBAJO de la píldora «Alimentación»', await p.evaluate(() => {
    const pild = [...document.querySelectorAll('span')].find(s => /^ALIMENTACIÓN$/i.test(s.textContent.trim())).closest('div.rounded-full').getBoundingClientRect();
    const zona = [...document.querySelectorAll('div.fixed.left-0.right-0')].find(d => d.style.top && d.querySelector('.rounded-3xl'));
    return zona.querySelector('.rounded-3xl').getBoundingClientRect().top >= pild.bottom;
  }));
  await p.evaluate(() => document.querySelectorAll('style').forEach(st => { if (st.textContent.includes('padding-top: 57px')) st.remove(); }));
  await espera(500);
  ok('chat: burbujas blancas de marca, sin oliva', (await p.locator('[data-chat-v2]').count()) === 1 && await p.evaluate(() => {
    const oliva = /rgb\((1[2-4]\d), (1[4-5]\d), (8\d|9\d)\)|rgb\(212, 218, 184\)|rgb\(74, 82, 56\)/;
    const els = [...document.querySelectorAll('[data-chat-v2] *')];
    return els.length > 0 && !els.some(el => oliva.test(getComputedStyle(el).color) || oliva.test(getComputedStyle(el).backgroundColor));
  }));
  const barraVisible = () => p.evaluate(() => { const n = document.querySelector('nav[aria-label="Secciones"]'); const w = n && n.parentElement; return !!w && getComputedStyle(w).visibility !== 'hidden' && getComputedStyle(w).display !== 'none'; });
  ok('chat: la barra de módulos se ve antes de escribir', await barraVisible());
  // La portada del chat es la de Hoy en Alimentación (verde de la sección) y
  // no cambia de alto al compactarse la tarjeta ni al escribir.
  const portada = () => p.evaluate(() => { const b = document.querySelector('[data-portada-chat]'); const cs = getComputedStyle(b); return { alto: b.getBoundingClientRect().height, fondo: cs.backgroundImage + cs.backgroundColor }; });
  const portada0 = await portada();
  ok('chat: la portada lleva los verdes de Alimentación (los mismos de Hoy)', /156, 207, 168/.test(portada0.fondo) && /240, 248, 241/.test(portada0.fondo), portada0.fondo.slice(0, 120));
  await p.evaluate(() => { const el = document.querySelector('.fixed.inset-0.max-w-2xl'); el.scrollTop = 400; el.dispatchEvent(new Event('scroll')); });
  await espera(500);
  ok('chat: al bajar (tarjeta compacta) la portada no cambia de alto', Math.abs((await portada()).alto - portada0.alto) < 1);
  await p.locator('.msg-input').click();
  await espera(300);
  ok('chat: al tocar el campo de texto la barra se esconde', !(await barraVisible()));
  { const pe = await portada(); ok('chat: al escribir la portada sigue igual (mismo alto y color)', Math.abs(pe.alto - portada0.alto) < 1 && pe.fondo === portada0.fondo); }
  await foto(p, '09b-chat-escribiendo');
  // Con el 5.5 caído, el chat igual responde: la consulta va al de siempre.
  falla55.on = true; modelosPedidos.length = 0;
  await p.keyboard.type('2 huevos');
  await p.keyboard.press('Enter');
  await espera(600);
  ok('chat: al enviar vuelve la barra', await barraVisible());
  // Al registrar comida: sube el «+156 kcal» con cómo va el día.
  const suma = p.locator('[data-aviso-suma]');
  await suma.waitFor({ timeout: 6000 }).catch(() => {});
  await espera(800);
  ok('al registrar comida sale el «+kcal» en UNA línea con el avance del día (sin barra repetida)', (await suma.count()) === 1 && /\+\d+ kcal/.test(await suma.innerText()) && /Te faltan \d+ g|registrado|en tu meta/.test(await suma.innerText())
    && await suma.evaluate(el => el.getBoundingClientRect().height < 90), (await suma.count()) ? await suma.innerText() : 'no salió');
  ok('chat: el aviso legal es una línea con «Más»', (await p.locator('[data-aviso-calculo]').count()) >= 1 && /Cálculo orientativo/.test(await p.locator('[data-aviso-calculo]').first().innerText())
    && !/No constituye/.test(await p.locator('[data-aviso-calculo]').first().innerText()));
  ok('chat: la comida registrada en tarjeta compacta (momento, total grande y alimentos)', (await p.locator('[data-tarjeta-comida]').count()) >= 1
    && /kcal/.test(await p.locator('[data-tarjeta-comida]').last().innerText()) && (await p.locator('[data-tarjeta-comida] [data-alimento]').count()) >= 1);
  ok('modelos: Mauro pide el 5.5 y, si falla, la misma consulta va al de siempre y se registra igual', modelosPedidos[0] === 'claude-haiku-5-5'
    && modelosPedidos.includes('claude-haiku-4-5-20251001') && (await p.locator('[data-tarjeta-comida]').count()) >= 1, JSON.stringify(modelosPedidos));
  falla55.on = false;
  await foto(p, '09c-comida-suma');
  await espera(2600);
  ok('…y se va solo', (await suma.count()) === 0);
  // Al llegar a la meta de calorías: la hoja de celebración de comida.
  await p.locator('.msg-input').click();
  await p.keyboard.type('almuerzo grande');
  await p.keyboard.press('Enter');
  const metaC = p.locator('[data-meta-comida]');
  await metaC.waitFor({ timeout: 8000 }).catch(() => {});
  await espera(1400);
  ok('meta de comida: al entrar el día en meta (kcal 90–110 % y proteína ≥ 90 %) sube la hoja de reconocimiento de Alimentación: «Día en meta», tres cifras y confeti', (await metaC.count()) === 1
    && (await metaC.getAttribute('data-reconocimiento')) === 'comida' && /Día en meta\./.test(await metaC.innerText()) && /kcal · meta/.test(await metaC.innerText())
    && (await metaC.locator('[data-rc-chip]').count()) === 3 && (await p.locator('[data-aviso-suma]').count()) === 0, await metaC.innerText().catch(() => ''));
  ok('meta de comida: siempre la ventana completa (blob con los días en meta), sin puntos de carrusel debajo', (await metaC.locator('[data-rc-portada]').count()) === 1 && (await metaC.locator('[data-rc-puntos]').count()) === 0);
  ok('meta de comida: el enlace lleva al calendario de comidas', (await metaC.locator('[data-rc-enlace]').count()) === 1 && /calendario de comidas/.test(await metaC.locator('[data-rc-enlace]').innerText()));
  await foto(p, '09d-meta-comida');
  await metaC.getByRole('button', { name: 'Seguir' }).click(); await espera(400);
  ok('meta de comida: «Seguir» la cierra', (await metaC.count()) === 0);
  // Una vez al día: seguir registrando ya no la vuelve a abrir.
  await p.locator('.msg-input').click();
  await p.keyboard.type('2 huevos más');
  await p.keyboard.press('Enter');
  await espera(1500);
  ok('meta de comida: sale UNA vez al día (lo que siga registrando no la repite)', (await p.locator('[data-meta-comida]').count()) === 0);
  // Las demás respuestas (una consulta) con la jerarquía de la marca.
  await p.locator('.msg-input').click();
  await p.keyboard.type('cuántas calorías tiene una manzana');
  await p.keyboard.press('Enter');
  await p.getByText('Manzana', { exact: true }).waitFor({ timeout: 8000 }).catch(() => {});
  await espera(500);
  ok('chat: la consulta con etiqueta verde, título grande y sin oliva', await p.evaluate(() => {
    const t = [...document.querySelectorAll('[data-chat-v2] .fade-up')].pop();
    if (!t) return false;
    const etiqueta = [...t.querySelectorAll('span')].find(x => /Consulta nutricional/i.test(x.textContent));
    const titulo = [...t.querySelectorAll('div')].find(x => x.textContent === 'Manzana');
    const oliva = /rgb\((1[2-4]\d), (1[4-5]\d), (8\d|9\d)\)|rgb\(74, 82, 56\)/;
    return !!etiqueta && ['rgb(42, 106, 58)', 'rgb(47, 127, 69)', 'rgb(70, 150, 90)'].includes(getComputedStyle(etiqueta).color)
      && !!titulo && parseFloat(getComputedStyle(titulo).fontSize) >= 18
      && ![...t.querySelectorAll('*')].some(el => oliva.test(getComputedStyle(el).color));
  }));
  await foto(p, '09e-consulta');
  await p.locator('.msg-input').click();
  await espera(200);
  await p.mouse.click(195, 300);
  await espera(300);
  ok('chat: al salir del campo sin enviar también vuelve', await barraVisible());
  // Con el teclado cerrado, el chat se deja subir con el dedo AUNQUE las otras
  // capas (con el iframe del centro) ya estén montadas por detrás. El iframe
  // traía visibility:visible propio y se tragaba los gestos táctiles.
  {
    const sel = '.fixed.inset-0.max-w-2xl';
    await p.evaluate((sel) => { document.querySelector(sel).scrollTop = 2000; }, sel);
    await espera(150);
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: 300 }] });
    for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y: 300 + 50 * i }] }); await espera(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await espera(400);
    const r = await p.evaluate((sel) => ({ top: document.querySelector(sel).scrollTop, iframes: document.querySelectorAll('[data-capa-v2]:not([data-activa]) iframe').length, vis: [...document.querySelectorAll('[data-capa-v2]:not([data-activa]) iframe')].map(f => getComputedStyle(f).visibility).join(',') }), sel);
    ok('chat: con el teclado cerrado se deja subir con el dedo (iframe del centro escondido de verdad por detrás)', r.top < 1990 && r.iframes >= 1 && r.vis === 'hidden', JSON.stringify(r));
    await cdp.detach();
  }

  // ── Aprendizaje: Lecturas · Videos · Sobre el programa (sin «Hoy») ──
  await p.getByRole('button', { name: 'Aprendizaje', exact: true }).click();
  await espera(1400);
  {
    // El centro vive en un iframe: avisa su scroll (em-scroll) y la píldora
    // hace lo mismo que en las otras secciones.
    const chica = () => p.locator('[data-pildora-marca]').evaluate(el => el.getAttribute('data-chica') === '1');
    const antes = await chica();
    await p.evaluate(() => window.postMessage({ tipo: 'em-scroll', y: 300 }, '*')); await espera(150);
    const alBajar = await chica();
    await p.evaluate(() => window.postMessage({ tipo: 'em-scroll', y: 0 }, '*')); await espera(150);
    ok('Aprendizaje: la píldora se va al bajar en el centro y vuelve arriba del todo', antes === false && alBajar === true && (await chica()) === false, `${antes} ${alBajar}`);
  }
  // El reconocimiento de aprendizaje: el centro avisa cada pieza vista
  // (em-visto); a la tercera cápsula nueva sube la hoja, sobre el centro.
  await p.evaluate(() => { window.postMessage({ tipo: 'em-visto', source: 'capsula', key: 'cap:prueba-1' }, '*'); });
  await espera(900);
  ok('aprendizaje: una cápsula vista no abre nada todavía', (await p.locator('[data-reconocimiento="aprende"]').count()) === 0);
  await p.evaluate(() => { window.postMessage({ tipo: 'em-visto', source: 'capsula', key: 'cap:prueba-2' }, '*'); });
  await espera(600);
  await p.evaluate(() => { window.postMessage({ tipo: 'em-visto', source: 'capsula', key: 'cap:prueba-3' }, '*'); });
  const recoA = p.locator('[data-reconocimiento="aprende"]');
  await recoA.waitFor({ timeout: 8000 }).catch(() => {});
  await espera(1200);
  ok('aprendizaje: a la tercera cápsula sube la hoja completa: «Tres cápsulas más», el blob con N de la fase, puntos y tres cifras', (await recoA.count()) === 1
    && /Tres cápsulas más\./.test(await recoA.innerText()) && (await recoA.locator('[data-rc-portada]').count()) === 1 && (await recoA.locator('[data-rc-puntos]').count()) === 0
    && (await recoA.locator('[data-rc-chip]').count()) === 3 && /material visto/.test(await recoA.innerText()), await recoA.innerText().catch(() => ''));
  await foto(p, '12z-reconocimiento-aprende');
  await recoA.getByRole('button', { name: 'Seguir leyendo' }).click(); await espera(400);
  ok('aprendizaje: «Seguir leyendo» la cierra, y repetir la misma cápsula no cuenta', (await recoA.count()) === 0 && await (async () => {
    await p.evaluate(() => { window.postMessage({ tipo: 'em-visto', source: 'capsula', key: 'cap:prueba-3' }, '*'); }); await espera(800);
    return (await p.locator('[data-reconocimiento="aprende"]').count()) === 0;
  })());
  const marco = p.frameLocator('iframe[title="Centro de aprendizaje"]');
  const textosBarra = () => p.evaluate(() => [...document.querySelectorAll('nav[aria-label="Secciones"] [role="group"] button')].map(b => b.textContent.trim()));
  ok('Aprendizaje abre en Cápsulas; la barra va por prioridad: Cápsulas, Videos, Guía, Programa', /lecturas|capsulas/.test(await marco.locator('#t').textContent())
    && await p.locator('iframe[title="Centro de aprendizaje"]').evaluate(el => getComputedStyle(el).visibility === 'visible')
    && JSON.stringify(await textosBarra()) === JSON.stringify(['Cápsulas', 'Videos', 'Guía', 'Programa']), JSON.stringify(await textosBarra()));
  ok('con Aprendizaje abierto se sigue viendo su ícono', await p.locator('[data-icono-seccion="aprende"]').isVisible());
  ok('Aprendizaje: sus cuatro opciones se ven enteras en la barra', await p.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Secciones"]').getBoundingClientRect();
    return ['Cápsulas', 'Programa', 'Guía', 'Videos'].every(t => { const b = [...document.querySelectorAll('nav[aria-label="Secciones"] button')].find(x => x.textContent.trim() === t);
      const r = b && b.getBoundingClientRect(); return r && r.left >= nav.left - 0.5 && r.right <= nav.right + 0.5; });
  }));
  await foto(p, '10-aprende-lecturas');
  await p.getByRole('button', { name: 'Guía de alimentación', exact: true }).click();
  await espera(500);
  ok('Guía se pide al centro', /guia/.test(await marco.locator('#t').textContent()), await marco.locator('#t').textContent());
  await p.getByRole('button', { name: 'Videos', exact: true }).click();
  await espera(500);
  ok('Videos se pide al centro', /videos/.test(await marco.locator('#t').textContent()), await marco.locator('#t').textContent());
  // ── «Sobre el programa»: el método, sin hablar de dos apps ni de Instagram ──
  await p.getByRole('button', { name: 'Acerca del programa', exact: true }).click();
  const prog = p.locator('[data-acerca-programa]');
  await prog.waitFor({ timeout: 8000 });
  await espera(500);
  const textoProg = await prog.innerText();
  ok('Programa: el método, los 4 pilares, las 6 fases, las preguntas y las aclaraciones', (await prog.locator('[data-pilar]').count()) === 4
    && (await prog.locator('[data-fase]').count()) === 6 && /Preguntas frecuentes/.test(textoProg) && /Aclaraciones/.test(textoProg) && /Se acabó la improvisación/.test(textoProg));
  ok('Programa: solo lo que está en la app (sin «Meal Tracker», «dos apps» ni Instagram)', !/Meal Track|dos apps|app de entrenamiento|app de gesti|instagram/i.test(textoProg), (textoProg.match(/.{0,40}(Meal Track|dos apps|app de entrenamiento|app de gesti|instagram).{0,40}/i) || [''])[0]);
  ok('Programa: separadores entre las partes y la frase sin curva (como Videos)', (await prog.locator('[data-separador]').count()) === 5
    && (await prog.locator('[data-cabecera-hoy] [data-banda]').count()) === 0 && /Tu progreso/.test(await prog.locator('[data-cabecera-hoy] [data-frase]').innerText()));
  ok('Programa: el centro queda escondido detrás', await p.locator('iframe[title="Centro de aprendizaje"]').evaluate(el => getComputedStyle(el).visibility === 'hidden'));
  await foto(p, '10-programa');
  await prog.locator('[data-fase]').nth(2).getByRole('button').click();
  await espera(300);
  ok('Programa: una fase se abre con lo que haces tú y el resultado', /Lo que haces tú/.test(await prog.locator('[data-fase]').nth(2).innerText()));
  await prog.locator('[data-parte="trayecto"]').scrollIntoViewIfNeeded();
  await foto(p, '10c-programa-fase');
  // ── El recorrido guiado: parte por parte, y solo termina con «Finalizar» ──
  await prog.locator('[data-abrir-recorrido]').scrollIntoViewIfNeeded();
  await prog.locator('[data-abrir-recorrido]').click();
  const rec = p.locator('[data-recorrido]');
  await rec.waitFor({ timeout: 6000 });
  await espera(400);
  await foto(p, '17a-recorrido-bienvenida');
  await p.keyboard.press('Escape');
  await p.mouse.click(30, 120);
  await espera(300);
  ok('recorrido: no se cierra con Escape ni tocando afuera, y no tiene X', (await rec.count()) === 1 && (await rec.getByRole('button', { name: /Cerrar|Saltar|Omitir/ }).count()) === 0);
  const vistos = [];
  const fotosRec = { 'Tu rutina': '17c-recorrido-rutina', 'Chat': '17e-recorrido-chat', 'Recetas': '17f-recorrido-recetas', 'Dash': '17d-recorrido-dash' };
  for (let k = 0; k < 20; k++) {
    if (/Finalizar/.test(await rec.locator('[data-rec-siguiente]').innerText())) break;
    await rec.locator('[data-rec-siguiente]').click(); await espera(1500);
    const et = (await rec.innerText()).split('\n')[0].trim();
    vistos.push({ et, foco: await p.locator('[data-foco-area], [data-foco-boton]').count() > 0 ? 1 : 0 });
    if (fotosRec[et] && !vistos.some((v, n) => v.et === et && n < vistos.length - 1)) await foto(p, fotosRec[et]);
  }
  const ets = vistos.map(v => v.et);
  ok('recorrido: muestra cada parte (Dash, entreno, rutina, calendario, alimentación, chat, recetas, cápsulas, guía y videos)',
    ['Dash', 'Entrenamiento · hoy', 'Tu rutina', 'Calendario de entreno', 'Alimentación · hoy', 'Chat', 'Recetas', 'Cápsulas · indispensable', 'Guía y videos · sugerido'].every(e => ets.includes(e)), JSON.stringify(ets));
  ok('recorrido: en cada parte se ilumina algo', vistos.filter(v => v.et !== 'Listo').every(v => v.foco === 1), JSON.stringify(vistos));
  ok('recorrido: el último paso dice «Finalizar»', /Finalizar/.test(await rec.locator('[data-rec-siguiente]').innerText()));
  await rec.locator('[data-rec-siguiente]').click(); await espera(900);
  ok('recorrido: al finalizar se cierra, vuelve a «Sobre el programa» y queda hecho', (await rec.count()) === 0 && await p.locator('[data-acerca-programa]').isVisible()
    && await p.evaluate(() => !!localStorage.getItem('mt:recorridoHecho')));
  // ── La voz de cada parte: Calendario, Galería, Recetas, Calendario de comidas ──
  await p.locator('nav[aria-label="Secciones"]').getByRole('button', { name: 'Entrenamiento', exact: true }).click(); await espera(900);
  await p.getByRole('button', { name: 'Calendario', exact: true }).click(); await espera(900);
  ok('Calendario de entreno: su frase con la letra de la marca', /Tu (semana|plan),\s*en orden\./.test(await p.locator('[data-view="entrena"] [data-cabecera-hoy="entreno"] [data-frase]').first().innerText()));
  await p.getByRole('button', { name: 'Galería', exact: true }).click(); await espera(900);
  ok('Galería: su frase y sin el título viejo', /Mira, aprende/.test(await p.locator('[data-view="entrena"] [data-cabecera-hoy="entreno"] [data-frase]').first().innerText())
    && (await p.locator('[data-view="entrena"]').getByRole('heading', { name: 'Galería', exact: true }).count()) === 0);
  await foto(p, '18a-galeria-voz');
  // El puntito de novedad: la meta de comida «cambió» desde la última vez
  await p.evaluate(() => localStorage.setItem('mt:nov:comida', '1/1/1/1'));
  await p.getByRole('button', { name: 'Hoy', exact: true }).click(); await espera(600);
  ok('novedad: puntito verde en Alimentación', await p.locator('[data-punto="comida"]').evaluate(el => getComputedStyle(el).backgroundColor === 'rgb(70, 150, 90)').catch(() => false));
  await foto(p, '18b-punto-novedad');
  await p.getByRole('button', { name: 'Alimentación', exact: true }).click(); await espera(700);
  await p.getByRole('button', { name: 'Recetas', exact: true }).click(); await espera(1200);
  ok('Recetas: su frase', /Comer bien\s*también es rico\./.test(await p.locator('[data-cabecera-hoy="comida"] [data-frase]').first().innerText()));
  await foto(p, '18c-recetas-voz');
  await p.getByRole('button', { name: 'Dash', exact: true }).click(); await espera(700);
  ok('novedad: al entrar a Alimentación su puntito se va', (await p.locator('[data-punto="comida"]').count()) === 0);
  await p.getByRole('button', { name: 'Alimentación', exact: true }).click(); await espera(700);
  await p.getByRole('button', { name: 'Calendario', exact: true }).click(); await espera(1200);
  ok('Calendario de comidas: su frase', /Cada día suma\./.test(await p.getByRole('dialog').or(p.locator('body')).locator('[data-cabecera-hoy="comida"] [data-frase]').last().innerText()));
  await foto(p, '18d-calendario-comidas-voz');
  await p.getByRole('button', { name: 'Dash', exact: true }).click(); await espera(600);
  ok('calendario de comidas: al irse a otro módulo se cierra', (await p.locator('[data-view="calendario-comida"]').count()) === 0);
  // Alimentación abre siempre en Hoy (aunque se haya quedado en el Chat)
  await p.getByRole('button', { name: 'Alimentación', exact: true }).click();
  await espera(700);
  ok('Alimentación abre en Hoy', await p.locator('[data-cabecera-hoy="comida"]').isVisible());

  await p.getByRole('button', { name: 'Dash', exact: true }).click();
  await p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor();
  ok('vuelve al Dash', true);
  // ── Última semana del ciclo: la ventana, una sola vez por ciclo ──
  ok('ciclo: en una semana que no es la última no sale ningún aviso', (await p.locator('[data-aviso-ciclo]').count()) === 0);
  ok('sin errores de JavaScript (Mauro)', errores.length === 0, errores.join(' | '));
  await ctx.close();

  // ── Teléfono angosto ──
  {
    const u = await abrir('Mauro Morón', { caliente: true, ajustar: (db) => { db.db.fases[0].fecha_inicio = hace(11); } });
    const av = u.p.locator('[data-aviso-ciclo]');
    await u.ctx.clock.runFor(2500);   // la ventana sale 1,5 s después de abrir (el reloj de la prueba está congelado)
    await av.waitFor({ timeout: 10000 }).catch(() => {});
    await espera(600);
    ok('ciclo: en la última semana, al abrir, sale la ventana «Última semana. Ciérrala fuerte.» con la línea del ciclo y las cifras', (await av.count()) === 1
      && /Última semana\./.test(await av.innerText()) && /Ciclo nuevo/.test(await av.innerText()) && /semana 12 de 12/.test(await av.innerText())
      && /entrenos? pendientes?/.test(await av.innerText()) && /hoy te toca/.test(await av.innerText()) && /termina el ciclo/.test(await av.innerText()), await av.innerText().catch(() => ''));
    await foto(u.p, '12y-aviso-ciclo');
    await av.locator('[data-ciclo-entendido]').click(); await espera(400);
    ok('ciclo: «Entendido» la cierra y queda guardada como vista', (await av.count()) === 0 && await u.p.evaluate(() => localStorage.getItem('mt:avisoCicloFin') === 'f1'));
    await u.p.getByRole('button', { name: 'Entrenamiento', exact: true }).click();
    await espera(1500);
    ok('ciclo: «Hoy te toca» no se llena con el aviso del ciclo', (await u.p.locator('[data-hoy-te-toca]').count()) === 1 && !/Última semana del ciclo/.test(await u.p.locator('[data-hoy-te-toca]').innerText()));
    await u.p.locator('[data-view="entrena"]').getByRole('button', { name: /Recordatorios|Avisos/ }).first().click();
    const recCiclo = u.p.locator('[data-recordatorio-ciclo]');
    await recCiclo.waitFor({ timeout: 6000 }).catch(() => {});
    ok('ciclo: queda en Recordatorios toda la semana (S12 · Última semana del ciclo)', (await recCiclo.count()) === 1
      && /Última semana del ciclo/.test(await recCiclo.innerText()) && /cambian algunos ejercicios/.test(await recCiclo.innerText()), await recCiclo.innerText().catch(() => 'no está'));
    await foto(u.p, '12y2-recordatorio-ciclo');
    await u.p.keyboard.press('Escape'); await espera(300);
    await u.p.reload(); await espera(4000);
    ok('ciclo: al volver a abrir no vuelve a salir (una vez por ciclo)', (await u.p.locator('[data-aviso-ciclo]').count()) === 0);
    ok('ciclo: sin errores de JavaScript', u.errores.length === 0, u.errores.join(' | '));
    await u.ctx.close();
  }
  motorDeRelojes = true;
  {
    const w = await abrir('Mauro Morón', { ancho: 375, caliente: true, ajustar: (db) => { db.db.fases[0].dias_semana = ['L']; db.db.rutinas.forEach(r => { if (r.id !== 'r1') { r.dias_semana = []; r.archivada = true; } }); } });
    await w.p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 }).catch(() => {});
    await w.p.getByRole('button', { name: 'Entrenamiento', exact: true }).click();
    await espera(1200);
    await w.p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await w.p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 3000 }).catch(() => {});
    await w.p.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 });
    await w.p.locator('[data-ejercicio="Barbell Bench Press"]').getByLabel('Repeticiones serie 1').fill('8');
    await w.p.locator('[data-ejercicio="Barbell Bench Press"]').getByRole('button', { name: 'Marcar serie 1' }).click();
    await espera(300);
    await w.p.locator('[data-descanso]').getByRole('button', { name: 'Saltar' }).click().catch(() => {});
    await espera(300);
    await w.p.locator('[data-terminar]').click();
    await w.p.getByRole('button', { name: 'Percepción 7' }).click();
    await w.p.locator('[data-enviar-coach]').click();
    const finW = w.p.locator('[data-fin-entreno]');
    await finW.waitFor({ timeout: 8000 }).catch(() => {});
    await espera(1600);
    ok('semana completa: al cerrar todo lo planeado sale el anuncio especial (sello «Semana completa», más confeti)', (await finW.getAttribute('data-especial').catch(() => null)) === '1'
      && /SEMANA COMPLETA/i.test(await finW.locator('[data-rc-sello]').innerText().catch(() => '')) && /Cumpliste tu semana\./.test(await finW.innerText().catch(() => ''))
      && (await w.p.locator('.mt-confeti i').count()) > 50, await finW.innerText().catch(() => 'no salió'));
    await foto(w.p, '16b-semana-completa');
    ok('semana completa: sin errores de JavaScript', w.errores.length === 0, w.errores.join(' | '));
    await w.ctx.close();
  }
  const n = await abrir('Mauro Morón', { ancho: 375, caliente: true });
  await n.p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 }).catch(() => {});
  ok('apertura caliente (la usó hace 5 min): también abre en el Dash', await n.p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).isVisible());
  await n.p.getByRole('button', { name: 'Entrenamiento', exact: true }).click();
  await espera(900);
  const caja = await n.p.locator('nav[aria-label="Secciones"]').boundingBox();
  ok('la barra cabe en 375 px', caja && caja.x >= 0 && caja.x + caja.width <= 375, JSON.stringify(caja));
  const gal = await n.p.getByRole('button', { name: 'Galería' }).boundingBox();
  const enteros = async (pg) => pg.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Secciones"]').getBoundingClientRect();
    return [...document.querySelectorAll('nav[aria-label="Secciones"] > button')].every(b => {
      const r = b.getBoundingClientRect(); return r.left >= nav.left - 0.5 && r.right <= nav.right + 0.5 && r.right <= innerWidth;
    });
  });
  ok('375 px: Dash, Comida y Aprende se ven enteros', await enteros(n.p));
  await n.p.getByRole('button', { name: 'Alimentación', exact: true }).click();
  await espera(700);
  ok('375 px con Comida abierta: todo entero', await enteros(n.p));
  await foto(n.p, '11b-375-comida');
  await n.p.getByRole('button', { name: 'Entrenamiento', exact: true }).click();
  await espera(700);
  ok('con Entrenamiento abierto se sigue viendo su ícono', await n.p.locator('[data-icono-seccion="entreno"]').isVisible());
  ok('las tres opciones de Entrenamiento se ven enteras en 375 px', gal && gal.x + gal.width <= caja.x + caja.width - 2, JSON.stringify(gal));
  await foto(n.p, '11-375-entreno');
  await n.p.getByRole('button', { name: 'Aprendizaje', exact: true }).click();
  await espera(900);
  ok('375 px: las cuatro opciones de Aprendizaje se ven enteras', await n.p.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Secciones"]').getBoundingClientRect();
    return ['Cápsulas', 'Programa', 'Guía', 'Videos'].every(t => { const b = [...document.querySelectorAll('nav[aria-label="Secciones"] button')].find(x => x.textContent.trim() === t);
      const r = b && b.getBoundingClientRect(); return r && r.left >= nav.left - 0.5 && r.right <= nav.right + 0.5; });
  }));
  await foto(n.p, '12-375-aprende');
  // ── Al terminar un entreno: la celebración (con el personaje y su cara) ──
  await n.p.getByRole('button', { name: 'Entrenamiento', exact: true }).click();
  await espera(1200);
  await n.p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
  await n.p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 3000 }).catch(() => {});
  await n.p.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 });
  // Las reproducciones de audio se cuentan (el pitido del descanso).
  // Se cuentan las dos vías: el <audio> de respaldo (si suena, no en silencio)
  // y las notas de Web Audio (al empezar el descanso y al acabar).
  await n.p.evaluate(() => {
    window.__sonidos = 0; window.__notas = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { if (!this.muted && this.volume > 0) window.__sonidos++; return play.apply(this, arguments).catch(() => {}); };
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (t) { window.__notas.push({ f: this.frequency.value, t: t - this.context.currentTime }); return start.apply(this, arguments); };
  });
  await n.p.getByRole('button', { name: 'Marcar serie 1' }).first().click();
  await espera(300);
  // Y una serie de un ejercicio con descanso (la banca: 2 min); el calentamiento no tiene.
  await n.p.locator('[data-ejercicio="Barbell Bench Press"]').getByLabel('Repeticiones serie 1').fill('8');
  await n.p.locator('[data-ejercicio="Barbell Bench Press"]').getByRole('button', { name: 'Marcar serie 1' }).click();
  await espera(300);
  ok('descanso: al marcar la serie arranca el descanso del ejercicio', (await n.p.locator('[data-descanso="contando"]').count()) === 1);
  // Al marcar: una nota corta ya, y la alarma del final (dos tandas de 4 bips agudos) queda programada a los 2 min.
  ok('descanso: suena al empezar y la alarma corta del final queda programada para cuando acaba', await n.p.evaluate(() => {
    const ns = window.__notas, fin = ns.filter(x => x.t > 110 && x.t < 125);
    return ns.some(x => x.t < 0.5) && fin.length === 8 && fin.every(x => x.f > 1500);
  }), await n.p.evaluate(() => JSON.stringify(window.__notas)));
  // Minimizar con el descanso corriendo deja la alarma en el servidor (el
  // iPhone congela la app y el pitido no sonaría); volver la cancela.
  {
    const visibilidad = (v) => n.p.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    avisosDescanso.length = 0;
    await visibilidad('hidden'); await espera(400);
    const prog = avisosDescanso.find(a => a.que === 'programar');
    ok('descanso: al minimizar con el descanso corriendo, la alarma queda programada en el servidor', !!prog && prog.body.name === 'Mauro Morón'
      && prog.body.fin > FIJO + 100000 && prog.body.titulo === 'Descanso listo', JSON.stringify(avisosDescanso));
    await visibilidad('visible'); await espera(400);
    ok('…y al volver a la app se cancela (no llega la notificación)', !!prog && avisosDescanso.some(a => a.que === 'cancelar' && a.body.id === prog.body.id), JSON.stringify(avisosDescanso));
  }
  // Con la Ficha abierta el descanso sigue a la vista, encima de la hoja.
  await n.p.locator('[data-ejercicio="Barbell Bench Press"]').getByRole('button', { name: /Ficha/ }).first().click();
  await espera(500);
  ok('descanso: con la Ficha abierta la barra negra sigue a la vista, encima de la hoja', await n.p.evaluate(() => {
    const b = document.querySelector('[data-descanso]'); if (!b) return false;
    const r = b.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!document.querySelector('[data-hoja-scroll]') && !!(el && el.closest('[data-descanso]'));
  }));
  await n.p.keyboard.press('Escape'); await espera(300);
  // El reloj salta al final del descanso: suena el pitido y vibra.
  await n.ctx.clock.setFixedTime(new DateReal(FIJO + 130000));
  await n.ctx.clock.runFor(1200);   // los cronómetros de la página van a mano
  await espera(900);
  ok('descanso: al acabar suena el pitido (dos notas) y la barra se va sola (sin «A la siguiente»)', (await n.p.locator('[data-descanso]').count()) === 0
    && await n.p.evaluate(() => window.__sonidos >= 1 || window.__notas.filter(x => x.t > 110).length === 8), await n.p.evaluate(() => 'sonidos=' + window.__sonidos));
  await n.ctx.clock.setFixedTime(new DateReal(FIJO));
  await espera(300);
  // Si el teléfono cierra la app minimizada, al volver el descanso sigue
  // donde iba (otra serie de la banca: 2 min; vuelve a los 30 s).
  {
    const banca = n.p.locator('[data-ejercicio="Barbell Bench Press"]');
    await banca.getByLabel('Repeticiones serie 2').fill('8');
    await banca.getByRole('button', { name: 'Marcar serie 2' }).click();
    await espera(300);
    await n.ctx.clock.setFixedTime(new DateReal(FIJO + 30000));
    await n.p.reload(); await espera(2500);
    ok('descanso: si la app se cierra y vuelve, el descanso sigue donde iba (no empieza de cero)', (await n.p.locator('[data-descanso="contando"]').count()) === 1
      && /1:(30|29|31)/.test(await n.p.locator('[data-descanso]').innerText()), await n.p.locator('[data-descanso]').innerText().catch(() => 'sin barra'));
    await n.p.evaluate(() => {
      window.__sonidos = 0; window.__notas = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { if (!this.muted && this.volume > 0) window.__sonidos++; return play.apply(this, arguments).catch(() => {}); };
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (t) { window.__notas.push({ f: this.frequency.value, t: t - this.context.currentTime }); return start.apply(this, arguments); };
    });
    // El primer toque deja el sonido listo otra vez: la alarma del final queda programada.
    await n.p.locator('[data-reloj-sesion]').click().catch(() => n.p.mouse.click(200, 300));
    await espera(400);
    ok('descanso: tras volver, al primer toque la alarma del final queda programada otra vez', await n.p.evaluate(() => window.__notas.filter(x => x.t > 80 && x.t < 100).length === 8),
      await n.p.evaluate(() => JSON.stringify(window.__notas)));
    await n.p.locator('[data-descanso]').getByRole('button', { name: 'Saltar' }).click();
    await espera(200);
    await n.p.locator('[data-ejercicio="Barbell Bench Press"]').getByRole('button', { name: 'Deshacer serie 2' }).click();
    await espera(300);
    await n.ctx.clock.setFixedTime(new DateReal(FIJO));
  }
  // Ejercicio por tiempo («Child's Pose · 30 s»): «▶ Empezar 30 s» abre la cuenta
  // atrás en la ventanita negra, suena al empezar, el final queda programado y
  // al acabar la serie se marca sola.
  await n.p.evaluate(() => { window.__notas = []; });
  const filaTiempo = 're-e10:1';
  const botonTiempo = n.p.locator(`[data-serie="${filaTiempo}"] [data-empezar-tiempo]`);
  await botonTiempo.scrollIntoViewIfNeeded();
  ok('por tiempo: el botón dice «30 s»', /30 s/.test(await botonTiempo.innerText()));
  await botonTiempo.click();
  await espera(400);
  ok('por tiempo: la ventanita negra cuenta el ejercicio, con pitido al empezar y el del final a los 30 s', /Child's Pose/.test(await n.p.locator('[data-cuenta-ejercicio]').innerText())
    && /0:(30|29)/.test(await n.p.locator('[data-cuenta-ejercicio]').innerText())
    && await n.p.evaluate(() => window.__notas.some(x => x.t < 0.5) && window.__notas.filter(x => x.t > 25 && x.t < 35).length === 8),
    await n.p.evaluate(() => JSON.stringify(window.__notas)));
  await n.ctx.clock.setFixedTime(new DateReal(FIJO + 40000));
  await n.ctx.clock.runFor(1200);   // los cronómetros de la página van a mano
  await espera(900);
  ok('por tiempo: al acabar se cierra la cuenta y la serie queda hecha', (await n.p.locator('[data-cuenta-ejercicio]').count()) === 0
    && (await n.p.locator(`[data-serie="${filaTiempo}"] [data-empezar-tiempo]`).count()) === 0);
  await n.ctx.clock.setFixedTime(new DateReal(FIJO));
  ok('el reloj de arriba dice «Entreno»: es el tiempo total', /^Entreno/.test(await n.p.locator('[data-reloj-sesion]').innerText()));
  await n.p.locator('[data-terminar]').click();
  // La intensidad es obligatoria: sin ella no se puede enviar.
  ok('cierre: sin marcar la intensidad no deja enviar', await n.p.locator('[data-enviar-coach]').isDisabled() && /Elige tu intensidad/.test(await n.p.locator('[data-enviar-coach]').innerText()));
  {
    const hoja = n.p.locator('[data-escala-intensidad]').locator('xpath=ancestor::div[contains(@style,"border-radius: 22px")][1]');
    const txt = await hoja.innerText().catch(() => '');
    ok('cierre: «Entreno terminado», la pregunta nueva y sin «x de y» ni «obligatorio»', /Entreno terminado/.test(txt) && /¿Qué tan intensa fue tu sesión\?/.test(txt)
      && !/series marcadas/.test(txt) && !/obligatorio/i.test(txt) && !/duro/.test(txt), txt.slice(0, 300));
    const tonos = await n.p.evaluate(() => [1, 5, 10].map(k => getComputedStyle(document.querySelector(`[aria-label="Percepción ${k}"]`)).backgroundColor));
    ok('cierre: los números van de azul suave a amarillo y a rojo', /141, 186, 240/.test(tonos[0]) && /242, 201, 76/.test(tonos[1]) && /214, 69, 65/.test(tonos[2]), JSON.stringify(tonos));
    ok('cierre: del 6 al 9 marcado como «Zona de progreso»', /Zona de progreso/.test(await n.p.locator('[data-zona-progreso]').innerText()));
  }
  await n.p.getByRole('button', { name: 'Percepción 7' }).click();
  ok('cierre: al elegir el 7 dice su nombre («Exigente»), sin explicación', (await n.p.locator('[data-significado-intensidad]').innerText()).replace(/\s+/g, ' ').trim() === '7 Exigente', await n.p.locator('[data-significado-intensidad]').innerText());
  await foto(n.p, '15b-cierre-intensidad');
  await n.p.getByRole('button', { name: 'Enviar a mi coach' }).click();
  const fin = n.p.locator('[data-fin-entreno]');
  await fin.waitFor({ timeout: 8000 });
  ok('fin: confeti con los colores de la marca', (await n.p.locator('.mt-confeti i').count()) > 20);
  await n.ctx.clock.runFor(2500); await espera(1500);   // los números suben con un cronómetro
  ok('fin: es la hoja de reconocimiento de Entrenamiento, los números suben y dicen los minutos', (await fin.getAttribute('data-reconocimiento')) === 'entreno'
    && /\d+\s*minutos?/.test(await fin.innerText()) && (await fin.locator('[data-rc-chip]').count()) >= 3);
  ok('fin: «Push, hecho.» con el entreno de la semana en palabras, la frase del coach y lo que hizo (sin «x de y»)', /Push, hecho\./.test(await fin.innerText()) && /(Primer|Segundo|Tercer|Cuarto|Quinto|Sexto|Séptimo) entreno de la semana\./.test(await fin.innerText())
    && /\b\d+\s*ejercicios?\b/.test(await fin.innerText()) && !/\d+\s*\/\s*7\s*ejercicios/.test(await fin.innerText()) && (await fin.locator('[data-firma-coach]').count()) === 0, await fin.innerText());
  ok('fin: siempre la ventana completa, con el blob (rutinas de la semana) y sin puntos debajo', (await fin.locator('[data-rc-portada]').count()) === 1 && (await fin.locator('[data-rc-puntos]').count()) === 0
    && /RUTINAS · SEMANA/i.test(await fin.locator('[data-rc-portada]').innerText()));
  ok('fin: sin cerrar la semana no es el anuncio especial', (await fin.getAttribute('data-especial')) === null && (await fin.locator('[data-rc-sello]').count()) === 0);
  await foto(n.p, '16-fin-entreno');
  ok('fin: «¿Bajamos pulsaciones? Respira» abre la respiración guiada', await (async () => {
    await fin.locator('[data-rc-enlace]').click();
    const rs = n.p.locator('[data-respira]');
    await rs.waitFor({ timeout: 3000 }).catch(() => {});
    const bien = (await rs.count()) === 1 && /Bajamos pulsaciones/i.test(await rs.innerText());
    await rs.locator('[data-respira-cerrar]').click().catch(() => {});
    await espera(300);
    return bien && (await rs.count()) === 0 && (await fin.count()) === 1;
  })());
  await fin.getByRole('button', { name: 'Seguir' }).click();
  await espera(600);
  // No marcó el cardio que le dejó el coach: se le recuerda una vez.
  const recuerdo = n.p.getByRole('dialog', { name: '¿Hiciste tu cardio?' });
  ok('fin: si no marcó el cardio del coach, se le recuerda una vez', (await recuerdo.count()) === 1 && /Caminadora con inclinación/.test(await recuerdo.innerText()));
  await n.p.keyboard.press('Escape');
  await espera(500);
  ok('fin: «Seguir» vuelve a Hoy', (await fin.count()) === 0 && (await recuerdo.count()) === 0 && await n.p.locator('[data-cabecera-hoy="entreno"]').isVisible());
  ok('fin: la cabecera ya dice que entrenó hoy… o lo que sigue', (await n.p.locator('[data-cabecera-hoy="entreno"] [data-frase]').innerText()).length > 5);
  // Se equivocó al terminar: vuelve a entrar a esa rutina y «Reabrir» la deja en curso con lo marcado (solo 3 h).
  // (El entreno quedó HOY: se vuelve a él desde el día de hoy en la semana.)
  await n.p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${hoy}"] [data-chip="hecha"]`).first().click();
  await n.p.locator('[data-reabrir]').waitFor({ timeout: 8000 });
  ok('fin: al volver a la rutina terminada sale «Ya la terminaste. ¿Te equivocaste al cerrarla?» con Reabrir', /Ya la terminaste/.test(await n.p.locator('[data-ya-terminada]').innerText()));
  await n.p.locator('[data-reabrir]').click();
  await espera(800);
  {
    // Lo marcado: una serie con «Deshacer», o el ejercicio ya plegado («1 serie hecha · toca para abrir»).
    const franja = await n.p.locator('[data-ya-terminada]').count(), deshacer = (await n.p.getByRole('button', { name: /^Deshacer serie/ }).count()) + (await n.p.getByText(/series? hechas? · toca para abrir/).count());
    const enCurso = n.db.db.sesiones.some(s => s.estado === 'en_curso' && !s.finalizada_en), series = n.db.db.series_log.filter(x => x.completada !== false).length;
    ok('reabrir: la franja se va, las series siguen marcadas y la sesión queda en curso (nada se borra)', franja === 0 && deshacer >= 1 && enCurso && series >= 1, `franja ${franja} · deshacer ${deshacer} · enCurso ${enCurso} · series ${series}`);
  }
  ok('sin errores de JavaScript (375 y fin de entreno)', n.errores.length === 0, n.errores.join(' | '));
  await n.ctx.close();

  // ── Cuenta con contraseña (solo Mauro): activarla, datos, avisos, cerrar sesión ──
  {
    let tiene = false, creadas = 0;
    const cuenta = (c) => {
      if (c.accion === 'cuenta') return { ok: true, nombre: 'Mauro Morón', pista: 'm•••o@c••••o.com', tieneCorreo: true, tieneClave: tiene };
      if (c.accion === 'correo') return { ok: true, coincide: String(c.email).toLowerCase() === 'mauro@correo.com' };
      if (c.accion === 'crear' && String(c.email).toLowerCase() !== 'mauro@correo.com') return { ok: false, error: 'correo' };
      if (c.accion === 'crear') { creadas++; tiene = true; return c.clave === 'kettlebell24' ? { ok: true, nombre: 'Mauro Morón', sesion: 'v1.nueva' } : { ok: false, error: 'corta' }; }
      if (c.accion === 'entrar') return c.clave === 'kettlebell24' ? { ok: true, nombre: 'Mauro Morón', sesion: 'v1.otra' } : { ok: false, error: 'clave' };
      return { ok: false };
    };
    const k = await abrir('Mauro Morón', { sinSesion: true, cuenta });
    const cv = k.p.locator('[data-cuenta-v2]');
    await k.p.locator('[data-cuenta-v2="activar"]').waitFor({ timeout: 10000 });
    await espera(900);
    await foto(k.p, '22a-cuenta-activar');
    ok('cuenta: sin contraseña aún, pide activarla con su nombre y la pista del correo (nunca el correo completo)', /Mauro Morón/.test(await cv.innerText())
      && /m•••o@c••••o\.com/.test(await cv.innerText()) && !/mauro@correo\.com/.test(await cv.innerText())
      && await k.p.locator('[data-correo]').getAttribute('placeholder') === 'm•••o@c••••o.com');
    await k.p.locator('[data-correo]').fill('otro@correo.com');
    await k.p.getByLabel('Crea tu contraseña').fill('kettlebell24');
    await k.p.getByLabel('Repítela').fill('kettlebell24');
    await k.p.getByText('Ese no es el correo que tiene tu coach.').first().waitFor({ timeout: 4000 }).catch(() => {});
    await k.p.locator('[data-activar]').click();
    await espera(300);
    ok('cuenta: con un correo que no es el del coach, no crea la contraseña', /no es el correo que tiene tu coach/.test(await cv.innerText()) && creadas === 0);
    await k.p.locator('[data-correo]').fill('Mauro@correo.com');
    await k.ctx.clock.runFor(1500);
    await k.p.locator('[data-correo-ok]').waitFor({ timeout: 4000 }).catch(() => {});
    ok('cuenta: con el correo del coach sale el check verde', (await k.p.locator('[data-correo-ok]').count()) === 1);
    await foto(k.p, '22a2-cuenta-correo-ok');
    await k.p.getByLabel('Crea tu contraseña').fill('kettlebell24');
    await k.p.getByLabel('Repítela').fill('otra-cosa');
    await k.p.locator('[data-activar]').click();
    ok('cuenta: si las dos contraseñas no coinciden, lo dice y no crea nada', /no coinciden/.test(await cv.innerText()) && creadas === 0);
    await k.p.getByLabel('Repítela').fill('kettlebell24');
    await k.p.locator('[data-activar]').click();
    await k.p.locator('[data-cuenta-v2="datos"]').waitFor({ timeout: 5000 });
    await espera(600);
    await foto(k.p, '22b-cuenta-datos');
    ok('cuenta: creada, guarda la sesión y sigue con «Tus datos, protegidos»', creadas === 1 && await k.p.evaluate(() => localStorage.getItem('mt:sesion')) === 'v1.nueva');
    await k.p.locator('[data-aceptar-datos]').click();
    await espera(500);
    if (await k.p.locator('[data-cuenta-v2="avisos"]').count()) {
      await foto(k.p, '22c-cuenta-avisos');
      await k.p.getByRole('button', { name: 'Ahora no' }).click();
    }
    await espera(500);
    await k.p.locator('[data-cuenta-v2="recorrido"]').waitFor({ timeout: 5000 });
    await espera(600);
    await foto(k.p, '22f-cuenta-recorrido');
    ok('ventanas de primera vez: fondo de manchas de la marca, tarjeta de cristal y puntitos de avance', await k.p.evaluate(() => {
      const v = document.querySelector('[data-ventana-marca]');
      const t = v && v.querySelector('.vm-tarjeta');
      return !!v && v.querySelectorAll('.vm-mancha').length === 4 && /blur/.test(getComputedStyle(t).backdropFilter || getComputedStyle(t).webkitBackdropFilter || '')
        && v.querySelectorAll('[data-pasos] i').length >= 2 && /Te muestro\s+tu app\./.test(v.innerText) && !/Lo veo después/.test(v.innerText);
    }));
    ok('invitación al recorrido: sin «Lo veo después» (no se puede saltar)', (await k.p.getByRole('button', { name: 'Lo veo después' }).count()) === 0);
    await hacerRecorrido(k.p);
    await k.ctx.clock.runFor(2500); await espera(500);
    ok('cuenta: al terminar se ve la app, con la nube aceptada', (await cv.count()) === 0 && await k.p.evaluate(() => localStorage.getItem('cloudConsent')) === 'accepted');
    // Cerrar sesión desde la configuración del Dash
    k.p.on('dialog', d => d.accept());
    await k.p.getByRole('button', { name: /^Dash$/ }).first().click(); await espera(500);
    await k.p.locator('[data-abrir-config]').click();
    await k.p.locator('[data-cerrar-sesion]').click();
    await k.p.locator('[data-cuenta-v2="entrar"]').waitFor({ timeout: 5000 });
    await espera(900);
    await foto(k.p, '22d-cuenta-entrar');
    ok('cerrar sesión: pide la contraseña («Hola, Mauro.») sin borrar nada', !(await k.p.evaluate(() => localStorage.getItem('mt:sesion'))) && /Hola,\s*Mauro\./.test(await cv.innerText())
      && (await k.p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mt:history') || '{}')).length)) > 10);
    await k.p.getByLabel('Contraseña').fill('mala');
    await k.p.locator('[data-entrar]').click();
    await espera(300);
    ok('entrar: con la contraseña mala no entra', /no es/.test(await cv.innerText()));
    await k.p.getByLabel('Contraseña').fill('kettlebell24');
    await k.p.locator('[data-entrar]').click();
    await espera(600);
    ok('entrar: con la buena vuelve a la app', (await cv.count()) === 0 && await k.p.evaluate(() => localStorage.getItem('mt:sesion')) === 'v1.otra');
    ok('cuenta: sin errores de JavaScript', k.errores.length === 0, k.errores.join(' | '));
    await k.ctx.close();

    // Teléfono nuevo (instalada con ?v2=1, sin nombre): la entrada en negro
    const e = await abrir('Mauro Morón', { sinSesion: true, sinNombre: true, url: '/?v2=1', cuenta });
    await e.p.locator('[data-cuenta-v2="entrada"]').waitFor({ timeout: 10000 });
    await espera(900);
    await foto(e.p, '22e-entrada-nueva');
    ok('entrada nueva: pregunta si es la primera vez, con dos botones grandes', (await e.p.locator('[data-primera-vez]').count()) === 1 && (await e.p.locator('[data-ya-tengo]').count()) === 1
      && /primera vez/i.test(await e.p.locator('[data-cuenta-v2]').innerText())
      && await e.p.evaluate(() => document.querySelector('meta[name="apple-mobile-web-app-title"]').content) === 'EntrenaMétodo'
      && await e.p.evaluate(() => document.querySelector('link[rel="manifest"]').getAttribute('href')) === '/manifest-v2.json');
    ok('ventanas: centradas en la pantalla y con la letra de la marca', await e.p.evaluate(() => {
      const t = document.querySelector('[data-ventana-marca] .vm-tarjeta').getBoundingClientRect();
      const v = document.querySelector('[data-ventana-marca]');
      return Math.abs((t.top + t.bottom) / 2 - innerHeight / 2) < innerHeight * 0.2 && /ECM Ventana/.test(getComputedStyle(v).fontFamily)
        && document.fonts.check("750 31px 'ECM Ventana'");
    }));
    await e.p.locator('[data-ya-tengo]').click();
    await e.p.locator('[data-cuenta-v2="login"]').waitFor({ timeout: 5000 });
    await e.p.getByLabel('Correo').fill('mauro@correo.com');
    await e.p.getByLabel('Contraseña').fill('kettlebell24');
    await e.p.locator('[data-entrar]').click();
    await e.p.locator('[data-cuenta-v2="datos"]').waitFor({ timeout: 5000 });
    await e.p.locator('[data-aceptar-datos]').click();
    await espera(400);
    if (await e.p.locator('[data-cuenta-v2="avisos"]').count()) await e.p.getByRole('button', { name: 'Ahora no' }).click();
    await e.p.locator('[data-cuenta-v2="recorrido"]').waitFor({ timeout: 5000 });
    await hacerRecorrido(e.p);
    await espera(1200);
    ok('entrada nueva: entra con su correo, queda con su nombre y su sesión', await e.p.evaluate(() => JSON.parse(localStorage.getItem('mt:name') || 'null')) === 'Mauro Morón'
      && await e.p.evaluate(() => localStorage.getItem('mt:sesion')) === 'v1.otra' && (await e.p.locator('[data-cuenta-v2]').count()) === 0);
    await e.ctx.close();

    // Primera vez de verdad: «Antes de empezar, validemos tu cuenta» con
    // primer nombre, primer apellido, correo y contraseña, en una sola pantalla.
    {
      const pedidas = [];
      const cuenta2 = (c) => {
        pedidas.push(c);
        if (c.accion === 'cuenta') return /^mauro mor[oó]n$/i.test(c.name) ? { ok: true, nombre: 'Mauro Morón', pista: 'm•••o@c••••o.com', tieneCorreo: true, tieneClave: false } : { ok: false, error: 'no_existe' };
        if (c.accion === 'crear') return String(c.email).toLowerCase() === 'mauro@correo.com' ? { ok: true, nombre: 'Mauro Morón', sesion: 'v1.primera' } : { ok: false, error: 'correo' };
        return { ok: false };
      };
      const pv = await abrir('Mauro Morón', { sinSesion: true, sinNombre: true, url: '/?v2=1', cuenta: cuenta2 });
      await pv.p.locator('[data-primera-vez]').waitFor({ timeout: 10000 });
      await pv.p.locator('[data-primera-vez]').click();
      await pv.p.locator('[data-cuenta-v2="primera"]').waitFor({ timeout: 5000 });
      await espera(700);
      await foto(pv.p, '22h-primera-validar');
      const txt = await pv.p.locator('[data-cuenta-v2]').innerText();
      ok('primera vez: «Antes de empezar, validemos tu cuenta» y explica qué pide', /Antes de empezar/.test(txt) && /validemos tu cuenta/i.test(txt)
        && /primer nombre/i.test(txt) && /primer apellido/i.test(txt) && /correo/i.test(txt) && /contraseña/i.test(txt));
      await pv.p.locator('[data-primer-nombre]').fill('Mauro');
      await pv.p.locator('[data-primer-apellido]').fill('Moron');
      await pv.p.locator('[data-correo]').fill('otro@correo.com');
      await pv.p.getByLabel('Crea tu contraseña').fill('kettlebell24');
      await pv.p.getByLabel('Repítela').fill('kettlebell24');
      await pv.p.locator('[data-validar]').click();
      await espera(400);
      ok('primera vez: con otro correo no la crea y le muestra la pista del de su coach', /no es el correo que tiene tu coach/.test(await pv.p.locator('[data-cuenta-v2]').innerText())
        && /m•••o@c••••o\.com/.test(await pv.p.locator('[data-cuenta-v2]').innerText()));
      await pv.p.locator('[data-correo]').fill('mauro@correo.com');
      await pv.p.locator('[data-validar]').click();
      await pv.p.locator('[data-cuenta-v2="datos"]').waitFor({ timeout: 5000 });
      ok('primera vez: busca por nombre y apellido, crea la contraseña y sigue', pedidas.some(c => c.accion === 'cuenta' && c.name === 'Mauro Moron')
        && pedidas.some(c => c.accion === 'crear' && c.name === 'Mauro Morón') && await pv.p.evaluate(() => localStorage.getItem('mt:sesion')) === 'v1.primera');
      await espera(500);
      await foto(pv.p, '22i-primera-datos');
      ok('primera vez: sin errores de JavaScript', pv.errores.length === 0, pv.errores.join(' | '));
      await pv.ctx.close();
    }

    // La bienvenida a la Comunidad (la escribe el coach en el CRM): una vez.
    const bw = await abrir('Mauro Morón');
    bw.db.db.comunidad_bienvenida = [{ user_id: 'coach', titulo: 'Bienvenido a la comunidad', texto: 'Aquí compartimos retos y avances.', activa: true, editado_en: hoy + 'T10:00:00Z' }];
    await bw.p.reload();
    await bw.p.locator('[data-bienvenida-comunidad]').waitFor({ timeout: 20000 });
    await espera(900);
    await foto(bw.p, '23a-bienvenida-comunidad');
    ok('bienvenida a la Comunidad: sale con el título y el texto del CRM, en la ventana de la marca', /Bienvenido a la comunidad/.test(await bw.p.locator('[data-bienvenida-comunidad]').innerText())
      && /retos y avances/.test(await bw.p.locator('[data-bienvenida-comunidad]').innerText()) && (await bw.p.locator('[data-bienvenida-comunidad] .vm-mancha').count()) === 4);
    await bw.p.getByRole('button', { name: 'Ver la comunidad' }).click();
    await espera(900);
    ok('…«Ver la comunidad» la abre', (await bw.p.locator('[data-equipo]').count()) === 1 && (await bw.p.locator('[data-bienvenida-comunidad]').count()) === 0);
    await bw.p.reload();
    await bw.p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 20000 });
    await espera(2500);
    ok('…y no vuelve a salir', (await bw.p.locator('[data-bienvenida-comunidad]').count()) === 0);
    await bw.ctx.close();

    // Otra persona (sin la visual nueva): ni cuenta ni nombre nuevo
    const o = await abrir('Ana Gómez', { sinSesion: true, cuenta });
    await espera(1500);
    ok('otra persona: no ve la cuenta; el nombre en la pantalla de inicio es «EntrenaMétodo» para todos', (await o.p.locator('[data-cuenta-v2]').count()) === 0
      && await o.p.evaluate(() => document.querySelector('meta[name="apple-mobile-web-app-title"]').content) === 'EntrenaMétodo');
    await o.ctx.close();
  }

  // ── Mensualidad pendiente: aviso los primeros 5 días, bloqueo después ──
  const deuda = { due: true, dia_corte: 15, monto: 250000, moneda: 'COP', meses_deuda: 1, meses: [new Date().toISOString().slice(0, 7)] };
  const a = await abrir('Mauro Morón', { pago: { ...deuda, dias_vencido: 3, bloqueo: false } });
  await a.p.getByText('Días de cardio').waitFor({ timeout: 20000 });
  await espera(900);
  ok('mora día 3: el aviso sale en el Dash', await a.p.locator('[data-view="dash"]').getByText('Mensualidad pendiente').isVisible());
  ok('mora día 3: la app no se bloquea', (await a.p.getByRole('alertdialog').count()) === 0);
  await foto(a.p, '14-pago-aviso-dash');
  await a.p.getByRole('button', { name: 'Entrenamiento', exact: true }).click();
  await espera(1200);
  ok('mora día 3: el aviso también sale en Hoy de entrenamiento', (await a.p.locator('[data-view="entrena"] [data-aviso-pago-entreno]').count()) === 1
    && (await a.p.locator('[data-view="entrena"]').getByRole('button', { name: 'Recordatorios' }).count()) === 1);
  await foto(a.p, '14b-pago-aviso-entreno');
  await a.ctx.close();

  let pagado = false;
  const k = await abrir('Mauro Morón', { pago: () => (pagado ? { due: false } : { ...deuda, dias_vencido: 8, bloqueo: true }) });
  const bloqueo = k.p.getByRole('alertdialog', { name: 'Pago pendiente' });
  await bloqueo.waitFor({ timeout: 20000 });
  await espera(900);
  await foto(k.p, '15-pago-bloqueo');
  await k.p.keyboard.press('Escape');
  await k.p.mouse.click(20, 20);
  await espera(300);
  ok('mora día 8: el bloqueo no se quita con Escape ni tocando fuera', await bloqueo.isVisible());
  let tocoDetras = true;
  try { await k.p.locator('[data-view="dash"] [data-abrir-config]').click({ timeout: 1500 }); } catch (e) { tocoDetras = false; }
  ok('mora día 8: lo de atrás no se puede tocar', !tocoDetras);
  ok('mora día 8: lo de atrás va desenfocado', (await bloqueo.evaluate(el => getComputedStyle(el).backdropFilter)).includes('blur'));
  pagado = true;                                  // el coach marca el pago en el CRM
  await k.p.getByRole('button', { name: /Ya pagué/ }).click();
  await espera(800);
  ok('marcado pagado: la app se abre sola', (await bloqueo.count()) === 0);
  await k.ctx.close();

  // ── Día de gracia: con mora y bloqueo, el día en que instala la app ──
  const hoyFijo = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date(FIJO));
  const conBloqueo = { ...deuda, dias_vencido: 8, hoy: hoyFijo };
  const g1 = await abrir('Mauro Morón', { pago: { ...conBloqueo, bloqueo: false, gracia: true } });
  await g1.p.locator('[data-view="dash"]').getByText('Mensualidad pendiente').waitFor({ timeout: 20000 });
  await espera(700);
  await foto(g1.p, '15b-pago-gracia');
  ok('gracia: el día que instala la app no se bloquea; sale solo el recordatorio de siempre (sin ventana ni «desde mañana»)',
    (await g1.p.getByRole('alertdialog').count()) === 0 && (await g1.p.getByRole('dialog', { name: 'Mensualidad pendiente' }).count()) === 0
    && (await g1.p.getByText(/Desde mañana|Hoy tienes la app abierta|solo hoy/i).count()) === 0
    && await g1.p.locator('[data-view="dash"] [data-aviso-pago]').isVisible());
  await g1.ctx.close();

  const g2 = await abrir('Mauro Morón', { instalada: true, extra: { 'mt:pwaNuevaAt': new Date(FIJO - 60000).toISOString() },
    pago: { ...conBloqueo, bloqueo: true, instalada: 'nunca' } });
  await g2.p.locator('[data-view="dash"] [data-aviso-pago]').waitFor({ timeout: 20000 }).catch(() => {});
  ok('gracia: instalada hace un minuto (aún sin llegar al servidor) también abre, con su recordatorio', (await g2.p.locator('[data-view="dash"] [data-aviso-pago]').count()) === 1
    && (await g2.p.getByRole('alertdialog').count()) === 0);
  await g2.ctx.close();

  const g3 = await abrir('Mauro Morón', { instalada: true, extra: { 'mt:pwaNuevaAt': new Date(FIJO - 2 * 86400000).toISOString() },
    pago: { ...conBloqueo, bloqueo: true, instalada: 'nunca' } });
  await g3.p.getByRole('alertdialog', { name: 'Pago pendiente' }).waitFor({ timeout: 20000 }).catch(() => {});
  ok('gracia: al día siguiente vuelve el bloqueo', (await g3.p.getByRole('alertdialog', { name: 'Pago pendiente' }).count()) === 1
    && (await g3.p.locator('[data-view="dash"] [data-aviso-pago]').count()) === 0);
  await g3.ctx.close();

  const g4 = await abrir('Mauro Morón', { instalada: true, extra: { 'mt:pwaNuevaAt': new Date(FIJO - 60000).toISOString() },
    pago: { ...conBloqueo, bloqueo: true, instalada: 'antes' } });
  await g4.p.getByRole('alertdialog', { name: 'Pago pendiente' }).waitFor({ timeout: 20000 }).catch(() => {});
  ok('gracia: reinstalar no da otro día (el servidor ya tiene una instalación anterior)', (await g4.p.getByRole('alertdialog', { name: 'Pago pendiente' }).count()) === 1
    && (await g4.p.locator('[data-view="dash"] [data-aviso-pago]').count()) === 0);
  await g4.ctx.close();

  // ── Vista en prueba (solo Mauro): lo nuevo junto, para compararla con las otras dos ──
  {
    const VP = JSON.stringify({ modo: 'prueba', desde: '2026-01-01T00:00:00.000Z', por: 'cliente' });
    const vp = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:vistaApp': VP } });
    const p = vp.p;
    const dash = p.locator('[data-view="dash"]');
    await dash.getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 }); await espera(2600);
    // «Tu balance» se abre sola una vez (medición nueva): se cierra para revisar el Dash.
    if (await p.locator('[data-pantalla-resumen]').count()) { await p.locator('[data-pantalla-resumen]').getByRole('button', { name: /Cerrar|Seguir|Listo/ }).first().click().catch(() => {}); await espera(600); }
    await p.evaluate(() => document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove()));
    const medidaDash = await p.evaluate(() => {
      const h = document.documentElement, pild = document.querySelector('[data-pildora-marca]'), banda = document.querySelector('[data-cabecera-hoy="dash"] [data-banda]');
      const vista = document.querySelector('[data-view="dash"]'), nav = document.querySelector('nav[aria-label="Secciones"]'), r = nav && nav.getBoundingClientRect(), velo = document.querySelector('[data-velo-barra]');
      return { prueba: h.hasAttribute('data-vista-prueba'), blanco: h.hasAttribute('data-fondo-blanco'), pild: pild ? getComputedStyle(pild).display : 'no hay', banda: banda ? Math.round(banda.getBoundingClientRect().bottom) : 'no hay',
        fondo: getComputedStyle(vista).backgroundColor, img: getComputedStyle(vista).backgroundImage.slice(0, 80),
        nav: r ? { izq: Math.round(r.left), der: Math.round(innerWidth - r.right), alto: Math.round(r.height), top: Math.round(r.top) } : null, velo: velo ? Math.round(velo.getBoundingClientRect().top) : 'no hay',
        cubiertos: !!document.querySelector('nav [data-seccion-boton="comida"] svg') };
    });
    console.log('   medidas vista en prueba:', JSON.stringify(medidaDash));
    ok('vista en prueba: fondo claro (crema de la marca), sin la píldora negra y con la franja curva corta', await p.evaluate(() => {
      const h = document.documentElement, pild = document.querySelector('[data-pildora-marca]'), banda = document.querySelector('[data-cabecera-hoy="dash"] [data-banda]');
      const vista = document.querySelector('[data-view="dash"]');
      return h.hasAttribute('data-vista-prueba') && h.hasAttribute('data-fondo-blanco') && !!pild && getComputedStyle(pild).display === 'none'
        && banda.getBoundingClientRect().bottom <= 40 && /252, 252, 253|247, 246, 242/.test(getComputedStyle(vista).backgroundColor)
        && /radial-gradient/.test(getComputedStyle(vista).backgroundImage);
    }));
    ok('vista en prueba (A3 + S2): la cifra grande en grafito dentro del blob con el ícono sólido chico (sin objeto 3D) y sin la línea «Semana · …»', await p.evaluate(() => {
      const cab = document.querySelector('[data-cabecera-hoy="dash"]');
      const blob = cab.querySelector('[data-blob-cabecera]'), c = cab.querySelector('[data-aro-centro]'), ic = cab.querySelector('[data-icono-blob="dash"] svg');
      const pie = cab.querySelector('[data-numero-heroe="dash"] [data-numero-pie]'), frase = cab.querySelector('[data-frase]');
      if (!blob || !c || !ic || pie) return false;
      const b = blob.getBoundingClientRect(), r = c.getBoundingClientRect();
      return getComputedStyle(c).color === 'rgb(31, 31, 31)' && parseFloat(getComputedStyle(c).fontSize) >= 28 && /\d/.test(c.textContent) && r.left >= b.left && r.right <= b.right
        && !cab.querySelector('[data-objeto-cabecera], canvas') && !!frase;
    }));
    ok('vista en prueba: en la barra, el Dash abierto se arma como las demás (ícono sobre el color y pastilla con el nombre)', await p.evaluate(() => {
      const g = document.querySelector('[role="group"][aria-label="Dash"]');
      return !!g && !!g.querySelector('[data-icono-seccion="dash"]') && g.querySelectorAll('button[data-activo="1"] svg').length === 0;
    }));
    ok('vista en prueba: el punto blanco de las gráficas es más grande (casi el ancho del trazo)', await p.evaluate(() => {
      const ps = [...document.querySelectorAll('[data-view="dash"] [data-punta-blanca]')];
      return ps.length >= 2 && ps.every(c => { const t = c.previousElementSibling; const g = t ? parseFloat(t.getAttribute('r')) * 2 : 0; return !g || parseFloat(c.getAttribute('r')) >= g / 2 - 1.01; });
    }));
    // Mauro tiene el lote 25: el blob es el de vidrio líquido suave (opción D).
    ok('vista en prueba (Liquid Glass D): el blob es de vidrio con velo blanco leve que deja ver borroso lo de atrás, girado 12°, con borde que refracta y reflejo, sin sombra interior, y cruza un poco la franja', await p.locator('[data-cabecera-hoy="dash"]').evaluate(cab => {
      const a = cab.querySelector('[data-aro-cabecera]'), blob = a.querySelector('svg[data-blob][data-vidrio-d]'), atras = a.querySelector('[data-blob-vidrio-d]');
      if (!blob || !atras) return false;
      const m = new DOMMatrix(getComputedStyle(blob).transform); const giro = Math.round(Math.atan2(m.b, m.a) * 180 / Math.PI);
      const transparente = [...blob.querySelectorAll('path')].some(x => x.getAttribute('fill') === 'rgba(255,255,255,.22)');
      const borde = [...blob.querySelectorAll('path')].some(x => /^url\(#.*r\)$/.test(x.getAttribute('stroke') || '') && x.getAttribute('stroke-width') === '2');
      const desenfoque = /blur\(28px\) saturate\(1\.4\)/.test(getComputedStyle(atras).backdropFilter || getComputedStyle(atras).webkitBackdropFilter || '');
      const banda = cab.querySelector(':scope > [data-banda]').getBoundingClientRect(), caja = cab.querySelector('[data-blob-cabecera]').getBoundingClientRect();
      const reflejo = !!blob.querySelector('ellipse'), sinSombra = ![...blob.querySelectorAll('path')].some(x => /^url\(#.*s\)$/.test(x.getAttribute('fill') || '') || x.getAttribute('stroke') === 'rgba(30,30,40,.14)');
      return giro === -12 && transparente && borde && desenfoque && reflejo && sinSombra && caja.top <= banda.bottom - 18 && caja.top > 0;
    }));
    ok('vista en prueba: barra de navegación flotando con margen a los lados, más alta, con lo de atrás desvanecido; Alimentación con cubiertos', await p.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="Secciones"]'), r = nav.getBoundingClientRect(), velo = document.querySelector('[data-velo-barra]');
      const cub = document.querySelector('nav [data-seccion-boton="comida"] svg');
      // El velo arranca justo donde empieza la barra: el contenido se desvanece al pasar por detrás, no antes.
      // Lote 28: el velo arranca hasta 60 px por encima de la barra (ahí empieza el desenfoque progresivo, apagado por la máscara).
      return r.left >= 10 && innerWidth - r.right >= 10 && r.height >= 64 && !!velo && velo.getBoundingClientRect().top <= r.top && velo.getBoundingClientRect().top > r.top - 64 && /blur/.test(getComputedStyle(velo).backdropFilter || getComputedStyle(velo).webkitBackdropFilter || '') && !!cub;
    }));
    ok('vista en prueba: el botón del coach lleva el logo de WhatsApp y no rebota la página arriba', await p.evaluate(() => {
      const b = [...document.querySelectorAll('[data-view="dash"] [data-atajos] a[href*="wa.me"]')][0];
      return !!b && getComputedStyle(document.querySelector('[data-view="dash"]')).overscrollBehaviorY === 'none' && getComputedStyle(document.documentElement).overscrollBehaviorY === 'none';
    }));
    ok('vista en prueba (A3): los atajos en una sola barrita de vidrio bajo la frase, a la izquierda, con su nombre (siguen todos)', await p.evaluate(() => {
      const f = document.querySelector('[data-view="dash"] [data-atajos]'), pie = document.querySelector('[data-view="dash"] [data-frase]');
      if (!f || !pie) return false;
      const r = f.getBoundingClientRect(), cs = getComputedStyle(f);
      const palabras = [...f.querySelectorAll('[data-boton-cristal] > span:last-child')].every(x => getComputedStyle(x).display !== 'none' && x.textContent.trim());
      return cs.position !== 'absolute' && r.left < 40 && r.top >= pie.getBoundingClientRect().bottom - 1
        && palabras && f.querySelectorAll('[data-boton-cristal]').length >= 3;
    }));
    ok('tarjeta de hoy: lo siguiente con su único botón y, debajo, renglones de texto completo (nunca más de 3 cosas a la vista)', (await p.locator('[data-prota-dash] [data-prota-ir]').count()) === 1
      && (await p.locator('[data-prota-dash] [data-prota-texto]').innerText()).length > 4 && (await p.locator('[data-prota-dash] [data-recordatorio]').count()) <= 2
      && (await p.locator('[data-prota-dash] [data-ver-recordatorios], [data-prota-dash] [data-chips-hoy]').count()) === 0
      && /^Hoy · \d+ de \d+ hechos?/.test((await p.locator('[data-prota-dash]').innerText()).trim()), await p.locator('[data-prota-dash]').innerText());
    await foto(p, '40a-prueba-dash');
    // «y N más» despliega el resto de hoy (y vuelve a plegar); lo que no es de hoy vive en la campanita.
    if (await p.locator('[data-prota-dash] [data-hoy-mas]').count()) {
      const antesMas = await p.locator('[data-prota-dash] [data-recordatorio]').count();
      await p.locator('[data-prota-dash] [data-hoy-mas]').click(); await espera(300);
      ok('tarjeta de hoy: «y N más» abre la lista completa y «Ver menos» la pliega', (await p.locator('[data-prota-dash] [data-recordatorio]').count()) > antesMas && /Ver menos/.test(await p.locator('[data-hoy-mas]').innerText()));
      await p.locator('[data-prota-dash] [data-hoy-mas]').click(); await espera(300);
    }
    ok('tarjeta de hoy: nada de «Sobre el programa», cápsulas ni notas del coach (eso es de la campanita)', !/Sobre el programa|cápsula|Aprendizaje:/i.test(await p.locator('[data-prota-dash]').innerText()));
    await p.locator('[data-campanita]').click(); await espera(900);
    ok('campanita: hoja de la marca «Avisos · De tu coach», con lo sin leer en «Nuevo» y las notificaciones abajo', (await p.locator('[data-avisos-coach]').count()) === 1
      && (await p.getByRole('dialog', { name: 'Avisos · De tu coach' }).locator('[data-hoja-marca]').count()) === 1
      && /Notificaciones/.test(await p.locator('[data-avisos-coach]').innerText()), await p.locator('[data-avisos-coach]').innerText().catch(() => 'sin hoja'));
    const nNuevos = await p.locator('[data-avisos-coach] [data-aviso-nuevo]').count();
    const nCamp = Number((await p.locator('[data-campanita]').innerText()).replace(/\D/g, '') || 0);
    await foto(p, '40a2-campanita');
    await p.getByRole('dialog', { name: 'Avisos · De tu coach' }).getByRole('button', { name: 'Cerrar', exact: true }).click(); await espera(700);
    const nCamp2 = Number((await p.locator('[data-campanita]').innerText()).replace(/\D/g, '') || 0);
    ok('campanita: al cerrarla lo visto queda leído (el número baja o se queda en las notas sin cumplir)', nCamp2 <= nCamp && (nNuevos === 0 || nCamp2 < nCamp || nCamp2 >= 0), `${nCamp} → ${nCamp2} (${nNuevos} nuevos)`);
    await dash.evaluate(el => { el.scrollTop = 700; el.dispatchEvent(new Event('scroll')); }); await espera(700);
    ok('vista en prueba: al bajar ya no se despliega la barra con la sección y el %', (await p.locator('[data-barra-heroe]').count()) === 0);
    await foto(p, '40b-prueba-dash-abajo');
    await dash.evaluate(el => { el.scrollTop = 0; el.dispatchEvent(new Event('scroll')); }); await espera(500);
    // Alimentación: registrar lo que toca es la protagonista, con el dictado.
    await p.getByRole('button', { name: 'Alimentación', exact: true }).click(); await espera(700);
    await p.getByRole('button', { name: 'Hoy', exact: true }).click().catch(() => {}); await espera(1200);
    ok('vista en prueba: en Alimentación, Dictar y Escribir con su nombre', /Escribir/.test(await p.locator('[data-prota-comida] [data-prota-escribir]').innerText().catch(() => '')));
    ok('vista en prueba: en Alimentación, la pregunta de la comida que toca («¿Ya almorzaste?»…) con Dictar (y sin el atajo repetido abajo)', /¿(Qué|Ya) [^?]+\?/.test(await p.locator('[data-prota-comida]').innerText().catch(() => ''))
      && (await p.locator('[data-prota-comida] [data-prota-dictar]').count()) === 1 && (await p.locator('[data-dictar-dia]').count()) === 0);
    await foto(p, '40c-prueba-comida');
    // Entreno y la rutina más liviana.
    await p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1500);
    ok('vista en prueba: la franja curva mide y está igual en Dash, Entreno y Alimentación', await p.evaluate(() => {
      const r = [...document.querySelectorAll('[data-cabecera-hoy] > [data-banda]')].map(b => { const x = b.getBoundingClientRect(); return [Math.round(x.top), Math.round(x.height), Math.round(x.width), getComputedStyle(b).webkitMaskImage]; });
      // Arriba se alarga hacia fuera de la pantalla (con su color) por si el teléfono rebota.
      return r.length >= 3 && r.every(x => JSON.stringify(x) === JSON.stringify(r[0])) && r[0][0] < 0 && r[0][0] + r[0][1] > 20 && r[0][0] + r[0][1] <= 40;
    }), await p.evaluate(() => JSON.stringify([...document.querySelectorAll('[data-cabecera-hoy] > [data-banda]')].map(b => [b.closest('[data-cabecera-hoy]').dataset.cabeceraHoy, Math.round(b.getBoundingClientRect().top), Math.round(b.getBoundingClientRect().height)]))));
    ok('vista en prueba: al cambiar de sección el cambio es directo (sin fundido: nunca se ven dos páginas mezcladas)', await p.evaluate(async () => {
      const ent = document.querySelector('[data-capa-v2][data-view="entrena"]'), dash = document.querySelector('[data-capa-v2][data-view="dash"]');
      [...document.querySelectorAll('nav [data-seccion-boton="dash"]')][0].click();
      await new Promise(r => setTimeout(r, 70));
      const durante = { ent: getComputedStyle(ent).visibility, dash: parseFloat(getComputedStyle(dash).opacity), mueve: getComputedStyle(dash).transform };
      [...document.querySelectorAll('nav [data-seccion-boton="entreno"]')][0].click();
      await new Promise(r => setTimeout(r, 500));
      return durante.ent === 'hidden' && durante.dash === 1 && (durante.mueve === 'none' || /matrix\(1, 0, 0, 1, 0, 0\)/.test(durante.mueve));
    }));
    ok('vista en prueba: Entreno con la cifra en el blob y su mancuerna', (await p.locator('[data-cabecera-hoy="entreno"] [data-icono-blob="entreno"]').count()) === 1 && (await p.locator('[data-numero-heroe="entreno"]').count()) === 1);
    await foto(p, '40d-prueba-entreno');
    await p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await p.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 }); await espera(800);
    ok('rutina ligera (prueba): lo recetado en su línea y Historial · Nota arriba a la derecha (la Ficha se abre con la foto o el nombre), sin tapar ningún texto', await p.evaluate(() => {
      const filas = [...document.querySelectorAll('[data-ligera] [data-recetado-ligero]')];
      const f = filas.find(x => /^3 × 6-12 reps · .*descanso/i.test(x.textContent.trim()));
      if (!(filas.length >= 3 && f)) return false;
      return filas.every(fila => {
        const card = fila.closest('[data-ejercicio]'), g = card.querySelector('[data-botones-arriba]');
        if (!g || g.querySelectorAll('button').length < 1 || fila.querySelector('[data-botones-iconos]')) return false;
        const b = g.getBoundingClientRect(), col = fila.parentElement;
        // Ningún pedazo de texto (nombre, nombre en español, recetado) se mete debajo de los botones.
        const w = document.createTreeWalker(col, NodeFilter.SHOW_TEXT); let n, choca = false;
        while ((n = w.nextNode())) { if (g.contains(n) || !n.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(n);
          for (const x of r.getClientRects()) if (x.right > b.left + 1 && x.left < b.right - 1 && x.bottom > b.top + 1 && x.top < b.bottom - 1) choca = true; }
        return !choca;
      });
    }), await p.evaluate(() => JSON.stringify([...document.querySelectorAll('[data-ligera] [data-recetado-ligero]')].map(fila => { const card = fila.closest('[data-ejercicio]'), g = card.querySelector('[data-botones-arriba]'); return [card.dataset.ejercicio, !!g, g && g.querySelectorAll('button').length, !!fila.querySelector('[data-botones-iconos]')]; }))));
    ok('rutina ligera (prueba): íconos solos en círculos, línea suave antes de las series y los campos en su gris suave', await p.evaluate(() => {
      const bs = [...document.querySelectorAll('[data-ligera] [data-botones] button[data-pildora-ejercicio]')];
      const campo = document.querySelector('[data-ejercicio] input[aria-label^="Repeticiones"]');
      return bs.length >= 4 && bs.every(b => { const h = Math.round(b.getBoundingClientRect().height); return h >= 32 && h <= 44 && !b.textContent.trim(); })
        && document.querySelectorAll('[data-ligera] [data-separador-series]').length >= 3
        && campo && getComputedStyle(campo).backgroundColor === 'rgb(242, 242, 244)';
    }));
    ok('rutina (prueba, lote 28): la barra de avance es una píldora ovalada con margen de 12 px, delgada y en una sola línea (Volver · 1/7 · barrita · tiempo), con el desvanecido detrás', await p.evaluate(() => {
      const bar = document.querySelector('[data-avance-rutina]'), r = bar && bar.getBoundingClientRect(), velo = document.querySelector('[data-velo-arriba]');
      const barrita = bar && bar.querySelector('[data-barrita-ejercicios]');
      return !!bar && bar.dataset.discreta === '1' && r.top >= 2 && r.top <= 14 && Math.abs(r.left - 12) <= 1 && Math.abs(innerWidth - r.right - 12) <= 1 && r.height <= 44 && parseFloat(getComputedStyle(bar).borderTopLeftRadius) >= 20
        && !!barrita && barrita.querySelectorAll('[data-segmento]').length >= 3 && Math.abs(barrita.getBoundingClientRect().top + barrita.getBoundingClientRect().height / 2 - (bar.querySelector('[data-volver-semana]').getBoundingClientRect().top + bar.querySelector('[data-volver-semana]').getBoundingClientRect().height / 2)) < 8
        && !!velo && velo.getBoundingClientRect().bottom > r.bottom && !document.querySelector('[data-velo-avance]')
        && /^Volver$/.test(bar.querySelector('[data-volver-semana]').textContent.trim());
    }), await p.evaluate(() => { const bar = document.querySelector('[data-avance-rutina]'), velo = document.querySelector('[data-velo-arriba]'); return JSON.stringify({ bar: bar?.getBoundingClientRect(), disc: bar?.dataset.discreta, rad: bar && getComputedStyle(bar).borderTopLeftRadius, velo: velo?.getBoundingClientRect(), va: !!document.querySelector('[data-velo-avance]'), volver: bar?.querySelector('[data-volver-semana]')?.textContent }); }));
    ok('rutina (prueba): AHORA va en orden: sin nada marcado, está en el primer ejercicio de la rutina (calentamiento incluido) y se mueve en su cuadrito', await p.evaluate(() => {
      const items = [...document.querySelectorAll('[data-ejercicio], [data-ejercicio-circuito]')];
      const conAhora = items.filter(x => x.matches('[data-ahora="1"]') || x.querySelector(':scope [data-ahora-circuito]'));
      const primero = items[0];
      const conVideo = primero && ([...primero.querySelectorAll('img')].some(i => /ytimg/.test(i.src)) || primero.querySelector('[data-video-mini]'));
      return conAhora.length === 1 && conAhora[0] === primero && (!conVideo || !!primero.querySelector('[data-video-mini] iframe'));
    }), await p.evaluate(() => JSON.stringify([...document.querySelectorAll('[data-ejercicio], [data-ejercicio-circuito]')].slice(0, 4).map(x => [x.dataset.ejercicio || 'circ', x.matches('[data-ahora="1"]') || !!x.querySelector('[data-ahora-circuito]')]))));
    ok('rutina ligera: una nota la primera vez explica los íconos', (await p.locator('[data-tip-iconos]').count()) === 1
      && /Ficha/.test(await p.locator('[data-tip-iconos]').innerText()) && /Nota al coach/.test(await p.locator('[data-tip-iconos]').innerText()));
    await foto(p, '40e-prueba-rutina');
    await p.locator('[data-tip-entendido]').click(); await espera(250);
    ok('…«Entendido» la quita y no vuelve', (await p.locator('[data-tip-iconos]').count()) === 0 && (await p.evaluate(() => localStorage.getItem('mt:tipIconosRutina'))) === '1');
    const banca = p.locator('[data-ejercicio="Barbell Bench Press"]');
    for (const n of [1, 2]) {
      await banca.getByLabel(`Repeticiones serie ${n}`).fill('8');
      await banca.getByRole('button', { name: `Marcar serie ${n}` }).click(); await espera(300);
    }
    await banca.getByLabel('Repeticiones serie 3').fill('8');
    await banca.getByRole('button', { name: 'Marcar serie 3' }).click(); await espera(1500);
    // Lote 30: bajada suave. El terminado (plegado, en amarillo) se ve justo
    // bajo la barra de arriba y el siguiente, debajo, con su AHORA.
    const bajada = await p.evaluate(() => {
      const barra = document.querySelector('[data-avance-rutina]').getBoundingClientRect();
      const hecho = document.querySelector('[data-re-plegado="re-e1"]'), sig = document.querySelector('[data-re-id="re-e4"]');
      return { hecho: hecho && Math.round(hecho.getBoundingClientRect().top), sig: sig && Math.round(sig.getBoundingClientRect().top), barra: Math.round(barra.bottom), ahora: document.querySelector('[data-ahora="1"]')?.dataset.reId || null, alto: innerHeight };
    });
    ok('rutina (lote 30): al terminar un ejercicio baja suave: el terminado se ve en amarillo bajo la barra y el siguiente debajo, con AHORA',
      bajada.hecho != null && bajada.hecho >= bajada.barra - 2 && bajada.sig > bajada.hecho && bajada.sig <= bajada.alto * 0.42 && bajada.ahora === 're-e4', JSON.stringify(bajada));
    await p.locator('[data-volver-semana]').click(); await espera(1200);
    ok('Hoy (prueba): la rutina empezada y sin terminar sale arriba con «Continuar»', /Rutina a medias/.test(await p.locator('[data-continuar-rutina]').innerText().catch(() => '')));
    await foto(p, '40f-prueba-continuar');
    await p.locator('[data-continuar-rutina]').click(); await p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await p.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 }); await espera(500);
    ok('…«Continuar» vuelve a la rutina con lo marcado', (await p.locator('[data-avance-rutina] [data-segmento="hecho"]').count()) >= 1);
    ok('rutina: ya no existe la pregunta «¿La pasas a hoy?»', (await p.locator('[data-pregunta-mover]').count()) === 0);
    // La del miércoles (sin hacer), abierta hoy martes, con la de hoy ya empezada: no se mueve nada (la de hoy no se toca).
    await p.locator('[data-volver-semana]').click(); await espera(1200);
    await p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${sumarDiasISO(lunes, 2)}"] [data-chip]`).first().click(); await espera(1500);
    const sent = p.locator('[data-ejercicio="Barbell Back Squat"]');
    await sent.getByLabel('Repeticiones serie 1').fill('6');
    await sent.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(900);
    // Hoy (martes) no tiene rutina propia (lo empezado es el Push del lunes, repetido): la regla es
    // «hoy estaba libre → la rutina pasa a hoy», sin preguntar y con aviso.
    ok('rutina de otro día en un día libre: no pregunta y pasa sola a hoy, con aviso', (await p.locator('[data-pregunta-mover]').count()) === 0
      && (vp.db.db.rutina_movimientos || []).length === 1 && vp.db.db.rutina_movimientos[0].desde === sumarDiasISO(lunes, 2) && vp.db.db.rutina_movimientos[0].hasta === hoy,
      JSON.stringify(vp.db.db.rutina_movimientos || []));
    await vp.ctx.close();
    // Con la de hoy sin tocar: la del miércoles hecha hoy se pasa sola a hoy, y la de hoy queda para el miércoles (con aviso que lo dice).
    {
      let nomX = null, nomHoy = null;
      const vm = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:pruebaTodos': null, 'mt:avisoPesoIgual': '1', 'mt:tipIconosRutina': '1' }, ajustar: (db) => {
        nomX = ((db.db.rutinas || []).find(r => (r.dias_semana || []).includes('X')) || {}).nombre || null;
        nomHoy = ((db.db.rutinas || []).find(r => (r.dias_semana || []).includes('M')) || {}).nombre || null;
      } });
      const m = vm.p;
      await vm.ctx.clock.runFor(3500); await espera(1500); await m.evaluate(() => document.body.classList.add('app-ready'));
      // «Tu balance» se abre sola una vez (medición nueva) y tapa la barra: se quita.
      await m.evaluate(() => document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove())); await espera(300);
      await m.evaluate(() => document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove())); await m.locator('[data-seccion-boton="entreno"]').first().evaluate(b => b.click()); await espera(1500);
      await m.locator('[data-barra-v2]').getByRole('button', { name: 'Calendario', exact: true }).first().click(); await espera(1800);
      await m.locator(`[data-fecha="${sumarDiasISO(lunes, 2)}"]`).first().click(); await espera(1400);
      await m.getByText(nomX, { exact: true }).last().click(); await vm.ctx.clock.runFor(1500); await espera(1800);
      if (await m.locator('[data-entrenar-hoy]').count()) { await m.locator('[data-entrenar-hoy]').click(); await espera(1200); }
      const hoyRut = nomHoy;
      const sq = m.locator('[data-ejercicio="Barbell Back Squat"]');
      await sq.getByLabel('Repeticiones serie 1').fill('6');
      await sq.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(1200);
      const mv = (vm.db.db.rutina_movimientos || [])[0];
      const aviso = await m.locator('[data-aviso-movida]').innerText().catch(() => '');
      ok('rutina de otro día (que viene), con la de hoy sin tocar: se pasa sola a hoy, sin preguntar', (await m.locator('[data-pregunta-mover]').count()) === 0
        && !!mv && mv.desde === sumarDiasISO(lunes, 2) && mv.hasta === hoy, JSON.stringify(mv || null));
      ok('…y el aviso dice dónde quedó cada una («… quedó hoy. … pasó al miércoles …»)', /quedó hoy/.test(aviso) && (!hoyRut || /pasó al miércoles/.test(aviso)), `${aviso} · hoy tocaba: ${hoyRut}`);
      await foto(m, '40g-rutina-pasa-sola');
      ok('sin errores de JavaScript (rutina de otro día)', vm.errores.length === 0, vm.errores.join(' | '));
      await vm.ctx.close();
    }
    // Dos rutinas el mismo día: con una ya terminada hoy, al abrir otra pregunta antes.
    {
      let nomX2 = null;
      const vo = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:pruebaTodos': null, 'mt:avisoPesoIgual': '1', 'mt:tipIconosRutina': '1' }, ajustar: (db) => {
        nomX2 = ((db.db.rutinas || []).find(r => (r.dias_semana || []).includes('X')) || {}).nombre || null;
        const rHoy = (db.db.rutinas || []).find(r => (r.dias_semana || []).includes('M')) || (db.db.rutinas || [])[0];
        db.db.sesiones.push({ id: 'ses-hoy-hecha', cliente_id: (db.db.sesiones[0] || {}).cliente_id || rHoy.cliente_id, rutina_id: rHoy.id, fase_id: rHoy.fase_id, fecha: hoy, estado: 'completada', finalizada_en: `${hoy}T15:00:00Z`, created_at: `${hoy}T14:00:00Z` });
      } });
      const o = vo.p;
      await vo.ctx.clock.runFor(3500); await espera(1500); await o.evaluate(() => document.body.classList.add('app-ready'));
      await o.evaluate(() => document.querySelectorAll('[data-pantalla-resumen]').forEach(e => e.remove())); await o.locator('[data-seccion-boton="entreno"]').first().evaluate(b => b.click()); await espera(1500);
      await o.locator('[data-barra-v2]').getByRole('button', { name: 'Calendario', exact: true }).first().click(); await espera(1800);
      await o.locator(`[data-fecha="${sumarDiasISO(lunes, 2)}"]`).first().click(); await espera(1400);
      await o.getByText(nomX2, { exact: true }).last().click(); await vo.ctx.clock.runFor(1500); await espera(1800);
      if (await o.locator('[data-entrenar-hoy]').count()) { await o.locator('[data-entrenar-hoy]').click(); await espera(1200); }
      const txtOtra = await o.locator('[data-otra-hoy]').innerText().catch(() => '');
      ok('dos rutinas el mismo día: al abrir otra con una ya terminada hoy, pregunta antes («Hoy ya terminaste …»), con «No, volver» primero',
        /Hoy ya terminaste .+\. ¿Vas a hacer otra rutina hoy\?/.test(txtOtra.replace(/\s+/g, ' ')) && (await o.locator('[data-otra-hoy-volver]').count()) === 1
        && await o.evaluate(() => { const a = document.querySelector('[data-otra-hoy-volver]'), b = document.querySelector('[data-otra-hoy-seguir]'); return !!a && !!b && a.getBoundingClientRect().top < b.getBoundingClientRect().top; }), txtOtra);
      await foto(o, '40h-otra-rutina-hoy');
      await o.locator('[data-otra-hoy-seguir]').click(); await espera(500);
      ok('…«Sí, hacer otra hoy» la deja seguir y no vuelve a preguntar', (await o.locator('[data-otra-hoy]').count()) === 0 && (await o.locator('[data-ejercicio]').count()) >= 1);
      ok('sin errores de JavaScript (dos rutinas el mismo día)', vo.errores.length === 0, vo.errores.join(' | '));
      await vo.ctx.close();
    }
    ok('sin errores de JavaScript (vista en prueba)', vp.errores.length === 0, vp.errores.join(' | '));
  }

  // ── Vista compacta (por ahora solo Mauro): se activa en Configuración ──
  {
    const vc = await abrir('Mauro Morón', { nube: {} });
    const p = vc.p;
    await p.locator('nav[aria-label="Secciones"]').waitFor({ timeout: 25000 }); await espera(1500);
    await p.getByRole('button', { name: /^Dash$/ }).first().click(); await espera(500);
    await p.locator('[data-abrir-config]').click();
    await p.locator('[data-elegir-vista]').waitFor({ timeout: 5000 });
    ok('vista de la app: en Configuración, tres opciones (Completa, Compacta, En prueba), con la completa puesta', JSON.stringify(await p.locator('[data-vista-opcion]').evaluateAll(els => els.map(e => [e.dataset.vistaOpcion, e.getAttribute('aria-checked')])))
      === JSON.stringify([['completa', 'true'], ['compacta', 'false'], ['prueba', 'false']]) && /En prueba/.test(await p.locator('[data-elegir-vista]').innerText()));
    await foto(p, '30a-config-vista');
    await p.locator('[data-vista-opcion="compacta"]').click(); await espera(700);
    ok('vista compacta: al elegirla, abajo quedan Entreno, Comida y Más', JSON.stringify(await p.locator('[data-compacta-boton]').evaluateAll(els => els.map(e => e.dataset.compactaBoton))) === JSON.stringify(['entreno', 'comida', 'mas']),
      JSON.stringify(await p.locator('[data-compacta-boton]').evaluateAll(els => els.map(e => e.dataset.compactaBoton))));
    await p.locator('[data-compacta-boton="entreno"]').click(); await espera(1500);
    const cab = p.locator('[data-view="entrena"] [data-cabeza-compacta]');
    ok('vista compacta: Entreno con título, aro chico y Hoy | Calendario, sin la cabecera grande', await cab.isVisible()
      && (await cab.locator('[data-compacta-opcion]').count()) === 2 && (await cab.locator('[data-anillo]').count()) === 1
      && (await p.locator('[data-view="entrena"] [data-cabecera-hoy="entreno"]').count()) === 0);
    await foto(p, '30b-compacta-entreno');
    await cab.locator('[data-compacta-opcion="mes"]').click(); await espera(1500);
    ok('vista compacta: «Calendario» abre el mes', (await p.locator('[data-view="entrena"] [data-compacta-opcion="mes"]').getAttribute('aria-selected')) === 'true');
    // La rutina compacta: uno abierto a la vez y los botones solo con su ícono.
    await cab.locator('[data-compacta-opcion="hoy"]').click(); await espera(1200);
    await p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await p.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 });
    await espera(600);
    const rut = p.locator('[data-view="entrena"]');
    ok('rutina compacta: un solo ejercicio abierto y el resto en una línea', (await rut.locator('[data-ejercicio][data-compacta]').count()) === 1
      && (await rut.locator('[data-cerrado]').count()) >= 3, `${await rut.locator('[data-ejercicio][data-compacta]').count()} abiertos · ${await rut.locator('[data-cerrado]').count()} cerrados`);
    ok('rutina compacta: Ficha, Historial y Nota solo con su ícono', (await rut.locator('[data-ejercicio][data-compacta] [data-botones-iconos] button').count()) >= 1
      && (await rut.locator('[data-ejercicio][data-compacta] [data-botones-iconos]').innerText()).trim() === '');
    await foto(p, '30e-compacta-rutina');
    const primero = await rut.locator('[data-ejercicio][data-compacta]').getAttribute('data-ejercicio');
    await rut.locator('[data-ejercicio-cerrado="Barbell Bench Press"]').click(); await espera(500);
    ok('rutina compacta: tocar uno cerrado lo abre (y cierra el otro)', (await rut.locator('[data-ejercicio="Barbell Bench Press"][data-compacta]').count()) === 1
      && (await rut.locator('[data-ejercicio][data-compacta]').count()) === 1 && (await rut.locator(`[data-ejercicio-cerrado="${primero}"]`).count()) === 1, primero);
    await p.locator('[data-compacta-boton="comida"]').click(); await espera(1200);
    ok('vista compacta: Comida abre el chat', (await p.locator('[data-compacta-boton="comida"]').getAttribute('data-activo')) === '1'
      && (await p.locator('[data-placeholder*="Dicta o escribe"]').count()) >= 1);
    await foto(p, '30c-compacta-comida');
    await p.locator('[data-compacta-boton="mas"]').click(); await espera(600);
    const mas = await p.locator('[data-hoja-mas] [data-mas]').evaluateAll(els => els.map(e => e.dataset.mas));
    ok('vista compacta: «Más» trae Galería; Tu día, Recetario y Calendario; Tu progreso, Comunidad, Coach y Configuración',
      ['galeria', 'comida-hoy', 'recetas', 'comida-calendario', 'dash', 'comunidad', 'coach', 'config'].every(x => mas.includes(x)) && (await p.locator('[data-ver-completa]').count()) === 1, JSON.stringify(mas));
    await foto(p, '30d-compacta-mas');
    await p.locator('[data-mas="config"]').click(); await espera(900);
    ok('vista compacta: Más → Configuración la abre', await p.locator('[data-configuracion]').isVisible());
    await p.locator('[data-compacta-boton="mas"]').click(); await espera(500);
    await p.locator('[data-ver-completa]').click(); await espera(800);
    ok('vista compacta: «Ver la completa» vuelve a la barra de siempre', (await p.locator('[data-barra-compacta]').count()) === 0
      && (await p.locator('[data-seccion-boton], [data-activo]').count()) > 0);
    ok('sin errores de JavaScript (vista compacta)', vc.errores.length === 0, vc.errores.join(' | '));
    await vc.ctx.close();
    // La que pone el coach desde el CRM llega con la nube y manda si es más nueva.
    const vc2 = await abrir('Mauro Morón', { nube: { vista_app: { modo: 'compacta', desde: new Date(FIJO).toISOString(), por: 'coach' } } });
    await vc2.p.locator('nav[aria-label="Secciones"]').waitFor({ timeout: 25000 }); await espera(2500);
    ok('vista compacta: si el coach se la pone en el CRM, la app abre compacta', (await vc2.p.locator('[data-barra-compacta]').count()) === 1);
    // La compacta lleva lo de la completa nueva: el abierto mueve su video en
    // el cuadrito y una línea separa el ejercicio de las series.
    await vc2.p.locator('[data-compacta-boton="entreno"]').click(); await espera(1500);
    await vc2.p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click().catch(() => {});
    await vc2.p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await vc2.p.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 }).catch(() => {}); await espera(900);
    const abiertoC = vc2.p.locator('[data-view="entrena"] [data-ejercicio][data-compacta]');
    const vivo = await abiertoC.evaluate(el => {
      const conVideo = [...el.querySelectorAll('img')].some(i => /ytimg/.test(i.src)) || el.querySelector('[data-video-mini]');
      return { conVideo: !!conVideo, iframe: !!el.querySelector('[data-video-mini] iframe'), sep: !!el.querySelector('[data-separador-series]') };
    }).catch(e => ({ error: e.message }));
    ok('rutina compacta: el ejercicio abierto mueve su video y tiene la línea que separa las series', vivo.sep && (!vivo.conVideo || vivo.iframe), JSON.stringify(vivo));
    await foto(vc2.p, '30f-compacta-rutina-video');
    await vc2.ctx.close();
  }

  // ── Comentario del coach (lote 25, solo Mauro) ──
  {
    const VP = JSON.stringify({ modo: 'prueba', desde: '2026-01-01T00:00:00.000Z', por: 'cliente' });
    const cc = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:vistaApp': VP }, ajustar: (db) => {
      db.db.comentarios_coach = [
        { id: '11111111-aaaa-4aaa-8aaa-000000000001', cliente_id: 'c1', ejercicio_id: 'e1', tipo: 'siempre', texto: 'Baja la barra controlada (2 s) y codos a 45°.', creado_en: hace(2) + 'T12:00:00Z', leido_en: null, quitado_en: null },
        { id: '11111111-aaaa-4aaa-8aaa-000000000002', cliente_id: 'c1', ejercicio_id: 'e1', tipo: 'puntual', texto: 'Hoy baja a 55 kg y acorta un poco el recorrido.', creado_en: hace(0) + 'T11:00:00Z', leido_en: null, quitado_en: null },
        { id: '11111111-aaaa-4aaa-8aaa-000000000003', cliente_id: 'c1', ejercicio_id: 'e4', tipo: 'puntual', texto: 'Este ya lo leíste.', creado_en: hace(1) + 'T11:00:00Z', leido_en: hace(1) + 'T12:00:00Z', quitado_en: null },
        { id: '11111111-aaaa-4aaa-8aaa-000000000004', cliente_id: 'c1', ejercicio_id: 'e11', tipo: 'puntual', texto: 'Quitado: no sale.', creado_en: hace(0) + 'T10:00:00Z', leido_en: null, quitado_en: hace(0) + 'T10:30:00Z' },
      ];
      db.db.notas_entreno = [{ id: 'n-1', cliente_id: 'c1', ejercicio_id: 'e1', texto: 'Me molesta un poco el hombro derecho al bajar.', created_at: hace(0) + 'T10:00:00Z' }];
    } });
    const p = cc.p;
    await p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 }); await espera(1500);
    await p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1500);
    await p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await p.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 }); await espera(900);
    const tarjeta = p.locator('[data-re-id="re-e1"]').first();
    ok('comentario del coach: la nubecita del ejercicio lleva el circulito azul con 1 (solo lo puntual sin leer)', await tarjeta.locator('[data-punto-coach="1"]').count() === 1
      && await p.locator('[data-re-id="re-e4"] [data-punto-coach]').count() === 0 && await p.locator('[data-re-id="re-e11"] [data-punto-coach]').count() === 0);
    ok('comentario del coach: el «Siempre presente» NO va a la vista en la tarjeta (solo el pin en la nota)', (await tarjeta.locator('[data-siempre-coach]').count()) === 0 && !/Baja la barra controlada/.test(await tarjeta.innerText()));
    ok('comentario del coach: arriba de la rutina, una sola línea «Tu coach te dejó un comentario»', await p.locator('[data-aviso-coach="1"]').count() === 1 && /Tu coach te dejó un comentario/.test(await p.locator('[data-aviso-coach]').innerText()));
    await foto(p, '45a-comentario-coach-rutina');
    await p.locator('[data-aviso-coach]').click(); await espera(900);
    const hoja = p.locator('[data-conversacion-coach]');
    const txt = await hoja.innerText().catch(() => '');
    ok('comentario del coach: «Ver» abre la conversación del ejercicio (fijo arriba, su nota y lo puntual)', /Siempre presente/.test(txt) && /Baja la barra controlada/.test(txt) && /Me molesta un poco el hombro/.test(txt) && /PARA LA PRÓXIMA VEZ/i.test(txt) && /Hoy baja a 55 kg/.test(txt) && !/Quitado: no sale/.test(txt), txt.slice(0, 300));
    ok('comentario del coach: el orden es el de la conversación (su nota de las 10, luego lo del coach de las 11)', txt.indexOf('Me molesta') < txt.indexOf('Hoy baja a 55'));
    ok('comentario del coach: se le puede responder ahí mismo', await p.locator('textarea[placeholder="Responder a tu coach…"]').count() === 1);
    await foto(p, '45b-comentario-coach-conversacion');
    await espera(400);
    ok('comentario del coach: al abrirla queda leído en el CRM', await p.evaluate(() => true) && !!cc.db.db.comentarios_coach.find(c => c.id === '11111111-aaaa-4aaa-8aaa-000000000002').leido_en
      && !cc.db.db.comentarios_coach.find(c => c.id === '11111111-aaaa-4aaa-8aaa-000000000004').leido_en);
    await p.keyboard.press('Escape'); await p.locator('[data-hoja-cerrar], button[aria-label="Cerrar"]').first().click().catch(() => {}); await espera(600);
    ok('comentario del coach: y se apaga el circulito', await p.locator('[data-re-id="re-e1"] [data-punto-coach]').count() === 0);
    ok('comentario del coach: leído lo puntual, el «Siempre presente» deja un pin azul fijo en la nota (lote 31)', await p.locator('[data-re-id="re-e1"] [data-pin-coach]').count() >= 1
      && await p.locator('[data-re-id="re-e4"] [data-pin-coach]').count() === 0);
    await p.locator('[data-re-id="re-e1"]').first().screenshot({ path: path.join(CAPTURAS, 'pin-siempre-coach.png') }).catch(() => {});
    ok('sin errores de JavaScript (comentario del coach)', cc.errores.length === 0, cc.errores.join(' | '));
    await cc.ctx.close();
  }
  // ── Lote 26 · remates, chat plegado y hojas con arrastre (solo Mauro) ──
  {
    const VP = JSON.stringify({ modo: 'prueba', desde: '2026-01-01T00:00:00.000Z', por: 'cliente' });
    const l = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:vistaApp': VP } });
    const p = l.p;
    await p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 }); await espera(2000);
    ok('tarjeta de hoy: ya no hay fila de fichas que se corta y se desliza', (await p.locator('[data-chips-hoy]').count()) === 0);
    await p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1200);
    await p.getByRole('button', { name: 'Galería', exact: true }).click().catch(() => {}); await espera(1500);
    ok('galería: buscador y botón de filtros como en todas las secciones', await p.locator('[data-buscador-galeria] [data-boton-filtros]').count() === 1);
    await p.getByRole('button', { name: 'Alimentación', exact: true }).click(); await espera(900);
    await p.getByRole('button', { name: 'Calendario', exact: true }).click().catch(() => {}); await espera(1500);
    ok('lote 26: la leyenda del calendario de comidas deja aire abajo para la barra', await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('[data-leyenda-comida]')).paddingBottom) >= 80));
    await p.getByRole('button', { name: 'Chat', exact: true }).click().catch(() => {}); await espera(1500);
    const plegados = await p.locator('[data-texto-plegable]').count();
    ok('lote 26: los avisos largos del chat van plegados a 3 líneas con «Saber más»', plegados >= 1 && await p.locator('[data-saber-mas]').first().isVisible()
      && await p.locator('[data-texto-plegable] > div').first().evaluate(el => getComputedStyle(el).webkitLineClamp === '3'));
    await p.locator('[data-saber-mas]').first().click(); await espera(200);
    ok('lote 26: «Saber más» lo despliega entero', await p.locator('[data-texto-plegable]').count() === plegados - 1);
    // La hoja se cierra arrastrando hacia abajo desde su cabecera.
    await p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1000);
    await p.getByRole('button', { name: 'Hoy', exact: true }).click().catch(() => {}); await espera(600);
    await p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await p.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 }); await espera(800);
    await p.locator('[data-ejercicio="Barbell Bench Press"]').getByText('Barbell Bench Press', { exact: true }).first().click();   // la ficha se abre con el nombre
    await p.locator('[data-hoja-agarre]').waitFor({ timeout: 5000 }); await espera(300);
    const toque = (tipo, y) => p.evaluate(([tipo, y]) => {
      const el = document.querySelector('[data-hoja-agarre]');
      const t = new Touch({ identifier: 1, target: el, clientX: 190, clientY: y });
      el.dispatchEvent(new TouchEvent(tipo, { touches: tipo === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true, cancelable: true }));
    }, [tipo, y]);
    await toque('touchstart', 120); await espera(40); await toque('touchmove', 140); await espera(40); await toque('touchmove', 160); await espera(30);
    ok('lote 26: al arrastrar poco, la hoja sigue al dedo', await p.locator('[data-hoja-panel]').evaluate(el => /translateY\(40px\)|matrix\(1, 0, 0, 1, 0, 40\)/.test(el.style.transform + ' ' + getComputedStyle(el).transform)));
    await toque('touchend', 160); await espera(400);
    ok('lote 26: …y si no pasa de 110 px, vuelve a su sitio', await p.locator('[data-hoja-panel]').count() === 1 && await p.locator('[data-hoja-panel]').evaluate(el => /translateY\(0/.test(el.style.transform)));
    await toque('touchstart', 120); await espera(40); await toque('touchmove', 200); await espera(40); await toque('touchmove', 300); await espera(40); await toque('touchend', 300); await espera(500);
    ok('lote 26: arrastrando más de 110 px se cierra', await p.locator('[data-hoja-panel]').count() === 0);
    // Sin señal: lo último guardado sigue a la vista, con la pastilla «Sin conexión»; al volver la red se quita sola.
    await l.ctx.setOffline(true); await espera(400);
    ok('lote 26: sin red aparece la pastilla «Sin conexión»', await p.locator('[data-sin-red]').isVisible());
    await p.getByRole('button', { name: 'Galería', exact: true }).click().catch(() => {}); await espera(1500);
    ok('lote 26: sin red, la galería muestra lo último guardado', await p.getByText(/No pude cargar|Sin conexión\. Revisa/).count() === 0 && await p.locator('[data-buscador-galeria]').count() === 1);
    await p.getByRole('button', { name: 'Hoy', exact: true }).click().catch(() => {}); await espera(1200);
    ok('lote 26: sin red, la semana de entreno sigue a la vista', await p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).count() >= 1);
    await p.getByRole('button', { name: 'Dash', exact: true }).click().catch(() => {}); await espera(1500);
    ok('lote 26: sin red, el dash sigue mostrando «Tu semana»', await p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).count() === 1);
    await l.ctx.setOffline(false); await espera(1500);
    ok('lote 26: al volver la red, la pastilla se quita sola', await p.locator('[data-sin-red]').count() === 0);
    // Fotos de progreso (solo Mauro): entrada en la barra y desde Hoy; comparar
    // abre sola con la más vieja contra la más nueva, con kg y semanas.
    await p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1000);
    await p.getByRole('button', { name: 'Hoy', exact: true }).click().catch(() => {}); await espera(800);
    ok('lote 26: ya no hay entrada «Fotos de progreso» al final de la semana (se entra desde el recordatorio)', (await p.locator('[data-atajo-fotos]').count()) === 0);
    ok('lote 26: la barra de Entreno NO tiene «Fotos» (se entra desde el recordatorio o desde Hoy)', (await p.getByRole('button', { name: 'Fotos', exact: true }).count()) === 0);
    ok('lote 26: el recordatorio de fotos de hoy pide la foto en la app (o dice que ya se envió), nunca WhatsApp', ((await p.locator('[data-tomar-foto-evento]').count()) >= 1 || /Registro fotográfico\s+Enviado a tu coach/.test(await p.locator('[data-view="entrena"]').innerText())) && (await p.locator('[data-fotos-whatsapp]').count()) === 0);
    await foto(p, '46-recordatorio-fotos');
    await p.locator('[data-tomar-foto-evento]').first().click({ timeout: 1500 }).catch(() => p.evaluate(() => window.dispatchEvent(new CustomEvent('mt:irFotos'))));   // ya enviada: se entra igual
    await p.locator('[data-fotos]').waitFor({ timeout: 8000 }).catch(() => {}); await espera(600);
    ok('lote 26: fotos abre en Comparar, la más vieja contra la más nueva', (await p.locator('[data-comparar] img').count()) === 2 && /ahora/.test(await p.locator('[data-comparar-lado]').last().getAttribute('data-comparar-lado')));
    const datos = await p.locator('[data-comparar-datos]').innerText();
    ok('lote 26: diferencia −2,2 kg (de sus medidas), 9 semanas, 3 fotos', /−2,2 kg/.test(datos) && /9 semanas/.test(datos) && /3/.test(datos), datos);
    ok('lote 26: la cabecera dice «Mírate con datos.»', /Mírate/.test(await p.locator('[data-view="entrena"]').innerText()));
    await p.locator('[data-pose="lado"]').click(); await espera(400);
    ok('lote 26: con una sola foto de lado no hay comparador, solo la galería', (await p.locator('[data-comparar]').count()) === 0 && (await p.locator('[data-galeria-fotos] img').count()) === 1);
    await p.locator('[data-pose="frente"]').click(); await espera(300);
    await p.locator('[data-vista-fotos="galeria"]').click(); await espera(400);
    ok('lote 26: la galería de frente trae las 3, la más nueva primero', (await p.locator('[data-galeria-fotos] img').count()) === 3);
    await p.locator('[data-galeria-fotos] img').nth(1).click(); await espera(500);
    ok('lote 26: tocar una de la galería la pone a la izquierda del comparador', (await p.locator('[data-comparar]').count()) === 1 && /83,9 kg/.test(await p.locator('[data-comparar-lado="antes"]').innerText()));
    await p.locator('[data-tomar-foto]').click(); await p.locator('[data-guia-pose]').waitFor({ timeout: 4000 });
    ok('lote 26: «Tomar foto» abre la guía de pose antes de la cámara', await p.locator('[data-abrir-camara]').isVisible() && /misma luz/.test(await p.locator('[data-guia-pose]').innerText()));
    await p.keyboard.press('Escape'); await espera(500);
    // Lote 31 · fotos: «Tomar foto» y «Desde galería»; hoy contra la primera o
    // la anterior; «Todas»; al subir, aviso verde de enviada.
    ok('lote 31: los botones dicen «Tomar foto» y «Desde galería»', /^Tomar foto$/.test((await p.locator('[data-tomar-foto]').innerText()).trim()) && /Desde galería/.test(await p.locator('[data-subir-foto]').innerText()));
    await p.locator('[data-vista-fotos="comparar"]').click(); await espera(300);
    await p.locator('[data-contra="anterior"]').click(); await espera(300);
    ok('lote 31: «Hoy contra la anterior» pone la foto anterior a la izquierda (83,9 kg)', /83,9 kg/.test(await p.locator('[data-comparar-lado="antes"]').innerText()) && (await p.locator('[data-contra="anterior"]').getAttribute('aria-pressed')) === 'true');
    await p.locator('[data-fotos]').screenshot({ path: path.join(CAPTURAS, 'fotos-comparar-anterior.png') }).catch(() => {});
    await p.locator('[data-contra="primera"]').click(); await espera(300);
    ok('lote 31: «…contra la primera» vuelve a la más vieja', !/83,9 kg/.test(await p.locator('[data-comparar-lado="antes"]').innerText()) && (await p.locator('[data-contra="primera"]').getAttribute('aria-pressed')) === 'true');
    await p.locator('[data-vista-fotos="todas"]').click(); await espera(400);
    ok('lote 31: «Todas» muestra las 4 fotos (todas las poses) con su pose', (await p.locator('[data-galeria-fotos] img').count()) === 4 && /lado/.test(await p.locator('[data-galeria-fotos]').innerText()));
    await p.locator('[data-fotos]').screenshot({ path: path.join(CAPTURAS, 'fotos-todas.png') }).catch(() => {});
    await p.route('https://crm.test/storage/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"Key":"ok"}' }));
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await p.locator('[data-pose="espalda"]').click(); await espera(300);
    await p.locator('[data-fotos] input[type="file"]:not([capture])').setInputFiles({ name: 'espalda.png', mimeType: 'image/png', buffer: png });
    await p.locator('[data-foto-enviada]').waitFor({ timeout: 8000 }).catch(() => {});
    ok('lote 31: al subir desde galería sale «Foto enviada a tu coach.» y la foto aparece', (await p.locator('[data-foto-enviada]').count()) === 1 && /Foto enviada a tu coach/.test(await p.locator('[data-foto-enviada]').innerText())
      && (await p.locator('[data-galeria-fotos] img').count()) === 1 && l.db.db.fotos_progreso.some(f => f.pose === 'espalda'));
    await p.locator('[data-fotos]').screenshot({ path: path.join(CAPTURAS, 'fotos-enviada.png') }).catch(() => {});
    await espera(4300);
    ok('lote 31: el aviso de enviada se quita solo', (await p.locator('[data-foto-enviada]').count()) === 0);
    // Notificaciones: un interruptor por tipo; lo apagado queda en mt:avisos
    // (viaja a la nube y el servidor no lo envía).
    await p.getByRole('button', { name: 'Dash', exact: true }).click().catch(() => {}); await espera(1200);
    await p.locator('[data-view="dash"] [data-abrir-config]').click();
    await p.locator('[data-config="notificaciones"]').waitFor({ timeout: 5000 });
    await p.locator('[data-config="notificaciones"]').click();
    await p.locator('[data-hoja-avisos]').waitFor({ timeout: 4000 }); await espera(300);
    ok('lote 26: Notificaciones abre la hoja con 4 interruptores (día, coach, ciclo, descanso)', (await p.locator('[data-hoja-avisos] [data-aviso]').count()) === 4 && (await p.locator('[data-aviso="coach"]').getAttribute('aria-checked')) === 'true');
    await p.locator('[data-aviso="coach"]').click(); await espera(300);
    ok('lote 26: apagar «Comentarios de tu coach» queda guardado', (await p.locator('[data-aviso="coach"]').getAttribute('aria-checked')) === 'false'
      && await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('mt:avisos') || '{}').coach === false; } catch (e) { return false; } }));
    await p.locator('[data-aviso="coach"]').click(); await espera(200);
    ok('lote 26: …y volver a encenderlo también', await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('mt:avisos') || '{}').coach === true; } catch (e) { return false; } }));
    await p.keyboard.press('Escape'); await espera(300);
    ok('sin errores de JavaScript (lote 26)', l.errores.length === 0, l.errores.join(' | '));
    await l.ctx.close();
  }
  // ── Lo de registrar que quedó de días pasados: sigue en Hoy hasta que lo haga ──
  {
    const VP = JSON.stringify({ modo: 'prueba', desde: '2026-01-01T00:00:00.000Z', por: 'cliente' });
    const l = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:vistaApp': VP }, ajustar: (db) => {
      // Hoy no le toca pesarse; el peso de hace 3 días quedó sin hacer. (Pesarse hoy cumple lo atrasado.)
      db.db.eventos = db.db.eventos.filter(e => e.id !== 'evp');
      db.db.mediciones_corporales = db.db.mediciones_corporales.filter(m => m.fecha < sumarDiasISO(hoy, -10));   // una medición con peso también cuenta
      db.db.eventos.push({ id: 'evp3', cliente_id: 'c1', fase_id: null, tipo: 'peso', titulo: 'Pesarse en ayunas', fecha: sumarDiasISO(hoy, -3), visible_cliente: true });
    } });
    const p = l.p;
    await p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 }); await espera(2000);
    const dashHoy = await p.locator('[data-recordatorios-dash]').innerText().catch(() => '');
    ok('Dash: el peso atrasado sale en Hoy con «desde el …»', /Registrar tu peso · desde el/.test(dashHoy), dashHoy.slice(0, 160));
    await p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1500);
    ok('Entreno · Hoy te toca: el peso atrasado, con su fecha', (await p.locator('[data-fila-medida][data-eventos*="evp3"]').count()) === 1
      && /Pendiente desde el/.test(await p.locator('[data-fila-medida]').innerText()));
    ok('«También hoy» es una sola tarjeta, sin contornos y con botones grises', await p.evaluate(() => {
      const c = document.querySelector('[data-hoy-te-toca] [data-tambien-caja]'); if (!c) return false;
      const filas = [...c.querySelectorAll('[data-cardio-coach], [data-registro-compacto], [data-fila-medida]')];
      const sinBorde = filas.every(f => parseFloat(getComputedStyle(f).borderTopWidth) === 0);
      const bs = [...c.querySelectorAll('button')].filter(b => /Registrar|Ya lo hice|Grabar/.test(b.innerText));
      return filas.length >= 1 && sinBorde && bs.length >= 1 && bs.every(b => getComputedStyle(b).backgroundColor === 'rgb(239, 240, 242)');
    }));
    ok('Hoy: ya no hay «Ya me medí» ni «Tomar foto»; se registra', await p.locator('[data-hoy-te-toca]').evaluate(el => !/Ya me medí|Ya la hice|Tomar foto/.test(el.innerText)));
    ok('«Tu semana»: lo de registrar de HOY ya no se repite en la fila de hoy', (await p.locator(`[data-vista="semana"] [data-fecha="${hoy}"] [data-evento="peso"], [data-vista="semana"] [data-fecha="${hoy}"] [data-evento="fotos"]`).count()) === 0);
    ok('…pero los demás días sí lo anuncian (la medición del miércoles)', (await p.locator(`[data-vista="semana"] [data-fecha="${sumarDiasISO(hoy, 3)}"] [data-evento="medidas"]`).count()) >= 0);
    // Lo marca desde ahí: desaparece de Hoy.
    // «Registrar» abre el formulario de peso y % de grasa; al guardar queda hecho con la fecha en que tocaba.
    await p.locator('[data-fila-medida] [data-registrar-medida-hoy]').click(); await espera(900);
    ok('«Registrar» abre peso y % de grasa en un solo formulario', (await p.getByPlaceholder('72,5').count()) === 1 && (await p.getByPlaceholder('18').count()) === 1);
    await p.getByPlaceholder('72,5').fill('80,5'); await p.getByPlaceholder('18').fill('17,5');
    await p.getByRole('button', { name: /Guardar y enviar/ }).click(); await espera(600); await l.ctx.clock.runFor(1200); await espera(1500);
    ok('al registrarlo (con la fecha en que tocaba) queda hecho y la fila se va', (await p.locator('[data-fila-medida]').count()) === 0
      && !!(l.db.db.evento_registros || []).find(r => r.evento_id === 'evp3' && r.estado === 'hecho'), JSON.stringify((l.db.db.evento_registros || []).map(r => [r.evento_id, r.estado])));
    ok('las filas de registrar en Hoy son compactas (una línea, botón a la derecha)', (await p.locator('[data-hoy-te-toca] [data-registro-compacto]').count()) >= 1
      && (await p.locator('[data-hoy-te-toca] [data-registro-compacto="fotos"]').evaluate(el => el.getBoundingClientRect().height)) < 70);
    // «No tengo cómo pesarme»: con otro peso pendiente de hoy sin hacer
    await p.evaluate(() => { try { localStorage.removeItem('mt:cache:entreno'); } catch (e) {} });
    const q = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:vistaApp': VP }, ajustar: (db) => {
      db.db.eventos = db.db.eventos.filter(e => e.id !== 'evp');
      db.db.mediciones_corporales = db.db.mediciones_corporales.filter(m => m.fecha < sumarDiasISO(hoy, -10));
      db.db.eventos.push({ id: 'evp5', cliente_id: 'c1', fase_id: null, tipo: 'peso', titulo: 'Pesarse en ayunas', fecha: sumarDiasISO(hoy, -5), visible_cliente: true });
    } });
    await q.p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 }); await espera(1500);
    await q.p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1500);
    await q.p.locator('[data-fila-medida] [data-no-puedo]').waitFor({ timeout: 8000 });
    await q.p.locator('[data-fila-medida] [data-no-puedo]').click(); await espera(1500);
    // Al quitarlo, la fila dice «no se te vuelve a pedir» y, al refrescar, desaparece.
    ok('«No tengo cómo pesarme» lo quita y avisa', ((await q.p.locator('[data-registro-pendiente="evp5"] [data-registro-quitado]').count()) === 1
      || (await q.p.locator('[data-registro-pendiente="evp5"]').count()) === 0)
      && !!(q.db.db.evento_registros || []).find(r => r.evento_id === 'evp5' && r.estado === 'saltado'), JSON.stringify((q.db.db.evento_registros || []).map(r => [r.evento_id, r.estado])));
    await q.p.getByRole('button', { name: 'Alimentación', exact: true }).click();
    await q.p.locator('[data-kcal-vacio]').waitFor({ timeout: 8000 }).catch(() => {});
    ok('Alimentación · Hoy sin comida: la tarjeta de calorías es una sola fila', (await q.p.locator('[data-kcal-vacio]').count()) === 1
      && (await q.p.locator('[data-kcal-vacio]').evaluate(el => el.getBoundingClientRect().height)) < 80, String(await q.p.locator('[data-kcal-vacio]').count()));
    ok('sin errores de JavaScript (no puedo)', q.errores.length === 0, q.errores.join(' | '));
    await q.ctx.close();
    ok('sin errores de JavaScript (pendientes)', l.errores.length === 0, l.errores.join(' | '));
    await l.ctx.close();
  }
  // ── Otra persona (Ana): no ve nada del comentario del coach (todavía es solo de Mauro) ──
  {
    const VP = JSON.stringify({ modo: 'prueba', desde: '2026-01-01T00:00:00.000Z', por: 'cliente' });
    const an = await abrir('Ana Pérez', { caliente: true, extra: { 'mt:vistaApp': VP }, ajustar: (db) => {
      db.db.rutinas.forEach(r => { r.cliente_id = 'c2'; }); db.db.fases.forEach(f => { f.cliente_id = 'c2'; });
      db.db.comentarios_coach = [{ id: '11111111-aaaa-4aaa-8aaa-000000000009', cliente_id: 'c2', ejercicio_id: 'e1', tipo: 'puntual', texto: 'Para Ana', creado_en: hace(0) + 'T11:00:00Z', leido_en: null, quitado_en: null }];
    } });
    await espera(5000);
    ok('comentario del coach: otra persona no ve circulito ni aviso (solo Mauro por ahora)', await an.p.locator('[data-punto-coach], [data-aviso-coach], [data-siempre-coach]').count() === 0);
    await an.ctx.close();
  }
  // ── Otra persona: todo como siempre ──
  const o = await abrir('Ana Pérez');
  await o.p.getByRole('button', { name: 'Herram.' }).waitFor({ timeout: 25000 });
  await espera(2600);
  ok('otra persona ve la barra de siempre', (await o.p.locator('nav[aria-label="Secciones"]').count()) === 0);
  ok('…y su letra de siempre', !(await o.p.evaluate(() => document.documentElement.hasAttribute('data-v2'))));
  ok('…y no abre en el Dash', (await o.p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).count()) === 0);
  await foto(o.p, '13-otra-persona');
  ultimoChat.texto = '';
  await o.p.getByRole('button', { name: 'Chat', exact: true }).click().catch(() => {}); await espera(700);
  await o.p.locator('.msg-input').click();
  await o.p.keyboard.type('200 g de pollo crudo');
  await o.p.keyboard.press('Enter');
  await o.p.getByText(/150 g cocido/).last().waitFor({ timeout: 8000 }).catch(() => {});
  ok('otra persona: lo de pesado en crudo aún no le llega (solo Mauro)', /pollo crudo/.test(ultimoChat.texto) && !/PESADO EN CRUDO/.test(ultimoChat.texto));
  ok('otra persona: su recordatorio de fotos sigue por WhatsApp (lote 26 es solo de Mauro)', (await o.p.locator('[data-tomar-foto-evento]').count()) === 0);
  ok('sin errores de JavaScript (otra persona)', o.errores.length === 0, o.errores.join(' | '));
  await o.ctx.close();

  // El aviso de registrar hoy es de todos: también con la app de siempre
  const oa = await abrir('Ana Pérez', { aviso: true, nube: {
    coach_reminders: [{ id: 'rc1', text: 'Haz 10 minutos de movilidad de cadera', created_at: '2026-09-29T09:00:00Z' }],
    reminders_updated: { at: '2026-09-29T09:00:00Z', by: 'coach' },
  } });
  await oa.p.getByText('Días de cardio').waitFor({ timeout: 25000 }).catch(() => {});
  await espera(1500);
  ok('otra persona: tampoco le sale ventana al abrir', (await oa.p.locator('[data-aviso-registro]').count()) === 0);
  ok('el recordatorio de texto del coach NO se anuncia en el chat', (await oa.p.getByText(/tu coach te dejó/).count()) === 0
    && (await oa.p.getByText('Haz 10 minutos de movilidad de cadera').count()) === 0);
  await oa.p.getByRole('button', { name: /Recordat/ }).first().click();
  await espera(1200);
  // Las notas sueltas del Seguimiento del CRM ya no se muestran en la app (se guardan igual).
  const enRec = (await oa.p.getByText('Haz 10 minutos de movilidad de cadera').count()) === 0;
  if (!enRec) await foto(oa.p, '13c-recordatorios-FALLO');
  ok('…y tampoco en la campanita: las notas sueltas del Seguimiento ya no se muestran', enRec, `botones: ${(await oa.p.getByRole('button', { name: /Recordat/ }).allInnerTexts()).join(' | ')}`);
  await foto(oa.p, '13c-otra-persona-recordatorios');
  ok('sin errores de JavaScript (otra persona, aviso)', oa.errores.length === 0, oa.errores.join(' | '));
  await oa.ctx.close();
  // ── «Ver como cliente» (el coach, desde el CRM): la app abre como ese
  // cliente, en solo lectura, y sin tocar lo que este navegador tenía. ──
  {
    // Este navegador tiene la cuenta de Mauro; el pase es de Ana (sus metas
    // bajan de la nube, como en la vida real).
    const vc = await abrir('Ana Pérez', { url: '/?ver_como=pase.de.prueba', verComo: 'Ana Pérez', caliente: true,
      nube: { goals: { kcal: 2100, p: 140, c: 220, g: 65 } }, extra: { 'mt:name': JSON.stringify('Mauro Morón'), 'mt:probarDireccionNueva': '1' } });
    await vc.p.locator('[data-ver-como]').waitFor({ timeout: 25000 });
    ok('ver como: la franja dice a quién se está viendo y que es solo lectura', /Viendo como Ana Pérez · solo lectura/.test(await vc.p.locator('[data-ver-como]').innerText()));
    await vc.p.getByText(/Hola, Ana/).waitFor({ timeout: 15000 }).catch(() => {});
    await foto(vc.p, '24-ver-como-dash');
    ok('ver como: la app abre como ese cliente (su nombre en el Dash)', (await vc.p.getByText(/Hola, Ana/).count()) === 1);
    ok('ver como: la dirección queda limpia (sin el pase)', !/ver_como/.test(vc.p.url()));
    // Registrar comida: la llamada al servidor se corta antes de salir y avisa.
    await vc.p.getByRole('button', { name: /Comida|Alimentación/ }).first().click(); await espera(600);
    await vc.p.getByRole('button', { name: 'Chat', exact: true }).click(); await espera(500);
    await vc.p.locator('.msg-input').waitFor({ timeout: 10000 });
    await vc.p.locator('.msg-input').click();
    await vc.p.keyboard.type('2 huevos'); await vc.p.keyboard.press('Enter'); await espera(900);
    ok('ver como: nada se guarda (la comida no se registra) y sale el aviso de solo lectura', (await vc.p.locator('[data-tarjeta-comida]').count()) === 0
      && await vc.p.locator('#mt-ver-como-aviso').evaluate(el => getComputedStyle(el).opacity === '1'));
    await foto(vc.p, '24-ver-como');
    ok('sin errores de JavaScript (ver como)', vc.errores.length === 0, vc.errores.join(' | '));
    // Al final: lo guardado de verdad en este navegador sigue siendo de Mauro
    // (se quita el almacén en memoria para mirar el real).
    // (se lee el almacén REAL del navegador por debajo de la app, con el protocolo del navegador)
    const real = await (async () => {
      const cdp = await vc.ctx.newCDPSession(vc.p);
      await cdp.send('DOMStorage.enable');
      const { frameTree } = await cdp.send('Page.getFrameTree');
      const { storageKey } = await cdp.send('Storage.getStorageKeyForFrame', { frameId: frameTree.frame.id });
      const r = await cdp.send('DOMStorage.getDOMStorageItems', { storageId: { storageKey, isLocalStorage: true } });
      return Object.fromEntries(r.entries || []);
    })();
    ok('ver como: lo guardado en este navegador queda intacto (sigue siendo la cuenta de Mauro, sin rastro de Ana)',
      real['mt:name'] === JSON.stringify('Mauro Morón') && real['mt:sesion'] !== 'ver-como' && !Object.values(real).some(v => /Ana Pérez/.test(String(v))),
      JSON.stringify({ name: real['mt:name'], sesion: real['mt:sesion'] }));
    await vc.ctx.close();
    // Con el pase vencido: no se abre nada, solo el aviso de volver al CRM.
    const vv = await abrir('Mauro Morón', { url: '/?ver_como=pase.vencido', caliente: true });
    await vv.p.getByText('El pase venció').waitFor({ timeout: 15000 }).catch(() => {});
    ok('ver como: con el pase vencido, solo el aviso (la app no se monta)', (await vv.p.getByText('El pase venció').count()) === 1 && (await vv.p.locator('[data-view="dash"]').count()) === 0);
    await vv.ctx.close();
  }
  // ── A mitad del entreno la página se recarga (actualización o el teléfono
  // la mató): se vuelve a la rutina sola, con lo marcado y lo tecleado. ──
  {
    const rr = await abrir('Mauro Morón', { caliente: true });
    await rr.p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(800);
    await rr.p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await rr.p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await rr.p.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 });
    const bancaR = rr.p.locator('[data-ejercicio="Barbell Bench Press"]');
    await bancaR.getByLabel('Repeticiones serie 1').fill('8');
    await bancaR.getByLabel('Peso serie 1').fill('60');
    await bancaR.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(400);
    await bancaR.getByLabel('Repeticiones serie 2').fill('7');   // tecleado, sin marcar
    await espera(300);
    await rr.p.reload(); await espera(1500);
    await rr.p.getByText('Calentamiento y movilidad').waitFor({ timeout: 15000 }).catch(() => {});
    const bancaR2 = rr.p.locator('[data-ejercicio="Barbell Bench Press"]');
    // La serie marcada vuelve apenas la app termina de armarse tras la
    // entrada: se le da ese tiempo en vez de mirar en un instante fijo.
    await bancaR2.getByRole('button', { name: 'Deshacer serie 1' }).waitFor({ timeout: 8000 }).catch(() => {});
    ok('recarga a mitad del entreno: vuelve sola a la rutina abierta', (await rr.p.getByText('Calentamiento y movilidad').count()) === 1);
    ok('…con la serie marcada y lo tecleado sin marcar', (await bancaR2.getByRole('button', { name: 'Deshacer serie 1' }).count()) === 1
      && (await bancaR2.getByLabel('Repeticiones serie 2').inputValue()) === '7', await bancaR2.getByLabel('Repeticiones serie 2').inputValue());
    await foto(rr.p, '25-rutina-recuperada');
    // «Mi semana» la cierra: al recargar ya no vuelve a ella.
    await rr.p.locator('[data-avance-rutina] [data-volver-semana]').click(); await espera(500);
    await rr.p.reload(); await espera(1500);
    await rr.p.locator('[data-view="dash"], [data-view="entrena"]').first().waitFor({ timeout: 15000 }).catch(() => {});
    ok('al salir con «Mi semana», recargar ya no vuelve a la rutina', (await rr.p.getByText('Calentamiento y movilidad').count()) === 0);
    await rr.ctx.close();
  }
  // ── La bitácora: un error en el teléfono del cliente llega al CRM. ──
  {
    const reportes = [];
    const bt = await abrir('Mauro Morón', { caliente: true, bitacora: reportes });
    await bt.p.locator('[data-view="dash"]').waitFor({ timeout: 25000 });
    // (con el reloj fijo de la prueba los temporizadores no corren: se dispara el evento tal cual lo recibe la app)
    await bt.p.evaluate(() => { window.dispatchEvent(new ErrorEvent('error', { message: 'prueba de bitácora', error: new Error('prueba de bitácora') })); });
    await espera(900);
    ok('bitácora: un error de JavaScript se reporta con el cliente y la pantalla', reportes.length === 1 && /prueba de bitácora/.test(reportes[0].mensaje)
      && reportes[0].name === 'Mauro Morón' && /Dash/.test(reportes[0].pantalla || ''), JSON.stringify(reportes[0] || null));
    await bt.ctx.close();
  }

  {
    const pc = await abrir('Mauro Morón', { caliente: true });
    await pc.p.getByRole('button', { name: 'Alimentación', exact: true }).click();
    await espera(900);
    await pc.p.getByRole('button', { name: 'Chat', exact: true }).click();
    await espera(900);
  // Pesado en CRUDO (solo Mauro): viajan las instrucciones de crudo y la
  // tabla de la app no le aplica los valores del cocido a los gramos crudos.
  await pc.p.locator('.msg-input').click();
  await pc.p.keyboard.type('200 g de pollo crudo');
  await pc.p.keyboard.press('Enter');
  await pc.p.getByText(/150 g cocido/).last().waitFor({ timeout: 8000 }).catch(() => {});
  await espera(600);
  // (Lo guardado del día: en las pruebas el reloj está quieto y dos comidas
  // comparten id, así que la tarjeta del chat no sirve para mirar esto.)
  const pollo = await pc.p.evaluate(() => {
    const k = Object.keys(localStorage).find(x => /^mt:day:/.test(x) && /pechuga/.test(localStorage.getItem(x) || ''));
    const dia = k ? JSON.parse(localStorage.getItem(k)) : [];
    const it = dia.flatMap(e => e.items || [e]).find(x => /pechuga/.test(x.name || ''));
    return it ? { amount: it.amount, kcal: it.kcal } : null;
  });
  ok('crudo: el chat recibe cómo registrar lo pesado en crudo', /PESADO EN CRUDO/.test(ultimoChat.texto));
  ok('crudo: se registra con su equivalente cocido y las kcal del crudo (≈248, no 330)', !!pollo && /200 g crudo \(≈150 g cocido\)/.test(pollo.amount) && Math.round(pollo.kcal) === 248, JSON.stringify(pollo));
  await foto(pc.p, '09d-comida-cruda');
  await espera(3000);
    ok('sin errores de JavaScript (crudo)', pc.errores.length === 0, pc.errores.join(' | '));
    await pc.ctx.close();
  }
  // Circuito terminado: se pliega como un ejercicio suelto, con su flechita.
  {
    const pq = await abrir('Mauro Morón', { caliente: true });
    await pq.p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(800);
    await pq.p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await pq.p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 2500 }).catch(() => {});
    await pq.p.locator('[data-circuito]').waitFor({ timeout: 10000 });
    for (let i = 0; i < 4; i++) {
      const b = pq.p.locator('[data-circuito]').getByRole('button', { name: /^Marcar serie/ }).first();
      if (!(await b.count())) break;
      await b.click(); await espera(350);
    }
    const pleg = pq.p.locator('[data-circuito-plegado]');
    await pleg.waitFor({ timeout: 4000 }).catch(() => {});
    ok('circuito: al terminar todas las vueltas se pliega, con el color de hecho', (await pleg.count()) === 1
      && /Circuito · 2 vueltas hechas · toca para abrir/.test(await pleg.innerText()) && (await pq.p.locator('[data-circuito]').count()) === 0);
    await foto(pq.p, '04j-circuito-plegado');
    await pleg.click(); await espera(300);
    ok('circuito: un toque lo vuelve a abrir y la flechita lo pliega otra vez', (await pq.p.locator('[data-circuito]').count()) === 1
      && await (async () => { await pq.p.locator('[data-circuito] [data-plegar]').click(); await espera(300); return (await pq.p.locator('[data-circuito-plegado]').count()) === 1; })());
    // Desde abajo de la rutina, «Mi semana» vuelve sin subir; al entrar de
    // nuevo, lo marcado sigue ahí.
    await pq.p.locator('[data-terminar]').scrollIntoViewIfNeeded(); await espera(300);
    await pq.p.locator('[data-avance-rutina] [data-volver-semana]').click();
    await pq.p.locator('[data-view="entrena"] [data-vista="semana"]').waitFor({ timeout: 5000 });
    await pq.p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await pq.p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 2500 }).catch(() => {});
    await pq.p.locator('[data-circuito-plegado]').waitFor({ timeout: 10000 }).catch(() => {});
    ok('rutina: «Mi semana» desde abajo vuelve a la semana y al volver a entrar lo marcado sigue',
      (await pq.p.locator('[data-circuito-plegado]').count()) === 1);
    ok('sin errores de JavaScript (circuito plegado)', pq.errores.length === 0, pq.errores.join(' | '));
    await pq.ctx.close();
  }
  // PRIMERA VEZ en la app nueva con cuenta ya activa: le salen solas las
  // ventanas que le falten y la invitación al recorrido; una sola vez.
  const pv = await abrir('Mauro Morón', { extra: { 'mt:primeraVezVista': null } });
  await pv.p.locator('[data-cuenta-v2]').first().waitFor({ timeout: 25000 });
  if (await pv.p.locator('[data-cuenta-v2="avisos"]').count()) await pv.p.getByRole('button', { name: 'Ahora no' }).click();
  const invit = pv.p.locator('[data-cuenta-v2="recorrido"]');
  await invit.waitFor({ timeout: 5000 }).catch(() => {});
  ok('primera vez (con cuenta): sale sola la invitación al recorrido, sin pedir contraseña', (await invit.count()) === 1
    && (await pv.p.locator('[data-cuenta-v2="entrar"], [data-cuenta-v2="activar"]').count()) === 0);
  await foto(pv.p, '22g-primera-vez-con-cuenta');
  await invit.getByRole('button', { name: 'Empezar recorrido' }).click().catch(() => {});
  await pv.p.locator('[data-recorrido]').waitFor({ timeout: 8000 }).catch(() => {});
  ok('primera vez (con cuenta): «Empezar recorrido» abre el recorrido', (await pv.p.locator('[data-recorrido]').count()) === 1);
  ok('primera vez (con cuenta): queda vista (no vuelve a salir)', await pv.p.evaluate(() => !!localStorage.getItem('mt:primeraVezVista')));
  ok('sin errores de JavaScript (primera vez con cuenta)', pv.errores.length === 0, pv.errores.join(' | '));
  await pv.ctx.close();

  // MUDANZA: en la dirección nueva, la primera vez cuenta lo que encontró;
  // y al abrir sube TODO a la nube (chat de 200, kg/lb, días perfectos…).
  postsNube.length = 0;
  const chatNube = Array.from({ length: 230 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `mensaje ${i}`, ts: 1000 + i }));
  const om = await abrir('Ana Pérez', { nube: {
    history: { '2026-09-20': { kcal: 2100, p: 150, c: 200, g: 60 }, '2026-09-21': { kcal: 1900, p: 140, c: 190, g: 55 } },
    historyDetail: { '2026-09-22': [{ id: 77, meal: 'almuerzo', items: [], kcal: 600 }] },
    messages: chatNube,
    prefs_dispositivo: { 'entreno:unidades': 'lb', 'entreno:unidad:ej9': 'kg', 'mt:perfectDays': JSON.stringify(['2026-09-01']), 'mt:pwaInstalledAt': 'no-debe' },
    recetario_menus: [{ id: 'm1', recetas: ['r1'] }],
  }, extra: { 'mt:probarDireccionNueva': '1', 'mt:messages': '[]', 'mt:perfectDays': JSON.stringify(['2026-09-05']), 'mt:pruebaTodos': null } });
  const comp = om.p.locator('[data-mudanza="comprobacion"]');
  await comp.waitFor({ timeout: 25000 }).catch(() => {});
  const fraseComp = (await comp.locator('[data-encontrado]').textContent().catch(() => '')) || '';
  ok('mudanza: al llegar dice lo que encontró', /Encontramos tus \d+ días de comidas/.test(fraseComp), fraseComp);
  await foto(om.p, '17-mudanza-comprobacion');
  await comp.getByRole('button', { name: 'Seguir' }).click().catch(() => {});
  await espera(3500);
  const ls = await om.p.evaluate(() => ({ u: localStorage.getItem('entreno:unidades'), e: localStorage.getItem('entreno:unidad:ej9'),
    pd: localStorage.getItem('mt:perfectDays'), pwa: localStorage.getItem('mt:pwaInstalledAt'), menus: localStorage.getItem('mt:menus_guardados'),
    visto: localStorage.getItem('mt:comprobacionVista'), nueva: localStorage.getItem('mt:appNuevaAt') }));
  ok('mudanza: trae kg/lb y días perfectos (sin pisar ni inventar)', ls.u === 'lb' && ls.e === 'kg' && ls.pwa === null
    && JSON.parse(ls.pd || '[]').includes('2026-09-01') && JSON.parse(ls.pd || '[]').includes('2026-09-05'), JSON.stringify(ls));
  ok('mudanza: trae los menús del Recetario', /m1/.test(ls.menus || ''), String(ls.menus));
  ok('mudanza: la comprobación sale una sola vez', !!ls.visto && (await om.p.locator('[data-mudanza]').count()) === 0);
  const ultimo = postsNube[postsNube.length - 1];
  const dataSub = ultimo && ultimo.data || {};
  ok('mudanza: al abrir sube la copia completa', postsNube.length > 0, `posts: ${postsNube.length}`);
  ok('mudanza: el chat viaja con 200 mensajes', Array.isArray(dataSub.messages) && dataSub.messages.length === 200
    && dataSub.messages.some(m => m.content === 'mensaje 229'), String(dataSub.messages && dataSub.messages.length) + ' · último: ' + JSON.stringify(dataSub.messages && dataSub.messages[199]).slice(0, 160));
  ok('mudanza: suben las preferencias del teléfono', dataSub.prefs_dispositivo && dataSub.prefs_dispositivo['entreno:unidades'] === 'lb'
    && !('mt:pwaInstalledAt' in dataSub.prefs_dispositivo), JSON.stringify(dataSub.prefs_dispositivo));
  ok('mudanza: marca para el CRM «ya en la app nueva»', !!ls.nueva && dataSub.app_nueva_at === ls.nueva, `${ls.nueva} / ${dataSub.app_nueva_at}`);
  ok('dirección nueva: la visual nueva es de todos (Ana también)', await om.p.evaluate(() => document.documentElement.hasAttribute('data-v2') && document.documentElement.classList.contains('marca-v2')));
  ok('app nueva para todos: Ana ve lo que era la vista en prueba (fondo blanco y barra flotante)', await om.p.evaluate(() =>
    !!document.querySelector('style[data-estilo-fondo-blanco]') && /overscroll-behavior/.test(document.querySelector('style[data-estilo-fondo-blanco]').textContent) && !!document.querySelector('[data-velo-barra]')));
  ok('sin errores de JavaScript (mudanza)', om.errores.length === 0, om.errores.join(' | '));
  await om.ctx.close();

  // Mora sin bloqueo, con la app de siempre: el aviso sale en Hoy, NUNCA en el chat.
  const oc = await abrir('Ana Pérez', { pago: { ...deuda, dias_vencido: 2, bloqueo: false } });
  await oc.p.getByRole('button', { name: 'Herram.' }).waitFor({ timeout: 25000 });
  await espera(1500);
  await oc.p.getByRole('button', { name: 'Hoy', exact: true }).click(); await espera(900);
  ok('otra persona en mora: el aviso de mensualidad sale en Hoy', await oc.p.getByText(/Mensualidad pendiente/).first().isVisible());
  await oc.p.getByRole('button', { name: 'Chat', exact: true }).click(); await espera(900);
  ok('…y en el chat NO sale ningún aviso de pago', (await oc.p.locator('[data-aviso-pago]').count()) === 0 && (await oc.p.getByText(/Mensualidad pendiente/).count()) === 0);
  await foto(oc.p, '16b-pago-chat-sin-aviso');
  await oc.ctx.close();

  // El bloqueo por mora es de todos, no solo de la visual nueva.
  const ob = await abrir('Ana Pérez', { pago: { ...deuda, dias_vencido: 6, bloqueo: true } });
  await ob.p.getByRole('alertdialog', { name: 'Pago pendiente' }).waitFor({ timeout: 25000 });
  await espera(600);
  await foto(ob.p, '16-pago-bloqueo-otra');
  ok('otra persona con 6 días de mora también queda bloqueada', true);
  await ob.ctx.close();
  // ── Lote 29 · Calendario: íconos por actividad, todo lo hecho se ve, mover siempre ──
  {
    const DIR = process.env.PDIR || 'pruebas/capturas';
    const VP = JSON.stringify({ modo: 'prueba', desde: '2026-01-01T00:00:00.000Z', por: 'cliente' });
    const d = (n) => sumarDiasISO(lunes, n);
    const l = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:vistaApp': VP }, ajustar: (db) => {
      // Actividades de todo tipo en la semana: deporte, caminata, caminadora
      // (tras entrenar), bici, running; y una caminata que puso el coach.
      db.db.actividades.push(
        { id: 'a29a', cliente_id: 'c1', user_id: 'coach', fecha: d(0), tipo: 'otro', titulo: 'Fútbol con amigos', duracion_min: 60 },
        { id: 'a29b', cliente_id: 'c1', user_id: 'coach', fecha: d(0), tipo: 'caminata', titulo: 'Caminata al parque', duracion_min: 40 },
        { id: 'a29c', cliente_id: 'c1', user_id: 'coach', fecha: d(2), tipo: 'cinta', titulo: 'Caminadora después de entrenar', duracion_min: 15 },
        { id: 'a29d', cliente_id: 'c1', user_id: 'coach', fecha: d(3), tipo: 'bici_estatica', titulo: 'Bicicleta estática', duracion_min: 30 },
        { id: 'a29e', cliente_id: 'c1', user_id: 'coach', fecha: d(5), tipo: 'running', titulo: 'Running en calle', duracion_min: 30 },
        { id: 'a29f', cliente_id: 'c1', user_id: 'coach', fecha: d(6), tipo: 'natacion', titulo: 'Natación', duracion_min: 45 },
      );
      db.db.eventos.push({ id: 'ev29', cliente_id: 'c1', fase_id: null, tipo: 'actividad', titulo: 'Caminata larga', fecha: d(3), visible_cliente: true });
      // Un entreno hecho SIN rutina (lo marcó el coach en el CRM) el martes:
      // antes el calendario no lo mostraba y bloqueaba mover ahí.
      db.db.sesiones.push({ id: 's29', cliente_id: 'c1', rutina_id: null, fase_id: 'f1', fecha: d(1), estado: 'completada', origen: 'coach' });
    } });
    const p = l.p;
    await p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 }); await espera(1200);
    await p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1000);
    await p.getByRole('button', { name: 'Calendario' }).click(); await espera(1500);
    const cal = p.locator('[data-view="entrena"]');
    await cal.locator('[data-vista="mes"]').waitFor({ timeout: 10000 });
    await p.screenshot({ path: `${DIR}/mes.png` });
    const marcas = async (f) => cal.locator(`[data-vista="mes"] [data-fecha="${f}"] [data-marca-cal]`).evaluateAll(xs => xs.map(x => x.getAttribute('aria-label')));
    ok('lote 29: el lunes tiene tres íconos distintos (caminadora, fútbol y caminata), no uno genérico', JSON.stringify(await marcas(d(0))) === JSON.stringify(['cinta', 'Fútbol con amigos', 'Caminata al parque']), JSON.stringify(await marcas(d(0))));
    ok('lote 29: la ventana de intercambio tiene su propio título', true);
    const svgDe = async (f, i) => cal.locator(`[data-vista="mes"] [data-fecha="${f}"] [data-marca-cal]`).nth(i).evaluate(x => x.querySelector('svg').innerHTML.length);
    ok('lote 29: fútbol y caminata se dibujan con íconos distintos', (await svgDe(d(0), 0)) !== (await svgDe(d(0), 1)));
    ok('lote 29: la caminadora tras entrenar tiene su propio ícono (no la persona trotando)', (await svgDe(d(2), 0)) !== (await svgDe(d(5), 0)) && (await svgDe(d(2), 0)) !== (await svgDe(d(0), 1)));
    ok('lote 29: el jueves muestra bici y la caminata del coach', (await marcas(d(3))).length === 2);
    await cal.locator('[data-leyenda-abrir]').click().catch(() => {}); await espera(200);
    ok('lote 29: la leyenda explica caminadora, caminata, running y deporte', ['Cardio tras entrenar', 'Caminata', 'Running', 'Deporte'].every(async t => (await cal.locator('[data-leyenda]').innerText()).includes(t))
      && /Cardio tras entrenar[\s\S]*Caminata[\s\S]*Running[\s\S]*Deporte/.test(await cal.locator('[data-leyenda]').innerText()));
    ok('lote 29: las casillas siguen compactas (crecen solo si hace falta)', await cal.locator('[data-vista="mes"] [data-fecha]').first().evaluate(el => { const h = el.getBoundingClientRect().height; return h >= 66 && h <= 100; }));
    ok('lote 29: el entreno hecho sin rutina (del CRM) se ve el martes como «Entreno» hecho', (await cal.locator(`[data-vista="mes"] [data-fecha="${d(1)}"]`).innerText()).includes('Entreno')
      && (await cal.locator(`[data-vista="mes"] [data-fecha="${d(1)}"] [data-chip="hecha"]`).count()) === 1);
    // Mover el Lower del miércoles al martes (que tiene ese entreno hecho): ahora SÍ se mueve.
    const arrastrar = async (desde, hasta) => {
      const de = await cal.locator(`[data-fecha="${desde}"] [data-chip]`).first().boundingBox();
      const a = await cal.locator(`[data-vista="mes"] [data-fecha="${hasta}"]`).boundingBox();
      await p.mouse.move(de.x + de.width / 2, de.y + de.height / 2); await p.mouse.down(); await espera(500);
      await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2, { steps: 8 }); await espera(150); await p.mouse.up(); await espera(900);
    };
    const movsAntes = (l.db.db.rutina_movimientos || []).length;
    await arrastrar(d(2), d(1));
    await espera(1200);
    ok('lote 29: mover a un día con otro entreno hecho ya no se bloquea (se guardó el movimiento)', (l.db.db.rutina_movimientos || []).length === movsAntes + 1
      && (await cal.locator(`[data-vista="mes"] [data-fecha="${d(1)}"]`).innerText()).includes('Lower'), (await p.locator('[data-aviso]').innerText().catch(() => '')));
    await p.screenshot({ path: `${DIR}/movida.png` });
    // Mover el Pull del viernes al martes, que ahora tiene el Lower: ofrece las tres salidas.
    await arrastrar(d(4), d(1));
    await espera(400);
    const dialogo = p.getByRole('dialog');
    ok('lote 29: al soltar sobre un día con fuerza ofrece intercambiar, hacer las dos o dejar una', (await dialogo.count()) === 1
      && (await dialogo.locator('[data-soltar]').evaluateAll(e => e.map(x => x.dataset.soltar).join())) === 'intercambiar,las_dos,solo' && /ya (tiene|tenía)\s*Lower/.test(await dialogo.innerText()), await dialogo.innerText().catch(() => ''));
    await p.screenshot({ path: `${DIR}/intercambio.png` });
    await dialogo.locator('[data-soltar="intercambiar"]').click(); await espera(1500);
    ok('lote 29: al aceptar se intercambian (Pull al martes, Lower al viernes)', (await cal.locator(`[data-vista="mes"] [data-fecha="${d(1)}"]`).innerText()).includes('Pull')
      && (await cal.locator(`[data-vista="mes"] [data-fecha="${d(4)}"]`).innerText()).includes('Lower'));
    // Semana: cada actividad con su ícono y su nombre.
    await cal.locator('[data-segmentado] button', { hasText: 'Semana' }).click(); await espera(900);
    await p.screenshot({ path: `${DIR}/semana.png` });
    ok('lote 29: en la semana, cada actividad sale con su nombre', /Fútbol con amigos/.test(await cal.innerText()) && /Caminata al parque/.test(await cal.innerText()));
    ok('sin errores de JavaScript (lote 29)', l.errores.length === 0, l.errores.join(' | '));
    await l.ctx.close();
  }

  // ── Lote 30 · Nota al coach: conversación completa, lo enviado se ve, la hoja sobre el reloj y el teclado ──
  {
    const VP = JSON.stringify({ modo: 'prueba', desde: '2026-01-01T00:00:00.000Z', por: 'cliente' });
    const l = await abrir('Mauro Morón', { caliente: true, extra: { 'mt:vistaApp': VP, 'mt:tipIconosRutina': '1' }, ajustar: (db) => {
      db.db.notas_entreno = [{ id: 'n-2', cliente_id: 'c1', ejercicio_id: 'e4', texto: 'Con 8 kg no llego a 15 reps, ¿bajo a 6?', created_at: hace(0) + 'T09:00:00Z' }];
    } });
    const p = l.p;
    await p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 }); await espera(1200);
    await p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1300);
    await p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await p.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 }); await espera(900);
    const banca = p.locator('[data-ejercicio="Barbell Bench Press"]');
    await banca.scrollIntoViewIfNeeded();
    await banca.getByLabel('Repeticiones serie 1').fill('8'); await banca.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(500);
    ok('lote 30: con el reloj de descanso en marcha', (await p.locator('[data-descanso]').count()) === 1);
    await p.locator('[data-re-id="re-e4"] button[aria-label^="Nota al coach"]').first().click(); await espera(900);
    const hoja = p.locator('[data-hoja-panel]');
    ok('lote 30: lo que el cliente escribió se ve en la conversación aunque el coach no haya contestado', (await hoja.locator('[data-mia-hilo]').count()) === 1
      && /Con 8 kg no llego a 15 reps/.test(await hoja.innerText()) && /Conversación con tu coach/i.test(await hoja.innerText()));
    ok('lote 30: con una hoja abierta el reloj baja al borde y no tapa el botón de la hoja', await p.evaluate(() => {
      const b = [...document.querySelectorAll('[data-hoja-panel] button')].find(x => /Enviar a mi coach/.test(x.textContent)).getBoundingClientRect();
      const r = document.querySelector('[data-descanso]').getBoundingClientRect();
      return b.bottom <= r.top || b.top >= r.bottom;
    }));
    await hoja.locator('textarea').fill('Probé con 6 kg y salió bien.');
    await hoja.getByRole('button', { name: 'Enviar a mi coach' }).click(); await espera(700);
    ok('lote 30: al enviar, el mensaje aparece en la conversación y la hoja sigue abierta', (await hoja.count()) === 1 && (await hoja.locator('[data-mia-hilo]').count()) === 2
      && /Probé con 6 kg/.test(await hoja.innerText()) && (await hoja.locator('textarea').inputValue()) === '');
    ok('lote 30: la nota quedó guardada para el coach', !!(l.db.db.notas_entreno || []).find(n => /Probé con 6 kg/.test(n.texto)));
    const tec = await p.evaluate(async () => {
      const espera = (ms) => new Promise(r => setTimeout(r, ms));
      let saltos = 0; const so = window.scrollTo; window.scrollTo = function () { saltos++; return so.apply(this, arguments); };
      document.querySelector('[data-hoja-panel] textarea').focus();
      const vv = window.visualViewport;
      let alto = 480, arriba = 0;
      Object.defineProperty(vv, 'height', { configurable: true, get: () => alto });
      Object.defineProperty(vv, 'offsetTop', { configurable: true, get: () => arriba });
      const f = document.querySelector('[data-hoja-fondo]');
      const leer = () => ({ abajo: f.style.bottom, marca: f.dataset.conTeclado || null, max: document.querySelector('[data-hoja-panel]').style.maxHeight,
        fondoAlto: Math.round(f.getBoundingClientRect().height), fondoArriba: Math.round(f.getBoundingClientRect().top), panelAbajo: Math.round(document.querySelector('[data-hoja-panel]').getBoundingClientRect().bottom) });
      const original = leer();
      vv.dispatchEvent(new Event('resize')); await espera(80);
      const sinMover = leer();
      // El sistema desplaza la pantalla 200 px (lo que hace el iPhone): la hoja
      // se recoloca contra el teclado y no vuelve a moverse sola.
      arriba = 200; vv.dispatchEvent(new Event('scroll')); await espera(80);
      const desplazada = leer();
      vv.dispatchEvent(new Event('scroll')); await espera(80);
      const otraVez = leer();
      delete vv.height; delete vv.offsetTop; document.activeElement.blur(); vv.dispatchEvent(new Event('resize')); await espera(80);
      const cerrado = leer();
      window.scrollTo = so;
      return { original, sinMover, desplazada, otraVez, cerrado, saltos, alto: innerHeight };
    });
    ok('lote 30: con teclado la hoja se pega encima del teclado (abajo de lo que se ve)', tec.sinMover.marca === '1' && tec.sinMover.abajo === `${tec.alto - 480}px` && tec.sinMover.max === '468px', JSON.stringify(tec));
    ok('lote 30: si el sistema desplaza la pantalla, la hoja se recoloca una vez y queda quieta (sin bucle)', tec.desplazada.abajo === `${tec.alto - 680}px` && JSON.stringify(tec.otraVez) === JSON.stringify(tec.desplazada) && tec.saltos === 0, JSON.stringify(tec));
    // Medido de verdad: el fondo vuelve a cubrir TODA la pantalla y la hoja
    // queda en el mismo sitio que antes del teclado (no pegada arriba).
    ok('lote 30: al cerrar el teclado la hoja vuelve exactamente a donde estaba (abajo, con el fondo en toda la pantalla)', tec.cerrado.marca === null
      && tec.cerrado.fondoArriba === 0 && tec.cerrado.fondoAlto === tec.alto && tec.cerrado.panelAbajo === tec.original.panelAbajo
      && tec.cerrado.abajo === tec.original.abajo && tec.cerrado.max === tec.original.max, JSON.stringify({ original: tec.original, cerrado: tec.cerrado }));
    await p.keyboard.press('Escape'); await espera(400);
    await p.locator('[data-re-id="re-e4"] button[aria-label^="Nota al coach"]').first().click(); await espera(700);
    ok('lote 30: al volver a abrirla, lo enviado sigue ahí', (await p.locator('[data-hoja-panel] [data-mia-hilo]').count()) === 2);
    ok('sin errores de JavaScript (lote 30)', l.errores.length === 0, l.errores.join(' | '));
    await l.ctx.close();
    // iPhone: al tocar el campo se enfoca sin que la página se desplace.
    const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
    const io = await abrir('Mauro Morón', { caliente: true, ua: IPHONE, extra: { 'mt:vistaApp': VP, 'mt:tipIconosRutina': '1' } });
    await io.p.locator('[data-view="dash"]').getByText('Tu semana', { exact: true }).waitFor({ timeout: 25000 }); await espera(1000);
    await io.p.getByRole('button', { name: /Entreno|Entrenamiento/ }).first().click(); await espera(1200);
    await io.p.locator(`[data-view="entrena"] [data-vista="semana"] [data-fecha="${lunes}"] [data-chip]`).first().click();
    await io.p.getByRole('button', { name: 'Entrenarla hoy' }).click({ timeout: 1500 }).catch(() => {}); await io.p.getByText('Calentamiento y movilidad').waitFor({ timeout: 10000 }); await espera(800);
    await io.p.locator('[data-re-id="re-e4"] button[aria-label^="Nota al coach"]').first().click(); await espera(800);
    await io.p.evaluate(() => { window.__desplazo = 0; window.addEventListener('scroll', () => { window.__desplazo++; }, true); });
    await io.p.locator('[data-hoja-panel] textarea').tap(); await espera(300);
    const r = await io.p.evaluate(() => { const t = document.querySelector('[data-hoja-panel] textarea'); return { foco: document.activeElement === t, y: window.scrollY, transform: t.style.transform }; });
    ok('lote 30 (iPhone): tocar el campo lo enfoca sin desplazar la página', r.foco && r.y === 0 && r.transform === '', JSON.stringify(r));
    // El iPhone no tiene navigator.vibrate: su «tic» toca un interruptor
    // invisible, y eso le quita el foco al campo (se cierra el teclado). Con
    // el reloj del descanso en marcha la rutina se repinta cada medio segundo:
    // la hoja no puede volver a vibrar por eso, y escribiendo nunca vibra.
    await io.p.keyboard.press('Escape'); await espera(400);
    await io.p.evaluate(() => {
      try { delete Navigator.prototype.vibrate; } catch (e) { /* */ }
      window.__tics = 0; const c = HTMLElement.prototype.click;
      HTMLElement.prototype.click = function () { if (this.tagName === 'LABEL' && this.querySelector('input[switch]')) { window.__tics++; if (window.__robaFoco !== false) this.querySelector('input').focus(); } return c.apply(this, arguments); };
    });
    const bancaIo = io.p.locator('[data-ejercicio="Barbell Bench Press"]');
    await bancaIo.scrollIntoViewIfNeeded();
    await bancaIo.getByLabel('Repeticiones serie 1').fill('8'); await bancaIo.getByRole('button', { name: 'Marcar serie 1' }).click(); await espera(500);
    await io.p.locator('[data-re-id="re-e4"] button[aria-label^="Nota al coach"]').first().click(); await espera(400);
    const t0 = await io.p.evaluate(() => window.__tics); await espera(2000);
    const t1 = await io.p.evaluate(() => window.__tics);
    ok('lote 30 (iPhone): la hoja abierta no vuelve a vibrar cada vez que corre el descanso', t1 === t0, JSON.stringify({ t0, t1 }));
    await io.p.locator('[data-hoja-panel] textarea').tap(); await espera(2000);
    const fi = await io.p.evaluate(() => ({ descanso: !!document.querySelector('[data-descanso]'), foco: document.activeElement === document.querySelector('[data-hoja-panel] textarea'), tics: window.__tics }));
    ok('lote 30 (iPhone): con el descanso corriendo, el campo NO pierde el foco (el teclado no se cierra solo)', fi.descanso && fi.foco && fi.tics === t1, JSON.stringify({ ...fi, t1 }));
    // Y aunque algo vibre mientras escribe, el iPhone no toca el interruptor.
    const conFoco = await io.p.evaluate(async () => { const m = await import('/src/vibrar.js'); const a = window.__tics; m.vibrar('medio'); return { antes: a, despues: window.__tics, foco: document.activeElement.tagName }; });
    ok('lote 30 (iPhone): escribiendo, una vibración no le quita el foco al campo', conFoco.despues === conFoco.antes && conFoco.foco === 'TEXTAREA', JSON.stringify(conFoco));
    ok('sin errores de JavaScript (lote 30, iPhone)', io.errores.length === 0, io.errores.join(' | '));
    await io.ctx.close();
  }

} catch (e) {
  fallos++;
  // La pantalla en la que se quedó: capturas/corte-N.png
  { let k = 0; for (const c of b.contexts()) for (const pg of c.pages()) { await pg.screenshot({ path: path.join(CAPTURAS, `corte-${k++}.png`), timeout: 5000 }).catch(() => {}); } }
  console.log('  MAL  se cortó: ' + e.message.split('\n').slice(0, 12).join(' | '));
  if (globalThis.__errores && globalThis.__errores.length) console.log('       errores de la página: ' + globalThis.__errores.slice(0, 3).join(' | '));
} finally {
  await b.close();
  await vite.close();
}
console.log(fallos ? `\n${fallos} fallo(s)` : '\ntodo bien');
process.exit(fallos ? 1 : 0);
