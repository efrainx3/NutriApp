import { NgComponentOutlet } from '@angular/common';
import { Component, OnInit, Type, computed, inject, input, signal } from '@angular/core';
import { CARGADOR_REMOTO, EntradasResumenIndicadores } from '@nutriruta/contracts';
import { NrAvisoComponent, NrBotonComponent } from '@nutriruta/ui';

/**
 * Carga federada de `ResumenIndicadores` desde `mfe-evolucion` con aislamiento de fallos.
 * `mfe-clinica` no calcula ni dibuja indicadores clínicos: los incrusta desde `mfe-evolucion`.
 */
@Component({
  selector: 'app-indicadores-federados',
  standalone: true,
  imports: [NgComponentOutlet, NrAvisoComponent, NrBotonComponent],
  template: `
    @if (cargando()) {
      <p role="status" aria-live="polite">Cargando indicadores federados…</p>
    } @else if (errorCarga()) {
      <nr-aviso
        tipo="error"
        titulo="Indicadores no disponibles"
        mensaje="Esta sección no está disponible en este momento. El resto de NutriRuta sigue funcionando."
      >
        <nr-boton variante="primario" (clic)="cargar()">Reintentar</nr-boton>
      </nr-aviso>
    } @else if (componente(); as comp) {
      <ng-container *ngComponentOutlet="comp; inputs: inputsIndicadores()" />
    }
  `,
})
export class IndicadoresFederadosComponent implements OnInit {
  private readonly cargadorRemoto = inject(CARGADOR_REMOTO, { optional: true });
  readonly pacienteId = input.required<number>();

  readonly cargando = signal(true);
  readonly errorCarga = signal(false);
  readonly componente = signal<Type<unknown> | null>(null);

  readonly inputsIndicadores = computed<EntradasResumenIndicadores>(() => ({
    pacienteId: this.pacienteId(),
    rol: 'Nutricionista',
    variante: 'completa',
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
        throw new Error('ResumenIndicadores no disponible');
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
