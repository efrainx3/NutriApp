import { Component, DestroyRef, OnInit, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  PacienteResumen,
  calcularImc,
  clasificarImc,
  escuchar,
  requiereAtencion,
} from '@nutriruta/contracts';
import { NrAvisoComponent, NrBotonComponent, NrTarjetaIndicadorComponent } from '@nutriruta/ui';
import { injectDispatch } from '@ngrx/signals/events';
import { NuevaValoracionPayload, clinicaEvents } from '../clinica.events';
import { ClinicaStore } from '../clinica.store';
import { EvolucionFederadaComponent } from '../components/evolucion-federada.component';
import { FormularioValoracionComponent } from '../components/formulario-valoracion.component';

type PestanaFicha = 'resumen' | 'valoracion' | 'plan' | 'registros';

@Component({
  selector: 'app-panel-clinica-page',
  standalone: true,
  imports: [
    FormsModule,
    NrAvisoComponent,
    NrBotonComponent,
    NrTarjetaIndicadorComponent,
    EvolucionFederadaComponent,
    FormularioValoracionComponent,
  ],
  template: `
    <div class="clinica-layout">
      <aside class="clinica-lista" aria-labelledby="lista-titulo">
        <h1 id="lista-titulo" tabindex="-1">Pacientes</h1>

        <div class="buscador-wrap">
          <label for="buscar-paciente" class="nr-sr-only">Buscar paciente por nombre o diagnóstico</label>
          <input
            id="buscar-paciente"
            type="search"
            placeholder="Buscar paciente…"
            [ngModel]="store.busqueda()"
            (ngModelChange)="alBuscar($event)"
          />
        </div>

        @if (store.cargandoLista()) {
          <p role="status">Cargando pacientes…</p>
        } @else {
          <ul class="pacientes-ul" role="list">
            @for (pac of store.pacientesOrdenados(); track pac.id) {
              @let alerta = esAtencionPrioritaria(pac);
              <li>
                <button
                  type="button"
                  class="paciente-btn"
                  [class.paciente-btn--activo]="store.pacienteSeleccionadoId() === pac.id"
                  [attr.aria-current]="store.pacienteSeleccionadoId() === pac.id ? 'true' : null"
                  (click)="seleccionarPaciente(pac.id)"
                >
                  <div class="paciente-btn__top">
                    <strong>{{ pac.nombre }}</strong>
                    @if (alerta) {
                      <span class="badge-atencion">Requiere atención</span>
                    }
                  </div>
                  <span class="paciente-btn__diag">{{ pac.diagnostico }}</span>
                  <span class="paciente-btn__meta nr-tabular-nums">
                    Adherencia: {{ pac.adherenciaActual }} % · Peso: {{ pac.pesoActualKg.toFixed(1).replace('.', ',') }} kg
                  </span>
                </button>
              </li>
            }
          </ul>
        }
      </aside>

      <section class="clinica-ficha" aria-label="Ficha del paciente">
        @if (store.error(); as err) {
          <nr-aviso tipo="error" [mensaje]="err" />
        }
        @if (store.mensajeExito()) {
          <nr-aviso tipo="exito" [mensaje]="store.mensajeExito()" />
        }

        @if (store.fichaActual(); as ficha) {
          <header class="ficha-cabecera">
            <div>
              <h2>{{ ficha.paciente.nombre }} ({{ ficha.paciente.edad }} años)</h2>
              <p class="ficha-diag">{{ ficha.paciente.diagnostico }}</p>
            </div>
            @if (esAtencionPrioritaria(ficha.paciente)) {
              <span class="badge-atencion">Requiere atención</span>
            }
          </header>

          <div class="ficha-tabs" role="tablist" aria-label="Secciones de la ficha">
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="pestanaActiva() === 'resumen'"
              [class.tab-btn--activa]="pestanaActiva() === 'resumen'"
              class="tab-btn"
              (click)="pestanaActiva.set('resumen')"
            >
              Resumen
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="pestanaActiva() === 'valoracion'"
              [class.tab-btn--activa]="pestanaActiva() === 'valoracion'"
              class="tab-btn"
              (click)="pestanaActiva.set('valoracion')"
            >
              Valoración
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="pestanaActiva() === 'plan'"
              [class.tab-btn--activa]="pestanaActiva() === 'plan'"
              class="tab-btn"
              (click)="pestanaActiva.set('plan')"
            >
              Plan
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="pestanaActiva() === 'registros'"
              [class.tab-btn--activa]="pestanaActiva() === 'registros'"
              class="tab-btn"
              (click)="pestanaActiva.set('registros')"
            >
              Registros
            </button>
          </div>

          <div role="tabpanel" [hidden]="pestanaActiva() !== 'resumen'" class="panel-contenido">
            <div class="indicadores-grid">
              <nr-tarjeta-indicador
                etiqueta="IMC actual"
                [valor]="imcTexto()"
                [subtexto]="clasificacionImcTexto()"
                tono="neutro"
              />
              <nr-tarjeta-indicador
                etiqueta="Cambio de peso"
                [valor]="cambioPesoTexto()"
                [subtexto]="'Actual: ' + ficha.paciente.pesoActualKg.toFixed(1).replace('.', ',') + ' kg'"
                tono="neutro"
              />
              <nr-tarjeta-indicador
                etiqueta="Adherencia semanal"
                [valor]="ficha.paciente.adherenciaActual + ' %'"
                [subtexto]="'Semana previa: ' + ficha.paciente.adherenciaSemanaAnterior + ' %'"
                [tono]="tonoAdherencia()"
              />
              <nr-tarjeta-indicador
                etiqueta="Próximo control"
                [valor]="ficha.paciente.proximoControl"
                [subtexto]="ficha.planActivo.nombre"
                tono="neutro"
              />
            </div>

            <app-evolucion-federada [pacienteId]="ficha.paciente.id" />
          </div>

          <div role="tabpanel" [hidden]="pestanaActiva() !== 'valoracion'" class="panel-contenido">
            <app-formulario-valoracion
              [valoracionInicial]="ficha.ultimaValoracion"
              [pesoActualInicial]="ficha.paciente.pesoActualKg"
              [tallaInicial]="ficha.paciente.tallaCm"
              [guardando]="store.guardandoValoracion()"
              (guardar)="alGuardarValoracion(ficha.paciente.id, $event)"
            />
          </div>

          <div role="tabpanel" [hidden]="pestanaActiva() !== 'plan'" class="panel-contenido">
            <h3>Plan asignado actualmente: {{ ficha.planActivo.nombre }}</h3>
            <p class="plan-objetivo">{{ ficha.planActivo.objetivoClinico }}</p>

            <div class="plantillas-grid">
              @for (plantilla of store.plantillas(); track plantilla.id) {
                <article class="plantilla-card">
                  <h4>{{ plantilla.nombre }}</h4>
                  <p>{{ plantilla.objetivoClinico }}</p>
                  <span class="nr-tabular-nums">{{ plantilla.kcalEstimadas }} kcal/día</span>
                  <nr-boton
                    [variante]="plantilla.id === ficha.planActivo.id ? 'secundario' : 'primario'"
                    [deshabilitado]="store.guardandoPlan() || plantilla.id === ficha.planActivo.id"
                    (clic)="asignarPlan(ficha.paciente.id, plantilla.id)"
                  >
                    {{ plantilla.id === ficha.planActivo.id ? 'Plan activo' : 'Asignar este plan' }}
                  </nr-boton>
                </article>
              }
            </div>
          </div>

          <div role="tabpanel" [hidden]="pestanaActiva() !== 'registros'" class="panel-contenido">
            <h3>Registros diarios del paciente</h3>
            <div class="tabla-wrap">
              <table class="reg-tabla">
                <thead>
                  <tr>
                    <th scope="col">Fecha</th>
                    <th scope="col">Comida</th>
                    <th scope="col">Cumplimiento</th>
                    <th scope="col">Nota</th>
                  </tr>
                </thead>
                <tbody>
                  @for (reg of store.registrosPaciente(); track reg.id) {
                    <tr>
                      <td class="nr-tabular-nums">{{ reg.fecha }}</td>
                      <td>{{ reg.nombreComida }}</td>
                      <td>{{ reg.cumplimiento }}</td>
                      <td>{{ reg.nota || '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        } @else {
          <p role="status">Selecciona un paciente para consultar su ficha clínica.</p>
        }
      </section>
    </div>
  `,
  styles: [
    `
      .clinica-layout {
        display: grid;
        grid-template-columns: 340px 1fr;
        gap: var(--nr-space-6);
        max-width: 1400px;
        margin: 0 auto;
        padding: var(--nr-space-6) var(--nr-space-4);
      }

      @media (max-width: 960px) {
        .clinica-layout {
          grid-template-columns: 1fr;
        }
      }

      .clinica-lista {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-3);
      }

      h1 {
        margin: 0;
        font-size: var(--nr-font-size-xl);
      }

      .buscador-wrap input {
        width: 100%;
        min-height: var(--nr-button-min-target);
        padding: var(--nr-space-2) var(--nr-space-3);
        border: 1px solid var(--nr-border);
        border-radius: var(--nr-radius-card);
        font-size: var(--nr-font-size-base);
      }

      .pacientes-ul {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-2);
      }

      .paciente-btn {
        width: 100%;
        text-align: left;
        padding: var(--nr-space-3);
        border-radius: var(--nr-card-radius);
        border: var(--nr-card-border);
        background-color: var(--nr-card-bg);
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-1);
      }

      .paciente-btn--activo {
        border-color: var(--nr-color-action-primary);
        border-width: 2px;
        background-color: var(--nr-color-action-primary-subtle);
      }

      .paciente-btn__top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: var(--nr-space-2);
      }

      .paciente-btn__diag,
      .paciente-btn__meta {
        font-size: var(--nr-font-size-sm);
        color: var(--nr-text-secondary);
      }

      .badge-atencion {
        font-size: 12px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: var(--nr-radius-pill);
        background-color: var(--nr-color-feedback-error-bg);
        color: var(--nr-color-feedback-error);
        white-space: nowrap;
      }

      .clinica-ficha {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-4);
      }

      .ficha-cabecera {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: var(--nr-space-3);
        padding: var(--nr-space-4);
        background-color: var(--nr-card-bg);
        border: var(--nr-card-border);
        border-radius: var(--nr-card-radius);
      }

      .ficha-cabecera h2 {
        margin: 0 0 var(--nr-space-1);
        font-size: var(--nr-font-size-xl);
      }

      .ficha-diag {
        margin: 0;
        color: var(--nr-text-secondary);
      }

      .ficha-tabs {
        display: flex;
        flex-wrap: wrap;
        gap: var(--nr-space-2);
        border-bottom: 1px solid var(--nr-border-subtle);
        padding-bottom: var(--nr-space-2);
      }

      .tab-btn {
        min-height: var(--nr-button-min-target);
        padding: var(--nr-space-2) var(--nr-space-4);
        border: 1px solid var(--nr-border-subtle);
        border-radius: var(--nr-button-radius);
        background-color: var(--nr-surface-card);
        color: var(--nr-text-primary);
        font-weight: 600;
        cursor: pointer;
      }

      .tab-btn--activa {
        background-color: var(--nr-color-action-primary);
        color: var(--nr-text-inverse);
        border-color: var(--nr-color-action-primary);
      }

      .panel-contenido {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-4);
      }

      .panel-contenido[hidden] {
        display: none;
      }

      .indicadores-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: var(--nr-space-3);
      }

      .plantillas-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: var(--nr-space-4);
      }

      .plantilla-card {
        padding: var(--nr-card-padding);
        border: var(--nr-card-border);
        border-radius: var(--nr-card-radius);
        background-color: var(--nr-card-bg);
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-2);
      }

      .plantilla-card h4,
      .plantilla-card p {
        margin: 0;
      }

      .tabla-wrap {
        overflow-x: auto;
      }

      .reg-tabla {
        width: 100%;
        border-collapse: collapse;
        background-color: var(--nr-card-bg);
        border: var(--nr-card-border);
        font-size: var(--nr-font-size-sm);
      }

      .reg-tabla th,
      .reg-tabla td {
        text-align: left;
        padding: var(--nr-space-2) var(--nr-space-3);
        border-bottom: 1px solid var(--nr-border-subtle);
      }
    `,
  ],
})
export class PanelClinicaPage implements OnInit {
  readonly store = inject(ClinicaStore);
  private readonly dispatch = injectDispatch(clinicaEvents);
  private readonly destroyRef = inject(DestroyRef);

