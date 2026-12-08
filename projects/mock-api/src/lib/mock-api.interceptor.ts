import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import {
  EvolucionPacienteData,
  FichaPacienteDetalle,
  HoyPacienteResponse,
  NivelCumplimiento,
  RegistroComida,
  TipoComida,
  ValoracionClinica,
  calcularImc,
  calcularPorcentajeAdherencia,
  escuchar,
} from '@nutriruta/contracts';
import { delay, of, throwError } from 'rxjs';
import {
  BaseDatosMemoria,
  FECHA_HOY_SEMILLA,
  construirIndicadoresPaciente,
  crearBaseDatosSemilla,
  enriquecerPaciente,
} from './seed-data';

export interface MockApiConfig {
  latenciaMinMs: number;
  latenciaMaxMs: number;
  forzarError: boolean;
  enLinea: boolean;
}

interface MockApiGlobalState {
  db: BaseDatosMemoria;
  config: MockApiConfig;
  escuchandoConexion: boolean;
}

const GLOBAL_KEY = '__NUTRIRUTA_MOCK_API_STATE__';

function obtenerEstadoGlobal(): MockApiGlobalState {
  const g = globalThis as Record<string, unknown>;
  if (!g[GLOBAL_KEY]) {
    const state: MockApiGlobalState = {
      db: crearBaseDatosSemilla(),
      config: {
        latenciaMinMs: 300,
        latenciaMaxMs: 500,
        forzarError: false,
        enLinea: true,
      },
      escuchandoConexion: false,
    };
    g[GLOBAL_KEY] = state;
  }

  const state = g[GLOBAL_KEY] as MockApiGlobalState;
  if (!state.escuchandoConexion && typeof window !== 'undefined') {
    state.escuchandoConexion = true;
    escuchar('nr:conexion-cambiada', (ev) => {
      state.config.enLinea = ev.enLinea;
    });
  }
  return state;
}

export function configurarMockApi(parcial: Partial<MockApiConfig>): void {
  const estado = obtenerEstadoGlobal();
  estado.config = { ...estado.config, ...parcial };
}

export function obtenerConfigMockApi(): Readonly<MockApiConfig> {
  return { ...obtenerEstadoGlobal().config };
}

export function reiniciarMockApi(): void {
  const estado = obtenerEstadoGlobal();
  estado.db = crearBaseDatosSemilla();
  estado.config.forzarError = false;
  estado.config.enLinea = true;
}

function calcularLatenciaMs(config: MockApiConfig): number {
  const min = Math.max(0, config.latenciaMinMs);
  const max = Math.max(min, config.latenciaMaxMs);
  if (max === 0) return 0;
  return Math.floor(min + Math.random() * (max - min + 1));
}

function responder<T>(body: T, status = 200) {
  const { config } = obtenerEstadoGlobal();
  const ms = calcularLatenciaMs(config);
  const res$ = of(new HttpResponse<T>({ status, body }));
  return ms > 0 ? res$.pipe(delay(ms)) : res$;
}

function responderError(status: number, mensaje: string) {
  const { config } = obtenerEstadoGlobal();
  const ms = calcularLatenciaMs(config);
  const err$ = throwError(
    () =>
      new HttpErrorResponse({
        status,
        statusText: mensaje,
        error: { mensaje },
      })
  );
  return ms > 0 ? err$.pipe(delay(ms)) : err$;
}

/**
 * Interceptor HTTP temporal para la demo que reemplaza al backend real en memoria.
 * Se registra en el shell y en el modo aislado de cada remoto.
 */
