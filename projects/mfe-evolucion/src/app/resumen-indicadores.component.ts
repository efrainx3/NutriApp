import { Component, DestroyRef, computed, effect, inject, input } from '@angular/core';
import { RolUsuario, VarianteResumenIndicadores, escuchar } from '@nutriruta/contracts';
import { NrAvisoComponent, NrTarjetaIndicadorComponent } from '@nutriruta/ui';
import { injectDispatch, provideDispatcher } from '@ngrx/signals/events';
import { evolucionEvents } from './evolucion.events';
import { EvolucionStore } from './evolucion.store';

/**
 * Componente federado de indicadores clínicos y adherencia (`./ResumenIndicadores`).
 * Variante 'completa': tarjetas de IMC, cambio de peso y adherencia semanal.
 * Variante 'compacta': progreso semanal en lenguaje positivo sin culpa.
 */
@Component({
  selector: 'nr-resumen-indicadores',
  standalone: true,
  imports: [NrAvisoComponent, NrTarjetaIndicadorComponent],
  providers: [provideDispatcher(), EvolucionStore],
  template: `
    @if (store.cargando() && !store.indicadores()) {
      <p class="ind-estado" role="status" aria-live="polite">Cargando indicadores…</p>
    } @else if (store.error(); as errorMsg) {
      <nr-aviso tipo="error" [mensaje]="errorMsg" />
    } @else if (store.indicadores(); as ind) {
      @if (variante() === 'compacta') {
        <article class="ind-compacto" aria-label="Progreso semanal">
          <span class="ind-compacto__etiqueta">Tu progreso semanal</span>
          <strong class="ind-compacto__mensaje nr-tabular-nums">
            {{ ind.mensajeProgresoSemanal }}
          </strong>
          <p class="ind-compacto__sub">
            Cada comida registrada suma a tu acompañamiento entre consultas.
          </p>
        </article>
      } @else {
        <div class="ind-grid" aria-label="Indicadores de evolución">
          <nr-tarjeta-indicador
            etiqueta="IMC actual"
            [valor]="ind.imcActual.toFixed(1).replace('.', ',')"
            [subtexto]="ind.clasificacionImc"
            tono="neutro"
          />
          <nr-tarjeta-indicador
            etiqueta="Cambio de peso"
            [valor]="cambioPesoTexto()"
            [subtexto]="resumenPesoTexto()"
            tono="neutro"
          />
          <nr-tarjeta-indicador
            etiqueta="Adherencia semanal"
            [valor]="ind.adherenciaActual + ' %'"
            [subtexto]="'Semana previa: ' + ind.adherenciaSemanaAnterior + ' %'"
            [tono]="tonoAdherencia()"
          />
        </div>
      }
    }
  `,
  styles: [
    `
      .ind-estado {
        color: var(--nr-text-secondary);
        font-size: var(--nr-font-size-sm);
      }

      .ind-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
        gap: var(--nr-space-3);
      }

      .ind-compacto {
        padding: var(--nr-space-4);
        border-radius: var(--nr-card-radius);
        background-color: var(--nr-color-action-primary-subtle);
        border: 1px solid var(--nr-color-action-primary);
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-1);
      }

      .ind-compacto__etiqueta {
        font-size: var(--nr-font-size-sm);
        font-weight: 600;
        color: var(--nr-color-action-primary);
      }

      .ind-compacto__mensaje {
        font-size: var(--nr-font-size-xl);
        color: var(--nr-text-primary);
      }

      .ind-compacto__sub {
        margin: 0;
        font-size: var(--nr-font-size-sm);
        color: var(--nr-text-secondary);
      }
    `,
  ],
})
export class ResumenIndicadores {
  readonly pacienteId = input.required<number>();
  readonly rol = input<RolUsuario>('Nutricionista');
  readonly variante = input<VarianteResumenIndicadores>('completa');

  readonly store = inject(EvolucionStore);
  private readonly dispatch = injectDispatch(evolucionEvents);
  private readonly destroyRef = inject(DestroyRef);

  readonly cambioPesoTexto = computed(() => {
    const ind = this.store.indicadores();
    if (!ind) return '—';
    const signo = ind.cambioPesoKg > 0 ? '+' : '';
    return `${signo}${ind.cambioPesoKg.toFixed(1).replace('.', ',')} kg`;
  });

  readonly resumenPesoTexto = computed(() => {
    const ind = this.store.indicadores();
    if (!ind) return '';
    return this.rol() === 'Paciente'
      ? ind.resumenPesoPaciente
      : ind.resumenPesoNutricionista;
  });

  readonly tonoAdherencia = computed<'bueno' | 'parcial' | 'atencion'>(() => {
    const ind = this.store.indicadores();
    if (!ind) return 'parcial';
    if (ind.requiereAtencion) return 'atencion';
    return ind.adherenciaActual >= 75 ? 'bueno' : 'parcial';
  });

  constructor() {
    effect(() => {
      const id = this.pacienteId();
      if (id > 0) {
        this.dispatch.cargaSolicitada({ pacienteId: id });
      }
    });

    const offValoracion = escuchar('nr:valoracion-confirmada', (ev) => {
      if (ev.pacienteId === this.pacienteId()) {
        this.dispatch.cargaSolicitada({ pacienteId: ev.pacienteId });
      }
    });

    const offRegistro = escuchar('nr:registro-sincronizado', (ev) => {
      if (ev.pacienteId === this.pacienteId()) {
        this.dispatch.cargaSolicitada({ pacienteId: ev.pacienteId });
      }
    });

    const offSesion = escuchar('nr:sesion-cerrada', () => {
      this.dispatch.sesionCerrada();
    });

    this.destroyRef.onDestroy(() => {
      offValoracion();
      offRegistro();
      offSesion();
    });
  }
}
