import { Contexto } from '../contexto';
import { navegarListado } from './listado';

/** Menú "Buscar una tarea": coincidencia por título. Enter vacío vuelve. */
export async function menuBuscar(ctx: Contexto): Promise<void> {
  const texto = (await ctx.consola.preguntar('\nBuscar en los títulos (Enter para volver): ')).trim();
  if (texto === '') return;
  if (ctx.servicio.buscar(texto).length === 0) {
    ctx.consola.escribir(`  No se encontraron tareas que contengan "${texto}".`);
    return;
  }
  await navegarListado(ctx, `Resultados para "${texto}"`, () => ctx.servicio.buscar(texto));
}
