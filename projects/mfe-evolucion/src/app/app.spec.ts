import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { publicar } from '@nutriruta/contracts';
import { configurarMockApi, mockApiInterceptor, reiniciarMockApi } from '@nutriruta/mock-api';
import { beforeEach, describe, expect, it } from 'vitest';
import { GraficaEvolucion } from './grafica-evolucion.component';

describe('mfe-evolucion — GraficaEvolucion y contratos de eventos', () => {
  beforeEach(() => {
    reiniciarMockApi();
    configurarMockApi({ latenciaMinMs: 0, latenciaMaxMs: 0 });
    TestBed.configureTestingModule({
      imports: [GraficaEvolucion],
      providers: [provideHttpClient(withInterceptors([mockApiInterceptor]))],
    });
  });

  it('carga las 8 semanas de Jorge R. y muestra resumen en tercera o segunda persona según rol', async () => {
    const fixture = TestBed.createComponent(GraficaEvolucion);
    fixture.componentRef.setInput('pacienteId', 1);
    fixture.componentRef.setInput('rol', 'Paciente');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.store.mediciones().length).toBe(8);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Bajaste 3,2 kg en 8 semanas');
  });

  it('escucha nr:valoracion-confirmada y reinicia el store al recibir nr:sesion-cerrada', async () => {
    const fixture = TestBed.createComponent(GraficaEvolucion);
    fixture.componentRef.setInput('pacienteId', 1);
    fixture.componentRef.setInput('rol', 'Nutricionista');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.store.mediciones().length).toBe(8);

    publicar('nr:valoracion-confirmada', { pacienteId: 1, valoracionId: 'val-test' });
    await fixture.whenStable();
    expect(fixture.componentInstance.store.mediciones().length).toBe(8);

    publicar('nr:sesion-cerrada', { motivo: 'usuario' });
    fixture.detectChanges();
    expect(fixture.componentInstance.store.mediciones().length).toBe(0);
    expect(fixture.componentInstance.store.pacienteId()).toBeNull();
  });
});
