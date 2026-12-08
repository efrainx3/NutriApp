import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { escuchar } from '@nutriruta/contracts';
import { configurarMockApi, mockApiInterceptor, reiniciarMockApi } from '@nutriruta/mock-api';
import { Dispatcher, provideDispatcher } from '@ngrx/signals/events';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clinicaEvents } from './clinica.events';
import { ClinicaStore } from './clinica.store';

describe('mfe-clinica — ClinicaStore y contratos de eventos', () => {
  beforeEach(() => {
    reiniciarMockApi();
    configurarMockApi({ latenciaMinMs: 0, latenciaMaxMs: 0 });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([mockApiInterceptor])),
        provideDispatcher(),
        ClinicaStore,
      ],
    });
  });

  it('ordena primero a los pacientes que requieren atención (Jorge R. primero)', async () => {
    const store = TestBed.inject(ClinicaStore);
    const dispatcher = TestBed.inject(Dispatcher);

    dispatcher.dispatch(clinicaEvents.listaSolicitada());
    await new Promise((r) => setTimeout(r, 30));

    const ordenados = store.pacientesOrdenados();
    expect(ordenados.length).toBe(6);
    expect(ordenados[0].nombre).toBe('Jorge R.');
    expect(ordenados[1].nombre).toBe('Elena Morales');
  });

  it('publica nr:valoracion-confirmada al guardar valoración y reinicia el store en sesionCerrada', async () => {
    const store = TestBed.inject(ClinicaStore);
    const dispatcher = TestBed.inject(Dispatcher);
    const onValoracion = vi.fn();
    const off = escuchar('nr:valoracion-confirmada', onValoracion);

    dispatcher.dispatch(clinicaEvents.listaSolicitada());
    dispatcher.dispatch(clinicaEvents.pacienteSeleccionado({ pacienteId: 1 }));
    await new Promise((r) => setTimeout(r, 30));

    dispatcher.dispatch(
      clinicaEvents.valoracionEnviada({
        pacienteId: 1,
        datos: {
          datosGenerales: { motivoConsulta: 'Control', gestante: false, semanasGestacion: null },
          antropometria: { pesoKg: 83.1, tallaCm: 172, circunferenciaCinturaCm: 96 },
          laboratorios: { glucosaAyunasMgDl: 102, hba1cPorcentaje: 5.9, trigliceridosMgDl: 150 },
          habitos: { horasSueno: 7, actividadFisicaMinSem: 150, consumoAguaLitros: 2 },
          objetivos: { metaPrincipal: 'Sostener plan', proximoControlFecha: '2026-12-15' },
        },
      })
    );
    await new Promise((r) => setTimeout(r, 30));

    expect(onValoracion).toHaveBeenCalledTimes(1);
    expect(onValoracion.mock.calls[0][0]).toMatchObject({ pacienteId: 1, version: 1 });
    expect(store.fichaActual()?.paciente.pesoActualKg).toBe(83.1);

    dispatcher.dispatch(clinicaEvents.sesionCerrada());
    expect(store.pacientes().length).toBe(0);
    expect(store.fichaActual()).toBeNull();
    off();
  });
});
