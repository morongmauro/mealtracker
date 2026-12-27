// ─────────────────────────────────────────────────────────────────────────
// CUENTA · visual nueva (por ahora solo Mauro)
//
// La llave del cliente sigue siendo su NOMBRE; aquí se le agrega una
// contraseña atada al correo que ya tiene en el CRM (api/authorize.js). Con
// eso queda con la sesión guardada en el teléfono: cerrar la app no le pide
// nada; solo si la borra y la vuelve a instalar, o si cierra sesión, entra de
// nuevo con su correo y su contraseña, y su información vuelve de la nube.
//
// Pantallas, con el fondo de manchas de la marca y una tarjeta de cristal
// (VentanaMarca.jsx), como todas las ventanas de primera vez:
//   entrada   (el teléfono no sabe quién es) ¿primera vez o ya tienes
//             contraseña? Dos botones grandes, nada escondido
//   primera   «Antes de empezar, validemos tu cuenta»: primer nombre, primer
//             apellido (como te tiene tu coach en el CRM), correo y contraseña
//   login     correo + contraseña (ya la tenía)
//   activar   el teléfono ya sabe su nombre: correo + crear la contraseña
//   entrar    «Hola, Mauro.» + su correo + la contraseña
//   datos     «Tus datos están protegidos» (acepta la nube)
//   avisos    activar las notificaciones
//   recorrido «¿Te muestro la app?» (si aún no lo ha hecho)
// ─────────────────────────────────────────────────────────────────────────
import React, { useEffect, useRef, useState } from 'react';
import { LockSimple, ShieldCheck, Bell, MapPin, Check } from '@phosphor-icons/react';
import { WHATSAPP_COACH } from './v2.js';
import VentanaMarca, { BotonVentana, GRAFITO, AMARILLO, GRIS_TXT, Color, Negrita } from './VentanaMarca.jsx';
import { recorridoHecho } from './recorridoEstado.js';
import { appInstalada } from './InstalarApp.jsx';
import { SECCION, DASH_AZUL } from './theme.js';

const GRIS = '#68686D', CAMPO = 'rgba(255,255,255,0.85)';
import { CLAVE_SESION, leerSesion, guardarSesion } from './sesionV2.js';
export { CLAVE_SESION, leerSesion, guardarSesion };

async function pedir(cuerpo) {
  try {
    const r = await fetch('/api/authorize', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
    return await r.json();
  } catch (e) { return { ok: false, error: 'red' }; }
}

const ERRORES = {
  clave: 'Esa contraseña no es. Revísala e intenta de nuevo.',
  corta: 'La contraseña debe tener al menos 6 caracteres.',
  distintas: 'Las dos contraseñas no coinciden.',
  no_existe: 'No te encuentro con ese nombre y apellido (o ese correo). Escríbelos como te tiene tu coach.',
  ambiguo: 'Hay más de una persona con ese nombre y apellido. Escribe tu nombre completo o escríbele a tu coach.',
  inactivo: 'Tu plan no está activo. Escríbele a tu coach para retomarlo.',
  sin_clave: 'Aún no has creado tu contraseña: valida tu cuenta por primera vez.',
  ya_tiene: 'Ya tienes contraseña. Entra con ella.',
  red: 'Sin señal. Inténtalo en un momento.',
  crm: 'No pude conectar con tu cuenta. Inténtalo en un momento.',
  sin_migracion: 'Tu cuenta aún no está lista. Intenta más tarde.',
  correo: 'Ese no es el correo que tiene tu coach. Revísalo o escríbele.',
  correo_invalido: 'Escribe tu correo (tu@correo.com).',
};
const pareceCorreo = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim());

