/**
 * Reglas de validación de los atributos de una tarea.
 * Son funciones puras: reciben un valor y devuelven la lista de problemas
 * (vacía si todo está bien). Nunca lanzan ni modifican nada.
 */

export const MAX_TITULO = 100;
export const MAX_DESCRIPCION = 500;

/** @returns `true` si es un objeto Date con una fecha real. */
export const esFechaValida = (valor: unknown): valor is Date =>
  valor instanceof Date && !Number.isNaN(valor.getTime());

/** Valida el título: obligatorio, no vacío, hasta 100 caracteres. */
export const problemasDeTitulo = (titulo: string): readonly string[] => [
  ...(titulo.trim().length === 0 ? ['el título es obligatorio'] : []),
  ...(titulo.length > MAX_TITULO ? [`el título supera ${MAX_TITULO} caracteres`] : []),
];

/** Valida la descripción: opcional, hasta 500 caracteres. */
export const problemasDeDescripcion = (descripcion: string | null): readonly string[] =>
  descripcion !== null && descripcion.length > MAX_DESCRIPCION
    ? [`la descripción supera ${MAX_DESCRIPCION} caracteres`]
    : [];

/** Valida una fecha obligatoria. */
export const problemasDeFecha = (nombre: string, fecha: Date): readonly string[] =>
  esFechaValida(fecha) ? [] : [`${nombre} no es una fecha válida`];

/** Valida una fecha opcional (`null` es válido). */
export const problemasDeFechaOpcional = (nombre: string, fecha: Date | null): readonly string[] =>
  fecha === null ? [] : problemasDeFecha(nombre, fecha);
