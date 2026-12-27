// La lógica del entrenamiento es LA MISMA del servidor (api/training.js),
// corriendo en el teléfono sobre la base inventada: así la muestra siempre
// enseña la app como es hoy, sin mantener una copia aparte. vite.config.js
// (muestraPlugin) le quita lo que no debe salir del servidor.
import manejar from '../../api/training.js';

export async function pedirEntreno(cuerpo) {
  let salida = null, estado = 200;
  const res = {
    status(s) { estado = s; return res; },
    json(o) { salida = o; return res; },
    setHeader() { return res; }, end() { return res; },
  };
  const host = window.location.host;
  await manejar({ method: 'POST', query: {}, headers: { host, origin: window.location.origin }, body: cuerpo, socket: {} }, res);
  return { estado, salida };
}
