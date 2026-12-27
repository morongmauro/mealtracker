// ¿Se pide instalar la app antes de la cuenta? (InstalarPrimero.jsx). Va
// aparte para que la app no cargue la ventana entera solo para saberlo.
import { esIphone, esAndroid, appInstalada } from './InstalarApp.jsx';
import { enVerComo } from './verComo.js';

export const CLAVE_SALTO = 'mt:seguirNavegador';
const saltado = () => { try { return sessionStorage.getItem(CLAVE_SALTO) === '1'; } catch (e) { return false; } };

// Solo en teléfonos, en el navegador, sin la app instalada, sin «ver como
// cliente» y si no eligió seguir en el navegador en esta visita.
export const pedirInstalarPrimero = () => (esIphone() || esAndroid()) && !appInstalada() && !enVerComo() && !saltado();

// El navegador de Samsung oscurece las páginas cuando el teléfono está en modo
// oscuro, aunque la app diga que es clara. Chrome la respeta: se instala desde
// ahí. El enlace abre Chrome directo; si no lo tiene, vuelve a esta página.
export const enSamsung = () => typeof navigator !== 'undefined' && /SamsungBrowser/i.test(navigator.userAgent || '');
export const SALTO_CHROME = 'desdeSamsung';
export const enlaceChrome = () => {
  const u = `${location.host}/?${SALTO_CHROME}=1`;
  return `intent://${u}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(`${location.protocol}//${u}`)};end`;
};
