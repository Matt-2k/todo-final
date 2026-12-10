import { Clock, ResultadoCarga, TaskRepository } from '../domain/ports';
import { TaskNotFoundError } from '../domain/errors';
import { Task, TaskChanges } from '../domain/Task';
import { NuevaTarea, TaskFactory } from '../domain/TaskFactory';
import { CodigoEstado, TaskStatus } from '../domain/TaskStatus';
import { calcularEstadisticas, Estadisticas } from '../functional/taskStats';
import {
  agregarTarea,
  buscarPorId,
  Comparador,
  conTituloQueContiene,
  listado,
  ordenarPor,
  porCreacion,
  reemplazarTarea,
  Tareas,
  vencidas,
  vigentes,
} from '../functional/taskQueries';
import {
  construirBase,
  consultarPrioridadAlta,
  consultarRelacionadas,
  consultarRelacionadasIndirectas,
  consultarVencidas,
} from '../logic/taskKnowledgeBase';
import { pipe } from '../functional/combinators';

/** Edición completa de una tarea: atributos y, opcionalmente, nuevo estado. */
export interface EdicionTarea {
  readonly cambios: TaskChanges;
  readonly estado?: TaskStatus;
}

/**
 * Servicio de aplicación: orquesta el caso de uso "gestionar tareas".
 *
 * Responsabilidad única: coordinar. No sabe de menús (eso es la CLI) ni de
 * formatos de archivo (eso es el repositorio); las reglas de negocio las
 * delegan el modelo (OOP), las funciones puras (FP) y la base lógica (LP).
 *
 * Es el único lugar con estado: la lista actual. Esa lista nunca se muta,
 * se reemplaza completa por una nueva, y sólo después de guardarla con éxito.
 */
export class TaskService {
  private tareas: Tareas = [];

  constructor(
    private readonly repositorio: TaskRepository,
    private readonly fabrica: TaskFactory,
    private readonly reloj: Clock,
  ) {}

  /** Carga las tareas del almacenamiento. Debe llamarse una vez al iniciar. */
  async iniciar(): Promise<ResultadoCarga> {
    const resultado = await this.repositorio.cargar();
    this.tareas = resultado.tareas;
    return resultado;
  }

  // ---------- Consultas (no modifican nada) ----------

  /** Lista las tareas vigentes, opcionalmente filtradas por estado, en el orden pedido. */
  listar(estado?: CodigoEstado, orden: Comparador = porCreacion): Tareas {
    return listado(estado, orden)(this.tareas);
  }

  /** Busca por título (contiene el texto, sin distinguir mayúsculas ni tildes). */
  buscar(texto: string): Tareas {
    return pipe<Tareas>(vigentes, conTituloQueContiene(texto), ordenarPor(porCreacion))(this.tareas);
  }

  /** Obtiene una tarea vigente por id. @throws {TaskNotFoundError} si no existe. */
  obtener(id: string): Task {
    const tarea = buscarPorId(vigentes(this.tareas), id);
    if (tarea === undefined) throw new TaskNotFoundError(id);
    return tarea;
  }

  /** Tareas que están relacionadas con `tarea` (en cualquiera de las dos direcciones). */
  relacionadasDe(id: string, saltos = 1): Tareas {
    const base = construirBase(this.tareas, this.reloj.ahora());
    const ids = saltos <= 1
      ? consultarRelacionadas(base, id)
      : consultarRelacionadasIndirectas(base, id, saltos);
    return this.aTareas(ids);
  }

  // ---------- Estadísticas e inferencias ----------

  /** Total y distribución por estado y dificultad. */
  estadisticas(): Estadisticas {
    return calcularEstadisticas(this.tareas);
  }

  /** Tareas de prioridad alta (inferidas por la base lógica). */
  prioridadAlta(): Tareas {
    const base = construirBase(this.tareas, this.reloj.ahora());
    return this.aTareas(consultarPrioridadAlta(base));
  }

  /** Tareas vencidas. */
  vencidas(): Tareas {
    return ordenarPor(porCreacion)(vencidas(this.reloj.ahora())(vigentes(this.tareas)));
  }

  /** Igual que `vencidas()` pero inferido por la base lógica (para contrastar paradigmas). */
  vencidasPorLogica(): Tareas {
    const base = construirBase(this.tareas, this.reloj.ahora());
    return this.aTareas(consultarVencidas(base));
  }

  // ---------- Comandos (modifican y persisten) ----------

  /** Crea y guarda una tarea nueva. */
  async agregar(datos: NuevaTarea): Promise<Task> {
    const nueva = this.fabrica.crear(datos);
    await this.reemplazarLista(agregarTarea(this.tareas, nueva));
    return nueva;
  }

  /** Edita atributos y/o estado de una tarea. */
  editar(id: string, edicion: EdicionTarea): Promise<Task> {
    const ahora = this.reloj.ahora();
    return this.actualizar(id, (tarea) => {
      const editada = tarea.editar(edicion.cambios, ahora);
      return edicion.estado === undefined ? editada : editada.cambiarEstado(edicion.estado, ahora);
    });
  }

  /** Relaciona dos tareas vigentes. */
  async relacionar(id: string, otroId: string): Promise<Task> {
    this.obtener(otroId); // valida que la otra tarea exista
    const ahora = this.reloj.ahora();
    return this.actualizar(id, (tarea) => tarea.relacionarCon(otroId, ahora));
  }

  /** Quita la relación entre dos tareas (en ambas direcciones). */
  async desrelacionar(id: string, otroId: string): Promise<Task> {
    const ahora = this.reloj.ahora();
    const otra = buscarPorId(vigentes(this.tareas), otroId);
    if (otra !== undefined) await this.actualizar(otroId, (t) => t.quitarRelacionCon(id, ahora));
    return this.actualizar(id, (tarea) => tarea.quitarRelacionCon(otroId, ahora));
  }

  /** Eliminación lógica: la tarea deja de verse pero permanece en el archivo. */
  eliminar(id: string): Promise<Task> {
    const ahora = this.reloj.ahora();
    return this.actualizar(id, (tarea) => tarea.eliminar(ahora));
  }

  // ---------- Auxiliares privados ----------

  /** Patrón único para modificar una tarea: buscar, transformar, reemplazar, guardar. */
  private async actualizar(id: string, transformar: (t: Task) => Task): Promise<Task> {
    const nueva = transformar(this.obtener(id));
    await this.reemplazarLista(reemplazarTarea(this.tareas, nueva));
    return nueva;
  }

  /** Guarda primero; sólo si el guardado fue exitoso se adopta la nueva lista. */
  private async reemplazarLista(nueva: Tareas): Promise<void> {
    await this.repositorio.guardar(nueva);
    this.tareas = Object.freeze([...nueva]);
  }

  /** Convierte ids en tareas, conservando el orden de los ids. */
  private aTareas(ids: readonly string[]): Tareas {
    const porId = new Map(this.tareas.map((t) => [t.id, t] as const));
    return ids.flatMap((id) => porId.get(id) ?? []);
  }
}
