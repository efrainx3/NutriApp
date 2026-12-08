import { initFederation, loadRemoteModule } from '@angular-architects/native-federation';
import { CargadorRemotoPort } from '@nutriruta/contracts';

declare global {
  interface Window {
    __NUTRIRUTA_LOAD_REMOTE__?: CargadorRemotoPort;
  }
}

initFederation('federation.manifest.json', {
  hostRemoteEntry: { url: './remoteEntry.json' },
})
  .then((resultado) => {
    window.__NUTRIRUTA_LOAD_REMOTE__ = <T = Record<string, unknown>>(
      remoteName: string,
      exposedModule: string
    ) => resultado.loadRemoteModule<T>(remoteName, exposedModule);
  })
  .catch((err) => {
    console.warn('[NutriRuta Shell] Algunos remotos no respondieron durante initFederation:', err);
    window.__NUTRIRUTA_LOAD_REMOTE__ = <T = Record<string, unknown>>(
      remoteName: string,
      exposedModule: string
    ) => loadRemoteModule<T>({ remoteName, exposedModule });
  })
  .then(() => import('./bootstrap'))
  .catch((err) => console.error('[NutriRuta Shell] Error al arrancar bootstrap:', err));
