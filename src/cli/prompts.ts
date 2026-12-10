import { DIFICULTADES, Difficulty } from '../domain/Difficulty';
import { ESTADOS, TaskStatus } from '../domain/TaskStatus';
import { Resultado, exito } from '../util/resultado';
import { Consola } from './Consola';
import {
  Edicion,
  parsearDescripcion,
  parsearEdicion,
  parsearEnteroEnRango,
  parsearFecha,
  parsearOpcion,
  parsearTitulo,
} from './parsers';

/**
 * Preguntas reutilizables a la persona usuaria. Cada una repite la consulta
 * hasta recibir un valor válido (por eso usan un bucle: es la
 * estructura natural para "reintentar" y vive sólo en la capa de I/O).
 */

/** Pregunta hasta que el parser acepte la respuesta. Base de todas las demás. */
export async function pedirValidado<T>(
  consola: Consola,
  pregunta: string,
  parser: (texto: string) => Resultado<T>,
): Promise<T> {
  for (;;) {
    const resultado = parser(await consola.preguntar(pregunta));
    if (resultado.ok) return resultado.valor;
    consola.escribir(`  ✖ ${resultado.error}`);
  }
}

/** Pide una de las opciones válidas y devuelve la elegida en minúscula. */
export const pedirOpcion = (consola: Consola, validas: readonly string[], pregunta = 'Opción: '): Promise<string> =>
  pedirValidado(consola, pregunta, (t) => parsearOpcion(t, validas));

/** Pide un número entre `minimo` y `maximo`. */
export const pedirNumero = (consola: Consola, pregunta: string, minimo: number, maximo: number): Promise<number> =>
  pedirValidado(consola, pregunta, (t) => parsearEnteroEnRango(t, minimo, maximo));

/** Pide un título obligatorio. */
export const pedirTitulo = (consola: Consola, pregunta: string): Promise<string> =>
  pedirValidado(consola, pregunta, parsearTitulo);

/** Pide una descripción opcional: vacío significa "sin descripción". */
export const pedirDescripcionOpcional = (consola: Consola, pregunta: string): Promise<string | null> =>
  pedirValidado<string | null>(consola, pregunta, (t) =>
    t.trim() === '' ? exito(null) : parsearDescripcion(t),
  );

/** Pide una fecha opcional: vacío significa "sin vencimiento". */
export const pedirFechaOpcional = (consola: Consola, pregunta: string): Promise<Date | null> =>
  pedirValidado<Date | null>(consola, pregunta, (t) =>
    t.trim() === '' ? exito(null) : parsearFecha(t),
  );

/** Muestra las dificultades numeradas y pide una (vacío = la dificultad por defecto). */
export async function pedirDificultad(consola: Consola, pregunta: string, porDefecto: Difficulty): Promise<Difficulty> {
  consola.escribir(DIFICULTADES.map((d) => `  ${d.valor}) ${d.estrellas} ${d.etiqueta}`).join('\n'));
  const numero = await pedirValidado(consola, `${pregunta} [Enter = ${porDefecto.etiqueta}]: `, (t) =>
    t.trim() === '' ? exito<number>(porDefecto.valor) : parsearEnteroEnRango(t, 1, 3),
  );
  return DIFICULTADES.find((d) => d.valor === numero) ?? porDefecto;
}

/** Muestra estados numerados y pide uno (vacío = `porDefecto`). */
export async function pedirEstado(
  consola: Consola,
  pregunta: string,
  opciones: readonly TaskStatus[],
  porDefecto: TaskStatus,
): Promise<TaskStatus> {
  consola.escribir(opciones.map((e, i) => `  ${i + 1}) ${e.icono} ${e.etiqueta}`).join('\n'));
  const numero = await pedirValidado(consola, `${pregunta} [Enter = ${porDefecto.etiqueta}]: `, (t) =>
    t.trim() === '' ? exito<number>(0) : parsearEnteroEnRango(t, 1, opciones.length),
  );
  return numero === 0 ? porDefecto : (opciones[numero - 1] ?? porDefecto);
}

/** Todas las opciones de estado (para el alta de tareas). */
export const TODOS_LOS_ESTADOS: readonly TaskStatus[] = ESTADOS;

/** Pregunta de edición: Enter conserva, espacio vacía, otro texto cambia. */
export const pedirEdicion = <T>(
  consola: Consola,
  pregunta: string,
  parser: (texto: string) => Resultado<T>,
): Promise<Edicion<T>> => pedirValidado(consola, pregunta, (t) => parsearEdicion(t, parser));
