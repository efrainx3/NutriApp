import { Injectable } from '@angular/core';
import { NivelCumplimiento, TipoComida } from '@nutriruta/contracts';

export interface RegistroPendienteOffline {
  readonly id: string;
  readonly pacienteId: number;
  readonly fecha: string;
  readonly tipoComida: TipoComida;
  readonly nombreComida: string;
  readonly cumplimiento: NivelCumplimiento;
  readonly nota?: string;
  readonly creadoEn: string;
}

const DB_NAME = 'nutriruta-paciente-offline';
const STORE_NAME = 'registros_pendientes';
const DB_VERSION = 1;

/**
 * Cola persistente en IndexedDB solo para registros diarios pendientes de sincronizar.
 * Se vacía al sincronizar con el backend y al recibir `nr:sesion-cerrada`.
 * Provista en el alcance de ruta de mfe-paciente (no en root).
 */
@Injectable()
export class ColaOfflineService {
  private abrirDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB no disponible en este entorno.'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async encolar(item: RegistroPendienteOffline): Promise<void> {
    const db = await this.abrirDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }

  async listar(): Promise<RegistroPendienteOffline[]> {
    try {
      const db = await this.abrirDb();
      const items = await new Promise<RegistroPendienteOffline[]>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve((req.result as RegistroPendienteOffline[]) ?? []);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return items;
    } catch {
      return [];
    }
  }

  async eliminar(id: string): Promise<void> {
    const db = await this.abrirDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }

  async vaciar(): Promise<void> {
    try {
      const db = await this.abrirDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      // Silencioso si IndexedDB no está disponible
    }
  }
}
