import { TaskNotFoundError } from '../../domain/errors';
import { Contexto } from '../contexto';
import { detalleDeTarea } from '../formatters';
import { pedirOpcion } from '../prompts';
import { menuEdicion } from './edicion';
import { menuRelaciones } from './relaciones';
import { ejecutarSeguro } from './seguro';

/** Elimina (lógicamente) la tarea tras pedir confirmación. @returns `true` si se eliminó. */
async function confirmarYEliminar(ctx: Contexto, id: string): Promise<boolean> {
  const respuesta = await pedirOpcion(ctx.consola, ['s', 'n'], '¿Eliminar esta tarea? (s/n): ');
  if (respuesta === 'n') return false;
  await ctx.servicio.eliminar(id);
  ctx.consola.escribir('  ✔ Tarea eliminada.');
  return true;
}

/**
 * Menú de detalle de una tarea: ver, editar, relacionar, eliminar.
 * Vuelve a leer la tarea en cada vuelta, así siempre muestra datos actuales.
 */
export async function menuDetalle(ctx: Contexto, id: string): Promise<void> {
  for (;;) {
    let tarea;
    try {
      tarea = ctx.servicio.obtener(id);
    } catch (error) {
      if (error instanceof TaskNotFoundError) return;
      throw error;
    }
    ctx.consola.escribir(detalleDeTarea(tarea, ctx.servicio.relacionadasDe(id), ctx.reloj.ahora()));
    ctx.consola.escribir('  [E] Editar   [R] Relaciones   [X] Eliminar   [0] Volver');
    const opcion = await pedirOpcion(ctx.consola, ['e', 'r', 'x', '0']);

    if (opcion === '0') return;
    if (opcion === 'e') await menuEdicion(ctx, tarea);
    if (opcion === 'r') await menuRelaciones(ctx, tarea);
    if (opcion === 'x') {
      let eliminada = false;
      await ejecutarSeguro(ctx, async () => {
        eliminada = await confirmarYEliminar(ctx, id);
      });
      if (eliminada) return;
    }
  }
}
