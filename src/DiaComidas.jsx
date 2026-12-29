// ─────────────────────────────────────────────────────────────────────────
// EL DÍA POR COMIDAS · Hoy de Alimentación (visual nueva)
//
// El día ya viene armado en sus cuatro momentos: Desayuno, Almuerzo, Cena y
// Snacks. Así la pantalla nunca se ve vacía: es una lista para llenar. Cada
// «+» abre el chat con la comida ya puesta («Almuerzo: …»); lo registrado
// aparece debajo de su momento con sus alimentos, calorías y macros. Al
// final, el atajo para dictar todo el día de una vez.
// ─────────────────────────────────────────────────────────────────────────
import { Total, Corta, entero } from './ComidaUI.jsx';
import React, { useState } from 'react';
import { CaretDown, Sun, SunHorizon, Moon, Cookie, Plus, Microphone, PencilSimple, ArrowCounterClockwise } from '@phosphor-icons/react';
import { TEXT, TEXT_MUTED, TEXT_LIGHT } from './theme.js';
import { enPrueba } from './vistaApp.js';

export const MOMENTOS = [
  { k: 'desayuno', nombre: 'Desayuno', Icono: Sun },
  { k: 'almuerzo', nombre: 'Almuerzo', Icono: SunHorizon },
  { k: 'cena', nombre: 'Cena', Icono: Moon },
  { k: 'snack', nombre: 'Snacks', Icono: Cookie },
];
const VERDE = '#2F7F45';
export const momentoDe = (meal) => {
  const m = String(meal || '').toLowerCase();
  if (/desayun/.test(m)) return 'desayuno';
  if (/almuerz|comida|lunch/.test(m)) return 'almuerzo';
  if (/cena|dinner/.test(m)) return 'cena';
  if (/snack|merienda|onces|colaci/.test(m)) return 'snack';
  return null;
};

// La comida de cada hora del día (la misma para la pregunta de Hoy y las
// recetas): desayuno antes de las 10:30, almuerzo hasta las 15:30, snack
// hasta las 18:00 y cena desde las 18:00.
export const ORDEN_DIA = ['desayuno', 'almuerzo', 'snack', 'cena'];
export function comidaDeHora(ahora) {
  const min = ahora.getHours() * 60 + ahora.getMinutes();
  return min < 630 ? 'desayuno' : min < 930 ? 'almuerzo' : min < 1080 ? 'snack' : 'cena';
}

// La comida que toca por la hora, si todavía no está registrada (o null):
// almuerzo de 11:30 a 14:00 y cena de 18:00 a 21:00. La usan la tarjeta de
// esa comida (aquí) y la invitación al recetario (InvitaReceta.jsx).
export function comidaEnHora(ahora, entries = []) {
  const min = ahora.getHours() * 60 + ahora.getMinutes();
  const slot = min >= 690 && min < 840 ? 'almuerzo' : min >= 1080 && min < 1260 ? 'cena' : null;
  if (!slot) return null;
  if (entries.some(e => momentoDe(e.meal) === slot)) return null;
  return slot;
}

// «Igual que ayer»: si ayer registró esa misma comida, se repite con un toque
// (lo mismo que «Repetir ayer» del chat, pero de la comida que toca).
export function igualQueAyer(ayer = [], k) {
  const lista = (Array.isArray(ayer) ? ayer : []).filter(e => momentoDe(e.meal) === k && (e.items || []).length);
  if (!lista.length) return null;
  const nombres = lista.flatMap(e => (e.items || []).map(it => it.name)).filter(Boolean);
  return { lista, kcal: Math.round(lista.reduce((a, e) => a + (Number(e.kcal) || 0), 0)),
    texto: nombres.slice(0, 3).join(', ') + (nombres.length > 3 ? '…' : '') };
}
function IgualQueAyer({ rep, alRepetir }) {
  if (!rep || !alRepetir) return null;
  return (
    <div data-igual-ayer style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10, padding: '11px 12px 11px 14px', borderRadius: 20, background: '#F2F1EC' }}>
      <ArrowCounterClockwise size={18} weight="bold" color={VERDE} style={{ flex: 'none' }} />
      <span style={{ flex: 1, minWidth: 0, fontSize: 14.5, color: '#3A3A3C', lineHeight: 1.3 }}>
        <b style={{ display: 'block', color: TEXT }}>Igual que ayer</b>
        <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{rep.kcal} kcal · {rep.texto}</span>
      </span>
      <button type="button" data-igual-ayer-anotar onClick={() => alRepetir(rep.lista)} style={{ flex: 'none', minHeight: 40, padding: '0 16px', border: 'none', borderRadius: 999,
        background: '#2F7F45', color: '#fff', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>Anotar</button>
    </div>
  );
}

