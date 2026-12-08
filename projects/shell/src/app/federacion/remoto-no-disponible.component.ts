import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { RUTAS } from '@nutriruta/contracts';
import { NrAvisoComponent, NrBotonComponent } from '@nutriruta/ui';

@Component({
  selector: 'app-remoto-no-disponible',
  standalone: true,
  imports: [NrAvisoComponent, NrBotonComponent],
  template: `
    <section class="fallback-contenedor" aria-labelledby="fallback-titulo">
      <h1 id="fallback-titulo" tabindex="-1">Sección temporalmente no disponible</h1>
      <nr-aviso
        tipo="error"
        titulo="No pudimos cargar este microfrontend"
        mensaje="Esta sección no está disponible en este momento. El resto de NutriRuta sigue funcionando."
      >
        <div class="fallback-acciones">
          <nr-boton variante="primario" (clic)="reintentar()">Reintentar</nr-boton>
          <nr-boton variante="secundario" (clic)="volverInicio()">Volver al inicio</nr-boton>
        </div>
      </nr-aviso>
    </section>
  `,
  styles: [
    `
      .fallback-contenedor {
        max-width: 640px;
        margin: var(--nr-space-8) auto;
        padding: var(--nr-space-4);
      }

      .fallback-acciones {
        display: flex;
        flex-wrap: wrap;
        gap: var(--nr-space-2);
        margin-top: var(--nr-space-2);
      }
    `,
  ],
})
export class RemotoNoDisponibleComponent {
  private readonly router = inject(Router);

  reintentar(): void {
    const urlActual = this.router.url;
    void this.router.navigateByUrl(RUTAS.login, { skipLocationChange: true }).then(() => {
      void this.router.navigateByUrl(urlActual);
    });
  }

  volverInicio(): void {
    void this.router.navigateByUrl(RUTAS.login);
  }
}
