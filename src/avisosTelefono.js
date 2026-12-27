// ─────────────────────────────────────────────────────────────────────────
// LOS AVISOS DEL TELÉFONO, SIN ESPERAS INFINITAS
//
// El servicio de avisos (/sw.js) se registraba solo cuando la página terminaba
// de cargar del todo, y si eso fallaba nadie lo volvía a intentar: todo lo que
// esperaba `serviceWorker.ready` se quedaba esperando para siempre
// («Verificando…», «Activando…»). Aquí se arranca, se espera con tope y, si no
// arranca, se registra de nuevo una vez.
// ─────────────────────────────────────────────────────────────────────────
const espera = (ms) => new Promise(r => setTimeout(r, ms));
export const conTope = (p, ms, codigo) => Promise.race([Promise.resolve(p), espera(ms).then(() => { throw new Error(codigo); })]);

export const permisoDado = () => { try { return Notification.permission === 'granted'; } catch (e) { return false; } };
const registrar = () => navigator.serviceWorker.register('/sw.js');

// Al abrir la app: cuando termina de cargar o a los 3 segundos, lo primero que
// pase (una foto o el Centro que no cargan ya no lo frenan).
export function arrancarAvisos() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  let ya = false;
  const ir = () => { if (ya) return; ya = true; try { registrar().catch(() => {}); } catch (e) { /* sin avisos */ } };
  if (document.readyState === 'complete') return ir();
  window.addEventListener('load', ir);
  setTimeout(ir, 3000);
}

async function hastaActivo(reg, ms) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (reg && reg.active) return reg;
    await espera(150);
    reg = (await conTope(navigator.serviceWorker.getRegistration(), 2000, 'consulta').catch(() => null)) || reg;
  }
  return reg && reg.active ? reg : null;
}

// El servicio, activo. Uno a la vez: el que llega mientras tanto espera el mismo.
let enCurso = null;
export function servicioListo() {
  if (!enCurso) enCurso = preparar().finally(() => { enCurso = null; });
  return enCurso;
}
async function preparar() {
  let reg = await conTope(navigator.serviceWorker.getRegistration(), 3000, 'consulta').catch(() => null);
  if (reg && reg.active) return reg;
  let motivo = 'A1';                                   // no terminó de arrancar
  for (let i = 0; i < 2; i++) {
    try {
      if (i && reg) await conTope(reg.unregister(), 2000, 'quitar').catch(() => {});
      reg = await conTope(registrar(), 5000, 'registro');
      const lista = await hastaActivo(reg, 4000);
      if (lista) return lista;
    } catch (e) { motivo = 'A2'; }                      // no se dejó registrar
  }
  throw new Error(motivo);
}

// ¿Ya está suscrito este teléfono? Contesta en pocos segundos, siempre.
export async function suscrito() {
  try {
    const reg = await conTope(navigator.serviceWorker.getRegistration(), 2500, 'consulta');
    if (!reg || !reg.active) return false;
    return !!(await conTope(reg.pushManager.getSubscription(), 2500, 'consulta'));
  } catch (e) { return false; }
}

// Por qué no quedó la última vez (un código corto que el cliente puede mandar
// en una captura): A1/A2 el servicio, A3 la suscripción, A4 la red.
let fallo = '';
export const ultimoFallo = () => fallo;

// La suscripción de este teléfono (la que tenía o una nueva).
export async function suscribir(pedirClave) {
  fallo = '';
  try {
    const reg = await servicioListo();
    let sub = await conTope(reg.pushManager.getSubscription(), 4000, 'A3').catch(() => null);
    if (sub) return sub;
    const clave = await conTope(pedirClave(), 8000, 'A4').catch(() => { throw new Error('A4'); });
    if (!clave) throw new Error('A4');
    sub = await conTope(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave }), 12000, 'A3').catch(() => { throw new Error('A3'); });
    return sub;
  } catch (e) { fallo = /^A\d$/.test(e && e.message) ? e.message : 'A1'; return null; }
}
