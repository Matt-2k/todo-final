/**
 * Declaración mínima de tipos para LogicJS (la biblioteca no trae tipos propios).
 * Sólo se declara lo que este proyecto utiliza.
 */
declare module 'logicjs' {
  /** Variable lógica (incógnita que el motor intentará resolver). */
  export type LVar = object;
  /** Un término puede ser una variable lógica o un valor concreto. */
  export type Termino = LVar | string | number | boolean;
  /** Un objetivo (goal) es una función que el motor sabe evaluar. */
  export type Goal = (...args: unknown[]) => unknown;

  interface Logic {
    lvar(): LVar;
    eq(a: Termino, b: Termino): Goal;
    and(...goals: Goal[]): Goal;
    or(...goals: Goal[]): Goal;
    run(goal: Goal, variable: LVar, limite?: number): unknown[];
    run(goal: Goal, variables: LVar[], limite?: number): unknown[][];
    win: Goal;
    fail: Goal;
  }
  const logic: Logic;
  export default logic;
}
