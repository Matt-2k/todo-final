import { Contexto } from '../contexto';
import { informeDeEstadisticas } from '../formatters';

/** Muestra el informe de estadísticas. */
export async function menuEstadisticas(ctx: Contexto): Promise<void> {
  ctx.consola.escribir('\n' + informeDeEstadisticas(ctx.servicio.estadisticas()));
}
