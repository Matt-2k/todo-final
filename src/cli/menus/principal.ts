import { Contexto } from '../contexto';
import { pedirOpcion } from '../prompts';
import { menuAgregar } from './agregar';
import { menuBuscar } from './buscar';
import { menuConsultas } from './consultas';
import { menuEstadisticas } from './estadisticas';
import { ejecutarSeguro } from './seguro';
import { menuVerTareas } from './verTareas';

const TEXTO_MENU = `
╔════════════ LISTA DE TAREAS ════════════╗
  1) Ver mis tareas
  2) Buscar una tarea
  3) Agregar una tarea
  4) Estadísticas
  5) Consultas (prioridad, vencidas, relacionadas)
  0) Salir
╚═════════════════════════════════════════╝`;

/** Tabla de acciones: opción → menú. Evita una cadena de if/else. */
const ACCIONES: Readonly<Record<string, (ctx: Contexto) => Promise<void>>> = {
  '1': menuVerTareas,
  '2': menuBuscar,
  '3': menuAgregar,
  '4': menuEstadisticas,
  '5': menuConsultas,
};

/** Menú principal. Se repite hasta que la persona elige salir (0). */
export async function menuPrincipal(ctx: Contexto): Promise<void> {
  for (;;) {
    ctx.consola.escribir(TEXTO_MENU);
    const opcion = await pedirOpcion(ctx.consola, [...Object.keys(ACCIONES), '0']);
    const accion = ACCIONES[opcion];
    if (accion === undefined) {
      ctx.consola.escribir('¡Hasta luego!');
      return;
    }
    await ejecutarSeguro(ctx, () => accion(ctx));
  }
}
