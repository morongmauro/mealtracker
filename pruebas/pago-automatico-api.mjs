// El cobro del mes se crea SOLO (sin que el coach active nada) y los 8 días
// de aviso se cuentan desde que el aviso le aparece: nunca se bloquea sin
// aviso, aunque el cobro se registre tarde. (api/_pagos.js)
//   node pruebas/pago-automatico-api.mjs
process.env.CRM_SUPABASE_URL = 'https://crm.test';
process.env.CRM_SUPABASE_SERVICE_KEY = 'k';
const cliente = { id: 'c1', user_id: 'coach-1', nombre: 'Juan Pérez', estado: 'activo', dia_pago: 7, monto: 200000, moneda: 'COP', fecha_inicio: '2025-11-01' };
let pagos = [];
let hoyFalso = '2026-12-08';
globalThis.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  const json = (o, status = 200) => ({ ok: status < 400, status, json: async () => o, text: async () => JSON.stringify(o) });
  if (u.pathname.endsWith('/clientes')) return json([cliente]);
  if (u.pathname.endsWith('/pagos')) {
    if ((opts.method || 'GET') === 'POST') {
      const fila = JSON.parse(opts.body);
      if (!pagos.some(p => p.cliente_id === fila.cliente_id && p.mes === fila.mes)) pagos.push({ ...fila, created_at: hoyFalso + 'T15:00:00Z' });
      return json(null, 201);
    }
    let out = pagos.filter(p => p.cliente_id === cliente.id);
    for (const [k, v] of u.searchParams) {
      if (k === 'mes' && v.startsWith('eq.')) out = out.filter(p => p.mes === v.slice(3));
      if (k === 'mes' && v.startsWith('gte.')) out = out.filter(p => p.mes >= v.slice(4));
      if (k === 'mes' && v.startsWith('lte.')) out = out.filter(p => p.mes <= v.slice(4));
      if (k === 'monto' && v.startsWith('gt.')) out = out.filter(p => Number(p.monto) > Number(v.slice(3)));
    }
    if (u.searchParams.get('order') === 'mes.desc') out = out.slice().sort((a, b) => b.mes.localeCompare(a.mes));
    if (u.searchParams.get('limit')) out = out.slice(0, Number(u.searchParams.get('limit')));
    return json(out);
  }
  return json([]);
};
const { evaluarCliente, leerContexto } = await import('../api/_pagos.js');
const dia = async (ymd) => {
  hoyFalso = ymd;
  const ctx = await leerContexto({});
  const [y, m, d] = ymd.split('-');
  Object.assign(ctx, { ymd, hoyYmd: ymd, anio: Number(y), mesNum: Number(m), mes: `${y}-${m}`, dia: Number(d) });
  return evaluarCliente(cliente.nombre, ctx, {});
};
let mal = 0;
const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };

// 1. Nadie creó el cobro de diciembre: al abrir la app el 8 (corte el 7) se crea solo.
pagos = [{ cliente_id: 'c1', mes: '2026-11', pagado: true, monto: 250000, moneda: 'COP', created_at: '2026-11-01T11:00:00Z' }];
let r = await dia('2026-12-08');
const dic = pagos.find(p => p.mes === '2026-12');
ok('el cobro de diciembre se crea solo, con el monto del último mes (250.000) y sin pagar', !!dic && dic.pagado === false && dic.monto === 250000 && dic.user_id === 'coach-1', JSON.stringify(pagos));
ok('y ese mismo día le sale el aviso (día 1), sin bloqueo', r.due && r.dias_vencido === 1 && r.bloqueo === false && r.aviso_desde === '2026-12-08', JSON.stringify(r));
r = await dia('2026-12-15');
ok('día 8 del aviso: todavía sin bloqueo', r.due && r.bloqueo === false, JSON.stringify(r));
r = await dia('2026-12-16');
ok('día 9: se bloquea (tuvo sus 8 días de aviso)', r.due && r.bloqueo === true && r.bloqueo_desde === '2026-12-16', JSON.stringify(r));
ok('no se duplica el cobro', pagos.filter(p => p.mes === '2026-12').length === 1);

// 2. El cobro se registró tarde (el 16, con corte el 7): antes = bloqueo directo.
pagos = [{ cliente_id: 'c1', mes: '2026-12', pagado: false, monto: 250000, moneda: 'COP', created_at: '2026-12-16T20:00:00Z' }];
r = await dia('2026-12-16');
ok('cobro registrado tarde: ese día sale el AVISO, no el bloqueo', r.due && r.bloqueo === false && r.dias_vencido === 1, JSON.stringify(r));
r = await dia('2026-12-23');
ok('…y sigue el aviso 8 días', r.due && r.bloqueo === false, JSON.stringify(r));
r = await dia('2026-12-24');
ok('…el bloqueo llega al día 9 desde que le salió el aviso', r.due && r.bloqueo === true, JSON.stringify(r));

// 3. El caso normal (cobro creado el día 1) no cambia: aviso del 8 al 15, bloqueo el 16.
pagos = [{ cliente_id: 'c1', mes: '2026-12', pagado: false, monto: 250000, moneda: 'COP', created_at: '2026-12-01T11:00:00Z' }];
r = await dia('2026-12-15');
ok('cobro del día 1: el 15 todavía aviso', r.due && r.bloqueo === false && r.dias_vencido === 8, JSON.stringify(r));
r = await dia('2026-12-16');
ok('cobro del día 1: el 16 bloqueo, como siempre', r.bloqueo === true, JSON.stringify(r));

// 4. «No genera pagos» o en pausa: no se crea nada.
pagos = [{ cliente_id: 'c1', mes: '2026-11', pagado: true, monto: 250000, moneda: 'COP', created_at: '2026-11-01T11:00:00Z' }];
cliente.sin_cobro = true;
await dia('2026-12-08');
ok('«No genera pagos»: no se crea cobro', !pagos.some(p => p.mes === '2026-12'));
cliente.sin_cobro = false; cliente.estado = 'pausa';
await dia('2026-12-08');
ok('en pausa: no se crea cobro', !pagos.some(p => p.mes === '2026-12'));
console.log(mal ? `\n${mal} falla(s)` : '\ntodo bien');
process.exit(mal ? 1 : 0);
