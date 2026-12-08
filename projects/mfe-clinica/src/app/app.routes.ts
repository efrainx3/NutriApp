import { Routes } from '@angular/router';
import { routes as clinicaRoutes } from './clinica.routes';

export const routes: Routes = [
  {
    path: 'profesional',
    children: clinicaRoutes,
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'profesional',
  },
];
