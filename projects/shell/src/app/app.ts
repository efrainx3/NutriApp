import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { NrBotonComponent } from '@nutriruta/ui';
import { filter } from 'rxjs';
import { ManifiestoDiagnosticoService } from './federacion/manifiesto-diagnostico.service';
import { SesionStore } from './sesion/sesion.store';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NrBotonComponent],
  template: `
    <a class="saltar-contenido" href="#contenido-principal">Saltar al contenido principal</a>

    <div class="nr-sr-only" role="status" aria-live="polite" aria-atomic="true">
      {{ anuncioNavegacion() }}
    </div>

    <header class="shell-barra">
      <div class="shell-barra__marca">
        <span class="shell-logo" aria-hidden="true">NR</span>
        <span class="shell-titulo">NutriRuta</span>
      </div>

      <div class="shell-barra__acciones">
        @if (sesionStore.sesion(); as sesion) {
          <div class="shell-usuario" aria-label="Usuario activo">
            <span class="shell-usuario__nombre">{{ sesion.nombre }}</span>
            <span class="shell-usuario__rol">{{ sesion.rol }}</span>
          </div>

          <label class="interruptor-offline">
            <input
              type="checkbox"
              [checked]="!sesionStore.enLinea()"
              (change)="alCambiarOffline()"
              aria-label="Simular sin conexión"
            />
            <span>Simular sin conexión</span>
          </label>

          <nr-boton variante="secundario" (clic)="sesionStore.cerrarSesion('usuario')">
            Cerrar sesión
          </nr-boton>
        }

        <button
          type="button"
          class="btn-diagnostico"
          [attr.aria-expanded]="panelDiagnosticoAbierto()"
          aria-controls="panel-diagnostico-mfe"
          (click)="alternarDiagnostico()"
        >
          Diagnóstico MFE
        </button>
      </div>
    </header>

    @if (!sesionStore.enLinea()) {
      <div class="banda-offline" role="status" aria-live="polite">
        Modo sin conexión simulado activo. Los registros del paciente se guardarán en la cola local.
      </div>
    }

    @if (panelDiagnosticoAbierto()) {
      <aside
        id="panel-diagnostico-mfe"
        class="panel-diagnostico"
        aria-label="Panel de diagnóstico de microfrontends"
      >
        <div class="panel-diagnostico__cabecera">
          <strong>Manifiesto de federación activo</strong>
          <span class="panel-diagnostico__shell">shell · host</span>
        </div>
        @if (diagnostico.entradas().length > 0) {
          <table class="tabla-diagnostico">
            <thead>
              <tr>
                <th scope="col">Remoto</th>
                <th scope="col">Versión</th>
                <th scope="col">URL (remoteEntry.json)</th>
              </tr>
            </thead>
            <tbody>
              @for (item of diagnostico.entradas(); track item.nombre) {
                <tr>
                  <td><code>{{ item.nombre }}</code></td>
                  <td class="nr-tabular-nums"><strong>{{ item.version }}</strong></td>
                  <td><code>{{ item.url }}</code></td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <p class="panel-diagnostico__vacio">Cargando manifiesto de federación…</p>
        }
      </aside>
    }

    <main id="contenido-principal" class="shell-main">
      <router-outlet />
    </main>
  `,
  styles: [
    `
      .saltar-contenido {
        position: absolute;
        left: -9999px;
        top: 0;
        background-color: var(--nr-color-action-primary);
        color: var(--nr-text-inverse);
        padding: var(--nr-space-2) var(--nr-space-4);
        z-index: 100;
      }

      .saltar-contenido:focus {
        left: var(--nr-space-2);
        top: var(--nr-space-2);
      }

      .shell-barra {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--nr-space-3);
        padding: var(--nr-space-3) var(--nr-space-4);
        background-color: var(--nr-surface-card);
        border-bottom: 1px solid var(--nr-border-subtle);
      }

      .shell-barra__marca {
        display: flex;
        align-items: center;
        gap: var(--nr-space-2);
      }

      .shell-logo {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        border-radius: var(--nr-radius-card);
        background-color: var(--nr-color-action-primary);
        color: var(--nr-text-inverse);
        font-weight: 700;
      }

      .shell-titulo {
        font-size: var(--nr-font-size-lg);
        font-weight: 700;
        color: var(--nr-text-primary);
      }

      .shell-barra__acciones {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--nr-space-3);
      }

      .shell-usuario {
        display: flex;
        align-items: center;
        gap: var(--nr-space-2);
      }

      .shell-usuario__nombre {
        font-weight: 600;
      }

      .shell-usuario__rol {
        font-size: var(--nr-font-size-sm);
        padding: 2px var(--nr-space-2);
        border-radius: var(--nr-radius-pill);
        background-color: var(--nr-color-action-primary-subtle);
        color: var(--nr-color-action-primary);
        font-weight: 600;
      }

      .interruptor-offline {
        display: inline-flex;
        align-items: center;
        gap: var(--nr-space-2);
        min-height: var(--nr-button-min-target);
        padding: 0 var(--nr-space-2);
        font-size: var(--nr-font-size-sm);
        cursor: pointer;
      }

      .interruptor-offline input {
        width: 18px;
        height: 18px;
        accent-color: var(--nr-color-adherence-partial);
      }

      .btn-diagnostico {
        min-height: var(--nr-button-min-target);
        padding: var(--nr-space-2) var(--nr-space-3);
        border: 1px solid var(--nr-border);
        border-radius: var(--nr-button-radius);
        background-color: var(--nr-surface-background);
        color: var(--nr-text-primary);
        font-size: var(--nr-font-size-sm);
        font-weight: 600;
        cursor: pointer;
      }

      .banda-offline {
        background-color: var(--nr-color-adherence-partial-bg);
        color: var(--nr-text-primary);
        border-bottom: 1px solid var(--nr-color-adherence-partial);
        padding: var(--nr-space-2) var(--nr-space-4);
        text-align: center;
        font-size: var(--nr-font-size-sm);
        font-weight: 600;
      }

      .panel-diagnostico {
        background-color: var(--nr-color-data-neutral-bg);
        border-bottom: 1px solid var(--nr-border);
        padding: var(--nr-space-4);
        font-size: var(--nr-font-size-sm);
      }

      .panel-diagnostico__cabecera {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: var(--nr-space-2);
      }

      .panel-diagnostico__shell {
        color: var(--nr-text-secondary);
        font-weight: 600;
      }

      .tabla-diagnostico {
        width: 100%;
        border-collapse: collapse;
        background-color: var(--nr-surface-card);
        border: 1px solid var(--nr-border-subtle);
      }

      .tabla-diagnostico th,
      .tabla-diagnostico td {
        text-align: left;
        padding: var(--nr-space-2) var(--nr-space-3);
        border-bottom: 1px solid var(--nr-border-subtle);
      }

      .shell-main {
        min-height: calc(100vh - 68px);
      }
    `,
  ],
})
export class App implements OnInit {
  readonly sesionStore = inject(SesionStore);
  readonly diagnostico = inject(ManifiestoDiagnosticoService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly panelDiagnosticoAbierto = signal(false);
  readonly anuncioNavegacion = signal('');

  ngOnInit(): void {
    void this.diagnostico.cargar();

    this.router.events
      .pipe(
        filter((ev): ev is NavigationEnd => ev instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        // Al navegar entre microfrontends, mover el foco al <h1> de la nueva vista y anunciar cambio
        setTimeout(() => {
          const h1 = document.querySelector<HTMLHeadingElement>('main h1');
          if (h1) {
            if (!h1.hasAttribute('tabindex')) {
              h1.setAttribute('tabindex', '-1');
            }
            h1.focus();
            this.anuncioNavegacion.set(`Vista cargada: ${h1.textContent?.trim() ?? 'NutriRuta'}`);
          }
        }, 50);
      });
  }

  alCambiarOffline(): void {
    this.sesionStore.alternarConexion();
  }

  alternarDiagnostico(): void {
    const abrir = !this.panelDiagnosticoAbierto();
    this.panelDiagnosticoAbierto.set(abrir);
    if (abrir) {
      void this.diagnostico.cargar();
    }
  }
}
