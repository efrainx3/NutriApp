import { InjectionToken, Signal } from '@angular/core';

export type RolUsuario = 'Nutricionista' | 'Paciente';

export interface EstadoSesion {
  readonly usuarioId: string;
  readonly nombre: string;
  readonly rol: RolUsuario;
  readonly pacienteId?: number;
  readonly consentimiento: boolean;
}

export interface SesionPort {
  readonly sesion: Signal<EstadoSesion | null>;
}

/**
 * Puerto de solo lectura provisto por el shell (o por el modo aislado de desarrollo de cada remoto).
 * Los microfrontends inyectan este token para leer la sesión activa; nunca la modifican.
 */
export const SESION_PORT = new InjectionToken<SesionPort>('SESION_PORT');
