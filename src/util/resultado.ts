/**
 * Resultado de una operación que puede fallar sin lanzar excepciones.
 * Se usa en los parsers de entrada: así la validación es una función pura
 * que devuelve datos, en lugar de un procedimiento con efectos.
 */
export type Resultado<T> =
  | { readonly ok: true; readonly valor: T }
  | { readonly ok: false; readonly error: string };

/** Construye un resultado exitoso. */
export const exito = <T>(valor: T): Resultado<T> => ({ ok: true, valor });

/** Construye un resultado fallido con un mensaje para la persona usuaria. */
export const fallo = <T = never>(error: string): Resultado<T> => ({ ok: false, error });
