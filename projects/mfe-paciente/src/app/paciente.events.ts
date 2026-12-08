import {
  HoyPacienteResponse,
  NivelCumplimiento,
  RegistroComida,
  TipoComida,
} from '@nutriruta/contracts';
import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export interface SolicitudRegistroComida {
  readonly pacienteId: number;
  readonly fecha: string;
  readonly tipoComida: TipoComida;
  readonly nombreComida: string;
  readonly cumplimiento: NivelCumplimiento;
  readonly nota?: string;
}

export const pacienteEvents = eventGroup({
  source: 'Paciente',
  events: {
    hoySolicitado: type<{ pacienteId: number }>(),
    hoyCargado: type<HoyPacienteResponse>(),
    cargaFallida: type<string>(),
    comidaRegistrada: type<SolicitudRegistroComida>(),
    registroConfirmado: type<RegistroComida>(),
    registroEncoladoOffline: type<RegistroComida>(),
    colaSincronizada: type<{ cantidad: number }>(),
    conexionCambiada: type<{ enLinea: boolean }>(),
    sesionCerrada: type<void>(),
  },
});
