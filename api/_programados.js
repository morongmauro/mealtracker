// ─────────────────────────────────────────────────────────────────────────
// MENSAJES PROGRAMADOS (Bandeja y Comunidad del CRM)
//
// Tabla del CRM: CRM_entrenaconmetodo/migraciones/mensajes-programados.sql.
// El coach escribe hoy y elige el día y la hora. Sale en dos pasos:
//   1. entregar(): a su hora crea lo mismo que crearía el CRM (la tarjeta del
//      inicio o la publicación). Lo llama la app cuando un cliente la abre, y
//      también el cron de cada hora: así se ve a la hora exacta aunque el cron
//      se atrase. Se aparta antes de crear (entregado_en), para que nunca
//      salga dos veces.
//   2. avisar(): el aviso al teléfono, en la pasada del cron. Al que ya lo vio
//      no se le avisa.
// Sin la tabla (SQL sin correr) no pasa nada y nada se rompe.
// ─────────────────────────────────────────────────────────────────────────

const HORAS_AVISO = [6, 21];          // de su hora local
const MAX_ATRASO = 24 * 3600000;      // un aviso de hace más de un día ya no se manda
const min = { Prefer: 'return=minimal' }, rep = { Prefer: 'return=representation' };
const patch = (sb, id, cuerpo, filtro = '', headers = min) => sb(`mensajes_programados?id=eq.${encodeURIComponent(id)}${filtro}`, { method: 'PATCH', headers, body: JSON.stringify(cuerpo) });

const visto = new Map();              // para no preguntar en cada pantalla que abre un cliente
export async function entregar(sb, { userId = null, ahora = Date.now(), cada = 0 } = {}) {
  const k = userId || '*';
  if (cada && ahora - (visto.get(k) || 0) < cada) return 0;
  visto.set(k, ahora);
  let filas;
  try {
    filas = await sb(`mensajes_programados?select=id,user_id,tipo,contenido&entregado_en=is.null&cancelado_en=is.null`
      + `&sale_en=lte.${encodeURIComponent(new Date(ahora).toISOString())}${userId ? `&user_id=eq.${userId}` : ''}&order=sale_en.asc&limit=20`);
  } catch (e) { return 0; }
  let n = 0;
  for (const f of Array.isArray(filas) ? filas : []) {
    // Se aparta: si otra llamada llegó primero (o el coach lo canceló), no devuelve nada.
    const mio = await patch(sb, f.id, { entregado_en: new Date(ahora).toISOString() }, '&entregado_en=is.null&cancelado_en=is.null', rep).catch(() => null);
    if (!Array.isArray(mio) || !mio[0]) continue;
    try {
      const resultado = f.tipo === 'comunidad' ? await publicar(sb, f) : await dejarEnInicio(sb, f);
      await patch(sb, f.id, { resultado }).catch(() => {});
      n++;
    } catch (e) {
      // No se creó nada: vuelve a quedar pendiente y se intenta en la próxima.
      await patch(sb, f.id, { entregado_en: null, resultado: { error: String(e && e.message).slice(0, 120) } }).catch(() => {});
    }
  }
  return n;
}

async function publicar(sb, f) {
  const c = f.contenido || {};
  const r = await sb('comunidad_posts', { method: 'POST', headers: rep, body: JSON.stringify({
    user_id: f.user_id, texto: c.texto, imagen_url: c.imagen_url || null, enlace_url: c.enlace_url || null, fijado: !!c.fijado }) });
  const id = Array.isArray(r) && r[0] ? r[0].id : null;
  if (c.borrador_id) await sb(`comunidad_borradores?id=eq.${encodeURIComponent(c.borrador_id)}&user_id=eq.${f.user_id}`, { method: 'PATCH', headers: min, body: JSON.stringify({ publicado_en: new Date().toISOString(), post_id: id }) }).catch(() => {});
  return { post_id: id };
}

