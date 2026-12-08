import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { RolUsuario, escuchar } from '@nutriruta/contracts';
import { NrAvisoComponent } from '@nutriruta/ui';
import { injectDispatch, provideDispatcher } from '@ngrx/signals/events';
import { evolucionEvents } from './evolucion.events';
import { EvolucionStore } from './evolucion.store';

interface PuntoGrafica {
  x: number;
  yPeso: number;
  yImc: number;
  etiqueta: string;
  pesoKg: number;
  imc: number;
  adherencia: number;
}

@Component({
  selector: 'nr-grafica-evolucion',
  standalone: true,
  imports: [NrAvisoComponent],
  providers: [provideDispatcher(), EvolucionStore],
  template: `
    <section class="evo-panel" aria-labelledby="evo-titulo">
      <header class="evo-cabecera">
        <div>
          <h2 id="evo-titulo" class="evo-titulo">Evolución (últimas 8 semanas)</h2>
          <p class="evo-resumen" role="status" aria-live="polite">
            {{ resumenPeso().textoResumen }}
          </p>
        </div>

        <button
          type="button"
          class="evo-btn-tabla"
          [attr.aria-expanded]="mostrarTabla()"
          (click)="mostrarTabla.set(!mostrarTabla())"
        >
          {{ mostrarTabla() ? 'Ocultar tabla de datos' : 'Ver tabla de datos accesible' }}
        </button>
      </header>

      @if (store.cargando()) {
        <p class="evo-estado" role="status" aria-live="polite">Actualizando gráficas de evolución…</p>
      } @else if (store.error(); as errorMsg) {
        <nr-aviso tipo="error" [mensaje]="errorMsg" />
      } @else if (puntos().length > 0) {
        <div class="evo-grid">
          <figure class="evo-tarjeta">
            <figcaption class="evo-subtitulo">
              Peso (kg) e IMC — 8 semanas
              <span class="evo-leyenda">
                <span class="leyenda-item">● Peso (línea continua)</span>
                <span class="leyenda-item">■ IMC (línea discontinua)</span>
              </span>
            </figcaption>
            <svg
              class="evo-svg"
              viewBox="0 0 420 200"
              role="img"
              [attr.aria-label]="'Gráfica de peso e IMC. ' + resumenPeso().textoResumen"
            >
              <line x1="40" y1="20" x2="40" y2="165" stroke="#7B8794" stroke-width="1" />
              <line x1="40" y1="165" x2="400" y2="165" stroke="#7B8794" stroke-width="1" />

              <polyline
                fill="none"
                stroke="#3E5C76"
                stroke-width="2.5"
                [attr.points]="lineaPeso()"
              />
              <polyline
                fill="none"
                stroke="#0F6E5C"
                stroke-width="2"
                stroke-dasharray="6 4"
                [attr.points]="lineaImc()"
              />

              @for (p of puntos(); track p.etiqueta) {
                <circle [attr.cx]="p.x" [attr.cy]="p.yPeso" r="4.5" fill="#3E5C76">
                  <title>{{ p.etiqueta }}: {{ p.pesoKg }} kg</title>
                </circle>
                <rect
                  [attr.x]="p.x - 4"
                  [attr.y]="p.yImc - 4"
                  width="8"
                  height="8"
                  fill="#0F6E5C"
                >
                  <title>{{ p.etiqueta }}: IMC {{ p.imc }}</title>
                </rect>
                <text
                  [attr.x]="p.x"
                  y="185"
                  text-anchor="middle"
                  font-size="11"
                  fill="#52606D"
                >
                  {{ p.etiqueta }}
                </text>
              }
            </svg>
          </figure>

          <figure class="evo-tarjeta">
            <figcaption class="evo-subtitulo">
              Adherencia semanal (%)
              <span class="evo-leyenda">
                <span class="leyenda-item">✓ ≥ 75 % buena</span>
                <span class="leyenda-item">◐ 60–74 % parcial</span>
                <span class="leyenda-item">! &lt; 60 % atención</span>
              </span>
            </figcaption>
            <svg
              class="evo-svg"
              viewBox="0 0 420 200"
              role="img"
              aria-label="Gráfica de barras de adherencia semanal en las últimas 8 semanas"
            >
              <line x1="40" y1="20" x2="40" y2="165" stroke="#7B8794" stroke-width="1" />
              <line x1="40" y1="165" x2="400" y2="165" stroke="#7B8794" stroke-width="1" />
              <line
                x1="40"
                y1="78"
                x2="400"
                y2="78"
                stroke="#7B8794"
                stroke-dasharray="3 3"
                stroke-width="1"
              />

              @for (p of puntos(); track p.etiqueta) {
                <rect
                  [attr.x]="p.x - 14"
                  [attr.y]="165 - (p.adherencia / 100) * 140"
                  width="28"
                  [attr.height]="(p.adherencia / 100) * 140"
                  rx="4"
                  [attr.fill]="colorAdherencia(p.adherencia)"
                >
                  <title>{{ p.etiqueta }}: {{ p.adherencia }} %</title>
                </rect>
                <text
                  [attr.x]="p.x"
                  [attr.y]="160 - (p.adherencia / 100) * 140"
                  text-anchor="middle"
                  font-size="11"
                  font-weight="600"
                  fill="#1F2933"
                >
                  {{ p.adherencia }}%
                </text>
                <text
                  [attr.x]="p.x"
                  y="185"
                  text-anchor="middle"
                  font-size="11"
                  fill="#52606D"
                >
                  {{ p.etiqueta }}
                </text>
              }
            </svg>
          </figure>
        </div>

        @if (mostrarTabla()) {
          <div class="evo-tabla-wrap">
            <table class="evo-tabla">
              <caption>Detalle semanal de peso, IMC y adherencia</caption>
              <thead>
                <tr>
                  <th scope="col">Semana</th>
                  <th scope="col">Fecha</th>
                  <th scope="col">Peso (kg)</th>
                  <th scope="col">IMC</th>
                  <th scope="col">Adherencia (%)</th>
                </tr>
              </thead>
              <tbody>
                @for (m of store.mediciones(); track m.semana) {
                  <tr>
                    <td>{{ m.etiqueta }}</td>
                    <td class="nr-tabular-nums">{{ m.fecha }}</td>
                    <td class="nr-tabular-nums">{{ m.pesoKg.toFixed(1).replace('.', ',') }}</td>
                    <td class="nr-tabular-nums">{{ m.imc.toFixed(1).replace('.', ',') }}</td>
                    <td class="nr-tabular-nums">{{ m.adherenciaPorcentaje }} %</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }
    </section>
  `,
  styles: [
    `
      .evo-panel {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-4);
      }

      .evo-cabecera {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: var(--nr-space-3);
      }

      .evo-titulo {
        margin: 0;
        font-size: var(--nr-font-size-lg);
        color: var(--nr-text-primary);
      }

      .evo-resumen {
        margin: var(--nr-space-1) 0 0;
        font-weight: 600;
        color: var(--nr-color-data-neutral);
      }

      .evo-btn-tabla {
        min-height: var(--nr-button-min-target);
        padding: var(--nr-space-2) var(--nr-space-3);
        border: 1px solid var(--nr-border);
        border-radius: var(--nr-button-radius);
        background-color: var(--nr-surface-card);
        color: var(--nr-text-primary);
        font-size: var(--nr-font-size-sm);
        font-weight: 600;
        cursor: pointer;
      }

      .evo-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: var(--nr-space-4);
      }

      .evo-tarjeta {
        margin: 0;
        padding: var(--nr-card-padding);
        border-radius: var(--nr-card-radius);
        background-color: var(--nr-card-bg);
        border: var(--nr-card-border);
      }

      .evo-subtitulo {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-1);
        font-weight: 600;
        margin-bottom: var(--nr-space-2);
        font-size: var(--nr-font-size-sm);
      }

      .evo-leyenda {
        display: flex;
        flex-wrap: wrap;
        gap: var(--nr-space-3);
        font-weight: 400;
        color: var(--nr-text-secondary);
      }

      .evo-svg {
        width: 100%;
        height: auto;
        display: block;
      }

      .evo-estado {
        color: var(--nr-text-secondary);
      }

      .evo-tabla-wrap {
        overflow-x: auto;
      }

      .evo-tabla {
        width: 100%;
        border-collapse: collapse;
        background-color: var(--nr-surface-card);
        border: var(--nr-card-border);
        font-size: var(--nr-font-size-sm);
      }

      .evo-tabla caption {
        text-align: left;
        font-weight: 600;
        margin-bottom: var(--nr-space-2);
        color: var(--nr-text-secondary);
      }

      .evo-tabla th,
      .evo-tabla td {
        text-align: left;
        padding: var(--nr-space-2) var(--nr-space-3);
        border-bottom: 1px solid var(--nr-border-subtle);
      }
    `,
  ],
})
export class GraficaEvolucion {
  readonly pacienteId = input.required<number>();
  readonly rol = input<RolUsuario>('Nutricionista');

