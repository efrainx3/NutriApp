import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners, signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { SESION_PORT } from '@nutriruta/contracts';
import { mockApiInterceptor } from '@nutriruta/mock-api';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([mockApiInterceptor])),
    {
      provide: SESION_PORT,
      useValue: {
        sesion: signal({
          usuarioId: 'usr-jorge',
          nombre: 'Jorge R. (Aislado)',
          rol: 'Paciente' as const,
          pacienteId: 1,
          consentimiento: true,
        }).asReadonly(),
      },
    },
  ],
};
