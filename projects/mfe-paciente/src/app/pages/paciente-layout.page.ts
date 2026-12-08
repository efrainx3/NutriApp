import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { RUTAS, SESION_PORT, escuchar } from '@nutriruta/contracts';
import { ItemNavegacion, NrBarraNavegacionComponent } from '@nutriruta/ui';
import { injectDispatch } from '@ngrx/signals/events';
import { pacienteEvents } from '../paciente.events';
import { PacienteStore } from '../paciente.store';

@Component({
  selector: 'app-paciente-layout',
  standalone: true,
  imports: [RouterOutlet, NrBarraNavegacionComponent],
  template: `
    <div class="pac-shell">
      <div class="pac-contenido">
        <router-outlet />
      </div>
      <nr-barra-navegacion
        [items]="navItems"
        orientacion="inferior"
        ariaLabel="Navegación del paciente"
      />
    </div>
  `,
  styles: [
    `
      .pac-shell {
        max-width: 480px;
        margin: 0 auto;
        padding: var(--nr-space-4) var(--nr-space-4) 84px;
      }

      .pac-contenido {
        display: flex;
        flex-direction: column;
        gap: var(--nr-space-4);
      }
    `,
  ],
})
export class PacienteLayoutPage implements OnInit {
  private readonly sesionPort = inject(SESION_PORT);
  readonly store = inject(PacienteStore);
  private readonly dispatch = injectDispatch(pacienteEvents);
  private readonly destroyRef = inject(DestroyRef);

  readonly navItems: readonly ItemNavegacion[] = [
    { etiqueta: 'Hoy', ruta: RUTAS.pacienteHoy, icono: '☀', exacto: true },
    { etiqueta: 'Mi plan', ruta: RUTAS.pacientePlan, icono: '🥗' },
    { etiqueta: 'Progreso', ruta: RUTAS.pacienteProgreso, icono: '📈' },
    { etiqueta: 'Perfil', ruta: RUTAS.pacientePerfil, icono: '👤' },
  ];

  ngOnInit(): void {
    const pacienteId = this.sesionPort.sesion()?.pacienteId ?? 1;
    this.dispatch.hoySolicitado({ pacienteId });

    const offConexion = escuchar('nr:conexion-cambiada', (ev) => {
      this.dispatch.conexionCambiada({ enLinea: ev.enLinea });
    });

    const offSesion = escuchar('nr:sesion-cerrada', () => {
      this.dispatch.sesionCerrada();
    });

    this.destroyRef.onDestroy(() => {
      offConexion();
      offSesion();
    });
  }
}
