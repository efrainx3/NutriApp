import { Routes } from '@angular/router';
import { routes as pacienteRoutes } from './paciente.routes';

export const routes: Routes = [
  {
    path: 'paciente',
    children: pacienteRoutes,
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'paciente/hoy',
  },
];
