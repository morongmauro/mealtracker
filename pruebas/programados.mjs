// Mensajes programados (api/_programados.js): salen a su hora, una sola vez, a
// quien toca; el aviso al teléfono va en el cron y respeta horas y ajustes.
//   node pruebas/programados.mjs
import { crearSupabaseFalso } from './_supabase-falso.mjs';
import { entregar, avisar } from '../api/_programados.js';
let mal = 0; const ok = (n, c, x = '') => { if (!c) mal++; console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + JSON.stringify(x)}`); };
const H = 3600000, T = Date.parse('2027-01-01T13:00:00Z'), iso = (n) => new Date(n).toISOString();
const armar = (filas) => {
  const f = crearSupabaseFalso({ tablas: {
    clientes: [['a', 'Ana Pérez', 'activo'], ['b', 'Beto Ruiz', 'activo'], ['p', 'Pía Gil', 'pausa']].map(([id, nombre, estado]) => ({ id, nombre, estado, user_id: 'coach' })).concat({ id: 'x', nombre: 'De otro', estado: 'activo', user_id: 'otro' }),
    respuestas_coach: [], comunidad_posts: [], comunidad_vistas: [], comunidad_borradores: [{ id: 'bor', user_id: 'coach', texto: 't' }],
    mensajes_programados: filas.map((x, i) => ({ id: 'm' + i, user_id: 'coach', entregado_en: null, avisado_en: null, cancelado_en: null, resultado: null, avisados: null, ...x })) } });
  const sb = async (p, o = {}) => { const r = await f.fetch('https://crm.test/rest/v1/' + p, o); if (!r.ok) throw new Error('crm ' + r.status); const t = await r.text(); return t ? JSON.parse(t) : null; };
  return { ...f, sb };
};
const para = (...l) => l.map(([cliente_id, nombre]) => ({ cliente_id, nombre, texto: `Hola ${nombre}, ¡feliz año!` }));
const inicio = (en, extra = {}) => ({ tipo: 'inicio', sale_en: iso(en), contenido: { clave: 'todos:1', todos: true, para: para(['a', 'Ana Pérez'], ['b', 'Beto Ruiz'], ['p', 'Pía Gil'], ['x', 'De otro']), ...extra } });
const subs = [{ name: 'Ana Perez', user_id: 'ua', h: 8 }, { name: 'Beto Ruiz', user_id: 'ub', h: 8 }, { name: 'crm:coach', user_id: 'c', h: 8 }];
const normal = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const cron = (B, ss = subs, ahora = T, no = []) => { const env = []; return avisar(B.sb, { subs: ss, normal, permite: s => !no.includes(s.user_id), horaDe: s => s.h, enviar: async (s, x) => { env.push([s.user_id, x.title, x.body]); return true; }, ahora }).then(() => env); };

let B = armar([inicio(T + H)]);
ok('antes de la hora no sale nada', await entregar(B.sb, { userId: 'coach', ahora: T }) === 0 && !B.db.respuestas_coach.length && !(await cron(B)).length);
await Promise.all([entregar(B.sb, { userId: 'coach', ahora: T + H }), entregar(B.sb, { ahora: T + H }), entregar(B.sb, { userId: 'coach', ahora: T + H })]);
ok('a la hora sale una sola vez, aunque dos la abran a la vez', B.db.respuestas_coach.map(x => x.cliente_id).sort().join() === 'a,b', B.db.respuestas_coach);
ok('«Todos los activos» salta a quien está en pausa, y nunca a clientes de otro coach', !B.db.respuestas_coach.some(x => ['p', 'x'].includes(x.cliente_id)));
ok('cada quien con su texto', B.db.respuestas_coach.find(x => x.cliente_id === 'a').texto === 'Hola Ana Pérez, ¡feliz año!' && B.db.respuestas_coach[0].user_id === 'coach');
B.db.respuestas_coach.find(x => x.cliente_id === 'b').visto_en = iso(T);
let e = await cron(B, subs, T + H);
ok('el aviso llega a quien no lo ha visto', e.length === 1 && e[0][0] === 'ua' && e[0][1] === 'Tu coach te escribió', e);
ok('y no se repite en la siguiente pasada', !(await cron(B, subs, T + 2 * H)).length);
B = armar([inicio(T)]); await entregar(B.sb, { ahora: T });
ok('de madrugada para esa persona: espera', !(await cron(B, [{ ...subs[0], h: 3 }])).length && (await cron(B, [{ ...subs[0], h: 7 }], T + 4 * H)).length === 1);
B = armar([inicio(T)]); await entregar(B.sb, { ahora: T });
ok('quien apagó «Comentarios de tu coach» no recibe el aviso', (await cron(B, subs, T, ['ua'])).map(x => x[0]).join() === 'ub');
B = armar([{ ...inicio(T), cancelado_en: iso(T - H) }]);
ok('cancelado: no sale', await entregar(B.sb, { ahora: T }) === 0 && !B.db.respuestas_coach.length);
B = armar([{ tipo: 'comunidad', sale_en: iso(T), contenido: { texto: 'Feliz año, equipo', avisar: true, borrador_id: 'bor' } }, { tipo: 'comunidad', sale_en: iso(T), contenido: { texto: 'Sin aviso' } }]);
await entregar(B.sb, { userId: 'coach', ahora: T }); await entregar(B.sb, { userId: 'coach', ahora: T + H });
ok('Comunidad: se publica una vez y el borrador queda como publicado', B.db.comunidad_posts.length === 2 && B.db.comunidad_posts[0].user_id === 'coach' && B.db.comunidad_borradores[0].post_id === B.db.comunidad_posts[0].id, B.db.comunidad_borradores);
e = await cron(B);
ok('Comunidad: avisa solo si lo marcaste, a los activos', e.length === 2 && e.every(x => x[1] === 'Nuevo en la comunidad' && x[2] === 'Feliz año, equipo'), e);
B = armar([inicio(T)]); const real = B.sb; let falla = true;
await entregar(async (p, o) => { if (falla && p === 'respuestas_coach') throw new Error('red'); return real(p, o); }, { ahora: T }); falla = false;
ok('si falla al crear, queda pendiente y sale en la próxima', !B.db.respuestas_coach.length && await entregar(real, { ahora: T + 60000 }) === 1 && B.db.respuestas_coach.length === 2);
B = armar([inicio(T)]); await entregar(B.sb, { ahora: T });
ok('un aviso de hace más de un día ya no se manda', !(await cron(B, subs, T + 25 * H)).length && B.db.mensajes_programados[0].avisado_en);
ok('sin la tabla, nada se rompe', await entregar(async () => { throw new Error('404'); }, { ahora: T }) === 0 && await avisar(async () => { throw new Error('404'); }, { subs }) === 0);
console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
