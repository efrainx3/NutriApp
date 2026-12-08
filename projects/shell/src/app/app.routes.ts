import { Routes } from '@angular/router';
import { RUTAS } from '@nutriruta/contracts';
import { cargarRemoto } from './federacion/cargar-remoto';
import { LoginPage } from './pages/login.page';
import { rolGuard } from './sesion/rol.guard';

const segmento = (ruta: string) => ruta.replace(/^\//, '');

export const routes: Routes = [
  {
    path: segmento(RUTAS.login),
    component: LoginPage,
    title: 'NutriRuta — Iniciar sesión',
  },
  {
    path: segmento(RUTAS.profesional),
    canActivate: [rolGuard('Nutricionista')],
    loadChildren: () => cargarRemoto('mfe-clinica', './routes', 'routes'),
  },
  {
    path: segmento(RUTAS.paciente),
    canActivate: [rolGuard('Paciente')],
    loadChildren: () => cargarRemoto('mfe-paciente', './routes', 'routes'),
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: segmento(RUTAS.login),
  },
  {
    path: '**',
    redirectTo: segmento(RUTAS.login),
  },
];
