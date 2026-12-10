import { Clock, IdGenerator } from '../../src/domain/ports';
import { TaskFactory } from '../../src/domain/TaskFactory';
import { Consola, EntradaCerradaError } from '../../src/cli/Consola';

/** Reloj de prueba: siempre devuelve la misma hora (código determinista). */
export class RelojFijo implements Clock {
  constructor(private actual: Date = new Date(2026, 11, 7, 12, 0)) {}
  ahora(): Date { return new Date(this.actual); }
  avanzarDias(dias: number): void { this.actual = new Date(this.actual.getTime() + dias * 86_400_000); }
}

/** Ids secuenciales (t1, t2, ...) para poder predecirlos en los tests. */
export class IdsSecuenciales implements IdGenerator {
  private n = 0;
  siguiente(): string { this.n += 1; return `t${this.n}`; }
}

/** Consola que lee de un guion y guarda todo lo que se imprime. */
export class ConsolaGuionada implements Consola {
  readonly salida: string[] = [];
  constructor(private readonly entradas: string[]) {}
  escribir(texto: string): void { this.salida.push(texto); }
  async preguntar(pregunta: string): Promise<string> {
    this.salida.push(pregunta);
    const siguiente = this.entradas.shift();
    if (siguiente === undefined) throw new EntradaCerradaError();
    return siguiente;
  }
  cerrar(): void {}
  get texto(): string { return this.salida.join('\n'); }
}

/** Atajo para crear fábrica + reloj + ids de prueba. */
export const crearFabrica = () => {
  const reloj = new RelojFijo();
  return { reloj, fabrica: new TaskFactory(reloj, new IdsSecuenciales()) };
};
