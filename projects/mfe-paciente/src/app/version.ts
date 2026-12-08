/**
 * Versión controlada de mfe-paciente para demostrar despliegues independientes y rollback.
 * En versión >= 2.2.0 se muestra la etiqueta visible "Nuevo" en el progreso semanal.
 */
export const VERSION_MFE_PACIENTE = '2.1.0';

export function detectarVersionActivaPaciente(): string {
  try {
    const match = /\/mfe\/paciente\/([^/]+)\//.exec(import.meta.url);
    if (match) {
      return match[1];
    }
  } catch {
    // Fallback a la constante de compilación
  }
  return VERSION_MFE_PACIENTE;
}

export function esVersionConNovedad(version: string): boolean {
  const partes = version.split('.').map(Number);
  const mayor = partes[0] ?? 0;
  const menor = partes[1] ?? 0;
  return mayor > 2 || (mayor === 2 && menor >= 2);
}