// El ejemplo (placeholder) se lee: antes, gris claro a 2,5 de contraste.
const CSS_CAMPO = '.cuenta-campo::placeholder{color:#5F5F64;opacity:1;-webkit-text-fill-color:#5F5F64;font-weight:500}';
function Campo({ etiqueta, fin = null, ...props }) {
  return (
    <label style={{ display: 'block', position: 'relative', marginTop: 10, background: CAMPO, borderRadius: 12, padding: '8px 14px 6px', paddingRight: fin ? 40 : 14 }}>
      <style>{CSS_CAMPO}</style>
      <span style={{ display: 'block', fontSize: 13, fontWeight: 600, color: GRIS }}>{etiqueta}</span>
      {fin && <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', display: 'flex' }}>{fin}</span>}
      <input {...props} className="cuenta-campo" style={{
        width: '100%', boxSizing: 'border-box', height: 28, border: 0, background: 'transparent', borderRadius: 6,
        color: GRAFITO, fontSize: 17, fontWeight: 550, padding: 0, ...(props.style || {}),
      }} />
    </label>
  );
}

function Dato({ etiqueta, valor }) {
  return (
    <div style={{ padding: '8px 14px', borderRadius: 12, background: CAMPO, marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: GRIS }}>{etiqueta}</div>
        <div style={{ fontSize: 17, fontWeight: 550, color: GRAFITO, marginTop: 1, overflowWrap: 'anywhere' }}>{valor}</div>
      </div>
      <Check size={18} weight="bold" color="#46965A" />
    </div>
  );
}

const Boton = BotonVentana;

const Enlace = ({ children, onClick, href }) => {
  const st = { display: 'block', width: '100%', marginTop: 10, background: 'none', border: 0, color: GRIS_TXT, fontSize: 14.5, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', textAlign: 'center', textDecoration: 'none' };
  return href ? <a href={href} target="_blank" rel="noreferrer" style={st}>{children}</a> : <button onClick={onClick} style={st}>{children}</button>;
};

// `nombre`: el que ya conoce el teléfono (null = no sabe quién es).
// `alSesion(sesion, nombre)`: entró (guardar sesión y nombre).
// `alAceptarDatos()`, `alActivarAvisos()`: los dos pasos finales.
// `alRechazarDatos()`: «Ahora no» en la de datos (solo quien sigue sin cuenta).
// `alRecorrido()`: «Empezar recorrido» (si no viene, no se ofrece).
// `alListo()`: terminó. `alSaltar`: seguir sin contraseña (solo si el
// servidor no responde: nunca deja a nadie afuera de su app).
// `pendientes`: ya tiene sesión; solo las ventanas de primera vez que le
// falten (datos, avisos, recorrido). Es lo que ve la primera vez que abre la
// app nueva quien ya tenía cuenta.
export default function CuentaV2({ nombre = null, datosAceptados = false, pendientes = false, alSesion, alAceptarDatos, alRechazarDatos = null, alActivarAvisos, alRecorrido, alListo, alSaltar }) {
  const [paso, setPaso] = useState(() => {
    if (!pendientes) return nombre ? 'cargando' : 'entrada';
    if (!datosAceptados) return 'datos';
    if (avisosPendientes()) return 'avisos';
    if (alRecorrido && !recorridoHecho() && !recorridoOfrecido()) return 'recorrido';
    return 'nada';
  });
  const [cuenta, setCuenta] = useState(null);       // { nombre, email, tieneClave }
  const [primerNombre1, setPrimerNombre1] = useState('');
  const [primerApellido, setPrimerApellido] = useState('');
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [clave2, setClave2] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [caido, setCaido] = useState(false);
  // ¿El correo escrito es el que tiene el coach? null = aún no se sabe.
  const [coincide, setCoincide] = useState(null);
  useEffect(() => {
    if (paso !== 'activar' || !cuenta?.tieneCorreo) return;
    setCoincide(null);
    if (!pareceCorreo(email)) return;
    let vivo = true;
    const t = setTimeout(async () => {
      const r = await pedir({ accion: 'correo', name: cuenta?.nombre || nombre, email: email.trim() });
      if (vivo && r && r.ok) setCoincide(!!r.coincide);
    }, 350);
    return () => { vivo = false; clearTimeout(t); };
  }, [email, paso, cuenta]);   // eslint-disable-line react-hooks/exhaustive-deps

  const traerCuenta = async (n) => {
    setCargando(true); setError('');
    const r = await pedir({ accion: 'cuenta', name: n });
    setCargando(false);
    if (!r.ok) {
      setError(ERRORES[r.error] || ERRORES.crm);
      if (['red', 'crm', 'sin_migracion'].includes(r.error)) setCaido(true);
      if (nombre) setPaso('error');
      return;
    }
    setCuenta(r); setEmail('');
    setPaso(r.tieneClave ? 'entrar' : 'activar');
  };
  useEffect(() => { if (pendientes) { if (paso === 'nada' && alListo) alListo(); return; } if (nombre) traerCuenta(nombre); /* eslint-disable-next-line */ }, []);

  // Lo que sigue después de los avisos: invitar al recorrido (una vez).
  const ofrecerRecorrido = !!alRecorrido && !recorridoHecho() && !recorridoOfrecido();
  const [sinPregunta, setSinPregunta] = useState(false);
  // Si ya siguió con «Ahora no», una respuesta tardía no lo mueve de pantalla.
  const enAvisos = useRef(false);
  enAvisos.current = paso === 'avisos';
  const terminar = () => { if (ofrecerRecorrido && paso !== 'recorrido') setPaso('recorrido'); else if (alListo) alListo(); };
  const despues = () => {
    if (!datosAceptados) return setPaso('datos');
    if (avisosPendientes()) return setPaso('avisos');
    terminar();
  };
  const listo = (r) => { alSesion && alSesion(r.sesion, r.nombre); despues(); };

  const entrar = async () => {
    setError('');
    if (!clave) return setError('Escribe tu contraseña.');
    setCargando(true);
    const r = await pedir(paso === 'login'
      ? { accion: 'entrar', email: email.trim(), clave }
      : { accion: 'entrar', name: cuenta?.nombre || nombre, clave });
    setCargando(false);
    if (!r.ok) { setError(ERRORES[r.error] || ERRORES.crm); setCaido(['red', 'crm', 'sin_migracion'].includes(r.error)); return; }
    listo(r);
  };
  const activar = async () => {
    setError('');
    if (!pareceCorreo(email)) return setError(ERRORES.correo_invalido);
    if (cuenta?.tieneCorreo && coincide === false) return setError(ERRORES.correo);
    if (clave.length < 6) return setError(ERRORES.corta);
    if (clave !== clave2) return setError(ERRORES.distintas);
    setCargando(true);
    const r = await pedir({ accion: 'crear', name: cuenta?.nombre || nombre, clave, email: email.trim() || undefined });
    setCargando(false);
    if (!r.ok) { setError(ERRORES[r.error] || ERRORES.crm); setCaido(['red', 'crm', 'sin_migracion'].includes(r.error)); return; }
    listo(r);
  };
  // Primera vez, desde cero: se busca por primer nombre + primer apellido
  // (como lo tiene el coach en el CRM) y, si no tiene contraseña, se crea en
  // el mismo paso con su correo. Si ya la tenía, se le pide que entre.
  const validarPrimera = async () => {
    setError('');
    const n = primerNombre1.trim(), ap = primerApellido.trim();
    if (!n || !ap) return setError('Escribe tu primer nombre y tu primer apellido.');
    if (!pareceCorreo(email)) return setError(ERRORES.correo_invalido);
    if (clave.length < 6) return setError(ERRORES.corta);
    if (clave !== clave2) return setError(ERRORES.distintas);
    setCargando(true);
    const c = await pedir({ accion: 'cuenta', name: `${n} ${ap}` });
    if (!c.ok) { setCargando(false); setError(ERRORES[c.error] || ERRORES.crm); setCaido(['red', 'crm', 'sin_migracion'].includes(c.error)); return; }
    setCuenta(c);
    if (c.tieneClave) { setCargando(false); setClave(''); setClave2(''); setPaso('entrar'); setError('Ya tienes contraseña: entra con ella.'); return; }
    const r = await pedir({ accion: 'crear', name: c.nombre, clave, email: email.trim() });
    setCargando(false);
    if (!r.ok) {
      setError(r.error === 'correo' && c.pista ? `Ese no es el correo que tiene tu coach. Tiene uno así: ${c.pista}` : (ERRORES[r.error] || ERRORES.crm));
      setCaido(['red', 'crm', 'sin_migracion'].includes(r.error)); return;
    }
    listo(r);
  };
  const wa = WHATSAPP_COACH ? `https://wa.me/${WHATSAPP_COACH}?text=${encodeURIComponent('Hola Mau! Olvidé mi contraseña de la app')}` : null;
  const primerNombre = String(cuenta?.nombre || nombre || '').split(' ')[0];

  // Cada pantalla: símbolo, título, texto y lo de abajo.
  const I = (Icono, color) => <Icono size={28} weight="fill" color={color} />;
  let v = {};
  if (paso === 'cargando') {
    v = { cuerpo: <div style={{ color: GRIS_TXT, fontSize: 15, textAlign: 'center', padding: '10px 0' }}>Un momento…</div> };
  } else if (paso === 'error') {
    v = { titulo: 'Casi listo.', texto: error, cuerpo: (<>
      <Boton onClick={() => traerCuenta(nombre)} cargando={cargando}>Intentar de nuevo</Boton>
      {alSaltar && <Enlace onClick={alSaltar}>Seguir por ahora</Enlace>}
    </>) };
  } else if (paso === 'entrada') {
    v = { titulo: <>Te damos la<br /><Color c="azul">bienvenida.</Color></>, texto: <>Esta es tu app de <Negrita>Entrena con Método</Negrita>. ¿Es tu <Negrita c="azul">primera vez</Negrita> aquí?</>, cuerpo: (<>
      <Boton onClick={() => { setError(''); setPaso('primera'); }} data-primera-vez>Es mi primera vez</Boton>
      <Boton secundario onClick={() => { setError(''); setPaso('login'); }} data-ya-tengo>Ya tengo mi contraseña</Boton>
    </>) };
  } else if (paso === 'primera') {
    v = { titulo: <>Antes de empezar,<br /><Color c="azul">validemos tu cuenta.</Color></>,
      texto: <>Tu <Negrita>primer nombre</Negrita> y <Negrita>primer apellido</Negrita> como te tiene tu coach, tu <Negrita>correo</Negrita> y una <Negrita>contraseña</Negrita>. Así tu app queda conectada con tu coach.</>, cuerpo: (<>
      <div style={{ display: 'flex', gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}><Campo etiqueta="Primer nombre" autoComplete="given-name" value={primerNombre1} onChange={e => setPrimerNombre1(e.target.value)} placeholder="Ana" data-primer-nombre /></div>
        <div style={{ flex: 1, minWidth: 0 }}><Campo etiqueta="Primer apellido" autoComplete="family-name" value={primerApellido} onChange={e => setPrimerApellido(e.target.value)} placeholder="Gómez" data-primer-apellido /></div>
      </div>
      <Campo etiqueta="Tu correo" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={email}
        onChange={e => { setEmail(e.target.value); if (error) setError(''); }} placeholder="El que le diste a tu coach" data-correo />
      <Campo etiqueta="Crea tu contraseña" type="password" autoComplete="new-password" value={clave} onChange={e => setClave(e.target.value)} placeholder="Mínimo 6 caracteres" />
      <Campo etiqueta="Repítela" type="password" autoComplete="new-password" value={clave2} onChange={e => setClave2(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') validarPrimera(); }} />
      {error && <div role="alert" style={alerta}>{error}</div>}
      <Boton onClick={validarPrimera} cargando={cargando} data-validar>Validar y entrar</Boton>
      {wa && error && /correo|encuentro|más de una/.test(error) && <Enlace href={wa.replace(encodeURIComponent('Olvidé mi contraseña de la app'), encodeURIComponent('No me reconoce la app nueva'))}>Escríbele a tu coach</Enlace>}
      <Enlace onClick={() => { setError(''); setPaso('login'); }}>Ya tengo mi contraseña</Enlace>
      {caido && alSaltar && <Enlace onClick={alSaltar}>Seguir por ahora</Enlace>}
    </>) };
  } else if (paso === 'login') {
    v = { titulo: <>Qué bueno<br /><Color c="azul">verte de nuevo.</Color></>, texto: <>Entra con tu <Negrita>correo</Negrita> y tu <Negrita>contraseña</Negrita>.</>, cuerpo: (<>
      <Campo etiqueta="Correo" type="email" inputMode="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@correo.com" />
      <Campo etiqueta="Contraseña" type="password" autoComplete="current-password" value={clave} onChange={e => setClave(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') entrar(); }} />
      {error && <div role="alert" style={alerta}>{error}</div>}
      <Boton onClick={entrar} cargando={cargando} data-entrar>Entrar</Boton>
      {wa && <Boton secundario onClick={() => window.open(wa, '_blank', 'noopener')} data-olvide>Olvidé mi contraseña</Boton>}
      <Enlace onClick={() => { setError(''); setPaso('primera'); }}>¿Primera vez? <b style={{ color: GRAFITO, fontWeight: 650 }}>Valida tu cuenta</b></Enlace>
    </>) };
  } else if (paso === 'activar') {
    v = { titulo: <>Antes de empezar,<br /><Color c="azul">validemos tu cuenta.</Color></>, texto: <>Confirma tu <Negrita>correo</Negrita> y crea tu <Negrita>contraseña</Negrita>. Con ella entras siempre, aunque cambies de teléfono, y tu información queda <Negrita c="verde">solo tuya</Negrita>.</>, cuerpo: (<>
      <Dato etiqueta="Tu nombre (como te tiene tu coach)" valor={cuenta?.nombre} />
      {/* El correo: si el coach lo tiene, la pista tapada a medias en gris
          (como lo muestran los bancos); al escribirlo igual sale el check. */}
      <Campo etiqueta="Tu correo" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={email}
        onChange={e => { setEmail(e.target.value); if (error) setError(''); }} placeholder={cuenta?.pista || 'tu@correo.com'} data-correo
        fin={coincide === true ? <Check size={18} weight="bold" color="#46965A" data-correo-ok /> : null} />
      {cuenta?.tieneCorreo && (
        <div data-pista-correo style={{ fontSize: 13, color: coincide === false ? '#B5481A' : GRIS, margin: '6px 4px 0', lineHeight: 1.4 }}>
          {coincide === false ? 'Ese no es el correo que tiene tu coach.' : coincide === true ? 'Es el correo que tiene tu coach.' : <>Escribe el correo que tiene tu coach: <b style={{ fontWeight: 600 }}>{cuenta.pista}</b></>}
        </div>
      )}
      <Campo etiqueta="Crea tu contraseña" type="password" autoComplete="new-password" value={clave} onChange={e => setClave(e.target.value)} placeholder="Mínimo 6 caracteres" />
      <Campo etiqueta="Repítela" type="password" autoComplete="new-password" value={clave2} onChange={e => setClave2(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') activar(); }} />
      {error && <div role="alert" style={alerta}>{error}</div>}
      <Boton onClick={activar} cargando={cargando} data-activar>Activar mi cuenta</Boton>
      {wa && error === ERRORES.correo && <Enlace href={wa.replace(encodeURIComponent('Olvidé mi contraseña de la app'), encodeURIComponent('No me reconoce mi correo en la app'))}>Escríbele a tu coach</Enlace>}
      {caido && alSaltar && <Enlace onClick={alSaltar}>Seguir por ahora</Enlace>}
    </>) };
  } else if (paso === 'entrar') {
    v = { simbolo: I(LockSimple, GRAFITO), titulo: <>Hola, <Color c="azul">{primerNombre}.</Color></>, texto: <>Entra con tu <Negrita>contraseña</Negrita>.</>, cuerpo: (<>
      {cuenta?.pista && <div style={{ fontSize: 13.5, color: GRIS, textAlign: 'center', marginTop: 2 }}>{cuenta.pista}</div>}
      <Campo etiqueta="Contraseña" type="password" autoComplete="current-password" value={clave} onChange={e => setClave(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') entrar(); }} />
      {error && <div role="alert" style={alerta}>{error}</div>}
      <Boton onClick={entrar} cargando={cargando} data-entrar>Entrar</Boton>
      {wa && <Boton secundario onClick={() => window.open(wa, '_blank', 'noopener')} data-olvide>Olvidé mi contraseña</Boton>}
      {caido && alSaltar && <Enlace onClick={alSaltar}>Seguir por ahora</Enlace>}
    </>) };
  } else if (paso === 'datos') {
    v = { simbolo: I(ShieldCheck, '#46965A'), titulo: <>Tus datos,<br /><Color c="verde">protegidos.</Color></>, cuerpo: (<>
      {[
        ['Solo tú y tu coach', 'Lo que registras lo ven tú y tu coach. Nadie más.'],
        ['Guardados en la nube', 'Si cambias de teléfono, todo vuelve al entrar con tu correo y tu contraseña.'],
        ['Nunca se comparten', 'No se venden ni se usan para publicidad.'],
      ].map(([t, d]) => (
        <div key={t} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', background: CAMPO, borderRadius: 12, padding: '11px 14px', marginTop: 8 }}>
          <Check size={17} weight="bold" color="#46965A" style={{ marginTop: 2, flex: 'none' }} />
          <div><div style={{ fontSize: 15.5, fontWeight: 650, color: GRAFITO }}>{t}</div><div style={{ fontSize: 13.5, color: GRIS_TXT, marginTop: 1, lineHeight: 1.4 }}>{d}</div></div>
        </div>
      ))}
      <Boton onClick={() => { alAceptarDatos && alAceptarDatos(); avisosPendientes() ? setPaso('avisos') : terminar(); }} data-aceptar-datos>Aceptar y seguir</Boton>
      {/* Sin cuenta todavía: puede seguir sin la nube (sus datos quedan solo en este teléfono). */}
      {alRechazarDatos && <Boton secundario onClick={() => { alRechazarDatos(); terminar(); }} data-rechazar-datos>Ahora no</Boton>}
    </>) };
  } else if (paso === 'avisos') {
    v = { simbolo: I(Bell, '#C95F17'), titulo: <>Activa tus<br /><Color c="naranja">avisos.</Color></>, texto: <>Te aviso cuando <Negrita>tu coach te escriba</Negrita>, te ajuste el plan o te toque entrenar. <Negrita c="naranja">Nada de spam.</Negrita></>, cuerpo: (<>
      <div style={{ background: 'rgba(255,255,255,0.92)', borderRadius: 20, padding: '11px 13px', display: 'flex', gap: 10, alignItems: 'center', boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' }}>
        <img src="/icon-192.png?v=4" alt="" width="36" height="36" style={{ borderRadius: 12, flex: 'none' }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>Tu coach<span style={{ fontWeight: 500, color: GRIS }}>ahora</span></div>
          <div style={{ fontSize: 13.5, color: '#3A3A3C', marginTop: 1 }}>Hoy te toca entrenar.</div>
        </div>
      </div>
      {/* La pregunta de permiso la hace el teléfono. Si no aparece (pasa en
          algunos Android), a los 6 segundos se dice qué hacer: antes quedaba
          en «Un momento…» sin explicación. */}
      <Boton onClick={async () => {
        setCargando(true); setSinPregunta(false);
        const t = setTimeout(() => { setCargando(false); setSinPregunta(true); }, 6000);
        try { await (alActivarAvisos && alActivarAvisos()); } finally { clearTimeout(t); setCargando(false); if (enAvisos.current) terminar(); }
      }} cargando={cargando} data-activar-avisos>{sinPregunta ? 'Intentar de nuevo' : 'Activar avisos'}</Boton>
      {sinPregunta && <div data-sin-pregunta role="status" style={{ marginTop: 12, fontSize: 15, lineHeight: 1.45, color: GRIS_TXT, textAlign: 'center' }}>Tu teléfono te pregunta si permites las notificaciones: toca <Negrita>Permitir</Negrita>. Si no te salió, sigue con «Ahora no» y las activas después en Ajustes, Notificaciones.</div>}
      <Boton secundario onClick={terminar}>Ahora no</Boton>
    </>) };
  } else if (paso === 'recorrido') {
    v = { simbolo: I(MapPin, DASH_AZUL.ink || '#2F6CC4'), titulo: <>Te muestro<br /><Color c="azul">tu app.</Color></>, texto: <>Un recorrido de <Negrita>un minuto</Negrita> por las cuatro secciones. Así sabes dónde está todo.</>, cuerpo: (<>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
        {[['Dash', DASH_AZUL.base], ['Entreno', SECCION.entreno.base], ['Comida', SECCION.comida.base], ['Aprende', SECCION.aprende.base]].map(([t, c]) => (
          <div key={t} style={{ width: 70, height: 58, borderRadius: 20, background: CAMPO, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <i style={{ width: 12, height: 12, borderRadius: 99, background: c }} /><span style={{ fontSize: 12, fontWeight: 700 }}>{t}</span>
          </div>
        ))}
      </div>
      {/* Sin «lo veo después»: al instalar la app, el recorrido se hace. */}
      <Boton onClick={() => { marcarOfrecido(); alListo && alListo(); alRecorrido && alRecorrido(); }} data-empezar-recorrido>Empezar recorrido</Boton>
    </>) };
  }
  // Los puntitos: cuenta, datos, avisos y recorrido (los que le tocan).
  const etapas = [...(pendientes ? [] : ['cuenta']), ...(datosAceptados ? [] : ['datos']), ...(avisosPendientes() ? ['avisos'] : []), ...(ofrecerRecorrido ? ['recorrido'] : [])];
  const enEtapa = Math.max(0, etapas.indexOf(['datos', 'avisos', 'recorrido'].includes(paso) ? paso : 'cuenta'));

  if (paso === 'nada') return null;
  return (
    <VentanaMarca data-cuenta-v2={paso} paso={enEtapa} pasos={etapas.length} simbolo={v.simbolo} titulo={v.titulo} texto={v.texto} sinIcono={paso === 'entrar'}
      esquina={paso === 'entrada'} etapa={paso === 'entrada' && appInstalada() ? [2, 3] : null}>
      {v.cuerpo}
    </VentanaMarca>
  );
}

// La invitación al recorrido sale una sola vez (después queda en la
// configuración del Dash, «Recorrido de la app»).
const CLAVE_OFRECIDO = 'mt:recorridoOfrecido';
const recorridoOfrecido = () => { try { return !!localStorage.getItem(CLAVE_OFRECIDO); } catch (e) { return true; } };
const marcarOfrecido = () => { try { localStorage.setItem(CLAVE_OFRECIDO, '1'); } catch (e) {} };

function avisosPendientes() {
  try { return typeof Notification !== 'undefined' && Notification.permission === 'default' && 'serviceWorker' in navigator; } catch (e) { return false; }
}

const alerta = { marginTop: 10, padding: '10px 14px', borderRadius: 12, background: 'rgba(242,201,76,0.2)', color: '#7A5A00', fontSize: 14, fontWeight: 650, lineHeight: 1.4 };
