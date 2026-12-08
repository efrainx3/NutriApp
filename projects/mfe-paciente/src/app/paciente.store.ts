import { HttpClient } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import {
  HoyPacienteResponse,
  PacienteResumen,
  PlantillaPlan,
  RegistroComida,
  calcularProgresoSemanalDias,
  publicar,
} from '@nutriruta/contracts';
import { mapResponse } from '@ngrx/operators';
import { signalStore, withComputed, withState } from '@ngrx/signals';
import { Events, on, withEventHandlers, withReducer } from '@ngrx/signals/events';
import { catchError, concatMap, EMPTY, from, map, of, switchMap, tap } from 'rxjs';
import { ColaOfflineService, RegistroPendienteOffline } from './offline/cola-offline.service';
import { pacienteEvents } from './paciente.events';

export interface PacienteState {
  fechaHoy: string;
  paciente: PacienteResumen | null;
  planActivo: PlantillaPlan | null;
  registrosHoy: readonly RegistroComida[];
  registrosSemana: readonly RegistroComida[];
  pendientesOffline: number;
  enLinea: boolean;
  cargando: boolean;
  mensajeConfirmacion: string;
  error: string | null;
}

export const ESTADO_INICIAL_PACIENTE: PacienteState = {
  fechaHoy: '2026-11-21',
  paciente: null,
  planActivo: null,
  registrosHoy: [],
  registrosSemana: [],
  pendientesOffline: 0,
  enLinea: true,
  cargando: false,
  mensajeConfirmacion: '',
  error: null,
};

function reemplazarRegistro(
  lista: readonly RegistroComida[],
  nuevo: RegistroComida
): readonly RegistroComida[] {
  const sinAnterior = lista.filter(
    (r) => !(r.fecha === nuevo.fecha && r.tipoComida === nuevo.tipoComida)
  );
  return [...sinAnterior, nuevo];
}

/**
 * Store privado de mfe-paciente (NO providedIn: 'root').
 * Provisto en las rutas raíz de mfe-paciente junto con provideDispatcher().
 */
