import { EvolucionPacienteData } from '@nutriruta/contracts';
import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const evolucionEvents = eventGroup({
  source: 'Evolucion',
  events: {
    cargaSolicitada: type<{ pacienteId: number }>(),
    evolucionCargada: type<EvolucionPacienteData>(),
    cargaFallida: type<string>(),
    sesionCerrada: type<void>(),
  },
});
