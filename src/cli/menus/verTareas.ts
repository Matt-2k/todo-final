import { CodigoEstado } from '../../domain/TaskStatus';
import { CRITERIOS_ORDEN } from '../../functional/taskQueries';
import { Contexto } from '../contexto';
import { pedirNumero, pedirOpcion } from '../prompts';
import { navegarListado } from './listado';

/** Filtros del menú "Ver mis tareas": opción → estado (o `undefined` = todas). */
const FILTROS: Readonly<Record<string, { etiqueta: string; estado?: CodigoEstado }>> = {
  '1': { etiqueta: 'Todas' },
  '2': { etiqueta: 'Pendientes', estado: 'PENDING' },
  '3': { etiqueta: 'En curso', estado: 'IN-PROGRESS' },
  '4': { etiqueta: 'Terminadas', estado: 'FINISHED' },
  '5': { etiqueta: 'Canceladas', estado: 'CANCELED' },
};

/** Menú "Ver mis tareas": elegir filtro y orden, y navegar el listado. */
export async function menuVerTareas(ctx: Contexto): Promise<void> {
  const c = ctx.consola;
  c.escribir('\n── VER MIS TAREAS ──');
  c.escribir(Object.entries(FILTROS).map(([k, f]) => `  ${k}) ${f.etiqueta}`).join('\n') + '\n  0) Volver');
  const opcion = await pedirOpcion(c, [...Object.keys(FILTROS), '0']);
  const filtro = FILTROS[opcion];
  if (filtro === undefined) return; // opción 0

  c.escribir('\nOrdenar por:');
  c.escribir(CRITERIOS_ORDEN.map((o, i) => `  ${i + 1}) ${o.etiqueta}`).join('\n'));
  const n = await pedirNumero(c, 'Orden [1-4]: ', 1, CRITERIOS_ORDEN.length);
  const criterio = CRITERIOS_ORDEN[n - 1];
  if (criterio === undefined) return;

  await navegarListado(ctx, `${filtro.etiqueta} · por ${criterio.etiqueta}`, () =>
    ctx.servicio.listar(filtro.estado, criterio.comparador),
  );
}