export const PacienteStore = signalStore(
  withState(ESTADO_INICIAL_PACIENTE),
  withReducer(
    on(pacienteEvents.hoySolicitado, () => ({
      cargando: true,
      error: null,
    })),
    on(pacienteEvents.hoyCargado, ({ payload }) => ({
      fechaHoy: payload.fechaHoy,
      paciente: payload.paciente,
      planActivo: payload.planActivo,
      registrosHoy: payload.registrosHoy,
      registrosSemana: payload.registrosSemana,
      cargando: false,
      error: null,
    })),
    on(pacienteEvents.cargaFallida, ({ payload }) => ({
      cargando: false,
      error: payload,
    })),
    // Actualización optimista inmediata
    on(pacienteEvents.comidaRegistrada, ({ payload }, state) => {
      const optimista: RegistroComida = {
        id: `opt-${payload.pacienteId}-${payload.tipoComida}-${Date.now()}`,
        pacienteId: payload.pacienteId,
        fecha: payload.fecha,
        tipoComida: payload.tipoComida,
        nombreComida: payload.nombreComida,
        cumplimiento: payload.cumplimiento,
        nota: payload.nota,
        estadoSincronizacion: state.enLinea ? 'guardando' : 'pendiente',
        creadoEn: new Date().toISOString(),
      };
      return {
        registrosHoy: reemplazarRegistro(state.registrosHoy, optimista),
        registrosSemana: reemplazarRegistro(state.registrosSemana, optimista),
        mensajeConfirmacion: state.enLinea
          ? `Registramos tu ${payload.nombreComida.toLowerCase()}. Sincronizando…`
          : `Guardamos tu ${payload.nombreComida.toLowerCase()} sin conexión. Se sincronizará al reconectar.`,
        error: null,
      };
    }),
    on(pacienteEvents.registroConfirmado, ({ payload }, state) => ({
      registrosHoy: reemplazarRegistro(state.registrosHoy, payload),
      registrosSemana: reemplazarRegistro(state.registrosSemana, payload),
      mensajeConfirmacion: `¡Listo! ${payload.nombreComida} registrado y sincronizado.`,
      error: null,
    })),
    on(pacienteEvents.registroEncoladoOffline, ({ payload }, state) => ({
      registrosHoy: reemplazarRegistro(state.registrosHoy, payload),
      registrosSemana: reemplazarRegistro(state.registrosSemana, payload),
      pendientesOffline: state.pendientesOffline + 1,
      mensajeConfirmacion: `${payload.nombreComida} guardado en la cola sin conexión.`,
      error: null,
    })),
    on(pacienteEvents.colaSincronizada, ({ payload }, state) => ({
      pendientesOffline: 0,
      registrosHoy: state.registrosHoy.map((r) => ({
        ...r,
        estadoSincronizacion: 'sincronizado' as const,
      })),
      registrosSemana: state.registrosSemana.map((r) => ({
        ...r,
        estadoSincronizacion: 'sincronizado' as const,
      })),
      mensajeConfirmacion:
        payload.cantidad > 0
          ? `Se sincronizaron ${payload.cantidad} registro(s) pendientes al recuperar la conexión.`
          : state.mensajeConfirmacion,
    })),
    on(pacienteEvents.conexionCambiada, ({ payload }) => ({
      enLinea: payload.enLinea,
    })),
    on(pacienteEvents.sesionCerrada, () => ({
      ...ESTADO_INICIAL_PACIENTE,
    }))
  ),
  withComputed((store) => ({
    progresoSemanal: computed(() => calcularProgresoSemanalDias(store.registrosSemana(), 7)),
    proximaComidaPendiente: computed(() => {
      const plan = store.planActivo();
      if (!plan) return null;
      const registradas = new Set(store.registrosHoy().map((r) => r.tipoComida));
      return plan.comidas.find((c) => !registradas.has(c.tipo)) ?? plan.comidas[0] ?? null;
    }),
  })),
  withEventHandlers(
    (
      store,
      events = inject(Events),
      http = inject(HttpClient),
      colaOffline = inject(ColaOfflineService)
    ) => ({
      cargarHoy$: events.on(pacienteEvents.hoySolicitado).pipe(
        switchMap(({ payload }) =>
          http.get<HoyPacienteResponse>(`/api/pacientes/${payload.pacienteId}/hoy`).pipe(
            mapResponse({
              next: (resp) => pacienteEvents.hoyCargado(resp),
              error: () =>
                pacienteEvents.cargaFallida(
                  'No fue posible cargar tu plan de hoy. Revisa tu conexión e inténtalo de nuevo.'
                ),
            })
          )
        )
      ),

      guardarComida$: events.on(pacienteEvents.comidaRegistrada).pipe(
        concatMap(({ payload }) => {
          const itemPendiente: RegistroPendienteOffline = {
            id: `off-${payload.pacienteId}-${payload.fecha}-${payload.tipoComida}`,
            pacienteId: payload.pacienteId,
            fecha: payload.fecha,
            tipoComida: payload.tipoComida,
            nombreComida: payload.nombreComida,
            cumplimiento: payload.cumplimiento,
            nota: payload.nota,
            creadoEn: new Date().toISOString(),
          };

          if (!store.enLinea()) {
            return from(colaOffline.encolar(itemPendiente)).pipe(
              map(() =>
                pacienteEvents.registroEncoladoOffline({
                  ...itemPendiente,
                  estadoSincronizacion: 'pendiente',
                })
              )
            );
          }

          return http
            .post<RegistroComida>(`/api/pacientes/${payload.pacienteId}/registros`, payload)
            .pipe(
              tap((confirmado) => {
                publicar('nr:registro-sincronizado', {
                  pacienteId: confirmado.pacienteId,
                  fecha: confirmado.fecha,
                });
              }),
              map((confirmado) => pacienteEvents.registroConfirmado(confirmado)),
              catchError(() =>
                from(colaOffline.encolar(itemPendiente)).pipe(
                  map(() =>
                    pacienteEvents.registroEncoladoOffline({
                      ...itemPendiente,
                      estadoSincronizacion: 'pendiente',
                    })
                  )
                )
              )
            );
        })
      ),

      sincronizarAlReconectar$: events.on(pacienteEvents.conexionCambiada).pipe(
        switchMap(({ payload }) => {
          if (!payload.enLinea) {
            return EMPTY;
          }
          return from(colaOffline.listar()).pipe(
            switchMap((pendientes) => {
              if (pendientes.length === 0) {
                return EMPTY;
              }
              return from(pendientes).pipe(
                concatMap((item) =>
                  http
                    .post<RegistroComida>(`/api/pacientes/${item.pacienteId}/registros`, item)
                    .pipe(
                      switchMap((confirmado) =>
                        from(colaOffline.eliminar(item.id)).pipe(
                          tap(() => {
                            publicar('nr:registro-sincronizado', {
                              pacienteId: confirmado.pacienteId,
                              fecha: confirmado.fecha,
                            });
                          }),
                          map(() => confirmado)
                        )
                      ),
                      catchError(() => of(null))
                    )
                ),
                switchMap(() => from(colaOffline.listar())),
                map((restantes) =>
                  pacienteEvents.colaSincronizada({
                    cantidad: Math.max(pendientes.length - restantes.length, 0),
                  })
                )
              );
            })
          );
        })
      ),

      limpiarColaAlCerrarSesion$: events.on(pacienteEvents.sesionCerrada).pipe(
        tap(() => {
          void colaOffline.vaciar();
        })
      ),
    })
  )
);
