/**
 * Archivo de ejemplo para demostrar la gobernanza de fronteras entre microfrontends.
 * Excluido del build de Angular y de `npm run lint`.
 * Al ejecutar `npm run lint:fronteras-demo`, ESLint debe fallar por `no-restricted-imports`.
 */
import { VERSION_MFE_PACIENTE } from '../../projects/mfe-paciente/src/app/version';

export const ejemploAcoplamientoProhibido = VERSION_MFE_PACIENTE;
