/** Valores numéricos de dificultad (así se cargan y se guardan en el JSON). */
export type DificultadValor = 1 | 2 | 3;

/**
 * Dificultad de una tarea.
 *
 * Es una clase abstracta con una subclase por nivel: en lugar de `if/else`
 * repartidos por el código ("si es 3 entonces es alta"), cada nivel
 * responde por sí mismo (polimorfismo).
 */
export abstract class Difficulty {
  abstract readonly valor: DificultadValor;
  abstract readonly etiqueta: string;

  /** Indica si la dificultad cuenta como "alta" para inferir prioridad. */
  get esAlta(): boolean {
    return false;
  }

  /** Representación visual: ★★☆ para el nivel medio. */
  get estrellas(): string {
    return '★'.repeat(this.valor) + '☆'.repeat(3 - this.valor);
  }
}

class Easy extends Difficulty {
  readonly valor = 1;
  readonly etiqueta = 'Fácil';
}

class Medium extends Difficulty {
  readonly valor = 2;
  readonly etiqueta = 'Medio';
}

class Hard extends Difficulty {
  readonly valor = 3;
  readonly etiqueta = 'Difícil';

  override get esAlta(): boolean {
    return true;
  }
}

/** Catálogo inmutable de dificultades (objetos sin estado, se comparten). */
export const DIFICULTADES: readonly Difficulty[] = Object.freeze([
  new Easy(),
  new Medium(),
  new Hard(),
]);

/** Dificultad que se usa si no se indica ninguna. */
export const DIFICULTAD_POR_DEFECTO: Difficulty = DIFICULTADES[0] as Difficulty;

/**
 * Busca una dificultad por su valor numérico.
 * @param valor 1, 2 o 3.
 * @returns la dificultad, o `undefined` si el valor no existe.
 */
export const buscarDificultad = (valor: unknown): Difficulty | undefined =>
  DIFICULTADES.find((d) => d.valor === valor);
