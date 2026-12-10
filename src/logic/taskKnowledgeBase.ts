import logic, { Goal, Termino } from 'logicjs';
import { Task } from '../domain/Task';

/**
 * Programación lógica con LogicJS: base de conocimiento de tareas.
 *
 * HECHOS: afirmaciones que se extraen de las tareas ("la tarea X está vencida").
 * REGLAS: definiciones nuevas construidas con and/or sobre los hechos.
 * CONSULTAS: preguntas que el motor responde ("¿qué X cumplen prioridadAlta(X)?").
 *
 * Convención: un predicado, una idea; las cláusulas más restrictivas van primero.
 */

const { or, and, eq, lvar, run, fail } = logic;

/** Días de anticipación a partir de los cuales un vencimiento se considera cercano. */
export const DIAS_VENCIMIENTO_CERCANO = 3;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

// ---------- Constructores de hechos ----------

/** Hecho de un argumento: `x` es alguno de los ids dados. Sin ids, nunca se cumple. */
const hechoUnario = (ids: readonly string[]) => (x: Termino): Goal =>
  or(...ids.map((id) => eq(x, id)));

/** Hecho de dos argumentos: el par (x, y) es alguno de los pares dados. */
const hechoBinario = (pares: ReadonlyArray<readonly [string, string]>) => (x: Termino, y: Termino): Goal =>
  or(...pares.map(([a, b]) => and(eq(x, a), eq(y, b))));

const idsDe = (tareas: readonly Task[]): readonly string[] => tareas.map((t) => t.id);

/** Interfaz de la base de conocimiento (los predicados que se pueden consultar). */
export interface BaseDeConocimiento {
  activa(x: Termino): Goal;
  vencida(x: Termino): Goal;
  vencePronto(x: Termino): Goal;
  dificil(x: Termino): Goal;
  prioridadAlta(x: Termino): Goal;
  relacionadaDirecta(x: Termino, y: Termino): Goal;
  relacionada(x: Termino, y: Termino): Goal;
  alcanzable(x: Termino, y: Termino, saltos: number): Goal;
}

/**
 * Construye la base de conocimiento a partir de una foto de las tareas.
 * @param tareas tareas vigentes (las eliminadas ya no forman parte del conocimiento).
 * @param ahora  momento de referencia para "vencida" y "vence pronto".
 */
export const construirBase = (tareas: readonly Task[], ahora: Date): BaseDeConocimiento => {
  const vivas = tareas.filter((t) => !t.estaEliminada);
  const idsVivos = new Set(idsDe(vivas));
  const limite = new Date(ahora.getTime() + DIAS_VENCIMIENTO_CERCANO * MS_POR_DIA);

  // --- Hechos ---
  const activa = hechoUnario(idsDe(vivas.filter((t) => t.estaActiva)));
  const vencida = hechoUnario(idsDe(vivas.filter((t) => t.estaVencida(ahora))));
  const vencePronto = hechoUnario(
    idsDe(vivas.filter((t) => t.estaActiva && !t.estaVencida(ahora) && t.venceAntesDe(limite))),
  );
  const dificil = hechoUnario(idsDe(vivas.filter((t) => t.dificultad.esAlta)));
  const relacionadaDirecta = hechoBinario(
    vivas.flatMap((t) =>
      t.relacionadas.filter((otro) => idsVivos.has(otro)).map((otro) => [t.id, otro] as const),
    ),
  );

  // --- Reglas ---

  /** prioridadAlta(X) :- activa(X), (vencida(X) ; vencePronto(X) ; dificil(X)). */
  const prioridadAlta = (x: Termino): Goal =>
    and(activa(x), or(vencida(x), vencePronto(x), dificil(x)));

  /** relacionada(X, Y) :- relacionadaDirecta(X, Y) ; relacionadaDirecta(Y, X). (simétrica) */
  const relacionada = (x: Termino, y: Termino): Goal =>
    or(relacionadaDirecta(x, y), relacionadaDirecta(y, x));

  /**
   * alcanzable(X, Y, N): se llega de X a Y pasando por a lo sumo N relaciones.
   * Caso base: N <= 0 no se cumple nunca (garantiza que la recursión termina).
   * Caso recursivo: o son relacionadas, o existe un Z relacionado con X desde
   * el cual Y es alcanzable en N-1 saltos.
   */
  const alcanzable = (x: Termino, y: Termino, saltos: number): Goal => {
    if (saltos <= 0) return fail;
    const intermedio = lvar();
    return or(relacionada(x, y), and(relacionada(x, intermedio), alcanzable(intermedio, y, saltos - 1)));
  };

  return { activa, vencida, vencePronto, dificil, prioridadAlta, relacionadaDirecta, relacionada, alcanzable };
};

// ---------- Consultas ----------

/** Quita repetidos conservando el orden de aparición. */
const sinRepetidos = (ids: readonly string[]): readonly string[] => Array.from(new Set(ids));

/** Ids de todas las tareas de prioridad alta. */
export const consultarPrioridadAlta = (base: BaseDeConocimiento): readonly string[] => {
  const x = lvar();
  return sinRepetidos(run(base.prioridadAlta(x), x) as string[]);
};

/** Ids de las tareas relacionadas directamente con la tarea `id`. */
export const consultarRelacionadas = (base: BaseDeConocimiento, id: string): readonly string[] => {
  const y = lvar();
  return sinRepetidos(run(base.relacionada(id, y), y) as string[]).filter((otro) => otro !== id);
};

/** Ids de las tareas alcanzables desde `id` en hasta `saltos` relaciones (indirectas incluidas). */
export const consultarRelacionadasIndirectas = (
  base: BaseDeConocimiento,
  id: string,
  saltos: number,
): readonly string[] => {
  const y = lvar();
  return sinRepetidos(run(base.alcanzable(id, y, saltos), y) as string[]).filter(
    (otro) => otro !== id,
  );
};

/** Ids de las tareas vencidas. */
export const consultarVencidas = (base: BaseDeConocimiento): readonly string[] => {
  const x = lvar();
  return sinRepetidos(run(base.vencida(x), x) as string[]);
};
