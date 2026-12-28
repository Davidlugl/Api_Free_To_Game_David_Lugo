// Las claves tienen que coincidir con las de server/app.js
export const TOPICS = {
  cuenta: 'Problema con mi cuenta',
  juego: 'Problema con un juego',
  error: 'Error de la página',
  sugerencia: 'Sugerencia',
  otro: 'Otro',
};

export const STATUSES = {
  pendiente: 'Pendiente',
  en_proceso: 'En proceso',
  respondido: 'Respondido',
  resuelto: 'Resuelto',
};

// Respuestas rápidas del administrador: se pueden editar antes de enviar
export const QUICK_REPLIES = [
  { label: 'Recibido', text: 'Hola, gracias por escribirnos. Hemos recibido tu mensaje y lo estamos revisando.' },
  { label: 'Pedir detalles', text: 'Hola, para poder ayudarte necesitamos más detalles: ¿qué estabas haciendo y qué mensaje te apareció?' },
  { label: 'Es externo', text: 'Hola, los juegos y las compras los gestiona la página oficial de cada juego. Escribe a su soporte para que puedan ayudarte.' },
  { label: 'Solucionado', text: 'Hola, el problema ya está solucionado. Si te vuelve a pasar, contéstanos por aquí.' },
];
