import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import {
  EvolucionPacienteData,
  IndicadoresPaciente,
  MedicionSemanal,
} from '@nutriruta/contracts';
import { mapResponse } from '@ngrx/operators';
import { signalStore, withState } from '@ngrx/signals';
import { Events, on, withEventHandlers, withReducer } from '@ngrx/signals/events';
import { switchMap } from 'rxjs';
import { evolucionEvents } from './evolucion.events';

export interface EvolucionState {
  pacienteId: number | null;
  tallaCm: number;
  indicadores: IndicadoresPaciente | null;
  mediciones: readonly MedicionSemanal[];
  cargando: boolean;
  error: string | null;
}

export const ESTADO_INICIAL_EVOLUCION: EvolucionState = {
  pacienteId: null,
  tallaCm: 0,
  indicadores: null,
  mediciones: [],
  cargando: false,
  error: null,
};

/**
 * Store privado de mfe-evolucion.
 * NO usa providedIn: 'root': se provee en cada componente expuesto junto con provideDispatcher().
 * Las cifras e indicadores provienen ya calculados desde la API (mock-api en demo); este dominio solo los presenta.
 */
export const EvolucionStore = signalStore(
  withState(ESTADO_INICIAL_EVOLUCION),
  withReducer(
    on(evolucionEvents.cargaSolicitada, ({ payload }) => ({
      pacienteId: payload.pacienteId,
      cargando: true,
      error: null,
    })),
    on(evolucionEvents.evolucionCargada, ({ payload }) => ({
      pacienteId: payload.pacienteId,
      tallaCm: payload.tallaCm,
      indicadores: payload.indicadores,
      mediciones: payload.mediciones,
      cargando: false,
      error: null,
    })),
    on(evolucionEvents.cargaFallida, ({ payload }) => ({
      cargando: false,
      error: payload,
    })),
    on(evolucionEvents.sesionCerrada, () => ({
      ...ESTADO_INICIAL_EVOLUCION,
    }))
  ),
  withEventHandlers((_store, events = inject(Events), http = inject(HttpClient)) => ({
    cargarEvolucion$: events.on(evolucionEvents.cargaSolicitada).pipe(
      switchMap(({ payload }) =>
        http.get<EvolucionPacienteData>(`/api/pacientes/${payload.pacienteId}/evolucion`).pipe(
          mapResponse({
            next: (data) => evolucionEvents.evolucionCargada(data),
            error: () =>
              evolucionEvents.cargaFallida(
                'No fue posible cargar la evolución del paciente en este momento.'
              ),
          })
        )
      )
    ),
  }))
);
