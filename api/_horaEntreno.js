// /api/_horaEntreno.js
// A qué hora suele entrenar cada cliente, según lo que ha marcado, para
// recordarle su rutina a SU hora (push-cron, turno «e»).
//
// Cuenta la primera serie de cada entreno de las últimas 6 semanas: la hora en
// que la marcó en el teléfono. Si anotó la rutina otro día, no dice a qué hora
// entrena y no cuenta. Quien a veces va en la mañana y a veces en la noche se
// queda con el horario que más repite, no con un promedio a mitad de camino.

export const HORA_NUEVOS = 16;       // sin entrenos suficientes: 4 p. m.
const MINIMO = 3;                    // entrenos para decir «esta es su hora»
const CERCA = 1.5;                   // horas: lo que cuenta como «el mismo horario»
const DIAS = 42;

const partes = (ms, tz) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return { fecha: `${p.year}-${p.month}-${p.day}`, h: Number(p.hour) + Number(p.minute) / 60 };
};

// marcas: [{ t: ms de la primera serie, fecha: la del entreno }]. Devuelve la
// hora en punto (0–23) o null si todavía no se sabe.
export function horaDeSiempre(marcas, tz = 'America/Bogota') {
  const hs = (marcas || []).map(m => ({ ...partes(m.t, tz), del: m.fecha })).filter(x => x.fecha === x.del).map(x => x.h);
  if (hs.length < MINIMO) return null;
  let grupo = [];
  for (const c of hs) { const g = hs.filter(h => Math.abs(h - c) <= CERCA); if (g.length > grupo.length) grupo = g; }
  if (grupo.length < 2) return null;
  grupo.sort((a, b) => a - b);
  const m = grupo.length >> 1, media = grupo.length % 2 ? grupo[m] : (grupo[m - 1] + grupo[m]) / 2;
  return Math.floor(media);
}

// cliente_id → marcas, para los que hoy tienen rutina pendiente.
export async function marcasDeEntreno(sb, ids, hoy) {
  const out = new Map(), lista = [...new Set((ids || []).filter(Boolean))];
  const desde = new Date(Date.parse(`${hoy}T12:00:00Z`) - DIAS * 864e5).toISOString().slice(0, 10);
  for (let i = 0; i < lista.length; i += 6) {
    const tanda = lista.slice(i, i + 6);
    try {
      const ses = (await sb(`sesiones?select=id,cliente_id,fecha&cliente_id=in.(${tanda.join(',')})&fecha=gte.${desde}&fecha=lt.${hoy}&estado=eq.completada`)) || [];
      if (!ses.length) continue;
      const q = (campos) => sb(`series_log?select=${campos}&sesion_id=in.(${ses.map(s => s.id).join(',')})&serie_num=eq.1&completada=is.true&limit=1000`);
      // Sin la columna marcada_en todavía: la hora en que llegó.
      const filas = (await q('sesion_id,marcada_en,created_at').catch(() => q('sesion_id,created_at'))) || [];
      const primera = new Map();
      filas.forEach(x => { const t = Date.parse(x.marcada_en || x.created_at); if (Number.isFinite(t) && !(primera.get(x.sesion_id) <= t)) primera.set(x.sesion_id, t); });
      ses.forEach(s => { if (primera.has(s.id)) out.set(s.cliente_id, [...(out.get(s.cliente_id) || []), { t: primera.get(s.id), fecha: s.fecha }]); });
    } catch (e) { /* esa tanda queda sin hora: se le recuerda a las 4 */ }
  }
  return out;
}
