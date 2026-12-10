import { Task } from '../../domain/Task';
import { Contexto } from '../contexto';
import { pedirOpcion } from '../prompts';
import { elegirTarea } from './seleccion';
import { ejecutarSeguro } from './seguro';

/** Menú para relacionar la tarea con otras o quitar relaciones. */
export async function menuRelaciones(ctx: Contexto, tarea: Task): Promise<void> {
  const c = ctx.consola;
  c.escribir('\n── RELACIONES ──\n  1) Agregar una relación\n  2) Quitar una relación\n  0) Volver');
  const opcion = await pedirOpcion(c, ['1', '2', '0']);
  if (opcion === '0') return;

  await ejecutarSeguro(ctx, async () => {
    if (opcion === '1') {
      const candidatas = ctx.servicio.listar().filter((t) => t.id !== tarea.id && !tarea.relacionadas.includes(t.id));
      const otra = await elegirTarea(ctx, candidatas, 'Relacionar con la tarea n°');
      if (otra !== undefined) {
        await ctx.servicio.relacionar(tarea.id, otra.id);
        c.escribir('  ✔ Relación guardada.');
      }
      return;
    }
    const actuales = ctx.servicio.relacionadasDe(tarea.id);
    const otra = await elegirTarea(ctx, actuales, 'Quitar la relación con la tarea n°');
    if (otra !== undefined) {
      await ctx.servicio.desrelacionar(tarea.id, otra.id);
      c.escribir('  ✔ Relación eliminada.');
    }
  });
}
