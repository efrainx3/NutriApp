import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { NrAvisoComponent, NrBotonComponent, NrTarjetaIndicadorComponent } from '../public-api';

describe('@nutriruta/ui — Componentes base', () => {
  it('renderiza nr-tarjeta-indicador con etiqueta, valor y tabular-nums', () => {
    const fixture = TestBed.createComponent(NrTarjetaIndicadorComponent);
    fixture.componentRef.setInput('etiqueta', 'IMC actual');
    fixture.componentRef.setInput('valor', '28,5');
    fixture.componentRef.setInput('subtexto', 'Rango superior');
    fixture.componentRef.setInput('tono', 'neutro');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('IMC actual');
    expect(el.textContent).toContain('28,5');
    expect(el.querySelector('.nr-tabular-nums')).not.toBeNull();
  });

  it('asigna role="alert" a nr-aviso cuando tipo es error y role="status" en info', () => {
    const fixture = TestBed.createComponent(NrAvisoComponent);
    fixture.componentRef.setInput('tipo', 'error');
    fixture.componentRef.setInput('mensaje', 'Sección no disponible');
    fixture.detectChanges();

    const div = fixture.nativeElement.querySelector('.nr-aviso') as HTMLElement;
    expect(div.getAttribute('role')).toBe('alert');
    expect(div.getAttribute('aria-live')).toBe('assertive');

    fixture.componentRef.setInput('tipo', 'exito');
    fixture.detectChanges();
    expect(div.getAttribute('role')).toBe('status');
    expect(div.getAttribute('aria-live')).toBe('polite');
  });

  it('respeta deshabilitado en nr-boton', () => {
    const fixture = TestBed.createComponent(NrBotonComponent);
    fixture.componentRef.setInput('deshabilitado', true);
    fixture.detectChanges();
    const btn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });
});