async function dejarEnInicio(sb, f) {
  const c = f.contenido || {}, para = Array.isArray(c.para) ? c.para : [];
  // Solo clientes de este coach. En «Todos los activos», los que sigan activos.
  const cl = await sb(`clientes?select=id,estado&user_id=eq.${f.user_id}`);
  const estado = new Map((Array.isArray(cl) ? cl : []).map(x => [String(x.id), String(x.estado || 'activo').toLowerCase()]));
  const ya = await sb(`respuestas_coach?select=cliente_id&user_id=eq.${f.user_id}&nota_clave=eq.${encodeURIComponent(c.clave)}`);
  const conEl = new Set((Array.isArray(ya) ? ya : []).map(x => String(x.cliente_id)));
  const van = para.filter(p => estado.has(String(p.cliente_id)) && (!c.todos || estado.get(String(p.cliente_id)) === 'activo') && !conEl.has(String(p.cliente_id)));
  if (!van.length) return { creados: [] };
  const r = await sb('respuestas_coach', { method: 'POST', headers: rep, body: JSON.stringify(van.map(p => ({
    user_id: f.user_id, cliente_id: p.cliente_id, nota_clave: c.clave, contexto: c.contexto || 'Mensaje', nota: null, texto: p.texto }))) });
  return { creados: (Array.isArray(r) ? r : []).map(x => ({ id: x.id, cliente_id: x.cliente_id })) };
}

// enviar(sub, payload) → true si salió. permite(sub) → si no apagó «Comentarios
// de tu coach». horaDe(sub) → su hora local. subs: { name, user_id, … }.
export async function avisar(sb, { subs, normal, permite, horaDe, enviar, ahora = Date.now() }) {
  let filas, avisados = 0;
  try {
    filas = await sb(`mensajes_programados?select=id,user_id,tipo,contenido,resultado,entregado_en,avisados&entregado_en=not.is.null&avisado_en=is.null&order=entregado_en.asc&limit=20`);
  } catch (e) { return 0; }
  for (const f of Array.isArray(filas) ? filas : []) {
    const c = f.contenido || {}, res = f.resultado || {}, com = f.tipo === 'comunidad';
    const cerrar = () => patch(sb, f.id, { avisado_en: new Date(ahora).toISOString() }).catch(() => {});
    if ((com && !c.avisar) || ahora - Date.parse(f.entregado_en) > MAX_ATRASO) { await cerrar(); continue; }
    const hechos = new Set(Array.isArray(f.avisados) ? f.avisados.map(String) : []);
    let destinos;                     // [{ id, nombre, mt_id, texto }]
    try {
      if (com) {
        const cl = await sb(`clientes?select=id,nombre,estado&user_id=eq.${f.user_id}`);
        const v = res.post_id ? await sb(`comunidad_vistas?select=cliente_id&post_id=eq.${res.post_id}`).catch(() => []) : [];
        const lo = new Set((v || []).map(x => String(x.cliente_id)));
        const t = String(c.texto || '').replace(/\s+/g, ' ').trim(), texto = t.slice(0, 120) + (t.length > 120 ? '…' : '');
        destinos = (cl || []).filter(x => String(x.estado || '').toLowerCase() === 'activo' && !lo.has(String(x.id))).map(x => ({ id: x.id, nombre: x.nombre, texto }));
      } else {
        const ids = (res.creados || []).map(x => x.id).filter(Boolean);
        const vivos = ids.length ? await sb(`respuestas_coach?select=id,cliente_id&id=in.(${ids.join(',')})&visto_en=is.null`) : [];
        const lo = new Set((vivos || []).map(x => String(x.cliente_id)));
        destinos = (c.para || []).filter(p => lo.has(String(p.cliente_id))).map(p => ({ id: p.cliente_id, nombre: p.nombre, mt_id: p.mt_id, texto: String(p.texto || '').slice(0, 180) }));
      }
    } catch (e) { continue; }
    let espera = false;
    for (const d of destinos) {
      if (hechos.has(String(d.id))) continue;
      const suyas = subs.filter(s => s.name !== 'crm:coach' && ((d.mt_id && s.user_id === d.mt_id) || (s.name && normal(s.name) === normal(d.nombre)))).filter(permite);
      if (!suyas.length) continue;
      const enHora = suyas.filter(s => { const h = horaDe(s); return h >= HORAS_AVISO[0] && h <= HORAS_AVISO[1]; });
      if (!enHora.length) { espera = true; continue; }   // de madrugada para esa persona: más tarde
      hechos.add(String(d.id));
      // Se anota antes de enviar: si la pasada se corta, no le llega repetido.
      await patch(sb, f.id, { avisados: [...hechos] }).catch(() => {});
      let bien = false;
      for (const s of enHora) bien = (await enviar(s, com ? { title: 'Nuevo en la comunidad', body: d.texto, tag: 'ecm-comunidad', url: '/?ir=comunidad' } : { title: 'Tu coach te escribió', body: d.texto, tag: 'ecm-coach', url: '/?ir=dash' })) || bien;
      if (bien) avisados++;
    }
    if (!espera) await cerrar();
  }
  return avisados;
}
