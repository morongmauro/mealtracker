// Con qué teléfono y navegador abre la app (dic 2026). El coach lo ve en el
// CRM para saber a quién le puede salir la app oscurecida: algunos Android
// repintan de negro las páginas cuando el teléfono está en modo oscuro. Solo
// marca, navegador, modo oscuro y versión de la app: nada que identifique al
// aparato.
const nav = () => (typeof navigator !== 'undefined' ? navigator : {});
export function leerEquipo(ua = nav().userAgent || '', modelo = '', oscuro = false) {
  const samsung = /SamsungBrowser/i.test(ua), xiaomi = /MiuiBrowser/i.test(ua), huawei = /HuaweiBrowser/i.test(ua), m = `${modelo} ${ua}`;
  const marca = /iPhone|iPad|iPod/i.test(ua) ? 'iPhone'
    : samsung || /^(SM|GT)-|samsung|galaxy/i.test(modelo) || /\b(SM|GT)-[A-Z0-9]+/.test(ua) ? 'Samsung'
      : !/Android/i.test(ua) ? 'Computador'
        : xiaomi || /redmi|poco|xiaomi|\bMi \d/i.test(m) || /^2\d{3}[0-9A-Z]{5,}$/.test(modelo) ? 'Xiaomi' : /moto|^XT\d/i.test(modelo) ? 'Motorola' : huawei || /huawei|honor/i.test(m) ? 'Huawei u Honor'
          : /pixel/i.test(modelo) ? 'Google Pixel' : /^CPH\d|oppo|^RMX\d|realme/i.test(modelo) ? 'Oppo o Realme' : /^V2\d{3}|vivo/i.test(modelo) ? 'Vivo' : 'Otro Android';
  const navegador = samsung ? 'Samsung' : xiaomi ? 'Xiaomi' : huawei ? 'Huawei' : /Edg/i.test(ua) ? 'Edge' : /OPR|Opera/i.test(ua) ? 'Opera' : /Firefox|FxiOS/i.test(ua) ? 'Firefox'
    : /Chrome|CriOS/i.test(ua) ? 'Chrome' : /Safari|iPhone|iPad/i.test(ua) ? 'Safari' : 'Otro';
  return { marca, navegador, oscuro: !!oscuro };
}
let modelo = '';
// Chrome ya no dice el modelo en su firma: hay que pedírselo aparte.
try { nav().userAgentData?.getHighEntropyValues?.(['model']).then(x => { modelo = String(x?.model || ''); }).catch(() => {}); } catch (e) {}
// ¿El navegador está repintando páginas claras? Un cuadro escondido que pide
// «claro» sale oscuro solo cuando el repintado está encendido.
const repinta = () => {
  try {
    const e = document.createElement('div'); e.style.cssText = 'display:none;background-color:canvas;color-scheme:light'; document.body.appendChild(e);
    const c = getComputedStyle(e).backgroundColor; e.remove(); return !/255, 255, 255/.test(c);
  } catch (x) { return false; }
};
export const equipo = () => {
  let oscuro = false; try { oscuro = window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) {}
  const v = typeof __BUILD_VERSION__ !== 'undefined' ? Number(__BUILD_VERSION__) || 0 : 0;
  return { ...leerEquipo(undefined, modelo, oscuro), repinta: repinta(), version: v };
};
