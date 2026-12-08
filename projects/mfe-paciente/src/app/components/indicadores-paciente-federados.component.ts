import { NgComponentOutlet } from '@angular/common';
import { Component, OnInit, Type, computed, inject, input, signal } from '@angular/core';
import {
  CARGADOR_REMOTO,
  EntradasResumenIndicadores,
  VarianteResumenIndicadores,
} from '@nutriruta/contracts';
import { NrAvisoComponent, NrBotonComponent } from '@nutriruta/ui';

/**
 * Carga federada de `ResumenIndicadores` desde `mfe-evolucion` con aislamiento de fallos.
 * Permite mostrar tanto la variante 'compacta' en Hoy como la 'completa' en Progreso.
 */
@Component({
  selector: 'app-indicadores-paciente-federados',
  standalone: true,
  imports: [NgComponentOutlet, NrAvisoComponent, NrBotonComponent],
  template: `
    @if (cargando()) {
      <p role="status" aria-live="polite">Cargando progreso semanal…</p>
    } @else if (errorCarga()) {
      <nr-aviso
        tipo="error"
        titulo="Resumen de progreso no disponible"
        mensaje="Esta sección no está disponible en este momento. El resto de NutriRuta sigue funcionando."
      >
        <nr-boton variante="primario" (clic)="cargar()">Reintentar</nr-boton>
      </nr-aviso>
    } @else if (componente(); as comp) {
      <ng-container *ngComponentOutlet="comp; inputs: inputsIndicadores()" />
    }
  `,
})
export class IndicadoresPacienteFederadosComponent implements OnInit {
  private readonly cargadorRemoto = inject(CARGADOR_REMOTO, { optional: true });

  readonly pacienteId = input.required<number>();
  readonly variante = input<VarianteResumenIndicadores>('compacta');

  readonly cargando = signal(true);
  readonly errorCarga = signal(false);
  readonly componente = signal<Type<unknown> | null>(null);

  readonly inputsIndicadores = computed<EntradasResumenIndicadores>(() => ({
    pacienteId: this.pacienteId(),
    rol: 'Paciente',
    variante: this.variante(),
  }));

  ngOnInit(): void {
    void this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.errorCarga.set(false);
    try {
      if (!this.cargadorRemoto) {
        throw new Error('CARGADOR_REMOTO no provisto en modo aislado');
      }
      const mod = await this.cargadorRemoto<{ ResumenIndicadores: Type<unknown> }>(
        'mfe-evolucion',
        './ResumenIndicadores'
      );
      if (!mod?.ResumenIndicadores) {
        throw new Error('ResumenIndicadores no encontrado en mfe-evolucion');
      }
      this.componente.set(mod.ResumenIndicadores);
    } catch {
      this.errorCarga.set(true);
      this.componente.set(null);
    } finally {
      this.cargando.set(false);
    }
  }
}
