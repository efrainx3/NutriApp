import { Component, computed, input } from '@angular/core';

export type TipoAviso = 'info' | 'exito' | 'advertencia' | 'error';

@Component({
  selector: 'nr-aviso',
  standalone: true,
  template: `
    <div
      [class]="'nr-aviso nr-aviso--' + tipo()"
      [attr.role]="rolAria()"
      [attr.aria-live]="ariaLive()"
    >
      <div class="nr-aviso__cuerpo">
        @if (titulo()) {
          <strong class="nr-aviso__titulo">{{ titulo() }}</strong>
        }
        @if (mensaje()) {
          <p class="nr-aviso__mensaje">{{ mensaje() }}</p>
        }
        <ng-content />
      </div>
    </div>
  `,
  styles: [
    `
      .nr-aviso {
        display: flex;
        align-items: flex-start;
        gap: var(--nr-space-3);
        padding: var(--nr-space-4);
        border-radius: var(--nr-card-radius);
        border: 1px solid var(--nr-border);
        font-size: var(--nr-font-size-sm);
      }

      .nr-aviso--info {
        background-color: var(--nr-color-data-neutral-bg);
        border-color: var(--nr-color-data-neutral);
        color: var(--nr-text-primary);
      }

      .nr-aviso--exito {
        background-color: var(--nr-color-adherence-good-bg);
        border-color: var(--nr-color-adherence-good);
        color: var(--nr-text-primary);
      }

      .nr-aviso--advertencia {
        background-color: var(--nr-color-adherence-partial-bg);
        border-color: var(--nr-color-adherence-partial);
        color: var(--nr-text-primary);
      }

      .nr-aviso--error {
        background-color: var(--nr-color-feedback-error-bg);
        border-color: var(--nr-color-feedback-error);
        color: var(--nr-text-primary);
      }

      .nr-aviso__cuerpo {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-2);
        width: 100%;
      }

      .nr-aviso__titulo {
        font-size: var(--nr-font-size-base);
        color: var(--nr-text-primary);
      }

      .nr-aviso__mensaje {
        margin: 0;
        color: var(--nr-text-primary);
      }
    `,
  ],
})
export class NrAvisoComponent {
  readonly tipo = input<TipoAviso>('info');
  readonly titulo = input<string>('');
  readonly mensaje = input<string>('');

  readonly rolAria = computed<'alert' | 'status'>(() =>
    this.tipo() === 'error' ? 'alert' : 'status'
  );

  readonly ariaLive = computed<'assertive' | 'polite'>(() =>
    this.tipo() === 'error' ? 'assertive' : 'polite'
  );
}
