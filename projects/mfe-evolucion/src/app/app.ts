import { Component, signal } from '@angular/core';
import { RolUsuario } from '@nutriruta/contracts';
import { GraficaEvolucion } from './grafica-evolucion.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [GraficaEvolucion],
  template: `
    <main class="aislado-wrap">
      <h1>mfe-evolucion (Modo desarrollo aislado)</h1>
      <div class="aislado-controles">
        <label>
          Paciente:
          <select [value]="pacienteId()" (change)="pacienteId.set(+$any($event.target).value)">
            <option value="1">1 — Jorge R.</option>
            <option value="2">2 — Elena Morales</option>
            <option value="3">3 — Carlos Mendoza</option>
          </select>
        </label>
        <label>
          Rol:
          <select [value]="rol()" (change)="rol.set($any($event.target).value)">
            <option value="Nutricionista">Nutricionista</option>
            <option value="Paciente">Paciente</option>
          </select>
        </label>
      </div>
      <nr-grafica-evolucion [pacienteId]="pacienteId()" [rol]="rol()" />
    </main>
  `,
  styles: [
    `
      .aislado-wrap {
        max-width: 960px;
        margin: var(--nr-space-6) auto;
        padding: var(--nr-space-4);
      }

      .aislado-controles {
        display: flex;
        gap: var(--nr-space-4);
        margin-bottom: var(--nr-space-4);
      }
    `,
  ],
})
export class App {
  readonly pacienteId = signal(1);
  readonly rol = signal<RolUsuario>('Nutricionista');
}
