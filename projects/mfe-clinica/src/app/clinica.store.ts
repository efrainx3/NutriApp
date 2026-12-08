import { HttpClient } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import {
  FichaPacienteDetalle,
  PacienteResumen,
  PlantillaPlan,
  RegistroComida,
  ValoracionClinica,
  publicar,
  requiereAtencion,
} from '@nutriruta/contracts';
import { mapResponse } from '@ngrx/operators';
import { signalStore, withComputed, withState } from '@ngrx/signals';
import { Events, on, withEventHandlers, withReducer } from '@ngrx/signals/events';
import { forkJoin, switchMap, tap } from 'rxjs';
import { clinicaEvents } from './clinica.events';

export interface ClinicaState {
  pacientes: readonly PacienteResumen[];
  busqueda: string;
  pacienteSeleccionadoId: number | null;
  fichaActual: FichaPacienteDetalle | null;
  registrosPaciente: readonly RegistroComida[];
  plantillas: readonly PlantillaPlan[];
  cargandoLista: boolean;
  cargandoFicha: boolean;
  guardandoValoracion: boolean;
  guardandoPlan: boolean;
  mensajeExito: string;
  error: string | null;
}

export const ESTADO_INICIAL_CLINICA: ClinicaState = {
  pacientes: [],
  busqueda: '',
  pacienteSeleccionadoId: null,
  fichaActual: null,
  registrosPaciente: [],
  plantillas: [],
  cargandoLista: false,
  cargandoFicha: false,
  guardandoValoracion: false,
  guardandoPlan: false,
  mensajeExito: '',
  error: null,
};

/**
 * Store privado de mfe-clinica (NO providedIn: 'root').
 * Provisto en las rutas raíz de mfe-clinica junto con provideDispatcher().
 */
