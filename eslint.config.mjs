import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';

function reglaFronteraMfe(proyectoActual, proyectosProhibidos) {
  const patrones = proyectosProhibidos.flatMap((p) => [
    `**/${p}/**`,
    `../${p}/**`,
    `../../${p}/**`,
    `../../../${p}/**`,
    `projects/${p}/**`,
  ]);

  return {
    files: [`projects/${proyectoActual}/**/*.ts`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: patrones,
              message: `Regla de frontera MFE: "${proyectoActual}" no puede importar código de otro microfrontend (${proyectosProhibidos.join(', ')}). Usa @nutriruta/contracts, @nutriruta/ui o eventos de integración.`,
            },
          ],
        },
      ],
    },
  };
}

export default tseslint.config(
  {
    files: ['projects/**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  reglaFronteraMfe('shell', ['mfe-clinica', 'mfe-paciente', 'mfe-evolucion']),
  reglaFronteraMfe('mfe-clinica', ['shell', 'mfe-paciente', 'mfe-evolucion']),
  reglaFronteraMfe('mfe-paciente', ['shell', 'mfe-clinica', 'mfe-evolucion']),
  reglaFronteraMfe('mfe-evolucion', ['shell', 'mfe-clinica', 'mfe-paciente']),
  reglaFronteraMfe('contracts', ['shell', 'mfe-clinica', 'mfe-paciente', 'mfe-evolucion', 'ui', 'mock-api']),
  reglaFronteraMfe('ui', ['shell', 'mfe-clinica', 'mfe-paciente', 'mfe-evolucion', 'mock-api']),
  reglaFronteraMfe('mock-api', ['shell', 'mfe-clinica', 'mfe-paciente', 'mfe-evolucion', 'ui']),
  {
    files: ['docs/ejemplos/import-prohibido.ts'],
    extends: [eslint.configs.recommended, ...tseslint.configs.recommended],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/projects/mfe-*/**', '**/mfe-clinica/**', '**/mfe-paciente/**', '**/mfe-evolucion/**'],
              message:
                'Regla de frontera MFE: ningún microfrontend puede importar código interno de otro microfrontend. Usa @nutriruta/contracts, @nutriruta/ui o eventos de integración.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['projects/**/*.html'],
    extends: [...angular.configs.templateRecommended],
    rules: {},
  }
);
