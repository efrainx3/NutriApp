import { Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ValoracionClinica, calcularImc, clasificarImc } from '@nutriruta/contracts';
import { NrAvisoComponent, NrBotonComponent } from '@nutriruta/ui';
import { NuevaValoracionPayload } from '../clinica.events';

@Component({
  selector: 'app-formulario-valoracion',
  standalone: true,
  imports: [FormsModule, NrBotonComponent, NrAvisoComponent],
  template: `
    <form class="val-form" (ngSubmit)="enviar()" novalidate>
      <fieldset class="val-seccion">
        <legend>1. Datos generales</legend>
        <div class="val-campo">
          <label for="val-motivo">Motivo de consulta</label>
          <input
            id="val-motivo"
            name="motivo"
            type="text"
            [ngModel]="motivoConsulta()"
            (ngModelChange)="motivoConsulta.set($event)"
            required
          />
        </div>
        <label class="val-check">
          <input
            type="checkbox"
            name="gestante"
            [ngModel]="gestante()"
            (ngModelChange)="gestante.set($event)"
          />
          <span>Paciente gestante</span>
        </label>
      </fieldset>

      <fieldset class="val-seccion">
        <legend>2. Antropometría (cálculo inmediato de IMC)</legend>
        <div class="val-grid">
          <div class="val-campo">
            <label for="val-peso">Peso (kg, rango 20–300)</label>
            <input
              id="val-peso"
              name="pesoKg"
              type="number"
              step="0.1"
              min="20"
              max="300"
              [ngModel]="pesoKg()"
              (ngModelChange)="pesoKg.set(+$event)"
              [attr.aria-invalid]="errorPeso() ? 'true' : null"
              [attr.aria-describedby]="errorPeso() ? 'err-peso' : null"
            />
            @if (errorPeso()) {
              <span id="err-peso" class="val-error" role="alert">{{ errorPeso() }}</span>
            }
          </div>

          <div class="val-campo">
            <label for="val-talla">Talla (cm, rango 100–230)</label>
            <input
              id="val-talla"
              name="tallaCm"
              type="number"
              min="100"
              max="230"
              [ngModel]="tallaCm()"
              (ngModelChange)="tallaCm.set(+$event)"
              [attr.aria-invalid]="errorTalla() ? 'true' : null"
              [attr.aria-describedby]="errorTalla() ? 'err-talla' : null"
            />
            @if (errorTalla()) {
              <span id="err-talla" class="val-error" role="alert">{{ errorTalla() }}</span>
            }
          </div>

          <div class="val-campo">
            <label for="val-cintura">Circunferencia de cintura (cm)</label>
            <input
              id="val-cintura"
              name="cintura"
              type="number"
              [ngModel]="cinturaCm()"
              (ngModelChange)="cinturaCm.set(+$event)"
            />
          </div>
        </div>

        <div class="imc-vivo" role="status" aria-live="polite">
          <span>IMC calculado al instante:</span>
          <strong class="nr-tabular-nums">
            {{ imcCalculado() !== null ? imcCalculado()!.toFixed(1).replace('.', ',') : '—' }}
          </strong>
          <span>({{ clasificacionImc() }})</span>
        </div>
      </fieldset>

      <fieldset class="val-seccion">
        <legend>3. Laboratorios</legend>
        <div class="val-grid">
          <div class="val-campo">
            <label for="val-glucosa">Glucosa en ayunas (mg/dL)</label>
            <input
              id="val-glucosa"
              name="glucosa"
              type="number"
              [ngModel]="glucosa()"
              (ngModelChange)="glucosa.set(+$event)"
            />
          </div>
          <div class="val-campo">
            <label for="val-hba1c">HbA1c (%)</label>
            <input
              id="val-hba1c"
              name="hba1c"
              type="number"
              step="0.1"
              [ngModel]="hba1c()"
              (ngModelChange)="hba1c.set(+$event)"
            />
          </div>
          <div class="val-campo">
            <label for="val-trig">Triglicéridos (mg/dL)</label>
            <input
              id="val-trig"
              name="trigliceridos"
              type="number"
              [ngModel]="trigliceridos()"
              (ngModelChange)="trigliceridos.set(+$event)"
            />
          </div>
        </div>
      </fieldset>

      <fieldset class="val-seccion">
        <legend>4. Hábitos</legend>
        <div class="val-grid">
          <div class="val-campo">
            <label for="val-sueno">Horas de sueño / noche</label>
            <input
              id="val-sueno"
              name="sueno"
              type="number"
              step="0.5"
              [ngModel]="horasSueno()"
              (ngModelChange)="horasSueno.set(+$event)"
            />
          </div>
          <div class="val-campo">
            <label for="val-actividad">Actividad física (min/semana)</label>
            <input
              id="val-actividad"
              name="actividad"
              type="number"
              [ngModel]="actividadMin()"
              (ngModelChange)="actividadMin.set(+$event)"
            />
          </div>
          <div class="val-campo">
            <label for="val-agua">Consumo de agua (L/día)</label>
            <input
              id="val-agua"
              name="agua"
              type="number"
              step="0.1"
              [ngModel]="aguaLitros()"
              (ngModelChange)="aguaLitros.set(+$event)"
            />
          </div>
        </div>
      </fieldset>

      <fieldset class="val-seccion">
        <legend>5. Objetivos y próximo control</legend>
        <div class="val-grid">
          <div class="val-campo">
            <label for="val-meta">Meta principal</label>
            <input
              id="val-meta"
              name="meta"
              type="text"
              [ngModel]="metaPrincipal()"
              (ngModelChange)="metaPrincipal.set($event)"
            />
          </div>
          <div class="val-campo">
            <label for="val-control">Fecha de próximo control</label>
            <input
              id="val-control"
              name="proximoControl"
              type="date"
              [ngModel]="proximoControl()"
              (ngModelChange)="proximoControl.set($event)"
            />
          </div>
        </div>
      </fieldset>

      @if (errorFormulario()) {
        <nr-aviso tipo="error" [mensaje]="errorFormulario()" />
      }

      <div class="val-acciones">
        <nr-boton
          tipo="submit"
          variante="primario"
          [deshabilitado]="guardando() || !esValido()"
          [cargando]="guardando()"
        >
          {{ guardando() ? 'Guardando valoración…' : 'Guardar valoración' }}
        </nr-boton>
      </div>
    </form>
  `,
  styles: [
    `
      .val-form {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-4);
      }

      .val-seccion {
        margin: 0;
        padding: var(--nr-space-4);
        border: var(--nr-card-border);
        border-radius: var(--nr-card-radius);
        background-color: var(--nr-card-bg);
      }

      legend {
        font-weight: 700;
        color: var(--nr-color-action-primary);
        padding: 0 var(--nr-space-2);
      }

      .val-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: var(--nr-space-3);
      }

      .val-campo {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-1);
      }

      label {
        font-size: var(--nr-font-size-sm);
        font-weight: 600;
        color: var(--nr-text-secondary);
      }

      input[type='text'],
      input[type='number'],
      input[type='date'] {
        min-height: var(--nr-button-min-target);
        padding: var(--nr-space-2) var(--nr-space-3);
        border: 1px solid var(--nr-border);
        border-radius: var(--nr-radius-card);
        font-size: var(--nr-font-size-base);
        font-family: inherit;
      }

      .val-check {
        display: inline-flex;
        align-items: center;
        gap: var(--nr-space-2);
        margin-top: var(--nr-space-2);
        cursor: pointer;
      }

      .val-error {
        font-size: var(--nr-font-size-sm);
        color: var(--nr-color-feedback-error);
        font-weight: 600;
      }

      .imc-vivo {
        margin-top: var(--nr-space-3);
        padding: var(--nr-space-3);
        border-radius: var(--nr-radius-card);
        background-color: var(--nr-color-data-neutral-bg);
        display: flex;
        flex-wrap: wrap;
        gap: var(--nr-space-2);
        align-items: baseline;
      }

      .val-acciones {
        display: flex;
        justify-content: flex-end;
      }
    `,
  ],
})
export class FormularioValoracionComponent {
  readonly valoracionInicial = input<ValoracionClinica | null>(null);
  readonly pesoActualInicial = input<number>(84.2);
  readonly tallaInicial = input<number>(172);
  readonly guardando = input<boolean>(false);