const TARJETA = { background: '#FFFFFF', borderRadius: 20, boxShadow: '0 1px 2px rgba(40,40,30,0.05), 0 8px 24px rgba(60,60,40,0.07)' };

// Lo registrado en un momento, con el mismo estilo de la respuesta del chat.
// La hora y las calorías van en el encabezado del momento; aquí solo se
// repiten si en ese momento comió más de una vez.
function Registro({ e, varias = false }) {
  return (
    <div data-comida-hoy>
      {varias && <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, paddingTop: 8 }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: TEXT_MUTED }}>{e.time || ''}</span><Total kcal={e.kcal} chico />
      </div>}
      <Corta e={e} />
    </div>
  );
}

// Lo registrado hoy, por momentos (o todos los momentos, en la vista de antes).
function ListaDelDia({ momentosLista, por, otras, primeroVacio, alAgregar }) {
  return (
    <div style={{ ...TARJETA, padding: '6px 14px 6px' }}>
      {momentosLista.map((m, i) => {
        const lista = por[m.k];
        const kcal = lista.reduce((a, e) => a + (Number(e.kcal) || 0), 0);
        return (
          <div key={m.k} data-momento={m.k} data-registrado={lista.length ? '1' : undefined} style={{ borderTop: i ? '1px solid #F0EEE8' : 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0' }}>
              <span aria-hidden="true" style={{ width: 34, height: 34, borderRadius: 12, flex: 'none', display: 'grid', placeItems: 'center', background: lista.length ? 'rgba(70,150,90,0.14)' : '#F2F1EC', color: lista.length ? VERDE : '#68686D' }}>
                <m.Icono size={18} weight={lista.length ? 'fill' : 'regular'} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 17, fontWeight: 800, color: TEXT, letterSpacing: '-0.01em' }}>{m.nombre}</div>
                <div style={{ fontSize: 14, fontWeight: lista.length ? 600 : 500, color: TEXT_MUTED, marginTop: 1 }}>
                  {lista.length ? (lista.length === 1 ? lista[0].time || '' : `${lista.length} registros`)
                    : primeroVacio && primeroVacio.k === m.k ? 'Toca + para registrarlo' : '—'}
                </div>
              </div>
              {lista.length > 0 && <Total kcal={kcal} chico />}
              {/* Se ve un círculo de 34 px; se toca en 44 (lo que pide Apple). */}
              <button type="button" data-agregar-momento={m.k} onClick={() => alAgregar && alAgregar(m)} aria-label={`Registrar ${m.nombre.toLowerCase()}`}
                style={{ width: 44, height: 44, margin: -5, borderRadius: 99, flex: 'none', border: 'none', cursor: 'pointer', display: 'grid', placeItems: 'center', background: 'none', padding: 0, color: TEXT }}>
                <span aria-hidden="true" style={{ width: 34, height: 34, borderRadius: 99, display: 'grid', placeItems: 'center', background: '#FFFFFF', boxShadow: 'inset 0 0 0 1.6px #D1D1D6' }}>
                  <Plus size={16} weight="bold" />
                </span>
              </button>
            </div>
            {lista.map(e => <Registro key={e.id} e={e} varias={lista.length > 1} />)}
          </div>
        );
      })}
      {otras.length > 0 && (
        <div data-momento="otras" style={{ borderTop: '1px solid #F0EEE8', padding: '10px 0 2px' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: TEXT_MUTED, marginBottom: 6 }}>Otras comidas</div>
          {otras.map(e => <Registro key={e.id} e={e} varias />)}
        </div>
      )}
    </div>
  );
}

// ── «Lo que llevas hoy»: cada comida en dos líneas ──
// Cerrada dice cuál fue, cuánto sumó y qué comió; se abre al tocarla, con sus
// alimentos y sus macros. La última queda abierta: es la que acaba de anotar.
const hora12 = (t) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim());
  if (!m) return t || '';
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'a. m.' : 'p. m.'}`;
};
const enMinutos = (t) => {
  const m = /(\d{1,2}):(\d{2})\s*([ap])?/i.exec(String(t || ''));
  if (!m) return 9999;
  const h = Number(m[1]);
  return ((m[3] ? (h % 12) + (/p/i.test(m[3]) ? 12 : 0) : h) * 60) + Number(m[2]);
};
const minuscula = (s) => (/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const enFrase = (n) => {
  const l = n.filter(Boolean).map((x, i) => (i ? minuscula(String(x)) : String(x)));
  return l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} ${/^h?i(?![aeo])/i.test(l[l.length - 1]) ? 'e' : 'y'} ${l[l.length - 1]}`;
};
const suma = (l, k) => l.reduce((a, e) => a + (Number(e[k]) || 0), 0);
const RAYA = '1px solid #EAE6DC';

