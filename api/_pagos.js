// /api/_pagos.js
// LA REGLA DE COBRO, en un solo sitio.
//
// El prefijo "_" es a propósito: Vercel no lo cuenta como función serverless
// (el plan Hobby permite 12 y ya están las 12), y esto no es un endpoint sino
// el criterio que comparten los dos caminos que le hablan al cliente de su
// pago: el banner dentro de la app (payment-status.js) y el recordatorio push
// de la tarde (push-cron.js).
//
// Vivía duplicado en los dos, y las copias se desincronizaron: el banner se
// arregló y el push siguió con la regla vieja, mandándole una notificación
// DIARIA a gente que no debía nada. Un criterio que le cobra dinero a una
// persona no puede estar escrito dos veces.
//
// QUÉ CUENTA COMO DEUDA
//   · fila con monto > 0 y sin marcar pagado → deuda
//   · fila marcada como pagada               → cubierto
//   · fila en $0                             → cortesía, cubierto
//   · SIN fila                               → no tuvo coaching, no se cobra
//
// Un mes sin fila NO es "no me ha pagado": es un mes en el que esa persona no
// tuvo coaching. Es exactamente lo que el coach ve en su tabla: deuda es lo
// que está en rojo con una cifra.

const CRM_URL = (process.env.CRM_SUPABASE_URL || '').replace(/\/+$/, '');
const CRM_KEY = process.env.CRM_SUPABASE_SERVICE_KEY;

export function crmHeaders() {
  return { 'apikey': CRM_KEY, 'Authorization': `Bearer ${CRM_KEY}` };
}
export function crmConfigurado() { return !!(CRM_URL && CRM_KEY); }
export function crmHost() {
  try { return new URL(CRM_URL).host; } catch (e) { return CRM_URL || '(vacío)'; }
}

// Igual que en authorize.js: ignora mayúsculas, tildes y espacios de más.
export const normalizeName = (str) => String(str || '')
  .toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\s+/g, ' ').trim();

// Fecha de HOY en hora de Colombia. Los servidores de Vercel corren en UTC
// (5 horas adelante de Bogotá): sin esto, desde las ~7pm hora local el server
// ya cree que es "mañana" y el recordatorio aparecería la noche del MISMO día
// de corte (debe empezar al día siguiente), y el cambio de mes se adelantaría
// 5 horas. en-CA da el formato YYYY-MM-DD directo; Colombia no tiene horario
// de verano, así que la zona es estable todo el año.
export function todayInBogota() {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' })
    .format(new Date()); // "YYYY-MM-DD"
  const [y, m, d] = ymd.split('-');
  return { mes: `${y}-${m}`, dia: Number(d), ymd, anio: Number(y), mesNum: Number(m) };
}

// Fecha de corte REAL de un mes: si el cliente paga el 31 y el mes tiene 30
// días, el corte es el último día de ese mes (nunca una fecha inexistente).
export function fechaCorte(anio, mesNum, diaPago) {
  const ultimoDia = new Date(Date.UTC(anio, mesNum, 0)).getUTCDate();
  const dia = Math.min(diaPago, ultimoDia);
  return `${anio}-${String(mesNum).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

// Días transcurridos entre dos fechas 'YYYY-MM-DD' (ambas a mediodía UTC para
// que ningún horario de verano ajeno mueva el resultado).
export function diasEntre(desdeYmd, hastaYmd) {
  const a = Date.parse(`${desdeYmd}T12:00:00Z`);
  const b = Date.parse(`${hastaYmd}T12:00:00Z`);
  return Math.round((b - a) / 86400000);
}

// Los N meses (YYYY-MM) hasta el actual, del más viejo al más nuevo.
export function mesesHasta(anio, mesNum, cuantos) {
  const out = [];
  for (let i = cuantos - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(anio, mesNum - 1 - i, 1));
    out.push({ mes: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`, anio: d.getUTCFullYear(), mesNum: d.getUTCMonth() + 1 });
  }
  return out;
}

// ─── EL NÚCLEO ───────────────────────────────────────────────────────────
// La regla vive UNA sola vez. La consulta del cliente y el listado que ve el
// coach en su CRM llaman a esto mismo: si algún día se afinara la regla en un
// lado y no en el otro, el coach vería una cosa y su cliente otra — que es
// exactamente el problema que este tablero existe para evitar.

