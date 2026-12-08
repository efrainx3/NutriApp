import { NgComponentOutlet } from '@angular/common';
import { Component, OnInit, Type, computed, inject, input, signal } from '@angular/core';
import { CARGADOR_REMOTO } from '@nutriruta/contracts';
import { NrAvisoComponent, NrBotonComponent } from '@nutriruta/ui';

/**
 * Envoltorio con aislamiento de fallos para cargar `GraficaEvolucion` desde `mfe-evolucion`.
 * Si `mfe-evolucion` no responde, muestra su propio aviso accesible dentro de la ficha
 * y el resto del panel clínico continúa funcionando con normalidad.
 */
@Component({
  selector: 'app-evolucion-federada',
  standalone: true,
  imports: [NgComponentOutlet, NrAvisoComponent, NrBotonComponent],
  template: `
    @if (cargando()) {
      <p role="status" aria-live="polite">Cargando módulo federado de evolución…</p>
    } @else if (errorCarga()) {
      <nr-aviso
        tipo="error"
        titulo="Gráfica de evolución no disponible"
        mensaje="Esta sección no está disponible en este momento. El resto de NutriRuta sigue funcionando."
      >
        <nr-boton variante="primario" (clic)="cargar()">Reintentar</nr-boton>
      </nr-aviso>
    } @else if (componente(); as comp) {
      <ng-container *ngComponentOutlet="comp; inputs: inputsGrafica()" />
    }
  `,
})
export class EvolucionFederadaComponent implements OnInit {
  private readonly cargadorRemoto = inject(CARGADOR_REMOTO, { optional: true });
  readonly pacienteId = input.required<number>();

  readonly cargando = signal(true);
  readonly errorCarga = signal(false);
  readonly componente = signal<Type<unknown> | null>(null);

  readonly inputsGrafica = computed(() => ({
    pacienteId: this.pacienteId(),
    rol: 'Nutricionista' as const,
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
      const mod = await this.cargadorRemoto<{ GraficaEvolucion: Type<unknown> }>(
        'mfe-evolucion',
        './GraficaEvolucion'
      );
      if (!mod?.GraficaEvolucion) {
        throw new Error('GraficaEvolucion no disponible');
      }
      this.componente.set(mod.GraficaEvolucion);
    } catch {
      this.errorCarga.set(true);
      this.componente.set(null);
    } finally {
      this.cargando.set(false);
    }
  }
}
