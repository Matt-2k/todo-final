import { randomUUID } from 'node:crypto';
import { Clock, IdGenerator } from '../domain/ports';

/** Reloj real: devuelve la hora actual del sistema. */
export class SystemClock implements Clock {
  ahora(): Date {
    return new Date();
  }
}

/** Generador de ids UUID v4 (estándar de Node, no requiere dependencias). */
export class UuidGenerator implements IdGenerator {
  siguiente(): string {
    return randomUUID();
  }
}