  readonly guardar = output<NuevaValoracionPayload>();

  readonly motivoConsulta = signal('Control de seguimiento nutricional');
  readonly gestante = signal(false);
  readonly pesoKg = signal(84.2);
  readonly tallaCm = signal(172);
  readonly cinturaCm = signal(98);
  readonly glucosa = signal(108);
  readonly hba1c = signal(6.1);
  readonly trigliceridos = signal(165);
  readonly horasSueno = signal(6.5);
  readonly actividadMin = signal(120);
  readonly aguaLitros = signal(1.8);
  readonly metaPrincipal = signal('Mantener registro diario de comidas y aumentar fibra');
  readonly proximoControl = signal('2026-12-12');
  readonly errorFormulario = signal('');

  readonly errorPeso = computed(() => {
    const p = this.pesoKg();
    if (Number.isNaN(p) || p < 20 || p > 300) {
      return 'El peso debe estar entre 20 y 300 kg.';
    }
    return '';
  });

  readonly errorTalla = computed(() => {
    const t = this.tallaCm();
    if (Number.isNaN(t) || t < 100 || t > 230) {
      return 'La talla debe estar entre 100 y 230 cm.';
    }
    return '';
  });

  readonly imcCalculado = computed(() => calcularImc(this.pesoKg(), this.tallaCm()));
  readonly clasificacionImc = computed(() => clasificarImc(this.imcCalculado()));
  readonly esValido = computed(
    () => !this.errorPeso() && !this.errorTalla() && this.motivoConsulta().trim().length > 0
  );

