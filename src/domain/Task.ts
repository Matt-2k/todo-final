import { InvalidTransitionError, TaskValidationError } from './errors';
import { Difficulty } from './Difficulty';
import { CodigoEstado, TaskStatus } from './TaskStatus';
import {
  problemasDeDescripcion,
  problemasDeFecha,
  problemasDeFechaOpcional,
  problemasDeTitulo,
} from './validation';

/** Formato en que una tarea se guarda en tasks.json (fechas en ISO 8601). */
export interface TaskData {
  id: string;
  titulo: string;
  descripcion: string | null;
  estado: CodigoEstado;
  creacion: string;
  ultimaEdicion: string | null;
  vencimiento: string | null;
  dificultad: 1 | 2 | 3;
  relacionadas: string[];
  eliminadaEn: string | null;
}

/** Atributos de una tarea ya convertidos a objetos del dominio. */
export interface TaskProps {
  readonly id: string;
  readonly titulo: string;
  readonly descripcion: string | null;
  readonly estado: TaskStatus;
  readonly creacion: Date;
  readonly ultimaEdicion: Date;
  readonly vencimiento: Date | null;
  readonly dificultad: Difficulty;
  readonly relacionadas: readonly string[];
  readonly eliminadaEn: Date | null;
}

/** Cambios que se pueden aplicar al editar (la creación y el id nunca cambian). */
export type TaskChanges = Partial<
  Pick<TaskProps, 'titulo' | 'descripcion' | 'vencimiento' | 'dificultad'>
>;

/**
 * Tarea del usuario.
 *
 * Es una entidad **inmutable**: ningún método modifica el objeto, todos
 * devuelven una tarea nueva. Esto reconcilia dos paradigmas:
 *  - POO: encapsulamiento (estado privado, se expone sólo lo necesario).
 *  - Funcional: inmutabilidad (las funciones puras pueden usar tareas sin
 *    miedo a que cambien por debajo).
 *
 * @throws {TaskValidationError} si los atributos no cumplen las reglas.
 */
export class Task {
  private readonly props: TaskProps;

  constructor(props: TaskProps) {
    const problemas = [
      ...problemasDeTitulo(props.titulo),
      ...problemasDeDescripcion(props.descripcion),
      ...problemasDeFecha('la creación', props.creacion),
      ...problemasDeFecha('la última edición', props.ultimaEdicion),
      ...problemasDeFechaOpcional('el vencimiento', props.vencimiento),
      ...problemasDeFechaOpcional('la fecha de eliminación', props.eliminadaEn),
    ];
    if (problemas.length > 0) throw new TaskValidationError(problemas);
    this.props = Object.freeze({ ...props, relacionadas: Object.freeze([...props.relacionadas]) });
    Object.freeze(this);
  }

  // ---- Consulta (getters de sólo lectura) ----
  get id(): string { return this.props.id; }
  get titulo(): string { return this.props.titulo; }
  get descripcion(): string | null { return this.props.descripcion; }
  get estado(): TaskStatus { return this.props.estado; }
  get creacion(): Date { return this.props.creacion; }
  get ultimaEdicion(): Date { return this.props.ultimaEdicion; }
  get vencimiento(): Date | null { return this.props.vencimiento; }
  get dificultad(): Difficulty { return this.props.dificultad; }
  get relacionadas(): readonly string[] { return this.props.relacionadas; }
  get eliminadaEn(): Date | null { return this.props.eliminadaEn; }

  /** @returns `true` si la tarea fue eliminada (eliminación lógica). */
  get estaEliminada(): boolean {
    return this.props.eliminadaEn !== null;
  }

  /** @returns `true` si la tarea sigue requiriendo trabajo. */
  get estaActiva(): boolean {
    return this.estado.esActivo;
  }

  /** Una tarea está vencida si sigue activa y su vencimiento ya pasó. */
  estaVencida(ahora: Date): boolean {
    return this.estaActiva && this.props.vencimiento !== null && this.props.vencimiento < ahora;
  }

  /** @returns `true` si vence en una fecha anterior o igual a `limite` (y no es nula). */
  venceAntesDe(limite: Date): boolean {
    return this.props.vencimiento !== null && this.props.vencimiento <= limite;
  }

  // ---- Comportamiento (cada método devuelve una Task nueva) ----

  /**
   * Edita título, descripción, vencimiento y/o dificultad.
   * @param cambios atributos a modificar (los omitidos se conservan).
   * @param ahora   momento de la edición (queda en `ultimaEdicion`).
   */
  editar(cambios: TaskChanges, ahora: Date): Task {
    const definidos = Object.fromEntries(
      Object.entries(cambios).filter(([, valor]) => valor !== undefined),
    );
    return new Task({ ...this.props, ...definidos, ultimaEdicion: ahora });
  }

  /**
   * Cambia el estado respetando las transiciones permitidas.
   * @throws {InvalidTransitionError} si el estado actual no permite el cambio.
   */
  cambiarEstado(nuevo: TaskStatus, ahora: Date): Task {
    if (!this.estado.puedePasarA(nuevo)) {
      throw new InvalidTransitionError(
        `No se puede pasar de "${this.estado.etiqueta}" a "${nuevo.etiqueta}"`,
      );
    }
    return new Task({ ...this.props, estado: nuevo, ultimaEdicion: ahora });
  }

  /** Relaciona esta tarea con otra (por id). Relacionar dos veces no duplica. */
  relacionarCon(otroId: string, ahora: Date): Task {
    if (otroId === this.id) throw new TaskValidationError(['una tarea no puede relacionarse consigo misma']);
    const relacionadas = Array.from(new Set([...this.relacionadas, otroId]));
    return new Task({ ...this.props, relacionadas, ultimaEdicion: ahora });
  }

  /** Quita la relación con otra tarea (si no existía, no pasa nada). */
  quitarRelacionCon(otroId: string, ahora: Date): Task {
    const relacionadas = this.relacionadas.filter((id) => id !== otroId);
    return new Task({ ...this.props, relacionadas, ultimaEdicion: ahora });
  }

  /** Eliminación lógica (soft delete): la tarea se marca, no se quita de la lista. */
  eliminar(ahora: Date): Task {
    return new Task({ ...this.props, eliminadaEn: ahora, ultimaEdicion: ahora });
  }

  /** Revierte una eliminación lógica. */
  restaurar(ahora: Date): Task {
    return new Task({ ...this.props, eliminadaEn: null, ultimaEdicion: ahora });
  }

  /** Convierte la tarea al formato JSON de persistencia. */
  toData(): TaskData {
    const iso = (f: Date | null): string | null => (f === null ? null : f.toISOString());
    return {
      id: this.id,
      titulo: this.titulo,
      descripcion: this.descripcion,
      estado: this.estado.codigo,
      creacion: this.creacion.toISOString(),
      ultimaEdicion: this.ultimaEdicion.toISOString(),
      vencimiento: iso(this.vencimiento),
      dificultad: this.dificultad.valor,
      relacionadas: [...this.relacionadas],
      eliminadaEn: iso(this.eliminadaEn),
    };
  }
}