// Lee de una vez lo que sirve para todos: la tabla de clientes y la fecha.
export async function leerContexto(headers) {
  // `prorroga_hasta` («Dar más días» en el CRM) llega con su SQL. Mientras no
  // exista, PostgREST responde 400 y se lee como antes, sin prórrogas.
  // `sin_cobro` («No genera pagos» en el CRM): su app no le muestra avisos.
  // Sin esa columna (SQL sin correr) se lee como antes.
  const conSinCobro = await fetch(
    `${CRM_URL}/rest/v1/clientes?select=id,user_id,nombre,estado,dia_pago,monto,moneda,fecha_inicio,aviso_pago_visto_at,prorroga_hasta,sin_cobro`,
    { headers }
  );
  if (conSinCobro.ok) {
    const cs = await conSinCobro.json();
    const t = todayInBogota();
    return { clientes: Array.isArray(cs) ? cs : [], ...t, hoyYmd: t.ymd };
  }
  const conProrroga = await fetch(
    `${CRM_URL}/rest/v1/clientes?select=id,user_id,nombre,estado,dia_pago,monto,moneda,fecha_inicio,aviso_pago_visto_at,prorroga_hasta`,
    { headers }
  );
  if (conProrroga.ok) {
    const cs = await conProrroga.json();
    const t = todayInBogota();
    return { clientes: Array.isArray(cs) ? cs : [], ...t, hoyYmd: t.ymd };
  }
  const rc = await fetch(
    `${CRM_URL}/rest/v1/clientes?select=id,user_id,nombre,estado,dia_pago,monto,moneda,fecha_inicio,aviso_pago_visto_at`,
    { headers }
  );
  if (!rc.ok) {
    // Si `aviso_pago_visto_at` todavía no existe (falta el SQL), PostgREST
    // responde 400. Se reintenta sin esa columna: el aviso al cliente no puede
    // depender de una mejora del tablero del coach.
    const r2 = await fetch(
      `${CRM_URL}/rest/v1/clientes?select=id,user_id,nombre,estado,dia_pago,monto,moneda,fecha_inicio`,
      { headers }
    );
    if (!r2.ok) return { error: `no pude leer la tabla clientes del CRM (HTTP ${rc.status})`, clientes: [] };
    const cs = await r2.json();
    const t = todayInBogota();
    return { clientes: Array.isArray(cs) ? cs : [], ...t, hoyYmd: t.ymd, sinColumnaVisto: true };
  }
  const cs = await rc.json();
  const t = todayInBogota();
  return { clientes: Array.isArray(cs) ? cs : [], ...t, hoyYmd: t.ymd };
}

// DÍAS DE GRACIA. Los primeros 8 días después del corte, el cliente ve un
// aviso (Dash, Hoy y alimentación). Del día 9 en adelante la app se BLOQUEA:
// sale el aviso encima de todo, con la app desenfocada detrás, y no se puede
// cerrar hasta que el coach marque el pago en el CRM. Si algún día se quiere
// apagar el bloqueo sin tocar el aviso: DIAS_GRACIA = Infinity.
//
// PRÓRROGA («Dar más días» en el CRM): `prorroga_hasta` es una fecha. Hasta
// ese día (incluido) la app no se bloquea aunque pasen los 8 días; el aviso
// sigue saliendo. Se vence sola: al día siguiente vuelve la regla de siempre.
// Nada se guarda como «bloqueado»: se calcula en cada consulta, así que dar
// días a alguien ya bloqueado lo desbloquea la próxima vez que abra la app.
export const DIAS_GRACIA = 8;

