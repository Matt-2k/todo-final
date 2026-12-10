import { TaskService } from '../application/TaskService';
import { Clock } from '../domain/ports';
import { Consola } from './Consola';

/**
 * Dependencias que reciben todos los menús. En lugar de variables globales,
 * se pasan explícitamente por parámetro (un único argumento agrupa todo).
 */
export interface Contexto {
  readonly consola: Consola;
  readonly servicio: TaskService;
  readonly reloj: Clock;
}
