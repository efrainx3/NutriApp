import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { NivelCumplimiento, RegistroComida, SESION_PORT, TipoComida } from '@nutriruta/contracts';
import { NrAvisoComponent, NrBotonComponent } from '@nutriruta/ui';
import { PacienteStore } from '../paciente.store';
import { detectarVersionActivaPaciente, esVersionConNovedad } from '../version';

@Component({
  selector: 'app-hoy-page',
  standalone: true,
  imports: [NrAvisoComponent, NrBotonComponent],
  template: `
    <section class="hoy-vista" aria-labelledby="hoy-titulo">
      <header class="hoy-encabezado">
        <h1 id="hoy-titulo" tabindex="-1">Hola, {{ nombrePaciente() }}</h1>
        <p class="hoy-fecha">Plan de hoy · {{ store.fechaHoy() }}</p>
      </header>

      <article class="progreso-card" aria-label="Progreso semanal">
        <div class="progreso-card__top">
          <span class="progreso-card__etiqueta">Tu progreso semanal</span>
          @if (mostrarBadgeNuevo) {
            <span class="badge-nuevo" data-testid="badge-nuevo-v22">
              Nuevo · v{{ versionActiva }}
            </span>
          }
        </div>
        <strong class="progreso-card__mensaje nr-tabular-nums">
          {{ store.progresoSemanal().mensajePositivo }}
        </strong>
        <p class="progreso-card__sub">
          Cada comida registrada suma a tu acompañamiento entre consultas.
        </p>
      </article>

      @if (store.pendientesOffline() > 0) {
        <nr-aviso
          tipo="advertencia"
          titulo="Registros pendientes sin conexión"
          [mensaje]="
            'Tienes ' +
            store.pendientesOffline() +
            ' registro(s) en cola local. Se sincronizarán automáticamente al reconectar.'
          "
        />
      }

      @if (store.mensajeConfirmacion()) {
        <nr-aviso tipo="exito" [mensaje]="store.mensajeConfirmacion()" />
      }

      @if (store.error(); as err) {
        <nr-aviso tipo="error" [mensaje]="err" />
      }

      <div class="cta-principal">
        <nr-boton
          variante="primario"
          tamanio="cta"
          [anchoCompleto]="true"
          data-ancho-completo="true"
          (clic)="irARegistrar()"
        >
          Registrar hoy
        </nr-boton>
      </div>

      <section aria-labelledby="comidas-titulo">
        <h2 id="comidas-titulo" class="seccion-titulo">Comidas de tu plan</h2>
        <div class="comidas-lista">
          @for (comida of comidasPlan(); track comida.tipo) {
            @let reg = registroPorTipo(comida.tipo);
            <article class="comida-card">
              <div class="comida-card__cabecera">
                <div>
                  <h3 class="comida-card__nombre">{{ comida.nombre }}</h3>
                  <span class="comida-card__hora nr-tabular-nums">{{ comida.horarioSugerido }}</span>
                </div>
                <span
                  class="comida-estado"
                  [class.comida-estado--completo]="reg?.cumplimiento === 'completo'"
                  [class.comida-estado--parcial]="reg?.cumplimiento === 'parcial'"
                  [class.comida-estado--pendiente]="!reg"
                >
                  {{ etiquetaEstado(reg) }}
                </span>
              </div>
              <p class="comida-card__desc">{{ comida.descripcion }}</p>
              @if (reg?.estadoSincronizacion === 'pendiente') {
                <span class="chip-offline">En cola sin conexión</span>
              }
            </article>
          }
        </div>
      </section>
    </section>
  `,
  styles: [
    `
      .hoy-vista {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-4);
      }

      h1 {
        margin: 0;
        font-size: var(--nr-font-size-xl);
        line-height: var(--nr-line-height-heading);
      }

      .hoy-fecha {
        margin: var(--nr-space-1) 0 0;
        color: var(--nr-text-secondary);
        font-size: var(--nr-font-size-sm);
      }

      .progreso-card {
        padding: var(--nr-space-4);
        border-radius: var(--nr-card-radius);
        background-color: var(--nr-color-action-primary-subtle);
        border: 1px solid var(--nr-color-action-primary);
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-1);
      }

      .progreso-card__top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: var(--nr-space-2);
      }

      .progreso-card__etiqueta {
        font-size: var(--nr-font-size-sm);
        font-weight: 600;
        color: var(--nr-color-action-primary);
      }

      .badge-nuevo {
        display: inline-block;
        padding: 2px var(--nr-space-2);
        border-radius: var(--nr-radius-pill);
        background-color: var(--nr-color-action-primary);
        color: var(--nr-text-inverse);
        font-size: 12px;
        font-weight: 700;
      }

      .progreso-card__mensaje {
        font-size: var(--nr-font-size-xl);
        color: var(--nr-text-primary);
      }

      .progreso-card__sub {
        margin: 0;
        font-size: var(--nr-font-size-sm);
        color: var(--nr-text-secondary);
      }

      .seccion-titulo {
        margin: 0 0 var(--nr-space-2);
        font-size: var(--nr-font-size-lg);
      }

      .comidas-lista {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-3);
      }

      .comida-card {
        padding: var(--nr-card-padding);
        border-radius: var(--nr-card-radius);
        background-color: var(--nr-card-bg);
        border: var(--nr-card-border);
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-2);
      }

      .comida-card__cabecera {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: var(--nr-space-2);
      }

      .comida-card__nombre {
        margin: 0;
        font-size: var(--nr-font-size-base);
      }

      .comida-card__hora {
        font-size: var(--nr-font-size-sm);
        color: var(--nr-text-secondary);
      }

      .comida-card__desc {
        margin: 0;
        font-size: var(--nr-font-size-sm);
        color: var(--nr-text-secondary);
      }

      .comida-estado {
        font-size: 12px;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: var(--nr-radius-pill);
        background-color: var(--nr-surface-subtle);
        color: var(--nr-text-primary);
        white-space: nowrap;
      }

      .comida-estado--completo {
        background-color: var(--nr-color-adherence-good-bg);
        color: var(--nr-color-adherence-good);
      }

      .comida-estado--parcial {
        background-color: var(--nr-color-adherence-partial-bg);
        color: var(--nr-color-adherence-partial);
      }

      .chip-offline {
        align-self: flex-start;
        font-size: 12px;
        font-weight: 600;
        padding: 2px 8px;
        border-radius: var(--nr-radius-pill);
        background-color: var(--nr-color-adherence-partial-bg);
        color: var(--nr-color-adherence-partial);
      }
    `,
  ],
})
export class HoyPage {
  readonly store = inject(PacienteStore);
  private readonly sesionPort = inject(SESION_PORT);
  private readonly router = inject(Router);

  readonly versionActiva = detectarVersionActivaPaciente();
  readonly mostrarBadgeNuevo = esVersionConNovedad(this.versionActiva);

  readonly nombrePaciente = computed(() => this.sesionPort.sesion()?.nombre ?? 'Paciente');
  readonly comidasPlan = computed(() => this.store.planActivo()?.comidas.slice(0, 5) ?? []);

  registroPorTipo(tipo: TipoComida): RegistroComida | undefined {
    return this.store.registrosHoy().find((r) => r.tipoComida === tipo);
  }

  etiquetaEstado(reg: RegistroComida | undefined): string {
    if (!reg) return 'Pendiente';
    const mapa: Record<NivelCumplimiento, string> = {
      completo: '✓ Completo',
      parcial: '◐ Parcial',
      'no-seguido': '— No seguido',
    };
    return mapa[reg.cumplimiento];
  }

  irARegistrar(): void {
    void this.router.navigate(['/paciente/registrar']);
  }
}
