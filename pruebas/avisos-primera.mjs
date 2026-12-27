// El paso «Activa tus avisos» de la primera vez: si el teléfono no muestra la
// pregunta de permiso, no se queda en «Un momento…» sin salida.
//   node pruebas/avisos-primera.mjs
import { createRequire } from 'module';
import path from 'node:path';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(import.meta.dirname, '..');
let mal = 0; const ok = (n, c, x = '') => { console.log(`  ${c ? 'ok ' : 'MAL'}  ${n}${c ? '' : '  ' + x}`); if (!c) mal++; };
const mini = { name: 'mini', configureServer(s) { s.middlewares.use('/__avisos', async (q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(await s.transformIndexHtml('/__avisos', '<div id="root"></div><script type="module" src="/@id/virtual:avisos"></script>')); }); },
  resolveId: id => (id === 'virtual:avisos' ? '\0virtual:avisos' : null),
  load: id => (id === '\0virtual:avisos' ? `import React from 'react'; import { createRoot } from 'react-dom/client'; import C from '/src/CuentaV2.jsx';
    createRoot(document.getElementById('root')).render(React.createElement(C, { nombre: 'Ana', pendientes: true, datosAceptados: true, alActivarAvisos: () => window.__permiso(), alRecorrido: () => {}, alListo: () => { window.__listo = 1; } }));` : null) };
const srv = await createServer({ root, configFile: false, logLevel: 'error', plugins: [react(), mini], cacheDir: 'node_modules/.avisos2', server: { port: 5262, strictPort: true, hmr: false } });
await srv.listen(); const b = await chromium.launch();
const caso = async (permiso, f) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); await ctx.addInitScript(`Object.defineProperty(Notification,'permission',{configurable:true,get:()=>'default'});window.__permiso=${permiso};`); const p = await ctx.newPage(); p.setDefaultTimeout(20000); await p.goto('http://localhost:5262/__avisos'); await f(p); await ctx.close(); };
try {
  await caso('() => new Promise(r => { window.__responde = r; })', async p => {
    const boton = p.locator('[data-activar-avisos]'); await boton.click(); await p.waitForTimeout(400);
    ok('al tocar, espera la respuesta del teléfono', /Un momento/.test(await boton.innerText()));
    await p.locator('[data-sin-pregunta]').waitFor({ timeout: 8000 });
    ok('si la pregunta no aparece, dice qué hacer y deja intentar de nuevo', /Permitir/.test(await p.locator('[data-sin-pregunta]').innerText()) && /Intentar de nuevo/.test(await boton.innerText()) && await boton.isEnabled());
    if (process.env.FOTOS_DIR) await p.screenshot({ path: `${process.env.FOTOS_DIR}/avisos.png` });
    await p.getByRole('button', { name: 'Ahora no' }).click(); await p.locator('[data-empezar-recorrido]').waitFor();
    ok('«Ahora no» lo deja seguir', true);
    await p.evaluate(() => window.__responde(true)); await p.waitForTimeout(300);
    ok('una respuesta tardía no lo saca de donde va', (await p.locator('[data-empezar-recorrido]').count()) === 1 && !(await p.evaluate(() => window.__listo)));
  });
  await caso('() => Promise.resolve(true)', async p => { await p.locator('[data-activar-avisos]').click(); await p.locator('[data-empezar-recorrido]').waitFor(); ok('si acepta, sigue de una', true); });
} catch (e) { ok('se cortó: ' + e.message.split('\n').slice(0, 3).join(' | '), false); }
await b.close(); await srv.close(); console.log(mal ? `${mal} MAL` : 'todo bien'); process.exit(mal ? 1 : 0);
