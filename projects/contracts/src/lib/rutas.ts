import { RolUsuario } from './sesion.port';

/**
 * Rutas públicas entre dominios (contrato único).
 * Ningún microfrontend ni el shell deben escribir estas rutas a mano.
 */
export const RUTAS = {
  login: '/login',
  profesional: '/profesional',
  paciente: '/paciente',
  pacienteHoy: '/paciente/hoy',
  pacienteRegistrar: '/paciente/registrar',
  pacientePlan: '/paciente/plan',
  pacienteProgreso: '/paciente/progreso',
  pacientePerfil: '/paciente/perfil',
} as const;

export type RutaPublica = (typeof RUTAS)[keyof typeof RUTAS];

export type VarianteResumenIndicadores = 'completa' | 'compacta';

export type EntradasGraficaEvolucion = {
  readonly pacienteId: number;
  readonly rol: RolUsuario;
};

export type EntradasResumenIndicadores = EntradasGraficaEvolucion & {
  readonly variante: VarianteResumenIndicadores;
};