function Lineas({ items = [] }) {
  return items.map((it, i) => (
    <div key={i} data-alimento style={{ display: 'flex', alignItems: 'baseline', gap: 10, fontSize: 15.5, lineHeight: 1.3, color: TEXT, padding: '4.5px 0' }}>
      <span style={{ flex: 1, minWidth: 0, fontWeight: 500, overflowWrap: 'anywhere' }}>{it.name}{it.amount ? <span style={{ fontSize: 14.5, color: TEXT_MUTED }}> {it.amount}</span> : null}</span>
      <span style={{ flex: 'none', fontSize: 15, color: TEXT_MUTED }}>{entero(it.kcal)}</span>
    </div>
  ));
}

function ComidaPlegable({ m, lista, abierta, alAbrir, alAgregar, primera }) {
  const varias = lista.length > 1;
  const AL = { desayuno: 'al desayuno', almuerzo: 'al almuerzo', cena: 'a la cena', snack: 'a los snacks' };
  return (
    <div data-momento={m.k} data-registrado="1" data-abierta={abierta ? '1' : undefined} style={{ borderTop: primera ? 0 : RAYA }}>
      <button type="button" data-comida-plegar={m.k} aria-expanded={abierta} onClick={alAbrir} style={{ width: '100%', border: 0, background: 'none', padding: abierta ? '15px 0 8px' : '15px 0', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', color: TEXT }}>
        <span style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <span style={{ flex: 1, minWidth: 0, fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2 }}>{m.nombre}</span>
          <Total kcal={suma(lista, 'kcal')} chico />
          <CaretDown aria-hidden="true" size={16} weight="bold" color="#8A8781" style={{ flex: 'none', alignSelf: 'center', transform: abierta ? 'rotate(180deg)' : 'none', transition: 'transform .2s ease' }} />
        </span>
        <span data-comida-resumen style={{ display: 'block', fontSize: 15, lineHeight: 1.35, color: TEXT_MUTED, marginTop: 3, paddingRight: 24, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {abierta ? (varias ? `${lista.length} registros` : hora12(lista[0].time)) : enFrase(lista.flatMap(e => (e.items || []).map(it => it.name))) || hora12(lista[0].time)}
        </span>
      </button>
      {abierta && (
        <div>
          {lista.map((e, i) => (
            <div key={e.id} data-comida-hoy style={{ marginTop: varias && i ? 10 : 0 }}>
              {varias && <div style={{ fontSize: 14, fontWeight: 600, color: TEXT_MUTED, padding: '2px 0 1px' }}>{hora12(e.time)}</div>}
              <Lineas items={e.items} />
            </div>
          ))}
          <div data-macros-comida style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginTop: 10, paddingTop: 12, borderTop: RAYA }}>
            {[['p', 'Proteína'], ['c', 'Carbos'], ['g', 'Grasas']].map(([k, t]) => (
              <span key={k} style={{ fontSize: 14, lineHeight: 1.3, color: TEXT_MUTED }}><b style={{ display: 'block', fontSize: 17, fontWeight: 750, letterSpacing: '-0.02em', color: TEXT }}>{entero(suma(lista, k))} g</b>{t}</span>
            ))}
          </div>
          <button type="button" data-agregar-momento={m.k} onClick={() => alAgregar && alAgregar(m)} style={{ display: 'flex', alignItems: 'center', gap: 6, minHeight: 48, padding: 0, marginTop: 4, border: 0, background: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 15.5, fontWeight: 700, color: '#2F6CC4' }}>
            <Plus size={15} weight="bold" />Añadir {AL[m.k]}
          </button>
        </div>
      )}
    </div>
  );
}

function ListaPlegable({ momentosLista, por, otras, alAgregar }) {
  const orden = [...momentosLista].sort((a, b) => Math.min(...por[a.k].map(e => enMinutos(e.time))) - Math.min(...por[b.k].map(e => enMinutos(e.time))));
  const ultima = [...momentosLista].sort((a, b) => Math.max(...por[b.k].map(e => enMinutos(e.time))) - Math.max(...por[a.k].map(e => enMinutos(e.time))))[0];
  // undefined: nadie ha tocado, manda la última; null: las cerró todas.
  const [abierta, setAbierta] = useState(undefined);
  const cual = abierta === undefined ? ultima && ultima.k : abierta;
  return (
    <div data-lista-plegable style={{ ...TARJETA, borderRadius: 26, padding: '2px 18px' }}>
      {orden.map((m, i) => <ComidaPlegable key={m.k} m={m} lista={por[m.k]} primera={!i} abierta={cual === m.k} alAbrir={() => setAbierta(cual === m.k ? null : m.k)} alAgregar={alAgregar} />)}
      {otras.length > 0 && (
        <div data-momento="otras" style={{ borderTop: orden.length ? RAYA : 0, padding: '14px 0 8px' }}>
          <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em', color: TEXT }}>Otras comidas</div>
          {otras.map(e => <Registro key={e.id} e={e} varias />)}
        </div>
      )}
    </div>
  );
}

export default function DiaComidas({ entries = [], alAgregar, alDictar, debajo = null, ayer = [], alRepetir = null }) {
  const por = { desayuno: [], almuerzo: [], cena: [], snack: [] };
  const otras = [];
  entries.forEach(e => { const k = momentoDe(e.meal); if (k) por[k].push(e); else otras.push(e); });
  // El primer momento sin nada es el que invita: «Toca + para registrarlo».
  const primeroVacio = MOMENTOS.find(m => !por[m.k].length);
  // Vista en prueba: lo que toca registrar ahora es la protagonista, arriba,
  // con el dictado a mano; el atajo de abajo ya no hace falta.
  // Qué pregunta la tarjeta: la comida de esta hora, la misma de las recetas
  // de abajo (una sola regla, ver comidaDeHora). Si ya está anotada, no
  // pregunta nada (no pide la cena a mediodía). Lo de antes que falte
  // (desayuno o almuerzo) queda como pendiente en una línea.
  const deHora = comidaDeHora(new Date());
  const prota = enPrueba() && !por[deHora].length ? MOMENTOS.find(m => m.k === deHora) : null;
  const atras = enPrueba() ? ORDEN_DIA.slice(0, ORDEN_DIA.indexOf(deHora)).filter(k => k !== 'snack' && !por[k].length).map(k => MOMENTOS.find(m => m.k === k)) : [];
  const pendiente = atras.length > 0 && (
    <button type="button" data-comida-pendiente={atras[0].k} onClick={() => alAgregar && alAgregar(atras[0])}
      style={{ ...TARJETA, width: '100%', marginTop: 14, border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
        display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', minHeight: 48 }}>
      <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 99, background: '#F2C94C', flex: 'none' }} />
      <span style={{ flex: 1, fontSize: 14, fontWeight: 600, color: TEXT_MUTED }}>{atras.map(x => x.nombre).join(' y ')} sin anotar</span>
      <span style={{ fontSize: 14, fontWeight: 800, color: VERDE }}>Anotar</span>
    </button>
  );
  // Vista en prueba (maqueta A): una sola caja. La pregunta de lo que toca
  // va arriba; abajo solo sale lo que YA registró (sin filas vacías que
  // repitan la invitación). Sin nada registrado, no hay lista.
  const soloRegistrado = enPrueba();
  const momentosLista = soloRegistrado ? MOMENTOS.filter(m => por[m.k].length) : MOMENTOS;
  const hayLista = momentosLista.length > 0 || otras.length > 0;
  const lista = soloRegistrado ? <ListaPlegable momentosLista={momentosLista} por={por} otras={otras} alAgregar={alAgregar} />
    : <ListaDelDia momentosLista={momentosLista} por={por} otras={otras} primeroVacio={primeroVacio} alAgregar={alAgregar} />;
  const PREGUNTA = { desayuno: '¿Qué desayunaste?', almuerzo: '¿Qué almorzaste?', cena: '¿Qué cenaste?', snack: '¿Comiste algo entre comidas?' };
  // A la hora del almuerzo o de la cena (y sin registrarla), una sola tarjeta
  // de esa comida: «¿Ya almorzaste?» para anotarla y, debajo, las recetas que
  // caben (la invitación va adentro). Lo de antes que falte (el desayuno) queda
  // como pendiente en una línea, no como otra pregunta: antes, a mediodía,
  // preguntaba el desayuno y justo debajo ofrecía el almuerzo.
  const enHora = prota ? comidaEnHora(new Date(), entries) : null;
  if (enHora) {
    const m = MOMENTOS.find(x => x.k === enHora);
    const YA = { almuerzo: '¿Ya almorzaste?', cena: '¿Ya cenaste?' };
    return (
      <div data-dia-comidas>
        {pendiente}
        <div data-prota-comida data-comida-en-hora={enHora} style={{ ...TARJETA, borderRadius: 28, padding: 18, marginTop: atras.length ? 12 : 14, boxShadow: '0 16px 44px rgba(31,31,31,0.20)' }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: TEXT, letterSpacing: '-0.01em' }}>{m.nombre}</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: TEXT, marginTop: 10 }}>{YA[enHora]}</div>
          <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
            <button type="button" data-prota-dictar onClick={alDictar} style={{ flex: 1, height: 48, border: 'none', borderRadius: 999, background: '#F1F2F4', color: TEXT, fontFamily: 'inherit', fontSize: 15.5, fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer' }}><Microphone size={18} weight="fill" />Dictar</button>
            <button type="button" data-prota-escribir onClick={() => alAgregar && alAgregar(m)} aria-label={`Escribir ${m.nombre.toLowerCase()}`} style={{ flex: 1, height: 48, border: 'none', borderRadius: 999,
              background: '#2F7F45', color: '#fff', fontFamily: 'inherit', fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer' }}><PencilSimple size={17} weight="bold" />Escribir</button>
          </div>
          <IgualQueAyer rep={igualQueAyer(ayer, enHora)} alRepetir={alRepetir} />
          {debajo && React.isValidElement(debajo) ? React.cloneElement(debajo, { dentro: true }) : debajo}
        </div>
        {hayLista && <h2 data-titulo-comidas style={{ fontSize: 22, fontWeight: 750, color: TEXT, letterSpacing: '-0.02em', margin: '18px 2px 10px' }}>Lo que llevas hoy</h2>}
        {hayLista && lista}
      </div>
    );
  }
  return (
    <div data-dia-comidas>
      {pendiente}
      {prota && (
        <div data-prota-comida style={{ ...TARJETA, borderRadius: 28, padding: 18, marginTop: atras.length ? 12 : 14, boxShadow: '0 16px 44px rgba(31,31,31,0.20)' }}>
          <div style={{ fontSize: 22, fontWeight: 800, color: TEXT, letterSpacing: '-0.02em' }}>{PREGUNTA[prota.k]}</div>
          <div style={{ height: 16 }} />
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" data-prota-dictar onClick={alDictar} style={{ flex: 1, height: 52, border: 'none', borderRadius: 999, background: '#F1F2F4', color: TEXT, fontFamily: 'inherit', fontSize: 16, fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer' }}><Microphone size={19} weight="fill" />Dictar</button>
            {/* Escribir (verde, el principal) abre el chat con el teclado listo y el
                momento puesto; Dictar abre el chat con el micrófono ya prendido. */}
            <button type="button" data-prota-escribir onClick={() => alAgregar && alAgregar(prota)} aria-label={`Escribir ${prota.nombre.toLowerCase()}`} style={{ flex: 1, height: 52, border: 'none', borderRadius: 999,
              background: '#2F7F45', color: '#fff', fontFamily: 'inherit', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer' }}><PencilSimple size={18} weight="bold" />Escribir</button>
          </div>
          <IgualQueAyer rep={igualQueAyer(ayer, prota.k)} alRepetir={alRepetir} />
        </div>
      )}
      {/* Lo que va justo debajo de la pregunta (la invitación al recetario). */}
      {debajo}
      {hayLista && <h2 data-titulo-comidas style={{ fontSize: 22, fontWeight: 750, color: TEXT, letterSpacing: '-0.02em', margin: '18px 2px 10px' }}>{soloRegistrado ? 'Lo que llevas hoy' : 'Lo que comiste hoy'}</h2>}
      {hayLista && lista}
      {!prota && <button type="button" data-dictar-dia onClick={alDictar} style={{ ...TARJETA, width: '100%', marginTop: 10, border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
        display: 'flex', alignItems: 'center', gap: 12, padding: '12px 12px 12px 16px' }}>
        <span style={{ flex: 1 }}>
          <span style={{ display: 'block', fontSize: 15, fontWeight: 750, color: TEXT }}>¿Más rápido?</span>
          <span style={{ display: 'block', fontSize: 13, color: TEXT_MUTED, marginTop: 2 }}>Dicta todo tu día de una vez.</span>
        </span>
        <span aria-hidden="true" style={{ width: 48, height: 48, borderRadius: 99, background: TEXT, color: '#FFFFFF', display: 'grid', placeItems: 'center', flex: 'none', boxShadow: '0 2px 6px rgba(31,31,31,0.10), 0 12px 30px rgba(31,31,31,0.18)' }}>
          <Microphone size={21} weight="fill" />
        </span>
      </button>}
    </div>
  );
}
