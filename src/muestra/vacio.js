// Piezas del servidor que la muestra NO se lleva al teléfono: la lista de
// clientes, las llaves, los relojes, los avisos push. vite.config.js pone este
// archivo en su lugar cuando empaca la lógica del entrenamiento para la muestra.
const nada = () => null;
export default nada;
export const sesionValida = () => true;
export const leerPase = nada;
export const alertarCoach = async () => null;
export const whatsappCoach = async () => null;
export const textoNotaWhatsapp = () => '';
export const AUTHORIZED_CLIENTS = [];
export const createHmac = nada, timingSafeEqual = nada, scryptSync = nada, randomBytes = nada, randomUUID = nada;
