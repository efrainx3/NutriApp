export const VERSION_CONTRATO_EVENTOS = 1 as const;

export interface EventoSesionCerradaPayload {
  readonly motivo: 'usuario' | 'expiracion';
}

export interface EventoValoracionConfirmadaPayload {
  readonly pacienteId: number;
  readonly valoracionId: string;
}

export interface EventoRegistroSincronizadoPayload {
  readonly pacienteId: number;
  readonly fecha: string;
}

export interface EventoConexionCambiadaPayload {
  readonly enLinea: boolean;
}

/**
 * Catálogo de eventos de integración entre microfrontends.
 * Regla de privacidad: transportan solo identificadores y metadatos técnicos, nunca datos clínicos.
 */
export interface CatalogoEventosIntegracion {
  'nr:sesion-cerrada': EventoSesionCerradaPayload;
  'nr:valoracion-confirmada': EventoValoracionConfirmadaPayload;
  'nr:registro-sincronizado': EventoRegistroSincronizadoPayload;
  'nr:conexion-cambiada': EventoConexionCambiadaPayload;
}

export type NombreEventoIntegracion = keyof CatalogoEventosIntegracion;

export type EventoIntegracionConVersion<K extends NombreEventoIntegracion> =
  CatalogoEventosIntegracion[K] & {
    readonly version: typeof VERSION_CONTRATO_EVENTOS;
  };

export const NOMBRES_EVENTOS_INTEGRACION: readonly NombreEventoIntegracion[] = [
  'nr:sesion-cerrada',
  'nr:valoracion-confirmada',
  'nr:registro-sincronizado',
  'nr:conexion-cambiada',
] as const;

/**
 * Publica un evento tipado de integración en `window` adjuntando `version`.
 */
export function publicar<K extends NombreEventoIntegracion>(
  nombre: K,
  detalle: CatalogoEventosIntegracion[K],
  target: EventTarget = window
): void {
  const payload: EventoIntegracionConVersion<K> = {
    ...detalle,
    version: VERSION_CONTRATO_EVENTOS,
  };
  target.dispatchEvent(new CustomEvent(nombre, { detail: payload }));
}

/**
 * Se suscribe a un evento tipado de integración en `window`.
 * Devuelve una función para cancelar la suscripción (ideal para `DestroyRef.onDestroy`).
 */
export function escuchar<K extends NombreEventoIntegracion>(
  nombre: K,
  manejador: (evento: EventoIntegracionConVersion<K>) => void,
  target: EventTarget = window
): () => void {
  const listener: EventListener = (ev: Event) => {
    const customEvent = ev as CustomEvent<EventoIntegracionConVersion<K>>;
    if (customEvent.detail && customEvent.detail.version === VERSION_CONTRATO_EVENTOS) {
      manejador(customEvent.detail);
    }
  };
  target.addEventListener(nombre, listener);
  return () => {
    target.removeEventListener(nombre, listener);
  };
}
