import { Routes } from '@angular/router';
import { cargarRemoto } from './federacion/cargar-remoto';
import { LoginPage } from './pages/login.page';
import { rolGuard } from './sesion/rol.guard';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginPage,
    title: 'NutriRuta — Iniciar sesión',
  },
  {
    path: 'profesional',
    canActivate: [rolGuard('Nutricionista')],
    loadChildren: () => cargarRemoto('mfe-clinica', './routes', 'routes'),
  },
  {
    path: 'paciente',
    canActivate: [rolGuard('Paciente')],
    loadChildren: () => cargarRemoto('mfe-paciente', './routes', 'routes'),
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login',
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
