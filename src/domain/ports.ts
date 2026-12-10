import { Task } from './Task';

/** Fuente de la hora actual. Se inyecta para que el código sea determinista y testeable. */
export interface Clock {
  ahora(): Date;
}

/** Generador de identificadores únicos. Se inyecta por la misma razón. */
export interface IdGenerator {
  siguiente(): string;
}

/** Datos que se descartaron al leer el archivo por ser inválidos. */
export interface TareaInvalida {
  readonly indice: number;
  readonly motivo: string;
  readonly original: unknown;
}

/** Resultado de leer el almacenamiento. */
export interface ResultadoCarga {
  readonly tareas: readonly Task[];
  readonly invalidas: readonly TareaInvalida[];
}

/**
 * Contrato de persistencia. El resto del programa depende de esta interfaz,
 * no del formato concreto (hoy JSON en un archivo, mañana podría ser otra cosa).
 */
export interface TaskRepository {
  cargar(): Promise<ResultadoCarga>;
  guardar(tareas: readonly Task[]): Promise<void>;
}
