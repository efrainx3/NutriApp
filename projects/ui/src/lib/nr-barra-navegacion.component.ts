import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface ItemNavegacion {
  readonly etiqueta: string;
  readonly ruta: string;
  readonly icono: string;
  readonly exacto?: boolean;
}

@Component({
  selector: 'nr-barra-navegacion',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav
      [class]="'nr-nav nr-nav--' + orientacion()"
      [attr.aria-label]="ariaLabel()"
    >
      <ul class="nr-nav__lista">
        @for (item of items(); track item.ruta) {
          <li class="nr-nav__item">
            <a
              [routerLink]="item.ruta"
              routerLinkActive="nr-nav__enlace--activo"
              [routerLinkActiveOptions]="{ exact: item.exacto ?? false }"
              #rla="routerLinkActive"
              [attr.aria-current]="rla.isActive ? 'page' : null"
              class="nr-nav__enlace"
            >
              <span class="nr-nav__icono" aria-hidden="true">{{ item.icono }}</span>
              <span class="nr-nav__etiqueta">{{ item.etiqueta }}</span>
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
  styles: [
    `
      .nr-nav__lista {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
      }

      .nr-nav--inferior {
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        background-color: var(--nr-surface-card);
        border-top: 1px solid var(--nr-border-subtle);
        z-index: 20;
      }

      .nr-nav--inferior .nr-nav__lista {
        max-width: 480px;
        margin: 0 auto;
        justify-content: space-around;
      }

      .nr-nav--inferior .nr-nav__item {
        flex: 1;
      }

      .nr-nav--inferior .nr-nav__enlace {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: var(--nr-space-1);
        min-height: 56px;
        padding: var(--nr-space-2) var(--nr-space-1);
        color: var(--nr-text-secondary);
        text-decoration: none;
        font-size: var(--nr-font-size-sm);
        font-weight: 500;
      }

      .nr-nav--inferior .nr-nav__enlace--activo {
        color: var(--nr-color-action-primary);
        font-weight: 700;
        border-top: 3px solid var(--nr-color-action-primary);
      }

      .nr-nav--horizontal .nr-nav__lista {
        gap: var(--nr-space-2);
        flex-wrap: wrap;
      }

      .nr-nav--horizontal .nr-nav__enlace {
        display: inline-flex;
        align-items: center;
        gap: var(--nr-space-2);
        min-height: var(--nr-button-min-target);
        padding: var(--nr-space-2) var(--nr-space-4);
        border-radius: var(--nr-button-radius);
        color: var(--nr-text-secondary);
        text-decoration: none;
        font-weight: 500;
      }

      .nr-nav--horizontal .nr-nav__enlace--activo {
        background-color: var(--nr-color-action-primary-subtle);
        color: var(--nr-color-action-primary);
        font-weight: 700;
      }

      .nr-nav__icono {
        font-size: 18px;
        line-height: 1;
      }
    `,
  ],
})
export class NrBarraNavegacionComponent {
  readonly items = input.required<readonly ItemNavegacion[]>();
  readonly orientacion = input<'inferior' | 'horizontal'>('inferior');
  readonly ariaLabel = input<string>('Navegación principal');
}
