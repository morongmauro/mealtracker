import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { build as empacar } from 'esbuild';

// Sello único por build. Se publica en /version.json Y se incrusta en el
// bundle (__BUILD_VERSION__): la app compara su propio sello contra el del
// servidor para auto-actualizarse sin pedirle refresh al usuario (main.jsx).
const buildVersion = `${Date.now()}`;

// En desarrollo no está Vercel: /manifest-app.json sirve public/manifest.json.
function manifestAppPlugin() {
  return {
    name: 'manifest-app',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url && req.url.split('?')[0] === '/manifest-app.json') { req.url = '/manifest.json'; }
        next();
      });
    },
  };
}

// EL ESTILO DE LA APP, TAMBIÉN EN APRENDIZAJE. El centro de recursos es otra
// página (dentro de un iframe), así que nada de lo que se ajusta aquí le
// llegaba: cada regla se copiaba a mano y se quedaba atrás. /estilo-app.js es
// src/estiloCentro.js empacado con las MISMAS reglas de la app; el centro lo
// carga al abrir. Cambiar una regla aquí la cambia en los dos sitios.
function estiloAppPlugin() {
  const armar = async () => (await empacar({ entryPoints: ['src/estiloCentro.js'], bundle: true, format: 'iife', target: 'es2019', minify: true, write: false })).outputFiles[0].text;
  return {
    name: 'estilo-app',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || req.url.split('?')[0] !== '/estilo-app.js') return next();
        res.setHeader('Content-Type', 'text/javascript'); res.end(await armar());
      });
    },
    async generateBundle() { this.emitFile({ type: 'asset', fileName: 'estilo-app.js', source: await armar() }); },
  };
}

// LA MUESTRA corre en el teléfono la misma lógica de api/training.js. Lo que no
// debe salir del servidor (la lista de clientes, las cuentas, los relojes, los
// avisos push, las llaves) se cambia aquí por piezas vacías.
function muestraPlugin() {
  const VACIO = new URL('./src/muestra/vacio.js', import.meta.url).pathname;
  const deApi = (f) => /\/api\/[\w-]+\.js$/.test(String(f || '').split('?')[0]);
  const FUERA = /^(web-push|node:crypto|crypto|\.\/(_clients|authorize|_verComo|_ver-como|_relojes|_bitacora|_recordatorios|_uso|_alerta|_whatsapp)\.js)$/;
  return {
    name: 'muestra',
    enforce: 'pre',
    resolveId(id, quien) { return deApi(quien) && FUERA.test(id) ? VACIO : null; },
    transform(codigo, id) {
      if (!deApi(id)) return null;
      return { code: `const __env = { CRM_SUPABASE_URL: 'https://muestra.local', CRM_SUPABASE_SERVICE_KEY: 'muestra', ENCUESTA_DESDE: '2999-01-01' };\n${codigo.replace(/\bprocess\.env\b/g, '__env')}`, map: null };
    },
  };
}

// La capa «siempre clara» (src/claro-fijo.js) va dentro del HTML: tiene que
// correr antes de que se pinte nada y funcionar sin señal.
function claroFijoPlugin() {
  return { name: 'claro-fijo', transformIndexHtml: { order: 'pre', handler: (html) => html.replace('<!-- claro-fijo -->', () => `<script>${readFileSync(new URL('./src/claro-fijo.js', import.meta.url), 'utf8')}</script>`) } };
}

function buildVersionPlugin() {
  return {
    name: 'build-version-json',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version: buildVersion, builtAt: new Date().toISOString() }),
      });
    },
  };
}

// La entrada animada (index.html) arranca apenas se abre la app. Si el código
// de la app se ejecuta mientras se dibuja el ícono, el teléfono se ocupa y la
// animación se traba a la mitad. Este plugin hace que el código y los estilos
// se DESCARGUEN desde el primer instante (modulepreload / preload) pero se
// EJECUTEN cuando el ícono y el nombre ya entraron (~2 s desde que arrancó). Sin
// entrada (recargas, otros clientes) se cargan al tiro, como siempre. Los
// estilos van antes que el código, para que la app nunca se vea sin estilo.
function entradaSinTrabasPlugin() {
  return {
    name: 'entrada-sin-trabas',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const js = html.match(/<script type="module" crossorigin src="([^"]+)"><\/script>/);
        if (!js) return html;
        const css = [...html.matchAll(/<link rel="stylesheet" crossorigin href="([^"]+)">/g)].map(m => m[1]);
        let out = html.replace(js[0], `<link rel="modulepreload" crossorigin href="${js[1]}">`);
        css.forEach(h => { out = out.replace(`<link rel="stylesheet" crossorigin href="${h}">`, `<link rel="preload" as="style" crossorigin href="${h}">`); });
        const cargador = `<script>
(function () {
  var JS = ${JSON.stringify(js[1])}, CSS = ${JSON.stringify(css)};
  var r = document.documentElement, hecho = false;
  // La entrada corta (no es la primera del día) no se mueve: nada que trabar.
  var espera = r.classList.contains('intro-anda') && !r.classList.contains('intro-corta') ? Math.max(0, (window.__introDesde || 0) + (r.classList.contains('intro-foto') ? 1250 : 2000) - performance.now()) : 0;
  var pendientes = CSS.length;
  function codigo() {
    if (hecho) return; hecho = true;
    var s = document.createElement('script'); s.type = 'module'; s.crossOrigin = ''; s.src = JS;
    document.head.appendChild(s);
  }
  function estilos() {
    if (!CSS.length) return setTimeout(codigo, 0);
    CSS.forEach(function (h) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.crossOrigin = ''; l.href = h;
      l.onload = l.onerror = function () { if (--pendientes <= 0) codigo(); };
      document.head.appendChild(l);
    });
  }
  setTimeout(estilos, espera);
  // Por si un estilo nunca avisa: el código entra igual.
  setTimeout(codigo, espera + 4000);
})();
</script>`;
        return out.replace('</body>', `${cargador}\n</body>`);
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), claroFijoPlugin(), muestraPlugin(), manifestAppPlugin(), estiloAppPlugin(), buildVersionPlugin(), entradaSinTrabasPlugin()],
  define: {
    __BUILD_VERSION__: JSON.stringify(buildVersion),
  },
  build: {
    rollupOptions: {
      output: {
        // React en su propio trozo: no cambia entre despliegues, así el
        // teléfono lo conserva en caché y solo baja lo que sí cambió.
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'vendor-react';
          return undefined;
        },
      },
    },
  },
});
