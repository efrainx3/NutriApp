import { Injectable, signal } from '@angular/core';
import { ManifiestoFederacion } from '@nutriruta/contracts';

export interface EntradaDiagnosticoRemoto {
  readonly nombre: string;
  readonly url: string;
  readonly version: string;
}

export function extraerVersionDeUrl(url: string): string {
  const match = /\/mfe\/[^/]+\/([^/]+)\/remoteEntry\.json/.exec(url);
  if (match) {
    return match[1];
  }
  return 'dev (local)';
}

@Injectable({ providedIn: 'root' })
export class ManifiestoDiagnosticoService {
  readonly entradas = signal<readonly EntradaDiagnosticoRemoto[]>([]);
  readonly cargando = signal<boolean>(false);

  async cargar(): Promise<void> {
    this.cargando.set(true);
    try {
      const resp = await fetch('federation.manifest.json', { cache: 'no-store' });
      if (!resp.ok) {
        return;
      }
      const manifiesto = (await resp.json()) as ManifiestoFederacion;
      const lista: EntradaDiagnosticoRemoto[] = Object.entries(manifiesto).map(([nombre, url]) => ({
        nombre,
        url,
        version: extraerVersionDeUrl(url),
      }));
      this.entradas.set(lista);
    } catch {
      // Silencioso en modo pruebas sin servidor estático
    } finally {
      this.cargando.set(false);
    }
  }
}
