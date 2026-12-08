import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SESION_PORT, escuchar } from '@nutriruta/contracts';
import { USUARIOS_SEMILLA } from '@nutriruta/mock-api';
import { describe, expect, it, vi } from 'vitest';
import { cargarRemoto } from './federacion/cargar-remoto';
import { extraerVersionDeUrl } from './federacion/manifiesto-diagnostico.service';
import { RemotoNoDisponibleComponent } from './federacion/remoto-no-disponible.component';
import { SesionStore, crearSesionPortDesdeStore } from './sesion/sesion.store';

describe('Shell — Federación y Sesión', () => {
  it('cargarRemoto() devuelve la ruta de fallback accesible cuando el remoto está caído', async () => {
    const cargadorFallido = vi.fn().mockRejectedValue(new Error('ERR_CONNECTION_REFUSED'));
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const rutas = await cargarRemoto('mfe-evolucion', './GraficaEvolucion', 'routes', cargadorFallido);

    expect(rutas.length).toBe(1);
    expect(rutas[0].component).toBe(RemotoNoDisponibleComponent);
    errorSpy.mockRestore();
  });

  it('extrae correctamente la versión de URLs desplegadas e identifica modo local', () => {
    expect(extraerVersionDeUrl('/mfe/paciente/2.2.0/remoteEntry.json')).toBe('2.2.0');
    expect(extraerVersionDeUrl('http://localhost:4202/remoteEntry.json')).toBe('dev (local)');
  });

  it('SesionStore expone SESION_PORT solo lectura y publica nr:sesion-cerrada al cerrar sesión', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: SESION_PORT, useFactory: crearSesionPortDesdeStore },
      ],
    });

    const store = TestBed.inject(SesionStore);
    const sesionPort = TestBed.inject(SESION_PORT);
    const onCerrada = vi.fn();
    const off = escuchar('nr:sesion-cerrada', onCerrada);

    store.iniciarSesion(USUARIOS_SEMILLA[1], true);
    expect(sesionPort.sesion()?.nombre).toBe('Jorge R.');
    expect(sesionPort.sesion()?.rol).toBe('Paciente');
    expect(sesionPort.sesion()?.pacienteId).toBe(1);

    store.cerrarSesion('usuario');
    expect(sesionPort.sesion()).toBeNull();
    expect(onCerrada).toHaveBeenCalledWith({ motivo: 'usuario', version: 1 });
    off();
  });
});
