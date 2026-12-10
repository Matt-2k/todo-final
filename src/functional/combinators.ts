/**
 * Combinadores funcionales genéricos: funciones de orden superior que
 * construyen otras funciones. No conocen nada de tareas.
 */

/** Función de un argumento. */
export type Fn<A, B> = (a: A) => B;

/**
 * Composición de izquierda a derecha: `pipe(f, g, h)(x) === h(g(f(x)))`.
 * Se lee en el orden en que se ejecutan los pasos.
 */
export const pipe =
  <T>(...funciones: ReadonlyArray<Fn<T, T>>): Fn<T, T> =>
  (entrada) =>
    funciones.reduce((acumulado, funcion) => funcion(acumulado), entrada);

/** Composición clásica de derecha a izquierda: `compose(f, g)(x) === f(g(x))`. */
export const compose =
  <T>(...funciones: ReadonlyArray<Fn<T, T>>): Fn<T, T> =>
  (entrada) =>
    funciones.reduceRight((acumulado, funcion) => funcion(acumulado), entrada);

/** Currifica una función de dos argumentos: `curry2(f)(a)(b) === f(a, b)`. */
export const curry2 =
  <A, B, R>(funcion: (a: A, b: B) => R) =>
  (a: A) =>
  (b: B): R =>
    funcion(a, b);

/** Invierte un comparador (para ordenar de mayor a menor). */
export const invertir =
  <T>(comparador: (a: T, b: T) => number) =>
  (a: T, b: T): number =>
    comparador(b, a);

/** Congela (poco profundo) un arreglo y lo devuelve: refuerza la inmutabilidad. */
export const congelar = <T>(items: readonly T[]): readonly T[] => Object.freeze([...items]);