  readonly store = inject(EvolucionStore);
  private readonly dispatch = injectDispatch(evolucionEvents);
  private readonly destroyRef = inject(DestroyRef);

  readonly mostrarTabla = signal(true);

  readonly resumenPeso = computed(() => {
    const ind = this.store.indicadores();
    if (!ind) {
      return { diferenciaKg: 0, textoResumen: 'Sin mediciones registradas' };
    }
    return {
      diferenciaKg: ind.cambioPesoKg,
      textoResumen:
        this.rol() === 'Paciente'
          ? ind.resumenPesoPaciente
          : ind.resumenPesoNutricionista,
    };
  });

  readonly puntos = computed<readonly PuntoGrafica[]>(() => {
    const lista = this.store.mediciones();
    if (lista.length === 0) {
      return [];
    }

    const pesos = lista.map((m) => m.pesoKg);
    const minPeso = Math.min(...pesos) - 1;
    const maxPeso = Math.max(...pesos) + 1;
    const rangoPeso = Math.max(maxPeso - minPeso, 1);

    const imcs = lista.map((m) => m.imc);
    const minImc = Math.min(...imcs) - 0.5;
    const maxImc = Math.max(...imcs) + 0.5;
    const rangoImc = Math.max(maxImc - minImc, 1);

    const pasoX = lista.length > 1 ? 330 / (lista.length - 1) : 0;

    return lista.map((m, idx) => ({
      x: Math.round(55 + idx * pasoX),
      yPeso: Math.round(150 - ((m.pesoKg - minPeso) / rangoPeso) * 115),
      yImc: Math.round(150 - ((m.imc - minImc) / rangoImc) * 115),
      etiqueta: m.etiqueta,
      pesoKg: m.pesoKg,
      imc: m.imc,
      adherencia: m.adherenciaPorcentaje,
    }));
  });

  readonly lineaPeso = computed(() =>
    this.puntos()
      .map((p) => `${p.x},${p.yPeso}`)
      .join(' ')
  );

  readonly lineaImc = computed(() =>
    this.puntos()
      .map((p) => `${p.x},${p.yImc}`)
      .join(' ')
  );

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

  colorAdherencia(porcentaje: number): string {
    if (porcentaje >= 75) return '#1E7B4A';
    if (porcentaje >= 60) return '#B54708';
    return '#B42318';
  }
}
