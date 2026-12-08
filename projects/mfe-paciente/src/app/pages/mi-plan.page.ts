import { Component, inject } from '@angular/core';
import { PacienteStore } from '../paciente.store';

@Component({
  selector: 'app-mi-plan-page',
  standalone: true,
  template: `
    <section class="plan-vista" aria-labelledby="plan-titulo">
      <h1 id="plan-titulo" tabindex="-1">Mi plan nutricional</h1>
      @if (store.planActivo(); as plan) {
        <article class="plan-resumen">
          <h2>{{ plan.nombre }}</h2>
          <p>{{ plan.objetivoClinico }}</p>
          <span class="plan-kcal nr-tabular-nums">Referencia diaria: {{ plan.kcalEstimadas }} kcal</span>
        </article>

        <div class="plan-comidas">
          @for (comida of plan.comidas; track comida.tipo) {
            <article class="plan-card">
              <div class="plan-card__head">
                <h3>{{ comida.nombre }}</h3>
                <span class="nr-tabular-nums">{{ comida.horarioSugerido }}</span>
              </div>
              <p>{{ comida.descripcion }}</p>
              <small>{{ comida.porcionesIdeales }}</small>
            </article>
          }
        </div>
      } @else {
        <p>Cargando plan activo…</p>
      }
    </section>
  `,
  styles: [
    `
      .plan-vista {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-4);
      }

      h1 {
        margin: 0;
        font-size: var(--nr-font-size-xl);
      }

      .plan-resumen,
      .plan-card {
        padding: var(--nr-card-padding);
        border-radius: var(--nr-card-radius);
        background-color: var(--nr-card-bg);
        border: var(--nr-card-border);
      }

      .plan-resumen h2,
      .plan-card h3 {
        margin: 0 0 var(--nr-space-1);
        font-size: var(--nr-font-size-base);
      }

      .plan-resumen p,
      .plan-card p {
        margin: 0 0 var(--nr-space-2);
        font-size: var(--nr-font-size-sm);
        color: var(--nr-text-secondary);
      }

      .plan-kcal {
        font-size: var(--nr-font-size-sm);
        font-weight: 700;
        color: var(--nr-color-action-primary);
      }

      .plan-comidas {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-3);
      }

      .plan-card__head {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      small {
        color: var(--nr-text-primary);
        font-weight: 500;
      }
    `,
  ],
})
export class MiPlanPage {
  readonly store = inject(PacienteStore);
}