const sumarDiasYmd = (ymd, n) => { const t = new Date(Date.parse(ymd + 'T00:00:00Z')); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

// Crea el cobro del mes en curso si falta (la misma regla que cobros-cron.js
// del CRM): cliente activo, con día de pago, que no esté en «No genera
// pagos», que ya fuera cliente ese mes, con el monto del último mes que se le
// cobró (o el de su ficha). Idempotente: si ya existe, no hace nada.
export async function asegurarCobroDelMes(cliente, ctx, headers) {
  if (!CRM_URL || !cliente || !cliente.user_id) return false;
  if (String(cliente.estado || 'activo').toLowerCase() !== 'activo' || cliente.sin_cobro) return false;
  const dia = Number(cliente.dia_pago);
  if (!Number.isFinite(dia) || dia < 1 || dia > 31) return false;
  const inicio = String(cliente.fecha_inicio || '').slice(0, 7);
  if (inicio && inicio > ctx.mes) return false;
  const ya = await fetch(`${CRM_URL}/rest/v1/pagos?select=id&cliente_id=eq.${cliente.id}&mes=eq.${ctx.mes}&limit=1`, { headers });
  if (!ya.ok) return false;
  const filas = await ya.json();
  if (Array.isArray(filas) && filas.length) return false;
  const ul = await fetch(`${CRM_URL}/rest/v1/pagos?select=monto,moneda&cliente_id=eq.${cliente.id}&monto=gt.0&order=mes.desc&limit=1`, { headers });
  const ult = ul.ok ? ((await ul.json()) || [])[0] : null;
  const monto = Number(ult?.monto) || Number(cliente.monto) || 0;
  if (monto <= 0) return false;
  const r = await fetch(`${CRM_URL}/rest/v1/pagos`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ user_id: cliente.user_id, cliente_id: cliente.id, mes: ctx.mes, pagado: false, monto, moneda: ult?.moneda || cliente.moneda || 'COP' }),
  });
  return r.ok;
}

