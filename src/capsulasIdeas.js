// Cada cápsula en una pregunta y en la idea que deja (la tarjeta de
// Aprendizaje del Dash). Las ideas son las mismas del resumen de cada cápsula
// en el centro de recursos (capsulas/nuevas.js y nuevas2.js).
export const IDEAS = {
  'ent-01-capacidades': ['¿Sabes cuál capacidad te está frenando?', 'La capacidad más rezagada es la que te pone el techo.'],
  'ent-02-crece-musculo': ['¿Qué hace crecer el músculo de verdad?', 'El músculo crece por la tensión de series exigentes, no por el cansancio.'],
  'ent-03-lenguaje-rutina': ['¿Qué cambias cuando te estancas?', 'Cuando te estancas, mueves una variable a la vez.'],
  'ent-04-subir-peso': ['¿Sabes cuándo te toca subir el peso?', 'Sube cuando cierras el tope del rango en todas las series.'],
  'ent-05-orden-sesion': ['¿Qué recortas si hoy tienes poco tiempo?', 'Si te falta tiempo, recorta por el final, nunca por el principio.'],
  'ent-06-entiende-rutina': ['¿Qué tan duro deberías entrenar?', 'Tu zona de trabajo suele estar en RPE 7 a 8, o RIR 2 a 3.'],
  'nut-07-cada-macro': ['¿Cuál macro va primero?', 'La proteína va primero: 1,6 a 2,2 g por kilo de peso.'],
  'nut-08-grasa-y-musculo': ['¿Qué tan rápido te conviene bajar de peso?', 'En déficit, baja entre 0,5 y 1 % de tu peso por semana.'],
  'nut-09-comer-sin-pesar': ['¿Cómo mides tu comida sin báscula?', 'Tu mano mide la cantidad: palma de proteína, puño de carbohidrato.'],
  'bie-10-dormir-mejor': ['¿Qué es lo más fácil para dormir mejor?', 'Acostarte y levantarte a horas parecidas es la palanca más barata.'],
  'bie-11-muevete-fuera': ['¿Cuántos pasos al día te sirven?', 'Se mide con los pasos: 8.000 a 10.000 antes de los 60 años.'],
  'ent-12-fases-repeticion': ['¿En cuántos segundos debes bajar el peso?', 'Bajar en 2 a 3 segundos mantiene la tensión: no dejes caer el peso.'],
  'ent-13-dolor-bueno-malo': ['¿Ese dolor es normal o hay que parar?', 'Dolor punzante, en la articulación o que empeora: para y avísame.'],
  'ent-14-respirar-al-levantar': ['¿Cuándo tomas aire al levantar pesado?', 'Antes de cada repetición pesada: aire a la barriga y abdomen firme.'],
  'ent-15-graba-tu-video': ['¿Desde dónde te grabas para que te corrija?', 'De lado o en diagonal (45°) se ve casi todo lo importante.'],
  'nut-16-peso-sube-baja': ['¿Por qué hoy pesas más que ayer?', 'Agua, sal, carbohidratos, comida y ciclo mueven la báscula.'],
  'ent-17-calentamiento': ['¿Qué calentamiento sí te sirve?', 'Series de aproximación en el primer ejercicio: poco peso que va subiendo.'],
  'ent-18-descanso-series': ['¿Cuánto debes descansar entre series?', 'En los ejercicios grandes, 2 a 3 minutos entre series.'],
  'ent-19-semana-descarga': ['¿Por qué a veces te toca entrenar menos?', 'La fatiga se acumula aunque no la notes; la descarga la limpia.'],
  'ent-20-cardio-y-pesas': ['¿El cardio te quita músculo?', 'El cardio no te quita músculo si lo dosificas.'],
  'ent-21-poco-tiempo': ['¿Qué haces si faltaste a un entreno?', 'Si faltaste, retoma la sesión que te tocaba; nunca dos el mismo día.'],
  'nut-22-comer-fuera': ['¿Cómo comes fuera sin salirte del plan?', 'En el restaurante: proteína primero, verdura y un solo carbohidrato.'],
  'nut-23-hambre-saciedad': ['¿Es hambre o es antojo?', 'El antojo llega de golpe; el hambre real, de a poco.'],
  'nut-24-agua-y-sal': ['¿Cómo sabes si tomas suficiente agua?', 'Orina amarillo claro: vas bien.'],
  'bie-25-estres-progreso': ['¿Debes entrenar en una semana difícil?', 'En semanas difíciles, entrena más corto y con más margen, pero entrena.'],
  'bie-26-ciclo-menstrual': ['¿Puedes entrenar con el periodo?', 'Puedes entrenar en todas las fases de tu ciclo.'],
  'bie-27-semana-mala': ['¿Una semana mala borra tu progreso?', 'Una semana mala no borra meses de trabajo; un mes sí.'],
};

// La portada de cada una (la del hombre, donde la hay, si su ficha dice M).
const PORTADAS = 'https://centrorecursosentrenametodo.vercel.app/capsulas/portadas/mini/';
const CON_HOMBRE = ['bie-11-muevete-fuera', 'ent-01-capacidades', 'ent-02-crece-musculo', 'ent-12-fases-repeticion', 'ent-13-dolor-bueno-malo', 'ent-14-respirar-al-levantar', 'ent-15-graba-tu-video', 'ent-17-calentamiento', 'ent-18-descanso-series', 'nut-08-grasa-y-musculo'];
export const portada = (id) => { let sx = null; try { sx = localStorage.getItem('mt:sexo'); } catch (e) {} return `${PORTADAS}${id}${sx === 'M' && CON_HOMBRE.includes(id) ? '-h' : ''}.jpg?v=20261202b`; };
