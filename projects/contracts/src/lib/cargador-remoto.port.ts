import { InjectionToken } from '@angular/core';

export type CargadorRemotoPort = <T = Record<string, unknown>>(
  remoteName: string,
  exposedModule: string
) => Promise<T>;

/**
 * Puerto provisto por el shell usando el `loadRemoteModule` devuelto por `initFederation()`.
 * Permite a los remotos cargar componentes federados (como GraficaEvolucion) sin acoplarse
 * a una copia local del runtime de Native Federation.
 */
export const CARGADOR_REMOTO = new InjectionToken<CargadorRemotoPort>('CARGADOR_REMOTO');
