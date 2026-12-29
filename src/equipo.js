// Con qué teléfono y navegador abre la app (dic 2026). El coach lo ve en el
// CRM para saber a quién le puede salir la app oscurecida (navegador de
// Samsung con el teléfono en modo oscuro). Solo marca, navegador y si está en
// modo oscuro: nada que identifique al aparato.
const nav = () => (typeof navigator !== 'undefined' ? navigator : {});
export function leerEquipo(ua = nav().userAgent || '', modelo = '', oscuro = false) {
  const samsung = /SamsungBrowser/i.test(ua);
  const marca = /iPhone|iPad|iPod/i.test(ua) ? 'iPhone'
    : samsung || /^(SM|GT)-|samsung|galaxy/i.test(modelo) || /\b(SM|GT)-[A-Z0-9]+/.test(ua) ? 'Samsung'
      : /Android/i.test(ua) ? 'Android' : 'Computador';
  const navegador = samsung ? 'Samsung' : /Edg/i.test(ua) ? 'Edge' : /OPR|Opera/i.test(ua) ? 'Opera' : /Firefox|FxiOS/i.test(ua) ? 'Firefox'
    : /Chrome|CriOS/i.test(ua) ? 'Chrome' : /Safari|iPhone|iPad/i.test(ua) ? 'Safari' : 'Otro';
  return { marca, navegador, oscuro: !!oscuro };
}
let modelo = '';
// Chrome ya no dice el modelo en su firma: hay que pedírselo aparte.
try { nav().userAgentData?.getHighEntropyValues?.(['model']).then(x => { modelo = String(x?.model || ''); }).catch(() => {}); } catch (e) {}
export const equipo = () => {
  let oscuro = false; try { oscuro = window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) {}
  return leerEquipo(undefined, modelo, oscuro);
};
