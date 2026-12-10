import { createInterface } from 'node:readline';

/** Se cerró la entrada (Ctrl+D o fin del archivo de entrada). */
export class EntradaCerradaError extends Error {
  constructor() {
    super('Entrada cerrada');
    this.name = 'EntradaCerradaError';
  }
}

/**
 * Contrato de entrada/salida de la aplicación.
 * Toda la interacción pasa por aquí: así los menús se pueden probar con una
 * consola "guionada" sin necesidad de un teclado real.
 */
export interface Consola {
  /** Muestra un texto (agrega salto de línea). */
  escribir(texto: string): void;
  /** Muestra una pregunta y devuelve la línea escrita, sin tocar espacios. */
  preguntar(pregunta: string): Promise<string>;
  /** Libera la entrada. */
  cerrar(): void;
}

/** Consola real sobre la terminal (stdin/stdout). Funciona también con entrada redirigida. */
export class ConsolaReadline implements Consola {
  private readonly interfaz = createInterface({ input: process.stdin });
  private readonly lineas = this.interfaz[Symbol.asyncIterator]();

  escribir(texto: string): void {
    console.log(texto);
  }

  async preguntar(pregunta: string): Promise<string> {
    process.stdout.write(pregunta);
    const siguiente = await this.lineas.next();
    if (siguiente.done === true) throw new EntradaCerradaError();
    return String(siguiente.value).replace(/\r$/, '');
  }

  cerrar(): void {
    this.interfaz.close();
  }
}
