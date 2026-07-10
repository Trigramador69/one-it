// Resultado tipado que devuelven las Server Actions. No lanzan excepciones
// hacia el componente cliente (coding-standards.md): siempre retornan éxito o
// un error representado como dato.

export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

export function ok<T>(data: T): ActionResult<T> {
  return { success: true, data };
}

export function fail<T = never>(error: string): ActionResult<T> {
  return { success: false, error };
}
