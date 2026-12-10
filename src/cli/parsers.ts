import { problemasDeDescripcion, problemasDeTitulo } from '../domain/validation';
import { Resultado, exito, fallo } from '../util/resultado';

/**
 * Parsers de entrada: funciones PURAS que convierten el texto escrito por la
 * persona en un valor válido, o explican por qué no lo es. Nunca asumen que
 * los datos son correctos.
 */

/** Resultado de interpretar un campo en una edición. */
export type Edicion<T> =
  | { readonly tipo: 'conservar' }
  | { readonly tipo: 'vaciar' }
  | { readonly tipo: 'nuevo'; readonly valor: T };

/** Acepta sólo una de las opciones válidas (sin distinguir mayúsculas). */
export const parsearOpcion = (entrada: string, validas: readonly string[]): Resultado<string> => {
  const limpia = entrada.trim().toLowerCase();
  return validas.map((v) => v.toLowerCase()).includes(limpia)
    ? exito(limpia)
    : fallo(`Opción inválida. Elegí una de: ${validas.join(', ')}`);
};

/** Acepta un entero entre `minimo` y `maximo` (ambos inclusive). */
export const parsearEnteroEnRango = (entrada: string, minimo: number, maximo: number): Resultado<number> => {
  const texto = entrada.trim();
  const numero = Number(texto);
  return /^\d+$/.test(texto) && numero >= minimo && numero <= maximo
    ? exito(numero)
    : fallo(`Ingresá un número entre ${minimo} y ${maximo}`);
};

/** Título obligatorio de hasta 100 caracteres. */
export const parsearTitulo = (entrada: string): Resultado<string> => {
  const problemas = problemasDeTitulo(entrada.trim());
  return problemas.length === 0 ? exito(entrada.trim()) : fallo(`Título inválido: ${problemas.join(', ')}`);
};

/** Descripción de hasta 500 caracteres. */
export const parsearDescripcion = (entrada: string): Resultado<string> => {
  const problemas = problemasDeDescripcion(entrada.trim());
  return problemas.length === 0 ? exito(entrada.trim()) : fallo(`Descripción inválida: ${problemas.join(', ')}`);
};

const FORMATO_FECHA = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/;

/**
 * Fecha en formato DD/MM/AAAA o DD/MM/AAAA HH:MM (hora local).
 * Rechaza fechas imposibles como 31/02/2026.
 */
export const parsearFecha = (entrada: string): Resultado<Date> => {
  const partes = FORMATO_FECHA.exec(entrada.trim());
  if (partes === null) return fallo('Formato inválido. Usá DD/MM/AAAA o DD/MM/AAAA HH:MM');
  const [dia, mes, anio, hora, minuto] = [partes[1], partes[2], partes[3], partes[4] ?? '0', partes[5] ?? '0'].map(Number) as [
    number, number, number, number, number,
  ];
  const fecha = new Date(anio, mes - 1, dia, hora, minuto);
  const coincide =
    fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia &&
    fecha.getHours() === hora && fecha.getMinutes() === minuto;
  return coincide ? exito(fecha) : fallo('Esa fecha no existe en el calendario');
};

/**
 * Interpreta una respuesta de edición:
 *  - línea vacía      → conservar el valor actual;
 *  - sólo espacios    → dejar el campo sin valor;
 *  - cualquier otra   → se parsea como valor nuevo.
 */
export const parsearEdicion = <T>(entrada: string, parser: (texto: string) => Resultado<T>): Resultado<Edicion<T>> => {
  if (entrada === '') return exito({ tipo: 'conservar' });
  if (entrada.trim() === '') return exito({ tipo: 'vaciar' });
  const resultado = parser(entrada);
  return resultado.ok ? exito({ tipo: 'nuevo', valor: resultado.valor }) : resultado;
};
