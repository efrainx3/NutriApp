import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  EstadoSesion,
  RUTAS,
  SesionPort,
  UsuarioDemo,
  publicar,
} from '@nutriruta/contracts';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';

export interface SesionState {
  sesion: EstadoSesion | null;
  enLinea: boolean;
}

const ESTADO_INICIAL: SesionState = {
  sesion: null,
  enLinea: true,
};

export const SesionStore = signalStore(
  { providedIn: 'root' },
  withState(ESTADO_INICIAL),
  withComputed((store) => ({
    autenticado: computed(() => store.sesion() !== null),
    rolActual: computed(() => store.sesion()?.rol ?? null),
  })),
  withMethods((store, router = inject(Router)) => ({
    iniciarSesion(usuario: UsuarioDemo, consentimiento: boolean): void {
      if (!consentimiento) {
        return;
      }
      const nuevaSesion: EstadoSesion = {
        usuarioId: usuario.usuarioId,
        nombre: usuario.nombre,
        rol: usuario.rol,
        pacienteId: usuario.pacienteId,
        consentimiento: true,
      };
      patchState(store, { sesion: nuevaSesion });
      const destino = usuario.rol === 'Nutricionista' ? RUTAS.profesional : RUTAS.paciente;
      void router.navigateByUrl(destino);
    },

    alternarConexion(): void {
      const nuevoEstado = !store.enLinea();
      patchState(store, { enLinea: nuevoEstado });
      publicar('nr:conexion-cambiada', { enLinea: nuevoEstado });
    },

    establecerConexion(enLinea: boolean): void {
      patchState(store, { enLinea });
      publicar('nr:conexion-cambiada', { enLinea });
    },

    cerrarSesion(motivo: 'usuario' | 'expiracion' = 'usuario'): void {
      patchState(store, { sesion: null, enLinea: true });
      publicar('nr:conexion-cambiada', { enLinea: true });
      publicar('nr:sesion-cerrada', { motivo });
      void router.navigateByUrl(RUTAS.login);
    },
  }))
);

export function crearSesionPortDesdeStore(): SesionPort {
  const store = inject(SesionStore);
  return {
    sesion: computed(() => store.sesion()),
  };
}
