import { Routes } from '@angular/router';
import { provideDispatcher } from '@ngrx/signals/events';
import { ColaOfflineService } from './offline/cola-offline.service';
import { HoyPage } from './pages/hoy.page';
import { MiPlanPage } from './pages/mi-plan.page';
import { PacienteLayoutPage } from './pages/paciente-layout.page';
import { PerfilPage } from './pages/perfil.page';
import { ProgresoPage } from './pages/progreso.page';
import { RegistrarComidaPage } from './pages/registrar-comida.page';
import { PacienteStore } from './paciente.store';

export const routes: Routes = [
  {
    path: '',
    component: PacienteLayoutPage,
    providers: [provideDispatcher(), ColaOfflineService, PacienteStore],
    children: [
      { path: 'hoy', component: HoyPage, title: 'NutriRuta — Hoy' },
      { path: 'registrar', component: RegistrarComidaPage, title: 'NutriRuta — Registrar comida' },
      { path: 'plan', component: MiPlanPage, title: 'NutriRuta — Mi plan' },
      { path: 'progreso', component: ProgresoPage, title: 'NutriRuta — Progreso' },
      { path: 'perfil', component: PerfilPage, title: 'NutriRuta — Perfil' },
      { path: '', pathMatch: 'full', redirectTo: 'hoy' },
    ],
  },
];
