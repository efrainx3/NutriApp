import { Routes } from '@angular/router';
import { provideDispatcher } from '@ngrx/signals/events';
import { ClinicaStore } from './clinica.store';
import { PanelClinicaPage } from './pages/panel-clinica.page';

export const routes: Routes = [
  {
    path: '',
    component: PanelClinicaPage,
    providers: [provideDispatcher(), ClinicaStore],
    title: 'NutriRuta — Panel profesional',
  },
];
