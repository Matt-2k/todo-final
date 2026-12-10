import { DIFICULTAD_POR_DEFECTO } from '../../domain/Difficulty';
import { ESTADO_POR_DEFECTO } from '../../domain/TaskStatus';
import { Contexto } from '../contexto';
import {
  pedirDescripcionOpcional,
  pedirDificultad,
  pedirEstado,
  pedirFechaOpcional,
  pedirTitulo,
  TODOS_LOS_ESTADOS,
} from '../prompts';
import { ejecutarSeguro } from './seguro';

/** Formulario "Agregar una tarea": un dato por vez. Escribir 0 en el título cancela. */
export async function menuAgregar(ctx: Contexto): Promise<void> {
  const c = ctx.consola;
  c.escribir('\n── AGREGAR UNA TAREA ──');
  const titulo = await pedirTitulo(c, 'Título (obligatorio, 0 para cancelar): ');
  if (titulo === '0') return;

  const descripcion = await pedirDescripcionOpcional(c, 'Descripción (opcional): ');
  const estado = await pedirEstado(c, 'Estado', TODOS_LOS_ESTADOS, ESTADO_POR_DEFECTO);
  const dificultad = await pedirDificultad(c, 'Dificultad', DIFICULTAD_POR_DEFECTO);
  const vencimiento = await pedirFechaOpcional(c, 'Vencimiento DD/MM/AAAA [HH:MM] (opcional): ');

  await ejecutarSeguro(ctx, async () => {
    const tarea = await ctx.servicio.agregar({ titulo, descripcion, estado, dificultad, vencimiento });
    c.escribir(`  ✔ Tarea "${tarea.titulo}" guardada.`);
  });
}
