import { DIAS_VENCIMIENTO_CERCANO } from '../../logic/taskKnowledgeBase';
import { Contexto } from '../contexto';
import { pedirOpcion } from '../prompts';
import { navegarListado } from './listado';
import { elegirTarea } from './seleccion';

/** Saltos máximos al buscar relaciones indirectas. */
const SALTOS_INDIRECTAS = 3;

/** Menú de consultas inteligentes (inferencias de la base de conocimiento lógica). */
export async function menuConsultas(ctx: Contexto): Promise<void> {
  const c = ctx.consola;
  for (;;) {
    c.escribir('\n── CONSULTAS ──');
    c.escribir('  1) Tareas de prioridad alta');
    c.escribir('  2) Tareas vencidas');
    c.escribir('  3) Tareas relacionadas a una tarea');
    c.escribir('  0) Volver');
    const opcion = await pedirOpcion(c, ['1', '2', '3', '0']);

    if (opcion === '0') return;
    if (opcion === '1') {
      c.escribir(
        `  (Prioridad alta = tarea activa que está vencida, vence en ${DIAS_VENCIMIENTO_CERCANO} días o menos, o es difícil)`,
      );
      await navegarListado(ctx, 'Prioridad alta', () => ctx.servicio.prioridadAlta());
    }
    if (opcion === '2') await navegarListado(ctx, 'Vencidas', () => ctx.servicio.vencidas());
    if (opcion === '3') await consultarRelacionadas(ctx);
  }
}

/** Elige una tarea y muestra las que están relacionadas con ella. */
async function consultarRelacionadas(ctx: Contexto): Promise<void> {
  const base = await elegirTarea(ctx, ctx.servicio.listar(), 'Ver las relacionadas con la tarea n°');
  if (base === undefined) return;
  const indirectas = await pedirOpcion(
    ctx.consola, ['s', 'n'], `¿Incluir indirectas (hasta ${SALTOS_INDIRECTAS} saltos)? (s/n): `,
  );
  const saltos = indirectas === 's' ? SALTOS_INDIRECTAS : 1;
  await navegarListado(ctx, `Relacionadas con "${base.titulo}"`, () => ctx.servicio.relacionadasDe(base.id, saltos));
}
