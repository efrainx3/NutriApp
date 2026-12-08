import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { PacienteResumen } from '@nutriruta/contracts';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { configurarMockApi, mockApiInterceptor, reiniciarMockApi } from '../public-api';

describe('@nutriruta/mock-api — Interceptor en memoria', () => {
  beforeEach(() => {
    reiniciarMockApi();
    configurarMockApi({ latenciaMinMs: 0, latenciaMaxMs: 0 });
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([mockApiInterceptor]))],
    });
  });

  it('devuelve los 6 pacientes semilla incluyendo a Jorge R.', async () => {
    const http = TestBed.inject(HttpClient);
    const pacientes = await firstValueFrom(http.get<PacienteResumen[]>('/api/pacientes'));
    expect(pacientes.length).toBe(6);
    expect(pacientes[0].nombre).toBe('Jorge R.');
    expect(pacientes[0].id).toBe(1);
  });

  it('rechaza peticiones cuando se simula sin conexión', async () => {
    configurarMockApi({ enLinea: false });
    const http = TestBed.inject(HttpClient);
    await expect(firstValueFrom(http.get('/api/pacientes'))).rejects.toMatchObject({ status: 0 });
  });
});
