import { Task } from '../domain/Task';
import { Conteo, Estadisticas } from '../functional/taskStats';
import { Tareas } from '../functional/taskQueries';

/**
 * Presentación: convierte datos del dominio en texto. Son funciones puras
 * (reciben todo lo que necesitan, incluso la hora) y no imprimen nada: así la
 * presentación queda separada de la lógica de negocio.
 */

const SIN_DATOS = 'Sin datos';
const dosDigitos = (n: number): string => String(n).padStart(2, '0');

/** Formatea una fecha como DD/MM/AAAA HH:MM, o "Sin datos" si no hay valor. */
export const formatearFecha = (fecha: Date | null): string =>
  fecha === null
    ? SIN_DATOS
    : `${dosDigitos(fecha.getDate())}/${dosDigitos(fecha.getMonth() + 1)}/${fecha.getFullYear()} ` +
      `${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}`;

/** Marca de alerta si la tarea está vencida. */
const marcaDeVencida = (tarea: Task, ahora: Date): string => (tarea.estaVencida(ahora) ? ' ⚠ VENCIDA' : '');

/** Línea resumida para los listados: "1. ⏳ Título  ★☆☆". */
export const lineaDeTarea = (numero: number, tarea: Task, ahora: Date): string =>
  `${String(numero).padStart(2)}. ${tarea.estado.icono} ${tarea.titulo}  ${tarea.dificultad.estrellas}` +
  (tarea.vencimiento === null ? '' : `  (vence ${formatearFecha(tarea.vencimiento)})`) +
  marcaDeVencida(tarea, ahora);

/** Listado numerado de tareas. */
export const listadoDeTareas = (tareas: Tareas, ahora: Date): string =>
  tareas.map((t, i) => lineaDeTarea(i + 1, t, ahora)).join('\n');

/** Detalle completo de una tarea. Los campos vacíos muestran una leyenda. */
export const detalleDeTarea = (tarea: Task, relacionadas: Tareas, ahora: Date): string =>
  [
    '───────────── DETALLE DE TAREA ─────────────',
    `  Título:          ${tarea.titulo}${marcaDeVencida(tarea, ahora)}`,
    `  Descripción:     ${tarea.descripcion ?? SIN_DATOS}`,
    `  Estado:          ${tarea.estado.icono} ${tarea.estado.etiqueta}`,
    `  Dificultad:      ${tarea.dificultad.estrellas} (${tarea.dificultad.etiqueta})`,
    `  Vencimiento:     ${formatearFecha(tarea.vencimiento)}`,
    `  Creación:        ${formatearFecha(tarea.creacion)}`,
    `  Última edición:  ${formatearFecha(tarea.ultimaEdicion)}`,
    `  Relacionadas:    ${relacionadas.length === 0 ? 'Ninguna' : relacionadas.map((r) => r.titulo).join(' | ')}`,
    `  Id:              ${tarea.id}`,
    '─────────────────────────────────────────────',
  ].join('\n');

const ANCHO_BARRA = 20;
const barra = (porcentaje: number): string => '█'.repeat(Math.round((porcentaje / 100) * ANCHO_BARRA));

const lineaDeConteo = (c: Conteo): string =>
  `  ${c.etiqueta.padEnd(10)} ${String(c.cantidad).padStart(3)}  ${String(c.porcentaje.toFixed(1)).padStart(5)}%  ${barra(c.porcentaje)}`;

/** Informe de estadísticas listo para imprimir. */
export const informeDeEstadisticas = (e: Estadisticas): string =>
  [
    '────────────── ESTADÍSTICAS ──────────────',
    `  Total de tareas: ${e.total}`,
    '',
    '  Por estado:',
    ...e.porEstado.map(lineaDeConteo),
    '',
    '  Por dificultad:',
    ...e.porDificultad.map(lineaDeConteo),
    '───────────────────────────────────────────',
  ].join('\n');
