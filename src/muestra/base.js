// Un PostgREST de mentira, en memoria del teléfono: lo justo que usa
// api/training.js. Es lo que hace que en la muestra se puedan marcar series,
// mover rutinas o registrar el peso sin que nada llegue al servidor.
const valor = (v) => (v === 'null' ? null : v === 'true' ? true : v === 'false' ? false : v);
let n = 0;
const nuevoId = () => `mu-${Date.now().toString(36)}-${(n++).toString(36)}`;

function cumple(fila, col, expr) {
  const [op, ...resto] = expr.split('.');
  const arg = resto.join('.');
  const v = fila[col], s = v == null ? v : String(v);
  switch (op) {
    case 'eq': return s === arg;
    case 'neq': return s !== arg;
    case 'is': return v === valor(arg) || (arg === 'null' && v === undefined) || (arg === 'false' && v == null);
    case 'in': return arg.replace(/^\(|\)$/g, '').split(',').map(x => x.replace(/^"|"$/g, '')).includes(s);
    case 'gte': return s != null && s >= arg;
    case 'lte': return s != null && s <= arg;
    case 'gt': return s != null && s > arg;
    case 'lt': return s != null && s < arg;
    case 'ilike': case 'like': return s != null && s.toLowerCase() === arg.replace(/[*%]/g, '').toLowerCase();
    case 'not': return !cumple(fila, col, arg);
    default: return true;
  }
}

const respuesta = (status, cuerpo) => new Response(cuerpo == null ? null : JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json' } });

export function crearBase(tablas, porDefecto = {}) {
  const db = tablas;
  return async function pedir(url, opts = {}) {
    const u = new URL(url);
    const m = u.pathname.match(/\/rest\/v1\/([a-z_]+)/);
    if (!m) return respuesta(404, {});
    const tabla = m[1];
    const filas = db[tabla] || (db[tabla] = []);
    const metodo = (opts.method || 'GET').toUpperCase();
    const filtros = [...u.searchParams.entries()].filter(([k]) => !['select', 'order', 'limit', 'offset', 'on_conflict', 'or'].includes(k));
    const pasa = (f) => filtros.every(([k, v]) => cumple(f, k, v));
    if (metodo === 'GET') {
      let out = filas.filter(pasa);
      const orden = u.searchParams.get('order');
      if (orden) {
        const claves = orden.split(',').map(x => x.split('.'));
        out = out.slice().sort((a, b) => {
          for (const [c, dir] of claves) {
            const x = a[c], y = b[c];
            if (x === y) continue;
            const r = typeof x === 'number' && typeof y === 'number' ? x - y : (String(x ?? '') < String(y ?? '') ? -1 : 1);
            if (r) return dir === 'desc' ? -r : r;
          }
          return 0;
        });
      }
      const off = Number(u.searchParams.get('offset')) || 0, lim = Number(u.searchParams.get('limit'));
      if (off) out = out.slice(off);
      if (lim) out = out.slice(0, lim);
      return respuesta(200, out.map(f => ({ ...f })));
    }
    if (metodo === 'POST') {
      const c = JSON.parse(opts.body || '{}');
      const nuevas = (Array.isArray(c) ? c : [c]).map(f => ({ id: nuevoId(), created_at: new Date().toISOString(), ...(porDefecto[tabla] || {}), ...f }));
      const claves = (u.searchParams.get('on_conflict') || '').split(',').filter(Boolean);
      const quedan = nuevas.map(f => {
        const ya = claves.length ? filas.find(x => claves.every(k => String(x[k] ?? '') === String(f[k] ?? ''))) : null;
        if (ya) { Object.assign(ya, f, { id: ya.id }); return ya; }
        filas.push(f); return f;
      });
      return respuesta(201, quedan);
    }
    if (metodo === 'PATCH') {
      const cambios = JSON.parse(opts.body || '{}');
      const t = filas.filter(pasa);
      t.forEach(f => Object.assign(f, cambios));
      return respuesta(200, t);
    }
    if (metodo === 'DELETE') {
      const borradas = filas.filter(pasa);
      db[tabla] = filas.filter(f => !pasa(f));
      return respuesta(200, borradas);
    }
    return respuesta(405, {});
  };
}
