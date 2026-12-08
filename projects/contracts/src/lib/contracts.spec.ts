import { describe, expect, it, vi } from 'vitest';
import {
  NOMBRES_EVENTOS_INTEGRACION,
  RUTAS,
  VERSION_CONTRATO_EVENTOS,
  calcularCambioPeso,
  calcularImc,
  calcularPorcentajeAdherencia,
  calcularProgresoSemanalDias,
  clasificarImc,
  escuchar,
  publicar,
  requiereAtencion,
} from '../public-api';

describe('@nutriruta/contracts — Contratos de rutas y eventos de integración', () => {
  it('fija las rutas públicas entre dominios en RUTAS', () => {
    expect(RUTAS.login).toBe('/login');
    expect(RUTAS.profesional).toBe('/profesional');
    expect(RUTAS.paciente).toBe('/paciente');
  });

  it('fija los 4 nombres de eventos de integración y la versión 1', () => {
    expect(VERSION_CONTRATO_EVENTOS).toBe(1);
    expect(NOMBRES_EVENTOS_INTEGRACION).toEqual([
      'nr:sesion-cerrada',
      'nr:valoracion-confirmada',
      'nr:registro-sincronizado',
      'nr:conexion-cambiada',
    ]);
  });

  it('publicar() y escuchar() entregan eventos tipados con version y permiten desuscribir', () => {
    const target = new EventTarget();
    const recibido = vi.fn();

    const cancelar = escuchar('nr:valoracion-confirmada', recibido, target);
    publicar('nr:valoracion-confirmada', { pacienteId: 1, valoracionId: 'val-101' }, target);

    expect(recibido).toHaveBeenCalledTimes(1);
    expect(recibido).toHaveBeenCalledWith({
      pacienteId: 1,
      valoracionId: 'val-101',
      version: 1,
    });

    cancelar();
    publicar('nr:valoracion-confirmada', { pacienteId: 1, valoracionId: 'val-102' }, target);
    expect(recibido).toHaveBeenCalledTimes(1);
  });

  it('publica y escucha nr:sesion-cerrada, nr:registro-sincronizado y nr:conexion-cambiada', () => {
    const target = new EventTarget();
    const onSesion = vi.fn();
    const onRegistro = vi.fn();
    const onConexion = vi.fn();

    const off1 = escuchar('nr:sesion-cerrada', onSesion, target);
    const off2 = escuchar('nr:registro-sincronizado', onRegistro, target);
    const off3 = escuchar('nr:conexion-cambiada', onConexion, target);

    publicar('nr:sesion-cerrada', { motivo: 'usuario' }, target);
    publicar('nr:registro-sincronizado', { pacienteId: 1, fecha: '2026-11-21' }, target);
    publicar('nr:conexion-cambiada', { enLinea: false }, target);

    expect(onSesion).toHaveBeenCalledWith({ motivo: 'usuario', version: 1 });
    expect(onRegistro).toHaveBeenCalledWith({ pacienteId: 1, fecha: '2026-11-21', version: 1 });
    expect(onConexion).toHaveBeenCalledWith({ enLinea: false, version: 1 });

    off1();
    off2();
    off3();
  });
});

describe('@nutriruta/contracts — Cálculos clínicos y de adherencia', () => {
  it('calcula IMC válido con 1 decimal y rechaza rangos fuera de 20–300 kg y 100–230 cm', () => {
    expect(calcularImc(84.2, 172)).toBe(28.5);
    expect(calcularImc(19, 170)).toBeNull();
    expect(calcularImc(301, 170)).toBeNull();
    expect(calcularImc(70, 99)).toBeNull();
    expect(calcularImc(70, 231)).toBeNull();
    expect(clasificarImc(28.5)).toContain('25,0');
  });

  it('genera resumen de peso en tercera persona para Nutricionista y segunda persona para Paciente', () => {
    const resNutri = calcularCambioPeso([87.4, 86.9, 86.3, 85.8, 85.3, 84.9, 84.5, 84.2], 'Nutricionista');
    expect(resNutri.diferenciaKg).toBe(-3.2);
    expect(resNutri.textoResumen).toBe('Bajó 3,2 kg en 8 semanas');

    const resPac = calcularCambioPeso([87.4, 86.9, 86.3, 85.8, 85.3, 84.9, 84.5, 84.2], 'Paciente');
    expect(resPac.textoResumen).toBe('Bajaste 3,2 kg en 8 semanas');
  });

  it('calcula porcentaje de adherencia y progreso semanal en lenguaje positivo', () => {
    expect(
      calcularPorcentajeAdherencia([
        { cumplimiento: 'completo' },
        { cumplimiento: 'parcial' },
        { cumplimiento: 'no-seguido' },
      ])
    ).toBe(50);

    const progreso = calcularProgresoSemanalDias([
      { fecha: '2026-11-15', cumplimiento: 'completo' },
      { fecha: '2026-11-16', cumplimiento: 'no-seguido' },
      { fecha: '2026-11-17', cumplimiento: 'parcial' },
      { fecha: '2026-11-18', cumplimiento: 'completo' },
      { fecha: '2026-11-20', cumplimiento: 'completo' },
      { fecha: '2026-11-21', cumplimiento: 'completo' },
    ]);
    expect(progreso.diasCumplidos).toBe(5);
    expect(progreso.mensajePositivo).toBe('Cumpliste 5 de 7 días');
  });

  it('identifica pacientes que requieren atención (adherencia < 60 % o caída >= 15 puntos)', () => {
    expect(requiereAtencion(58, 70)).toBe(true);
    expect(requiereAtencion(65, 80)).toBe(true);
    expect(requiereAtencion(65, 79)).toBe(false);
    expect(requiereAtencion(88, 88)).toBe(false);
  });
});