export const ClinicaStore = signalStore(
  withState(ESTADO_INICIAL_CLINICA),
  withReducer(
    on(clinicaEvents.listaSolicitada, () => ({
      cargandoLista: true,
      error: null,
    })),
    on(clinicaEvents.listaCargada, ({ payload }) => ({
      pacientes: payload,
      cargandoLista: false,
      error: null,
    })),
    on(clinicaEvents.busquedaCambiada, ({ payload }) => ({
      busqueda: payload,
    })),
    on(clinicaEvents.pacienteSeleccionado, ({ payload }) => ({
      pacienteSeleccionadoId: payload.pacienteId,
      cargandoFicha: true,
      mensajeExito: '',
      error: null,
    })),
    on(clinicaEvents.fichaCargada, ({ payload }) => ({
      fichaActual: payload.detalle,
      registrosPaciente: payload.registros,
      cargandoFicha: false,
      error: null,
    })),
    on(clinicaEvents.plantillasCargadas, ({ payload }) => ({
      plantillas: payload,
    })),
    on(clinicaEvents.valoracionEnviada, () => ({
      guardandoValoracion: true,
      mensajeExito: '',
      error: null,
    })),
    on(clinicaEvents.valoracionConfirmada, ({ payload }, state) => {
      const pacientesActualizados = state.pacientes.map((p) =>
        p.id === payload.pacienteId
          ? {
              ...p,
              pesoActualKg: payload.antropometria.pesoKg,
              tallaCm: payload.antropometria.tallaCm,
              proximoControl: payload.objetivos.proximoControlFecha,
            }
          : p
      );
      const fichaActualizada =
        state.fichaActual && state.fichaActual.paciente.id === payload.pacienteId
          ? {
              ...state.fichaActual,
              paciente: {
                ...state.fichaActual.paciente,
                pesoActualKg: payload.antropometria.pesoKg,
                tallaCm: payload.antropometria.tallaCm,
                proximoControl: payload.objetivos.proximoControlFecha,
              },
              ultimaValoracion: payload,
            }
          : state.fichaActual;
      return {
        pacientes: pacientesActualizados,
        fichaActual: fichaActualizada,
        guardandoValoracion: false,
        mensajeExito: `Valoración guardada (peso ${payload.antropometria.pesoKg.toFixed(1).replace('.', ',')} kg). Gráfica de evolución actualizada.`,
        error: null,
      };
    }),
    on(clinicaEvents.valoracionFallida, ({ payload }) => ({
      guardandoValoracion: false,
      error: payload,
    })),
    on(clinicaEvents.planAsignadoSolicitado, () => ({
      guardandoPlan: true,
      mensajeExito: '',
      error: null,
    })),
    on(clinicaEvents.planAsignadoConfirmado, ({ payload }, state) => ({
      fichaActual: payload,
      pacientes: state.pacientes.map((p) =>
        p.id === payload.paciente.id ? payload.paciente : p
      ),
      guardandoPlan: false,
      mensajeExito: `Plan "${payload.planActivo.nombre}" asignado correctamente.`,
      error: null,
    })),
    on(clinicaEvents.errorOperacion, ({ payload }) => ({
      cargandoLista: false,
      cargandoFicha: false,
      guardandoPlan: false,
      error: payload,
    })),
    on(clinicaEvents.sesionCerrada, () => ({
      ...ESTADO_INICIAL_CLINICA,
    }))
  ),
  withComputed((store) => ({
    pacientesOrdenados: computed(() => {
      const q = store.busqueda().trim().toLowerCase();
      const filtrados = q
        ? store
            .pacientes()
            .filter(
              (p) =>
                p.nombre.toLowerCase().includes(q) || p.diagnostico.toLowerCase().includes(q)
            )
        : [...store.pacientes()];

      return filtrados.sort((a, b) => {
        const atencionA = requiereAtencion(a.adherenciaActual, a.adherenciaSemanaAnterior) ? 0 : 1;
        const atencionB = requiereAtencion(b.adherenciaActual, b.adherenciaSemanaAnterior) ? 0 : 1;
        if (atencionA !== atencionB) {
          return atencionA - atencionB;
        }
        return a.adherenciaActual - b.adherenciaActual;
      });
    }),
  })),
  withEventHandlers((_store, events = inject(Events), http = inject(HttpClient)) => ({
    cargarLista$: events.on(clinicaEvents.listaSolicitada).pipe(
      switchMap(() =>
        http.get<PacienteResumen[]>('/api/pacientes').pipe(
          mapResponse({
            next: (lista) => clinicaEvents.listaCargada(lista),
            error: () =>
              clinicaEvents.errorOperacion('No fue posible cargar la lista de pacientes.'),
          })
        )
      )
    ),

    cargarPlantillas$: events.on(clinicaEvents.plantillasSolicitadas).pipe(
      switchMap(() =>
        http.get<PlantillaPlan[]>('/api/plantillas-plan').pipe(
          mapResponse({
            next: (plantillas) => clinicaEvents.plantillasCargadas(plantillas),
            error: () =>
              clinicaEvents.errorOperacion('No fue posible cargar las plantillas de plan.'),
          })
        )
      )
    ),

    cargarFicha$: events.on(clinicaEvents.pacienteSeleccionado).pipe(
      switchMap(({ payload }) =>
        forkJoin({
          detalle: http.get<FichaPacienteDetalle>(`/api/pacientes/${payload.pacienteId}`),
          registros: http.get<RegistroComida[]>(`/api/pacientes/${payload.pacienteId}/registros`),
        }).pipe(
          mapResponse({
            next: (res) => clinicaEvents.fichaCargada(res),
            error: () =>
              clinicaEvents.errorOperacion('No fue posible cargar la ficha del paciente.'),
          })
        )
      )
    ),

    guardarValoracion$: events.on(clinicaEvents.valoracionEnviada).pipe(
      switchMap(({ payload }) =>
        http
          .post<ValoracionClinica>(`/api/pacientes/${payload.pacienteId}/valoraciones`, payload.datos)
          .pipe(
            tap((confirmada) => {
              publicar('nr:valoracion-confirmada', {
                pacienteId: confirmada.pacienteId,
                valoracionId: confirmada.id,
              });
            }),
            mapResponse({
              next: (confirmada) => clinicaEvents.valoracionConfirmada(confirmada),
              error: () =>
                clinicaEvents.valoracionFallida(
                  'No se pudo guardar la valoración. Verifica la conexión e inténtalo nuevamente.'
                ),
            })
          )
      )
    ),

    asignarPlan$: events.on(clinicaEvents.planAsignadoSolicitado).pipe(
      switchMap(({ payload }) =>
        http
          .put<FichaPacienteDetalle>(`/api/pacientes/${payload.pacienteId}/plan`, {
            planId: payload.planId,
          })
          .pipe(
            mapResponse({
              next: (detalle) => clinicaEvents.planAsignadoConfirmado(detalle),
              error: () => clinicaEvents.errorOperacion('No se pudo asignar el plan nutricional.'),
            })
          )
      )
    ),
  }))
);
