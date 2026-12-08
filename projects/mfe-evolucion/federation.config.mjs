import {
  withNativeFederation,
  fromPackageJson,
  mappingsFromWorkspace,
} from '@angular-architects/native-federation/config';

export default withNativeFederation({
  name: 'mfe-evolucion',

  exposes: {
    './ResumenIndicadores': './projects/mfe-evolucion/src/app/resumen-indicadores.component.ts',
    './GraficaEvolucion': './projects/mfe-evolucion/src/app/grafica-evolucion.component.ts',
  },

  shared: fromPackageJson({
    singleton: true,
    strictVersion: true,
    requiredVersion: 'auto',
  })
    .patch(['@angular/*'], { includeSecondaries: { keepAll: true } })
    .patch(['@ngrx/signals'], { includeSecondaries: { keepAll: true } }),

  sharedMappings: mappingsFromWorkspace({
    singleton: true,
    strictVersion: true,
  })
    .only(['@nutriruta/contracts', '@nutriruta/ui'])
    .get(),

  skip: [
    'rxjs/ajax',
    'rxjs/fetch',
    'rxjs/testing',
    'rxjs/webSocket',
    '@angular/service-worker',
    '@nutriruta/mock-api',
  ],

  features: {
    denseChunking: true,
    denseExternals: true,
    strictImports: false,
  },
});
