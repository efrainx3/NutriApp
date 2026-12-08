import { Component, inject, signal } from '@angular/core';
import { UsuarioDemo } from '@nutriruta/contracts';
import { USUARIOS_SEMILLA } from '@nutriruta/mock-api';
import { NrAvisoComponent, NrBotonComponent } from '@nutriruta/ui';
import { SesionStore } from '../sesion/sesion.store';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [NrBotonComponent, NrAvisoComponent],
  template: `
    <section class="login-contenedor" aria-labelledby="login-titulo">
      <header class="login-encabezado">
        <span class="login-insignia">Prototipo Microfrontends · Angular 22 + Native Federation</span>
        <h1 id="login-titulo" tabindex="-1">Bienvenido a NutriRuta</h1>
        <p class="login-subtitulo">
          Acompañamiento nutricional continuo entre consultas. Selecciona un perfil de prueba para
          comenzar.
        </p>
      </header>

      <div class="login-tarjeta">
        <label class="consentimiento-label" for="consentimiento-check">
          <input
            id="consentimiento-check"
            type="checkbox"
            [checked]="consentimiento()"
            (change)="alCambiarConsentimiento($event)"
            aria-describedby="consentimiento-ayuda"
          />
          <span>
            Acepto el consentimiento informado para registrar y consultar datos de seguimiento
            nutricional en esta demostración.
          </span>
        </label>
        <p id="consentimiento-ayuda" class="consentimiento-ayuda">
          Obligatorio para ingresar. No se requieren contraseñas en este prototipo.
        </p>

        @if (mostrarErrorConsentimiento()) {
          <nr-aviso
            tipo="advertencia"
            mensaje="Marca la casilla de consentimiento antes de elegir un perfil."
          />
        }

        <div class="perfiles-grid">
          <article class="perfil-card">
            <h2>Nutricionista (Escritorio)</h2>
            <p class="perfil-desc">
              <strong>Dra. Camila Restrepo</strong> · Panel clínico, lista priorizada, ficha de
              paciente, valoración en 5 secciones y planes.
            </p>
            <nr-boton
              variante="primario"
              [anchoCompleto]="true"
              [deshabilitado]="!consentimiento()"
              (clic)="entrar(camila)"
            >
              Entrar como nutricionista (Dra. Camila)
            </nr-boton>
          </article>

          <article class="perfil-card">
            <h2>Paciente (Móvil / PWA)</h2>
            <p class="perfil-desc">
              <strong>Jorge R.</strong> (45 años, prediabetes) · Plan del día, registro en un toque,
              cola sin conexión y evolución personal.
            </p>
            <nr-boton
              variante="secundario"
              [anchoCompleto]="true"
              [deshabilitado]="!consentimiento()"
              (clic)="entrar(jorge)"
            >
              Entrar como paciente (Jorge R.)
            </nr-boton>
          </article>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .login-contenedor {
        max-width: 760px;
        margin: var(--nr-space-8) auto;
        padding: var(--nr-space-4);
      }

      .login-encabezado {
        text-align: center;
        margin-bottom: var(--nr-space-6);
      }

      .login-insignia {
        display: inline-block;
        padding: var(--nr-space-1) var(--nr-space-3);
        border-radius: var(--nr-radius-pill);
        background-color: var(--nr-color-action-primary-subtle);
        color: var(--nr-color-action-primary);
        font-size: var(--nr-font-size-sm);
        font-weight: 600;
        margin-bottom: var(--nr-space-2);
      }

      h1 {
        margin: 0 0 var(--nr-space-2);
        font-size: var(--nr-font-size-2xl);
        line-height: var(--nr-line-height-heading);
      }

      .login-subtitulo {
        margin: 0;
        color: var(--nr-text-secondary);
      }

      .login-tarjeta {
        background-color: var(--nr-card-bg);
        border: var(--nr-card-border);
        border-radius: var(--nr-card-radius);
        padding: var(--nr-space-6);
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-4);
      }

      .consentimiento-label {
        display: flex;
        align-items: flex-start;
        gap: var(--nr-space-3);
        cursor: pointer;
        font-weight: 500;
      }

      .consentimiento-label input {
        width: 22px;
        height: 22px;
        margin-top: 2px;
        flex-shrink: 0;
        accent-color: var(--nr-color-action-primary);
      }

      .consentimiento-ayuda {
        margin: -8px 0 0 34px;
        font-size: var(--nr-font-size-sm);
        color: var(--nr-text-secondary);
      }

      .perfiles-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: var(--nr-space-4);
      }

      .perfil-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: var(--nr-space-4);
        padding: var(--nr-space-4);
        border: 1px solid var(--nr-border-subtle);
        border-radius: var(--nr-card-radius);
        background-color: var(--nr-surface-background);
      }

      .perfil-card h2 {
        margin: 0;
        font-size: var(--nr-font-size-lg);
      }

      .perfil-desc {
        margin: 0;
        font-size: var(--nr-font-size-sm);
        color: var(--nr-text-secondary);
      }
    `,
  ],
})
export class LoginPage {
  private readonly sesionStore = inject(SesionStore);

  readonly camila: UsuarioDemo = USUARIOS_SEMILLA[0];
  readonly jorge: UsuarioDemo = USUARIOS_SEMILLA[1];

  readonly consentimiento = signal(false);
  readonly mostrarErrorConsentimiento = signal(false);

  alCambiarConsentimiento(evento: Event): void {
    const marcado = (evento.target as HTMLInputElement).checked;
    this.consentimiento.set(marcado);
    if (marcado) {
      this.mostrarErrorConsentimiento.set(false);
    }
  }

  entrar(usuario: UsuarioDemo): void {
    if (!this.consentimiento()) {
      this.mostrarErrorConsentimiento.set(true);
      return;
    }
    this.sesionStore.iniciarSesion(usuario, true);
  }
}
