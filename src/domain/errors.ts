/** Error base del dominio: permite distinguir errores esperados de bugs. */
export class DomainError extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = new.target.name;
  }
}

/** Los datos de una tarea no cumplen las reglas (título vacío, fecha inválida, etc.). */
export class TaskValidationError extends DomainError {
  constructor(public readonly problemas: readonly string[]) {
    super(`Tarea inválida: ${problemas.join('; ')}`);
  }
}

/** Se pidió un cambio de estado que el estado actual no permite. */
export class InvalidTransitionError extends DomainError {}

/** No existe una tarea (vigente) con el identificador pedido. */
export class TaskNotFoundError extends DomainError {
  constructor(id: string) {
    super(`No existe una tarea con id ${id}`);
  }
}

/** Falla al leer o escribir el archivo de persistencia. */
export class RepositoryError extends DomainError {}
