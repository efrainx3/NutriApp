import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { CARGADOR_REMOTO, CargadorRemotoPort, SESION_PORT } from '@nutriruta/contracts';
import { loadRemoteModule } from '@angular-architects/native-federation';
import { mockApiInterceptor } from '@nutriruta/mock-api';
import { routes } from './app.routes';
import { crearSesionPortDesdeStore } from './sesion/sesion.store';

const cargadorRemotoShell: CargadorRemotoPort = <T = Record<string, unknown>>(
  remoteName: string,
  exposedModule: string
) => {
  const fn = (window as unknown as { __NUTRIRUTA_LOAD_REMOTE__?: CargadorRemotoPort })
    .__NUTRIRUTA_LOAD_REMOTE__;
  if (fn) {
    return fn<T>(remoteName, exposedModule);
  }
  return loadRemoteModule<T>({ remoteName, exposedModule });
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([mockApiInterceptor])),
    {
      provide: SESION_PORT,
      useFactory: crearSesionPortDesdeStore,
    },
    {
      provide: CARGADOR_REMOTO,
      useValue: cargadorRemotoShell,
    },
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
