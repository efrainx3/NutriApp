import { NgComponentOutlet } from '@angular/common';
import { Component, OnInit, Type, computed, inject, signal } from '@angular/core';
import { CARGADOR_REMOTO, EntradasGraficaEvolucion, SESION_PORT } from '@nutriruta/contracts';
import { NrAvisoComponent, NrBotonComponent } from '@nutriruta/ui';
import { IndicadoresPacienteFederadosComponent } from '../components/indicadores-paciente-federados.component';

@Component({
  selector: 'app-progreso-page',
  standalone: true,
  imports: [
    NgComponentOutlet,
    NrAvisoComponent,
    NrBotonComponent,
    IndicadoresPacienteFederadosComponent,
  ],
  template: `
    <section class="progreso-vista" aria-labelledby="progreso-titulo">
      <h1 id="progreso-titulo" tabindex="-1">Tu progreso</h1>

      <app-indicadores-paciente-federados [pacienteId]="pacienteId()" variante="completa" />

      @if (cargando()) {
        <p role="status" aria-live="polite">Cargando gráfica de evolución…</p>
      } @else if (errorCarga()) {
        <nr-aviso
          tipo="error"
          titulo="Evolución no disponible"
          mensaje="Esta sección no está disponible en este momento. El resto de NutriRuta sigue funcionando."
        >
          <nr-boton variante="primario" (clic)="cargarGrafica()">Reintentar</nr-boton>
        </nr-aviso>
      } @else if (componenteGrafica(); as comp) {
        <ng-container *ngComponentOutlet="comp; inputs: inputsGrafica()" />
      }
    </section>
  `,
  styles: [
    `
      .progreso-vista {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-4);
      }

      h1 {
        margin: 0;
        font-size: var(--nr-font-size-xl);
      }
    `,
  ],
})
export class ProgresoPage implements OnInit {
  private readonly sesionPort = inject(SESION_PORT);
  private readonly cargadorRemoto = inject(CARGADOR_REMOTO, { optional: true });

  readonly cargando = signal(true);
  readonly errorCarga = signal(false);
  readonly componenteGrafica = signal<Type<unknown> | null>(null);

  readonly pacienteId = computed(() => this.sesionPort.sesion()?.pacienteId ?? 1);
  readonly inputsGrafica = computed<EntradasGraficaEvolucion>(() => ({
    pacienteId: this.pacienteId(),
    rol: 'Paciente',
  }));

  ngOnInit(): void {
    void this.cargarGrafica();
  }

  async cargarGrafica(): Promise<void> {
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
        throw new Error('GraficaEvolucion no encontrada en mfe-evolucion');
      }
      this.componenteGrafica.set(mod.GraficaEvolucion);
    } catch {
      this.errorCarga.set(true);
      this.componenteGrafica.set(null);
    } finally {
      this.cargando.set(false);
    }
  }
}
