import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { RUTAS, RolUsuario } from '@nutriruta/contracts';
import { SesionStore } from './sesion.store';

export function rolGuard(rolPermitido: RolUsuario): CanActivateFn {
  return () => {
    const store = inject(SesionStore);
    const router = inject(Router);
    const sesion = store.sesion();

    if (!sesion || !sesion.consentimiento) {
      return router.createUrlTree([RUTAS.login]);
    }

    if (sesion.rol !== rolPermitido) {
      const rutaPropia = sesion.rol === 'Nutricionista' ? RUTAS.profesional : RUTAS.paciente;
      return router.createUrlTree([rutaPropia]);
    }

    return true;
  };
}
