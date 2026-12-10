import { Tareas } from '../../functional/taskQueries';
import { Contexto } from '../contexto';
import { listadoDeTareas } from '../formatters';
import { pedirNumero } from '../prompts';
import { menuDetalle } from './detalle';

/**
 * Muestra un listado y permite entrar al detalle de una tarea.
 * Recibe una función que obtiene las tareas (no la lista fija) para refrescar
 * el listado cada vez que se vuelve de editar o eliminar algo.
 * @param titulo   encabezado del listado.
 * @param obtener  función que devuelve las tareas actuales a mostrar.
 */
export async function navegarListado(ctx: Contexto, titulo: string, obtener: () => Tareas): Promise<void> {
  for (;;) {
    const tareas = obtener();
    ctx.consola.escribir(`\n── ${titulo.toUpperCase()} ──`);
    if (tareas.length === 0) {
      ctx.consola.escribir('  (No hay tareas para mostrar)');
      return;
    }
    ctx.consola.escribir(listadoDeTareas(tareas, ctx.reloj.ahora()));
    const numero = await pedirNumero(ctx.consola, 'N° de tarea para ver el detalle (0 para volver): ', 0, tareas.length);
    const elegida = tareas[numero - 1];
    if (numero === 0 || elegida === undefined) return;
    await menuDetalle(ctx, elegida.id);
  }
}
