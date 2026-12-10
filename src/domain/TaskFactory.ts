import { DIFICULTAD_POR_DEFECTO, Difficulty, buscarDificultad } from './Difficulty';
import { TaskValidationError } from './errors';
import { Clock, IdGenerator } from './ports';
import { Task, TaskData } from './Task';
import { ESTADO_POR_DEFECTO, TaskStatus, buscarEstado } from './TaskStatus';

/** Datos que aporta la persona usuaria al crear una tarea. */
export interface NuevaTarea {
  readonly titulo: string;
  readonly descripcion?: string | null;
  readonly estado?: TaskStatus;
  readonly vencimiento?: Date | null;
  readonly dificultad?: Difficulty;
}

/**
 * Fábrica de tareas. Concentra dos responsabilidades de construcción:
 *  1. crear tareas nuevas (asignando id, fecha de creación y valores por defecto);
 *  2. reconstruir tareas a partir de datos leídos del archivo (validándolos).
 *
 * Recibe el reloj y el generador de ids por constructor (inyección de
 * dependencias): no hay estado global ni comportamiento no determinista.
 */
export class TaskFactory {
  constructor(
    private readonly reloj: Clock,
    private readonly ids: IdGenerator,
  ) {}

  /** Crea una tarea nueva: estado Pendiente y dificultad Fácil por defecto. */
  crear(datos: NuevaTarea): Task {
    const ahora = this.reloj.ahora();
    return new Task({
      id: this.ids.siguiente(),
      titulo: datos.titulo.trim(),
      descripcion: datos.descripcion ?? null,
      estado: datos.estado ?? ESTADO_POR_DEFECTO,
      creacion: ahora,
      ultimaEdicion: ahora,
      vencimiento: datos.vencimiento ?? null,
      dificultad: datos.dificultad ?? DIFICULTAD_POR_DEFECTO,
      relacionadas: [],
      eliminadaEn: null,
    });
  }

  /**
   * Reconstruye una tarea desde un objeto leído del JSON.
   * Acepta el formato original de la cátedra (sin `id`, `relacionadas` ni
   * `eliminadaEn`): los campos que faltan se completan.
   * @throws {TaskValidationError} si el objeto no tiene un formato válido.
   */
  reconstruir(crudo: unknown): Task {
    if (typeof crudo !== 'object' || crudo === null || Array.isArray(crudo)) {
      throw new TaskValidationError(['el elemento no es un objeto']);
    }
    const d = crudo as Partial<Record<keyof TaskData, unknown>>;
    const estado = buscarEstado(d.estado);
    const dificultad = buscarDificultad(d.dificultad);
    const creacion = this.aFecha(d.creacion);
    const problemas = [
      ...(typeof d.titulo !== 'string' ? ['falta el título'] : []),
      ...(d.descripcion !== undefined && d.descripcion !== null && typeof d.descripcion !== 'string'
        ? ['la descripción debe ser texto o null'] : []),
      ...(estado === undefined ? [`estado desconocido: ${String(d.estado)}`] : []),
      ...(dificultad === undefined ? [`dificultad desconocida: ${String(d.dificultad)}`] : []),
      ...(creacion === null ? ['la fecha de creación es obligatoria y debe ser válida'] : []),
      ...(this.esFechaOpcionalRota(d.ultimaEdicion) ? ['ultimaEdicion no es una fecha válida'] : []),
      ...(this.esFechaOpcionalRota(d.vencimiento) ? ['vencimiento no es una fecha válida'] : []),
      ...(this.esFechaOpcionalRota(d.eliminadaEn) ? ['eliminadaEn no es una fecha válida'] : []),
      ...(d.relacionadas !== undefined && !this.esListaDeTextos(d.relacionadas)
        ? ['relacionadas debe ser una lista de ids'] : []),
    ];
    if (problemas.length > 0) throw new TaskValidationError(problemas);

    return new Task({
      id: typeof d.id === 'string' && d.id !== '' ? d.id : this.ids.siguiente(),
      titulo: d.titulo as string,
      descripcion: (d.descripcion as string | null | undefined) ?? null,
      estado: estado as TaskStatus,
      creacion: creacion as Date,
      ultimaEdicion: this.aFecha(d.ultimaEdicion) ?? (creacion as Date),
      vencimiento: this.aFecha(d.vencimiento),
      dificultad: dificultad as Difficulty,
      relacionadas: (d.relacionadas as string[] | undefined) ?? [],
      eliminadaEn: this.aFecha(d.eliminadaEn),
    });
  }

  /** Convierte un valor ISO a Date; `null` si no hay valor o no es válido. */
  private aFecha(valor: unknown): Date | null {
    if (typeof valor !== 'string') return null;
    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime()) ? null : fecha;
  }

  /** Un campo de fecha opcional está "roto" si trae un valor que no es fecha. */
  private esFechaOpcionalRota(valor: unknown): boolean {
    return valor !== undefined && valor !== null && this.aFecha(valor) === null;
  }

  private esListaDeTextos(valor: unknown): boolean {
    return Array.isArray(valor) && valor.every((x) => typeof x === 'string');
  }
}
