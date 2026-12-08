import { Routes } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/native-federation';
import { RemotoNoDisponibleComponent } from './remoto-no-disponible.component';

export type CargadorModuloFn = (
  remoteName: string,
  exposedModule: string
) => Promise<Record<string, unknown>>;

const cargadorPorDefecto: CargadorModuloFn = (remoteName, exposedModule) =>
  loadRemoteModule({ remoteName, exposedModule });

/**
 * Envuelve `loadRemoteModule` con aislamiento de fallos para rutas federadas.
 * Si el remoto no responde o falla la carga, devuelve una ruta de aviso accesible
 * con botón "Reintentar" sin interrumpir el resto de NutriRuta.
 */
export async function cargarRemoto(
  remoteName: string,
  exposedModule: string,
  exportName = 'routes',
  cargador: CargadorModuloFn = cargadorPorDefecto
): Promise<Routes> {
  try {
    const modulo = await cargador(remoteName, exposedModule);
    const rutas = modulo[exportName] as Routes | undefined;
    if (!rutas || !Array.isArray(rutas)) {
      throw new Error(`El remoto ${remoteName} no expuso "${exportName}" como arreglo de rutas.`);
    }
    return rutas;
  } catch (error) {
    console.error(`[NutriRuta Shell] Falló la carga del remoto "${remoteName}":`, error);
    return [
      {
        path: '**',
        component: RemotoNoDisponibleComponent,
      },
    ];
  }
}