  constructor() {
    effect(() => {
      const inicial = this.valoracionInicial();
      if (inicial) {
        this.motivoConsulta.set(inicial.datosGenerales.motivoConsulta);
        this.gestante.set(inicial.datosGenerales.gestante);
        this.pesoKg.set(inicial.antropometria.pesoKg);
        this.tallaCm.set(inicial.antropometria.tallaCm);
        this.cinturaCm.set(inicial.antropometria.circunferenciaCinturaCm);
        this.glucosa.set(inicial.laboratorios.glucosaAyunasMgDl);
        this.hba1c.set(inicial.laboratorios.hba1cPorcentaje);
        this.trigliceridos.set(inicial.laboratorios.trigliceridosMgDl);
        this.horasSueno.set(inicial.habitos.horasSueno);
        this.actividadMin.set(inicial.habitos.actividadFisicaMinSem);
        this.aguaLitros.set(inicial.habitos.consumoAguaLitros);
        this.metaPrincipal.set(inicial.objetivos.metaPrincipal);
        this.proximoControl.set(inicial.objetivos.proximoControlFecha);
      } else {
        this.pesoKg.set(this.pesoActualInicial());
        this.tallaCm.set(this.tallaInicial());
      }
    });
  }

  enviar(): void {
    if (!this.esValido()) {
      this.errorFormulario.set('Corrige los campos marcados antes de guardar la valoración.');
      return;
    }
    this.errorFormulario.set('');
    this.guardar.emit({
      datosGenerales: {
        motivoConsulta: this.motivoConsulta().trim(),
        gestante: this.gestante(),
        semanasGestacion: this.gestante() ? 16 : null,
      },
      antropometria: {
        pesoKg: this.pesoKg(),
        tallaCm: this.tallaCm(),
        circunferenciaCinturaCm: this.cinturaCm(),
      },
      laboratorios: {
        glucosaAyunasMgDl: this.glucosa(),
        hba1cPorcentaje: this.hba1c(),
        trigliceridosMgDl: this.trigliceridos(),
      },
      habitos: {
        horasSueno: this.horasSueno(),
        actividadFisicaMinSem: this.actividadMin(),
        consumoAguaLitros: this.aguaLitros(),
      },
      objetivos: {
        metaPrincipal: this.metaPrincipal().trim(),
        proximoControlFecha: this.proximoControl(),
      },
    });
  }
}
