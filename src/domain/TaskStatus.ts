/** Códigos de estado: son los que se guardan en tasks.json. */
export type CodigoEstado = 'PENDING' | 'IN-PROGRESS' | 'FINISHED' | 'CANCELED';

/**
 * Estado de una tarea (patrón State).
 *
 * Cada estado conoce a qué otros puede pasar y si la tarea sigue "activa".
 * Así las reglas de transición viven en un único lugar y no en condicionales
 * dispersos por el programa.
 */
export abstract class TaskStatus {
  abstract readonly codigo: CodigoEstado;
  abstract readonly etiqueta: string;
  abstract readonly icono: string;
  /** Estados a los que se puede pasar desde éste. */
  protected abstract readonly destinos: readonly CodigoEstado[];

  /** Una tarea activa todavía requiere trabajo (pendiente o en curso). */
  get esActivo(): boolean {
    return true;
  }

  /** @returns `true` si la transición hacia `otro` está permitida. */
  puedePasarA(otro: TaskStatus): boolean {
    return this.destinos.includes(otro.codigo);
  }
}

class Pending extends TaskStatus {
  readonly codigo = 'PENDING';
  readonly etiqueta = 'Pendiente';
  readonly icono = '⏳';
  protected readonly destinos: readonly CodigoEstado[] = ['IN-PROGRESS', 'FINISHED', 'CANCELED'];
}

class InProgress extends TaskStatus {
  readonly codigo = 'IN-PROGRESS';
  readonly etiqueta = 'En curso';
  readonly icono = '🔧';
  protected readonly destinos: readonly CodigoEstado[] = ['PENDING', 'FINISHED', 'CANCELED'];
}

class Finished extends TaskStatus {
  readonly codigo = 'FINISHED';
  readonly etiqueta = 'Terminada';
  readonly icono = '✅';
  protected readonly destinos: readonly CodigoEstado[] = ['IN-PROGRESS'];

  override get esActivo(): boolean {
    return false;
  }
}

class Canceled extends TaskStatus {
  readonly codigo = 'CANCELED';
  readonly etiqueta = 'Cancelada';
  readonly icono = '🚫';
  protected readonly destinos: readonly CodigoEstado[] = ['PENDING'];

  override get esActivo(): boolean {
    return false;
  }
}

/** Catálogo inmutable de estados, en el orden en que se muestran. */
export const ESTADOS: readonly TaskStatus[] = Object.freeze([
  new Pending(),
  new InProgress(),
  new Finished(),
  new Canceled(),
]);

/** Estado inicial de toda tarea nueva. */
export const ESTADO_POR_DEFECTO: TaskStatus = ESTADOS[0] as TaskStatus;

/**
 * Busca un estado por su código.
 * @returns el estado, o `undefined` si el código no existe.
 */
export const buscarEstado = (codigo: unknown): TaskStatus | undefined =>
  ESTADOS.find((e) => e.codigo === codigo);
