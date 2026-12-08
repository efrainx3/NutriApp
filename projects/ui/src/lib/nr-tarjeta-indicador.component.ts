import { Component, input } from '@angular/core';

export type TonoIndicador = 'neutro' | 'bueno' | 'parcial' | 'atencion';

@Component({
  selector: 'nr-tarjeta-indicador',
  standalone: true,
  template: `
    <article
      class="nr-tarjeta"
      [class.nr-tarjeta--neutro]="tono() === 'neutro'"
      [class.nr-tarjeta--bueno]="tono() === 'bueno'"
      [class.nr-tarjeta--parcial]="tono() === 'parcial'"
      [class.nr-tarjeta--atencion]="tono() === 'atencion'"
      [attr.aria-label]="etiqueta() + ': ' + valor()"
    >
      <span class="nr-tarjeta__etiqueta">{{ etiqueta() }}</span>
      <strong class="nr-tarjeta__valor nr-tabular-nums">{{ valor() }}</strong>
      @if (subtexto()) {
        <span class="nr-tarjeta__subtexto">{{ subtexto() }}</span>
      }
    </article>
  `,
  styles: [
    `
      .nr-tarjeta {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-1);
        padding: var(--nr-card-padding);
        border-radius: var(--nr-card-radius);
        background-color: var(--nr-card-bg);
        border: var(--nr-card-border);
        border-left-width: 4px;
      }

      .nr-tarjeta--neutro {
        border-left-color: var(--nr-color-data-neutral);
      }

      .nr-tarjeta--bueno {
        border-left-color: var(--nr-color-adherence-good);
      }

      .nr-tarjeta--parcial {
        border-left-color: var(--nr-color-adherence-partial);
      }

      .nr-tarjeta--atencion {
        border-left-color: var(--nr-color-feedback-error);
      }

      .nr-tarjeta__etiqueta {
        font-size: var(--nr-font-size-sm);
        color: var(--nr-text-secondary);
        font-weight: 500;
      }

      .nr-tarjeta__valor {
        font-size: var(--nr-font-size-xl);
        line-height: var(--nr-line-height-heading);
        color: var(--nr-text-primary);
      }

      .nr-tarjeta__subtexto {
        font-size: var(--nr-font-size-sm);
        color: var(--nr-text-secondary);
      }
    `,
  ],
})
export class NrTarjetaIndicadorComponent {
  readonly etiqueta = input.required<string>();
  readonly valor = input.required<string>();
  readonly subtexto = input<string>('');
  readonly tono = input<TonoIndicador>('neutro');
}