// El veredicto de UN cliente, con su traza mes a mes.
export async function evaluarCliente(nombre, ctx, headers) {
  const n = normalizeName(nombre);
  const cliente = ctx.clientes.find(c => normalizeName(c.nombre) === n);
  if (!cliente) return { due: false, motivo: 'no está en el CRM con ese nombre' };

  const estado = String(cliente.estado || 'activo').toLowerCase();
  const diaPago = Number(cliente.dia_pago);
  const visto = cliente.aviso_pago_visto_at || null;
  if (estado !== 'activo') return { due: false, motivo: `está en estado "${estado}", no "activo"`, visto };
  if (cliente.sin_cobro) return { due: false, motivo: 'está marcado como «No genera pagos» en el CRM', visto };
  if (!Number.isFinite(diaPago) || diaPago < 1 || diaPago > 31) {
    return { due: false, motivo: 'no tiene "día de pago" (fecha de corte) en su ficha del CRM — es el motivo más común', visto };
  }

  const ventana = mesesHasta(ctx.anio, ctx.mesNum, 12);
  const vencidos = ventana
    .map(m => ({ ...m, corte: fechaCorte(m.anio, m.mesNum, diaPago) }))
    .filter(m => m.corte < ctx.hoyYmd);
  if (!vencidos.length) {
    return { due: false, dia_corte: diaPago, visto, motivo: `todavía no hay ningún mes con la fecha de corte cumplida (corte el ${diaPago}; el aviso empieza al día SIGUIENTE)` };
  }

  // EL COBRO DEL MES, SOLO. Todo cliente activo tiene su cobro del mes desde
  // su fecha de corte, sin que el coach active nada: si el cron del día 1 no
  // corrió (o no está configurado), lo crea esta misma consulta.
  if (ctx.escribir !== false) await asegurarCobroDelMes(cliente, ctx, headers).catch(() => null);

  const desde = vencidos[0].mes;
  // `created_at`: el día en que el cobro quedó registrado. Si se registró
  // después del corte, el aviso empieza ese día (ver más abajo).
  let rp = await fetch(
    `${CRM_URL}/rest/v1/pagos?select=mes,pagado,monto,created_at&cliente_id=eq.${cliente.id}&mes=gte.${desde}&mes=lte.${ctx.mes}`,
    { headers }
  );
  if (!rp.ok) rp = await fetch(
    `${CRM_URL}/rest/v1/pagos?select=mes,pagado,monto&cliente_id=eq.${cliente.id}&mes=gte.${desde}&mes=lte.${ctx.mes}`,
    { headers }
  );
  const pagos = rp.ok ? await rp.json() : [];
  const porMes = new Map();
  if (Array.isArray(pagos)) for (const p of pagos) {
    if (!porMes.has(p.mes)) porMes.set(p.mes, []);
    porMes.get(p.mes).push(p);
  }

  // QUÉ CUENTA COMO DEUDA
  //
  // Solo un cobro que el coach REGISTRÓ y todavía no está marcado como pagado.
  // Es decir: exactamente lo que en su tabla se ve en rojo con una cifra.
  //
  // Un mes SIN fila no es deuda: significa que esa persona no tuvo coaching
  // ese mes. Antes se cobraba igual, inventando el monto de la ficha, y por eso
  // a un cliente al día le aparecía "mensualidad pendiente" — su tabla estaba
  // llena de guiones de meses en los que ni era cliente. La fila manda: si no
  // hay cobro registrado, no hay nada que cobrar.
  //
  // El precio de esta regla, dicho claro: si el coach olvida generar el cobro
  // de un mes, a ese cliente no le va a llegar recordatorio. Es el lado
  // correcto en el que equivocarse — mejor no recordarle a quien debe que
  // cobrarle a quien no.
  const deuda = [];
  const detalle = [];
  for (const m of vencidos) {
    const filas = porMes.get(m.mes) || [];
    if (!filas.length) {
      detalle.push({ mes: m.mes, cuenta: false, motivo: 'sin cobro registrado ese mes → no tuvo coaching, no se cobra' });
      continue;
    }
    const anyPaid = filas.some(p => p.pagado === true);
    if (anyPaid) { detalle.push({ mes: m.mes, cuenta: false, motivo: 'marcado como PAGADO' }); continue; }
    const maxMonto = Math.max(0, ...filas.map(p => Number(p.monto) || 0));
    if (maxMonto === 0) { detalle.push({ mes: m.mes, cuenta: false, motivo: 'cobro en $0 → mes de cortesía' }); continue; }
    // El aviso empieza el día después del corte… o el día en que se registró
    // el cobro, si fue después. Los 8 días de gracia se cuentan desde ahí:
    // nunca se bloquea sin que el aviso haya salido antes.
    const registrado = filas.map(p => String(p.created_at || '').slice(0, 10)).filter(Boolean).sort()[0] || null;
    const inicioAviso = registrado && registrado > m.corte ? sumarDiasYmd(registrado, -1) : m.corte;
    deuda.push({ mes: m.mes, corte: m.corte, monto: maxMonto, desde: inicioAviso, aviso_desde: sumarDiasYmd(inicioAviso, 1) });
    detalle.push({ mes: m.mes, cuenta: true, monto: maxMonto, motivo: 'cobro registrado y SIN marcar como pagado' });
  }

  const base = {
    dia_corte: diaPago, visto, detalle,
    meses_evaluados: vencidos.map(v => v.mes),
    moneda: cliente.moneda || 'COP',
  };
  if (!deuda.length) {
    return { ...base, due: false, motivo: 'no tiene ningún cobro vencido sin pagar' };
  }
  const montoTotal = deuda.reduce((s, d) => s + (Number(d.monto) || 0), 0);
  const diasVencido = diasEntre(deuda[0].desde || deuda[0].corte, ctx.hoyYmd);
  const prorroga = cliente.prorroga_hasta && String(cliente.prorroga_hasta).slice(0, 10) >= ctx.hoyYmd
    ? String(cliente.prorroga_hasta).slice(0, 10) : null;
  return {
    ...base,
    due: true,
    dias_vencido: diasVencido,
    dias_gracia: DIAS_GRACIA,
    bloqueo: diasVencido > DIAS_GRACIA && !prorroga,
    // La prórroga vigente, para que el coach la vea en su CRM.
    ...(prorroga ? { prorroga_hasta: prorroga } : {}),
    meses_deuda: deuda.length,
    // Desde cuándo le sale el aviso y qué día se bloquearía (sin prórroga).
    aviso_desde: deuda[0].aviso_desde,
    bloqueo_desde: sumarDiasYmd(deuda[0].desde || deuda[0].corte, DIAS_GRACIA + 1),
    meses: deuda.map(d => d.mes),
    // La "mensualidad" que muestra el aviso: la del cobro más viejo sin pagar.
    // Antes salía del monto de la ficha, que con la regla nueva ya no se usa
    // para nada — el que manda es el cobro que registró el coach.
    monto: Number(deuda[0].monto) || null,
    monto_total: montoTotal > 0 ? montoTotal : null,
    motivo: `debe ${deuda.length} mes(es): ${deuda.map(d => d.mes).join(', ')}`,
  };
}

