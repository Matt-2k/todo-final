import { Task } from '../../domain/Task';
import { Tareas } from '../../functional/taskQueries';
import { Contexto } from '../contexto';
import { listadoDeTareas } from '../formatters';
import { pedirNumero } from '../prompts';

/**
 * Muestra una lista numerada y deja elegir una tarea.
 * @returns la tarea elegida, o `undefined` si la persona vuelve con 0.
 */
export async function elegirTarea(ctx: Contexto, tareas: Tareas, pregunta: string): Promise<Task | undefined> {
  if (tareas.length === 0) {
    ctx.consola.escribir('  (No hay tareas para elegir)');
    return undefined;
  }
  ctx.consola.escribir(listadoDeTareas(tareas, ctx.reloj.ahora()));
  const numero = await pedirNumero(ctx.consola, `${pregunta} (0 para volver): `, 0, tareas.length);
  return numero === 0 ? undefined : tareas[numero - 1];
}
