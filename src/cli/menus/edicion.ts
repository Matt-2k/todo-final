import { Difficulty, DIFICULTADES } from '../../domain/Difficulty';
import { ESTADOS, TaskStatus } from '../../domain/TaskStatus';
import { Task, TaskChanges } from '../../domain/Task';
import { Contexto } from '../contexto';
import { Edicion, parsearDescripcion, parsearEnteroEnRango, parsearFecha, parsearTitulo } from '../parsers';
import { pedirEdicion } from '../prompts';
import { ejecutarSeguro } from './seguro';

/** Aplica una respuesta de edición a un valor actual (conservar / vaciar / reemplazar). */
const resolver = <T>(edicion: Edicion<T>, actual: T, vacio: T): T =>
  edicion.tipo === 'conservar' ? actual : edicion.tipo === 'vaciar' ? vacio : edicion.valor;

/** Pregunta qué estado nuevo se quiere, ofreciendo sólo los destinos permitidos. */
async function pedirNuevoEstado(ctx: Contexto, actual: TaskStatus): Promise<TaskStatus | undefined> {
  const permitidos = ESTADOS.filter((e) => actual.puedePasarA(e));
  ctx.consola.escribir(`  Estado actual: ${actual.icono} ${actual.etiqueta}. Cambiar a:`);
  ctx.consola.escribir(permitidos.map((e, i) => `    ${i + 1}) ${e.icono} ${e.etiqueta}`).join('\n'));
  const edicion = await pedirEdicion(ctx.consola, '  Estado [Enter = sin cambios]: ', (t) => {
    const r = parsearEnteroEnRango(t, 1, permitidos.length);
    return r.ok ? { ok: true as const, valor: permitidos[r.valor - 1] as TaskStatus } : r;
  });
  return edicion.tipo === 'nuevo' ? edicion.valor : undefined;
}

/** Pregunta la dificultad nueva (1-3). */
const parsearDificultad = (t: string) => {
  const r = parsearEnteroEnRango(t, 1, 3);
  return r.ok ? { ok: true as const, valor: DIFICULTADES.find((d) => d.valor === r.valor) as Difficulty } : r;
};

/**
 * Formulario de edición de una tarea.
 * - Enter deja el valor como está.
 * - Un espacio deja el campo sin valor (sólo descripción y vencimiento).
 * - La fecha de creación no se puede editar.
 */
export async function menuEdicion(ctx: Contexto, tarea: Task): Promise<void> {
  const c = ctx.consola;
  c.escribir('\n── EDITAR TAREA ── (Enter = conservar, espacio = dejar vacío)');

  const titulo = await pedirEdicion(c, `Título [${tarea.titulo}]: `, parsearTitulo);
  const descripcion = await pedirEdicion(c, `Descripción [${tarea.descripcion ?? 'Sin datos'}]: `, parsearDescripcion);
  const dificultad = await pedirEdicion(
    c, `Dificultad 1=${DIFICULTADES[0]?.etiqueta} 2=${DIFICULTADES[1]?.etiqueta} 3=${DIFICULTADES[2]?.etiqueta} [${tarea.dificultad.valor}]: `,
    parsearDificultad,
  );
  const vencimiento = await pedirEdicion(c, 'Vencimiento DD/MM/AAAA [HH:MM] [actual]: ', parsearFecha);
  const estado = await pedirNuevoEstado(ctx, tarea.estado);

  const cambios: TaskChanges = {
    titulo: resolver(titulo, tarea.titulo, tarea.titulo),
    descripcion: resolver<string | null>(descripcion, tarea.descripcion, null),
    dificultad: resolver(dificultad, tarea.dificultad, tarea.dificultad),
    vencimiento: resolver<Date | null>(vencimiento, tarea.vencimiento, null),
  };
  await ejecutarSeguro(ctx, async () => {
    await ctx.servicio.editar(tarea.id, estado === undefined ? { cambios } : { cambios, estado });
    c.escribir('  ✔ Tarea guardada.');
  });
}