export const mockApiInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/')) {
    return next(req);
  }

  const estado = obtenerEstadoGlobal();
  const { db, config } = estado;

  if (!config.enLinea) {
    return responderError(0, 'Sin conexión a internet (modo sin conexión simulado).');
  }

  if (config.forzarError) {
    return responderError(503, 'Error simulado del servidor de demostración.');
  }

  const [rutaSinQuery, queryStr] = req.url.split('?');
  const params = new URLSearchParams(queryStr ?? '');

  // GET /api/pacientes
  if (req.method === 'GET' && rutaSinQuery === '/api/pacientes') {
    const q = (params.get('q') ?? '').trim().toLowerCase();
    const lista = q
      ? db.pacientes.filter(
          (p) =>
            p.nombre.toLowerCase().includes(q) || p.diagnostico.toLowerCase().includes(q)
        )
      : db.pacientes;
    return responder(lista.map((p) => ({ ...p })));
  }

  // GET /api/plantillas-plan
  if (req.method === 'GET' && rutaSinQuery === '/api/plantillas-plan') {
    return responder(db.plantillas.map((pl) => ({ ...pl, comidas: [...pl.comidas] })));
  }

  // Rutas /api/pacientes/:id...
  const matchPaciente = /^\/api\/pacientes\/(\d+)(?:\/([a-z-]+))?$/.exec(rutaSinQuery);
  if (!matchPaciente) {
    return responderError(404, `Ruta mock no encontrada: ${req.method} ${req.url}`);
  }

  const pacienteId = Number(matchPaciente[1]);
  const subrecurso = matchPaciente[2] ?? '';
  const pacienteIdx = db.pacientes.findIndex((p) => p.id === pacienteId);

  if (pacienteIdx === -1) {
    return responderError(404, `Paciente ${pacienteId} no encontrado.`);
  }

  const paciente = db.pacientes[pacienteIdx];

  // GET /api/pacientes/:id
  if (req.method === 'GET' && subrecurso === '') {
    const planActivo =
      db.plantillas.find((pl) => pl.id === paciente.planAsignadoId) ?? db.plantillas[0];
    const detalle: FichaPacienteDetalle = {
      paciente: { ...paciente },
      planActivo: { ...planActivo, comidas: [...planActivo.comidas] },
      ultimaValoracion: db.valoraciones[pacienteId] ?? null,
    };
    return responder(detalle);
  }

  // GET /api/pacientes/:id/evolucion
  if (req.method === 'GET' && subrecurso === 'evolucion') {
    const mediciones = (db.evoluciones[pacienteId] ?? []).map((m) => ({ ...m }));
    const registrosSemana = (db.registros[pacienteId] ?? []).filter((r) => r.fecha >= '2026-11-15');
    const data: EvolucionPacienteData = {
      pacienteId,
      tallaCm: paciente.tallaCm,
      indicadores: construirIndicadoresPaciente(paciente, mediciones, registrosSemana),
      mediciones,
    };
    return responder(data);
  }

  // GET /api/pacientes/:id/registros
  if (req.method === 'GET' && subrecurso === 'registros') {
    const regs = (db.registros[pacienteId] ?? []).map((r) => ({ ...r }));
    return responder(regs);
  }

  // GET /api/pacientes/:id/hoy
  if (req.method === 'GET' && subrecurso === 'hoy') {
    const planActivo =
      db.plantillas.find((pl) => pl.id === paciente.planAsignadoId) ?? db.plantillas[0];
    const todos = db.registros[pacienteId] ?? [];
    const registrosHoy = todos.filter((r) => r.fecha === FECHA_HOY_SEMILLA);
    const registrosSemana = todos.filter((r) => r.fecha >= '2026-11-15');
    const body: HoyPacienteResponse = {
      fechaHoy: FECHA_HOY_SEMILLA,
      paciente: { ...paciente },
      planActivo: { ...planActivo, comidas: [...planActivo.comidas] },
      registrosHoy: registrosHoy.map((r) => ({ ...r })),
      registrosSemana: registrosSemana.map((r) => ({ ...r })),
    };
    return responder(body);
  }

  // POST /api/pacientes/:id/registros
  if (req.method === 'POST' && subrecurso === 'registros') {
    const payload = req.body as {
      id?: string;
      fecha?: string;
      tipoComida: TipoComida;
      nombreComida: string;
      cumplimiento: NivelCumplimiento;
      nota?: string;
    };
    const fecha = payload.fecha || FECHA_HOY_SEMILLA;
    const nuevo: RegistroComida = {
      id: payload.id || `reg-${pacienteId}-${Date.now()}`,
      pacienteId,
      fecha,
      tipoComida: payload.tipoComida,
      nombreComida: payload.nombreComida,
      cumplimiento: payload.cumplimiento,
      nota: payload.nota?.trim() || undefined,
      estadoSincronizacion: 'sincronizado',
      creadoEn: new Date().toISOString(),
    };

    const actuales = db.registros[pacienteId] ?? [];
    const sinDuplicado = actuales.filter(
      (r) => !(r.fecha === nuevo.fecha && r.tipoComida === nuevo.tipoComida)
    );
    db.registros[pacienteId] = [...sinDuplicado, nuevo];

    const semana = db.registros[pacienteId].filter((r) => r.fecha >= '2026-11-15');
    const nuevaAdherencia = calcularPorcentajeAdherencia(semana);
    db.pacientes[pacienteIdx] = enriquecerPaciente({
      ...paciente,
      adherenciaActual: nuevaAdherencia,
    });

    const evo = db.evoluciones[pacienteId];
    if (evo && evo.length > 0) {
      const ultima = evo[evo.length - 1];
      evo[evo.length - 1] = { ...ultima, adherenciaPorcentaje: nuevaAdherencia };
    }

    return responder(nuevo, 201);
  }

  // POST /api/pacientes/:id/valoraciones
  if (req.method === 'POST' && subrecurso === 'valoraciones') {
    const payload = req.body as Omit<ValoracionClinica, 'id' | 'pacienteId' | 'fecha'>;
    const valoracion: ValoracionClinica = {
      ...payload,
      id: `val-${pacienteId}-${Date.now()}`,
      pacienteId,
      fecha: FECHA_HOY_SEMILLA,
    };
    db.valoraciones[pacienteId] = valoracion;

    db.pacientes[pacienteIdx] = enriquecerPaciente({
      ...paciente,
      pesoActualKg: valoracion.antropometria.pesoKg,
      tallaCm: valoracion.antropometria.tallaCm,
      proximoControl: valoracion.objetivos.proximoControlFecha,
    });

    const evo = db.evoluciones[pacienteId] ?? [];
    if (evo.length > 0) {
      const ultima = evo[evo.length - 1];
      evo[evo.length - 1] = {
        ...ultima,
        pesoKg: valoracion.antropometria.pesoKg,
        imc: calcularImc(valoracion.antropometria.pesoKg, valoracion.antropometria.tallaCm) ?? ultima.imc,
      };
    }

    return responder(valoracion, 201);
  }

  // PUT /api/pacientes/:id/plan
  if (req.method === 'PUT' && subrecurso === 'plan') {
    const { planId } = req.body as { planId: string };
    const plantilla = db.plantillas.find((pl) => pl.id === planId);
    if (!plantilla) {
      return responderError(404, `Plantilla de plan ${planId} no encontrada.`);
    }
    db.pacientes[pacienteIdx] = {
      ...paciente,
      planAsignadoId: plantilla.id,
      planAsignadoNombre: plantilla.nombre,
    };
    const detalle: FichaPacienteDetalle = {
      paciente: { ...db.pacientes[pacienteIdx] },
      planActivo: { ...plantilla, comidas: [...plantilla.comidas] },
      ultimaValoracion: db.valoraciones[pacienteId] ?? null,
    };
    return responder(detalle);
  }

  return responderError(404, `Operación mock no soportada: ${req.method} ${req.url}`);
};