  readonly pestanaActiva = signal<PestanaFicha>('resumen');

  readonly imcTexto = computed(() => {
    const pac = this.store.fichaActual()?.paciente;
    if (!pac) return '—';
    const imc = calcularImc(pac.pesoActualKg, pac.tallaCm);
    return imc !== null ? imc.toFixed(1).replace('.', ',') : '—';
  });

  readonly clasificacionImcTexto = computed(() => {
    const pac = this.store.fichaActual()?.paciente;
    if (!pac) return '';
    return clasificarImc(calcularImc(pac.pesoActualKg, pac.tallaCm));
  });

  readonly cambioPesoTexto = computed(() => {
    const pac = this.store.fichaActual()?.paciente;
    if (!pac) return '—';
    const diff = Math.round((pac.pesoActualKg - pac.pesoInicialKg) * 10) / 10;
    const signo = diff > 0 ? '+' : '';
    return `${signo}${diff.toFixed(1).replace('.', ',')} kg`;
  });

  readonly tonoAdherencia = computed<'bueno' | 'parcial' | 'atencion'>(() => {
    const pac = this.store.fichaActual()?.paciente;
    if (!pac) return 'parcial';
    if (requiereAtencion(pac.adherenciaActual, pac.adherenciaSemanaAnterior)) return 'atencion';
    return pac.adherenciaActual >= 75 ? 'bueno' : 'parcial';
  });

