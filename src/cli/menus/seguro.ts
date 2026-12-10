import { DomainError } from '../../domain/errors';
import { Contexto } from '../contexto';

/**
 * Ejecuta una acción de menú y convierte los errores esperados del dominio
 * (validación, transición inválida, archivo no escribible) en un mensaje
 * amigable en lugar de cerrar el programa.
 */
export async function ejecutarSeguro(ctx: Contexto, accion: () => Promise<void>): Promise<void> {
  try {
    await accion();
  } catch (error) {
    if (!(error instanceof DomainError)) throw error; // un error inesperado no se esconde
    ctx.consola.escribir(`  ✖ ${error.message}`);
  }
}
