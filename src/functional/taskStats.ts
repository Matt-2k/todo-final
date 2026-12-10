import { DIFICULTADES } from '../domain/Difficulty';
import { ESTADOS } from '../domain/TaskStatus';
import { Tareas, vigentes } from './taskQueries';

/** Cantidad y porcentaje de tareas para una categoría. */
export interface Conteo {
  readonly etiqueta: string;
  readonly cantidad: number;
  readonly porcentaje: number;
}

/** Resumen estadístico de la lista de tareas. */
export interface Estadisticas {
  readonly total: number;
  readonly porEstado: readonly Conteo[];
  readonly porDificultad: readonly Conteo[];
}

/** Porcentaje con un decimal. Si el total es 0 devuelve 0 (evita dividir por cero). */
export const porcentaje = (parte: number, total: number): number =>
  total === 0 ? 0 : Math.round((parte / total) * 1000) / 10;

/**
 * Cuenta cuántas tareas cumplen cada categoría de un catálogo.
 * Es una función de orden superior: recibe cómo se pregunta "¿pertenece?"
 * y devuelve la función que cuenta.
 */
const contarPorCategoria =
  <C extends { readonly etiqueta: string }>(
    catalogo: readonly C[],
    perteneceA: (categoria: C) => (tarea: Tareas[number]) => boolean,
  ) =>
  (tareas: Tareas): readonly Conteo[] =>
    Object.freeze(
      catalogo.map((categoria) => {
        const cantidad = tareas.filter(perteneceA(categoria)).length;
        return Object.freeze({
          etiqueta: categoria.etiqueta,
          cantidad,
          porcentaje: porcentaje(cantidad, tareas.length),
        });
      }),
    );

/** Total de tareas (no eliminadas). */
export const totalDeTareas = (tareas: Tareas): number => vigentes(tareas).length;

/** Cantidad y porcentaje de tareas en cada estado. */
export const estadisticasPorEstado = contarPorCategoria(
  ESTADOS,
  (estado) => (tarea) => tarea.estado.codigo === estado.codigo,
);

/** Cantidad y porcentaje de tareas según cada dificultad. */
export const estadisticasPorDificultad = contarPorCategoria(
  DIFICULTADES,
  (dificultad) => (tarea) => tarea.dificultad.valor === dificultad.valor,
);

/** Calcula todas las estadísticas de una vez. */
export const calcularEstadisticas = (tareas: Tareas): Estadisticas => {
  const activas = vigentes(tareas);
  return Object.freeze({
    total: activas.length,
    porEstado: estadisticasPorEstado(activas),
    porDificultad: estadisticasPorDificultad(activas),
  });
};
