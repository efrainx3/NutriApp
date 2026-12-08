import {
  FichaPacienteDetalle,
  PacienteResumen,
  PlantillaPlan,
  RegistroComida,
  ValoracionClinica,
} from '@nutriruta/contracts';
import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export type NuevaValoracionPayload = Omit<ValoracionClinica, 'id' | 'pacienteId' | 'fecha'>;

export const clinicaEvents = eventGroup({
  source: 'Clinica',
  events: {
    listaSolicitada: type<void>(),
    listaCargada: type<PacienteResumen[]>(),
    busquedaCambiada: type<string>(),
    pacienteSeleccionado: type<{ pacienteId: number }>(),
    fichaCargada: type<{ detalle: FichaPacienteDetalle; registros: RegistroComida[] }>(),
    plantillasSolicitadas: type<void>(),
    plantillasCargadas: type<PlantillaPlan[]>(),
    valoracionEnviada: type<{ pacienteId: number; datos: NuevaValoracionPayload }>(),
    valoracionConfirmada: type<ValoracionClinica>(),
    valoracionFallida: type<string>(),
    planAsignadoSolicitado: type<{ pacienteId: number; planId: string }>(),
    planAsignadoConfirmado: type<FichaPacienteDetalle>(),
    errorOperacion: type<string>(),
    sesionCerrada: type<void>(),
  },
});