  constructor() {
    // Selecciona automáticamente el primer paciente priorizado al cargar la lista
    effect(() => {
      const lista = this.store.pacientesOrdenados();
      if (lista.length > 0 && this.store.pacienteSeleccionadoId() === null) {
        this.dispatch.pacienteSeleccionado({ pacienteId: lista[0].id });
      }
    });
  }

  ngOnInit(): void {
    this.dispatch.listaSolicitada();
    this.dispatch.plantillasSolicitadas();

    const offSesion = escuchar('nr:sesion-cerrada', () => {
      this.dispatch.sesionCerrada();
    });

    this.destroyRef.onDestroy(() => {
      offSesion();
    });
  }

  esAtencionPrioritaria(pac: PacienteResumen): boolean {
    return requiereAtencion(pac.adherenciaActual, pac.adherenciaSemanaAnterior);
  }

  alBuscar(valor: string): void {
    this.dispatch.busquedaCambiada(valor);
  }

  seleccionarPaciente(pacienteId: number): void {
    this.pestanaActiva.set('resumen');
    this.dispatch.pacienteSeleccionado({ pacienteId });
  }

  alGuardarValoracion(pacienteId: number, datos: NuevaValoracionPayload): void {
    this.dispatch.valoracionEnviada({ pacienteId, datos });
  }

  asignarPlan(pacienteId: number, planId: string): void {
    this.dispatch.planAsignadoSolicitado({ pacienteId, planId });
  }
}
