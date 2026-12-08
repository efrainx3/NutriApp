import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NivelCumplimiento, RUTAS, SESION_PORT, TipoComida } from '@nutriruta/contracts';
import { NrAvisoComponent, NrBotonComponent } from '@nutriruta/ui';
import { injectDispatch } from '@ngrx/signals/events';
import { pacienteEvents } from '../paciente.events';
import { PacienteStore } from '../paciente.store';

@Component({
  selector: 'app-registrar-comida-page',
  standalone: true,
  imports: [FormsModule, NrAvisoComponent, NrBotonComponent],
  template: `
    <section class="reg-vista" aria-labelledby="reg-titulo">
      <button type="button" class="btn-volver" (click)="volver()">← Volver a Hoy</button>

      <h1 id="reg-titulo" tabindex="-1">¿Seguiste {{ nombreComidaConArticulo() }}?</h1>

      <div class="selector-comida">
        <label for="comida-select">Comida del día</label>
        <select
          id="comida-select"
          [ngModel]="tipoSeleccionado()"
          (ngModelChange)="tipoSeleccionado.set($event)"
        >
          @for (comida of comidas(); track comida.tipo) {
            <option [value]="comida.tipo">{{ comida.nombre }} ({{ comida.horarioSugerido }})</option>
          }
        </select>
      </div>

      <div class="opciones-grid" role="group" aria-label="Nivel de cumplimiento">
        <button
          type="button"
          class="opcion-btn opcion-btn--completo"
          (click)="registrar('completo')"
        >
          <span class="opcion-icono" aria-hidden="true">✓</span>
          <span>Sí, completo</span>
        </button>

        <button
          type="button"
          class="opcion-btn opcion-btn--parcial"
          (click)="registrar('parcial')"
        >
          <span class="opcion-icono" aria-hidden="true">◐</span>
          <span>Parcialmente</span>
        </button>

        <button
          type="button"
          class="opcion-btn opcion-btn--no"
          (click)="registrar('no-seguido')"
        >
          <span class="opcion-icono" aria-hidden="true">—</span>
          <span>No lo seguí</span>
        </button>
      </div>

      <div class="nota-campo">
        <label for="nota-comida">Nota opcional</label>
        <textarea
          id="nota-comida"
          rows="3"
          [ngModel]="nota()"
          (ngModelChange)="nota.set($event)"
          placeholder="Ej. Agregué ensalada extra o comí fuera de casa"
        ></textarea>
      </div>

      @if (store.mensajeConfirmacion()) {
        <nr-aviso tipo="exito" [mensaje]="store.mensajeConfirmacion()" />
        <nr-boton variante="secundario" [anchoCompleto]="true" (clic)="volver()">
          Volver al resumen de hoy
        </nr-boton>
      }
    </section>
  `,
  styles: [
    `
      .reg-vista {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-4);
      }

      .btn-volver {
        align-self: flex-start;
        min-height: var(--nr-button-min-target);
        padding: var(--nr-space-2) var(--nr-space-3);
        background: transparent;
        border: 1px solid var(--nr-border);
        border-radius: var(--nr-button-radius);
        color: var(--nr-text-primary);
        font-weight: 600;
        cursor: pointer;
      }

      h1 {
        margin: 0;
        font-size: var(--nr-font-size-xl);
      }

      .selector-comida,
      .nota-campo {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-1);
      }

      label {
        font-size: var(--nr-font-size-sm);
        font-weight: 600;
        color: var(--nr-text-secondary);
      }

      select,
      textarea {
        width: 100%;
        padding: var(--nr-space-3);
        border: 1px solid var(--nr-border);
        border-radius: var(--nr-radius-card);
        font-family: inherit;
        font-size: var(--nr-font-size-base);
        background-color: var(--nr-surface-card);
        color: var(--nr-text-primary);
      }

      .opciones-grid {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-3);
      }

      .opcion-btn {
        display: flex;
        align-items: center;
        gap: var(--nr-space-3);
        width: 100%;
        min-height: 56px;
        padding: var(--nr-space-3) var(--nr-space-4);
        border-radius: var(--nr-button-radius);
        border: 2px solid var(--nr-border);
        background-color: var(--nr-surface-card);
        color: var(--nr-text-primary);
        font-size: var(--nr-font-size-base);
        font-weight: 700;
        cursor: pointer;
        text-align: left;
      }

      .opcion-btn--completo {
        border-color: var(--nr-color-adherence-good);
        background-color: var(--nr-color-adherence-good-bg);
      }

      .opcion-btn--parcial {
        border-color: var(--nr-color-adherence-partial);
        background-color: var(--nr-color-adherence-partial-bg);
      }

      .opcion-btn--no {
        border-color: var(--nr-border);
        background-color: var(--nr-surface-card);
      }

      .opcion-icono {
        font-size: 20px;
      }
    `,
  ],
})
export class RegistrarComidaPage {
  readonly store = inject(PacienteStore);
  private readonly sesionPort = inject(SESION_PORT);
  private readonly dispatch = injectDispatch(pacienteEvents);
  private readonly router = inject(Router);

  readonly comidas = computed(() => this.store.planActivo()?.comidas ?? []);
  readonly tipoSeleccionado = signal<TipoComida>(
    this.store.proximaComidaPendiente()?.tipo ?? 'almuerzo'
  );
  readonly nota = signal('');

  readonly comidaActiva = computed(
    () =>
      this.comidas().find((c) => c.tipo === this.tipoSeleccionado()) ?? {
        tipo: 'almuerzo' as TipoComida,
        nombre: 'Almuerzo',
      }
  );

  readonly nombreComidaConArticulo = computed(() => {
    const tipo = this.comidaActiva().tipo;
    if (tipo === 'cena' || tipo === 'merienda' || tipo === 'media-manana') {
      return `la ${this.comidaActiva().nombre.toLowerCase()}`;
    }
    return `el ${this.comidaActiva().nombre.toLowerCase()}`;
  });

  registrar(cumplimiento: NivelCumplimiento): void {
    const pacienteId = this.sesionPort.sesion()?.pacienteId ?? 1;
    const comida = this.comidaActiva();
    this.dispatch.comidaRegistrada({
      pacienteId,
      fecha: this.store.fechaHoy(),
      tipoComida: comida.tipo,
      nombreComida: comida.nombre,
      cumplimiento,
      nota: this.nota().trim() || undefined,
    });
  }

  volver(): void {
    void this.router.navigateByUrl(RUTAS.pacienteHoy);
  }
}
