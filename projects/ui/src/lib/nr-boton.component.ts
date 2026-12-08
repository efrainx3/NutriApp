import { Component, input, output } from '@angular/core';

export type VarianteBoton = 'primario' | 'secundario' | 'peligro' | 'fantasma';
export type TamanioBoton = 'normal' | 'cta';

@Component({
  selector: 'nr-boton',
  standalone: true,
  template: `
    <button
      [type]="tipo()"
      [disabled]="deshabilitado()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-busy]="cargando() ? 'true' : null"
      [class]="'nr-btn nr-btn--' + variante() + ' nr-btn--' + tamanio()"
      [class.nr-btn--ancho-completo]="anchoCompleto()"
      (click)="alPulsar($event)"
    >
      <ng-content />
    </button>
  `,
  styles: [
    `
      :host {
        display: inline-block;
      }

      :host([data-ancho-completo='true']) {
        display: block;
        width: 100%;
      }

      .nr-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--nr-space-2);
        min-height: var(--nr-button-min-target);
        min-width: var(--nr-button-min-target);
        padding: var(--nr-space-2) var(--nr-space-4);
        border-radius: var(--nr-button-radius);
        font-family: inherit;
        font-size: var(--nr-font-size-base);
        font-weight: 600;
        line-height: 1.25;
        cursor: pointer;
        border: 2px solid transparent;
        transition: background-color 0.15s ease, border-color 0.15s ease;
      }

      .nr-btn--cta {
        min-height: var(--nr-button-cta-height);
        font-size: var(--nr-font-size-base);
        padding: var(--nr-space-3) var(--nr-space-6);
      }

      .nr-btn--ancho-completo {
        width: 100%;
      }

      .nr-btn--primario {
        background-color: var(--nr-color-action-primary);
        color: var(--nr-text-inverse);
      }

      .nr-btn--primario:hover:not(:disabled) {
        background-color: var(--nr-color-action-primary-hover);
      }

      .nr-btn--secundario {
        background-color: var(--nr-surface-card);
        color: var(--nr-text-primary);
        border-color: var(--nr-border);
      }

      .nr-btn--secundario:hover:not(:disabled) {
        background-color: var(--nr-surface-background);
      }

      .nr-btn--peligro {
        background-color: var(--nr-color-feedback-error);
        color: var(--nr-text-inverse);
      }

      .nr-btn--fantasma {
        background-color: transparent;
        color: var(--nr-color-action-primary);
      }

      .nr-btn--fantasma:hover:not(:disabled) {
        background-color: var(--nr-color-action-primary-subtle);
      }

      .nr-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
    `,
  ],
})
export class NrBotonComponent {
  readonly variante = input<VarianteBoton>('primario');
  readonly tamanio = input<TamanioBoton>('normal');
  readonly tipo = input<'button' | 'submit' | 'reset'>('button');
  readonly deshabilitado = input<boolean>(false);
  readonly cargando = input<boolean>(false);
  readonly anchoCompleto = input<boolean>(false);
  readonly ariaLabel = input<string>('');
  readonly clic = output<MouseEvent>();

  alPulsar(evento: MouseEvent): void {
    if (!this.deshabilitado()) {
      this.clic.emit(evento);
    }
  }
}
