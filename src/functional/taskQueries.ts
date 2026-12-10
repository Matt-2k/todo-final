import { Task } from '../domain/Task';
import { CodigoEstado } from '../domain/TaskStatus';
import { curry2, invertir, pipe } from './combinators';

/**
 * Operaciones puras sobre listas de tareas (paradigma funcional).
 *
 * Reglas que cumple todo este módulo:
 *  - Funciones puras: mismo argumento, mismo resultado; sin efectos.
 *  - Nunca modifican la lista recibida: devuelven una lista nueva.
 *  - Sin bucles `for`/`while`: sólo map, filter, reduce y recursión.
 */

/** Lista de sólo lectura de tareas. */
export type Tareas = readonly Task[];
/** Función que compara dos tareas (sirve para ordenar). */
export type Comparador = (a: Task, b: Task) => number;

// ---------- Utilidades de texto ----------

/** Quita tildes y pasa a minúsculas, para comparar sin distinguir acentos. */
export const normalizar = (texto: string): string =>
  texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

// ---------- Filtros (devuelven funciones de Tareas -> Tareas) ----------

/** Excluye las tareas eliminadas lógicamente. */
export const vigentes = (tareas: Tareas): Tareas => tareas.filter((t) => !t.estaEliminada);

/** Filtra por estado. Currificada: `conEstado('PENDING')(tareas)`. */
export const conEstado = curry2((codigo: CodigoEstado, tareas: Tareas): Tareas =>
  tareas.filter((t) => t.estado.codigo === codigo),
);

/** Filtra las tareas cuyo título contiene el texto (sin distinguir tildes ni mayúsculas). */
export const conTituloQueContiene = curry2((texto: string, tareas: Tareas): Tareas =>
  tareas.filter((t) => normalizar(t.titulo).includes(normalizar(texto.trim()))),
);

/** Filtra las tareas vencidas respecto de `ahora`. */
export const vencidas = curry2((ahora: Date, tareas: Tareas): Tareas =>
  tareas.filter((t) => t.estaVencida(ahora)),
);

// ---------- Ordenamiento ----------

/** Compara dos fechas opcionales; las que no tienen fecha van al final. */
const compararFechasOpcionales = (a: Date | null, b: Date | null): number =>
  a === null && b === null ? 0 : a === null ? 1 : b === null ? -1 : a.getTime() - b.getTime();

export const porTitulo: Comparador = (a, b) =>
  normalizar(a.titulo).localeCompare(normalizar(b.titulo), 'es');
export const porVencimiento: Comparador = (a, b) =>
  compararFechasOpcionales(a.vencimiento, b.vencimiento);
export const porCreacion: Comparador = (a, b) => a.creacion.getTime() - b.creacion.getTime();
export const porDificultad: Comparador = (a, b) => a.dificultad.valor - b.dificultad.valor;

/** Criterio de orden que se ofrece en el menú. */
export interface CriterioOrden {
  readonly clave: string;
  readonly etiqueta: string;
  readonly comparador: Comparador;
}

/** Catálogo de criterios disponibles (se agrega uno nuevo sin tocar el resto). */
export const CRITERIOS_ORDEN: readonly CriterioOrden[] = Object.freeze([
  { clave: 'titulo', etiqueta: 'Título (A-Z)', comparador: porTitulo },
  { clave: 'vencimiento', etiqueta: 'Fecha de vencimiento', comparador: porVencimiento },
  { clave: 'creacion', etiqueta: 'Fecha de creación', comparador: porCreacion },
  { clave: 'dificultad', etiqueta: 'Dificultad', comparador: porDificultad },
]);

/** Ordena sin modificar la lista original (ordena una copia). */
export const ordenarPor =
  (comparador: Comparador) =>
  (tareas: Tareas): Tareas =>
    [...tareas].sort(comparador);

/** Igual que `ordenarPor` pero de mayor a menor. */
export const ordenarDescendente = (comparador: Comparador) => ordenarPor(invertir(comparador));

// ---------- "Altas, bajas y modificaciones" sin mutar ----------

/** Devuelve una lista nueva con la tarea agregada al final. */
export const agregarTarea = (tareas: Tareas, nueva: Task): Tareas => [...tareas, nueva];

/** Devuelve una lista nueva donde la tarea con el mismo id fue reemplazada. */
export const reemplazarTarea = (tareas: Tareas, actualizada: Task): Tareas =>
  tareas.map((t) => (t.id === actualizada.id ? actualizada : t));

/** Busca una tarea por id. */
export const buscarPorId = (tareas: Tareas, id: string): Task | undefined =>
  tareas.find((t) => t.id === id);

/** Pipeline típico del listado: sólo vigentes, filtrada por estado y ordenada. */
export const listado = (codigo: CodigoEstado | undefined, comparador: Comparador) =>
  pipe<Tareas>(
    vigentes,
    codigo === undefined ? (tareas) => tareas : conEstado(codigo),
    ordenarPor(comparador),
  );
