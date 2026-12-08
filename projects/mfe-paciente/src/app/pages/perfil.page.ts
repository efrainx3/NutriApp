import { Component, inject } from '@angular/core';
import { SESION_PORT } from '@nutriruta/contracts';
import { PacienteStore } from '../paciente.store';

@Component({
  selector: 'app-perfil-page',
  standalone: true,
  template: `
    <section class="perfil-vista" aria-labelledby="perfil-titulo">
      <h1 id="perfil-titulo" tabindex="-1">Mi perfil</h1>
      @if (sesionPort.sesion(); as sesion) {
        <dl class="perfil-datos">
          <div>
            <dt>Nombre</dt>
            <dd>{{ sesion.nombre }}</dd>
          </div>
          <div>
            <dt>Rol</dt>
            <dd>{{ sesion.rol }}</dd>
          </div>
          <div>
            <dt>Consentimiento informado</dt>
            <dd>{{ sesion.consentimiento ? 'Activo' : 'Pendiente' }}</dd>
          </div>
          @if (store.paciente(); as pac) {
            <div>
              <dt>Próximo control</dt>
              <dd class="nr-tabular-nums">{{ pac.proximoControl }}</dd>
            </div>
          }
        </dl>
      }
    </section>
  `,
  styles: [
    `
      .perfil-vista {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-4);
      }

      h1 {
        margin: 0;
        font-size: var(--nr-font-size-xl);
      }

      .perfil-datos {
        margin: 0;
        padding: var(--nr-card-padding);
        border-radius: var(--nr-card-radius);
        background-color: var(--nr-card-bg);
        border: var(--nr-card-border);
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-3);
      }

      dt {
        font-size: var(--nr-font-size-sm);
        color: var(--nr-text-secondary);
      }

      dd {
        margin: 0;
        font-weight: 600;
      }
    `,
  ],
})
export class PerfilPage {
  readonly sesionPort = inject(SESION_PORT);
  readonly store = inject(PacienteStore);
}
