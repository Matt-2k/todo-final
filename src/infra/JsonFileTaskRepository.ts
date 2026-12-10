import { promises as fs } from 'node:fs';
import { RepositoryError } from '../domain/errors';
import { ResultadoCarga, TareaInvalida, TaskRepository } from '../domain/ports';
import { Task } from '../domain/Task';
import { TaskFactory } from '../domain/TaskFactory';

/** Intenta reconstruir un elemento; devuelve la tarea o el motivo del rechazo. */
type Intento =
  | { readonly tarea: Task }
  | { readonly invalida: TareaInvalida };

/**
 * Persistencia de tareas en un archivo JSON (por ejemplo `tareas.json`).
 *
 * - Al leer, valida cada tarea: las inválidas se separan y se informan
 *   (y se guardan aparte para no perderlas), el resto se carga igual.
 * - Al escribir, usa un archivo temporal + renombrado, así un corte a mitad de
 *   la escritura nunca deja el archivo original a medio escribir.
 */
export class JsonFileTaskRepository implements TaskRepository {
  constructor(
    private readonly ruta: string,
    private readonly fabrica: TaskFactory,
  ) {}

  /**
   * Lee y valida el archivo.
   * Si el archivo no existe se parte de una lista vacía.
   * @throws {RepositoryError} si el archivo no se puede leer o no es un JSON con una lista.
   */
  async cargar(): Promise<ResultadoCarga> {
    const texto = await this.leerTexto();
    if (texto === null) return { tareas: [], invalidas: [] };

    const crudos = this.parsearLista(texto);
    const intentos = crudos.map((crudo, indice) => this.intentarReconstruir(crudo, indice));
    const tareas = intentos.flatMap((i) => ('tarea' in i ? [i.tarea] : []));
    const invalidas = intentos.flatMap((i) => ('invalida' in i ? [i.invalida] : []));

    if (invalidas.length > 0) await this.resguardarInvalidas(invalidas);
    return { tareas, invalidas };
  }

  /** Escribe la lista completa de tareas (incluye las eliminadas lógicamente). */
  async guardar(tareas: readonly Task[]): Promise<void> {
    const contenido = JSON.stringify(tareas.map((t) => t.toData()), null, 2) + '\n';
    const temporal = `${this.ruta}.tmp`;
    try {
      await fs.writeFile(temporal, contenido, 'utf8');
      await fs.rename(temporal, this.ruta);
    } catch (error) {
      throw new RepositoryError(`No se pudo guardar ${this.ruta}: ${(error as Error).message}`);
    }
  }

  // ---- Auxiliares privados (cada uno con un único propósito) ----

  private async leerTexto(): Promise<string | null> {
    try {
      return await fs.readFile(this.ruta, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw new RepositoryError(`No se pudo leer ${this.ruta}: ${(error as Error).message}`);
    }
  }

  private parsearLista(texto: string): readonly unknown[] {
    try {
      const valor: unknown = JSON.parse(texto);
      if (!Array.isArray(valor)) throw new Error('se esperaba una lista de tareas');
      return valor;
    } catch (error) {
      throw new RepositoryError(`El archivo ${this.ruta} está mal formateado: ${(error as Error).message}`);
    }
  }

  private intentarReconstruir(crudo: unknown, indice: number): Intento {
    try {
      return { tarea: this.fabrica.reconstruir(crudo) };
    } catch (error) {
      return { invalida: { indice, motivo: (error as Error).message, original: crudo } };
    }
  }

  private async resguardarInvalidas(invalidas: readonly TareaInvalida[]): Promise<void> {
    const rutaInvalidas = `${this.ruta}.invalidas.json`;
    await fs.writeFile(rutaInvalidas, JSON.stringify(invalidas.map((i) => i.original), null, 2), 'utf8');
  }
}
