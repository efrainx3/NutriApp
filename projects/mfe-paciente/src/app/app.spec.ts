import 'fake-indexeddb/auto';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { escuchar } from '@nutriruta/contracts';
import { configurarMockApi, mockApiInterceptor, reiniciarMockApi } from '@nutriruta/mock-api';
import { Dispatcher, provideDispatcher } from '@ngrx/signals/events';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ColaOfflineService } from './offline/cola-offline.service';
import { pacienteEvents } from './paciente.events';
import { PacienteStore } from './paciente.store';

describe('mfe-paciente — PacienteStore, cola offline y contratos', () => {
  beforeEach(async () => {
    reiniciarMockApi();
    configurarMockApi({ latenciaMinMs: 0, latenciaMaxMs: 0 });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([mockApiInterceptor])),
        provideDispatcher(),
        ColaOfflineService,
        PacienteStore,
      ],
    });
    const cola = TestBed.inject(ColaOfflineService);
    await cola.vaciar();
  });

  it('publica nr:registro-sincronizado al registrar una comida en línea', async () => {
    const store = TestBed.inject(PacienteStore);
    const dispatcher = TestBed.inject(Dispatcher);
    const onSincronizado = vi.fn();
    const off = escuchar('nr:registro-sincronizado', onSincronizado);

    dispatcher.dispatch(
      pacienteEvents.comidaRegistrada({
        pacienteId: 1,
        fecha: '2026-11-21',
        tipoComida: 'almuerzo',
        nombreComida: 'Almuerzo',
        cumplimiento: 'completo',
      })
    );

    await new Promise((r) => setTimeout(r, 30));
    expect(onSincronizado).toHaveBeenCalledWith({
      pacienteId: 1,
      fecha: '2026-11-21',
      version: 1,
    });
    expect(store.registrosHoy().some((r) => r.tipoComida === 'almuerzo')).toBe(true);
    off();
  });

  it('encola en IndexedDB sin conexión, sincroniza al reconectar y reinicia con sesionCerrada', async () => {
    const store = TestBed.inject(PacienteStore);
    const dispatcher = TestBed.inject(Dispatcher);
    const cola = TestBed.inject(ColaOfflineService);

    dispatcher.dispatch(pacienteEvents.conexionCambiada({ enLinea: false }));
    dispatcher.dispatch(
      pacienteEvents.comidaRegistrada({
        pacienteId: 1,
        fecha: '2026-11-21',
        tipoComida: 'merienda',
        nombreComida: 'Merienda',
        cumplimiento: 'parcial',
      })
    );

    await new Promise((r) => setTimeout(r, 30));
    expect(store.pendientesOffline()).toBe(1);
    expect((await cola.listar()).length).toBe(1);

    dispatcher.dispatch(pacienteEvents.conexionCambiada({ enLinea: true }));
    await new Promise((r) => setTimeout(r, 50));
    expect(store.pendientesOffline()).toBe(0);
    expect((await cola.listar()).length).toBe(0);

    dispatcher.dispatch(pacienteEvents.sesionCerrada());
    expect(store.registrosHoy().length).toBe(0);
    expect(store.paciente()).toBeNull();
  });
});
