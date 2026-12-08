import { RolUsuario } from './sesion.port';

export type NivelCumplimiento = 'completo' | 'parcial' | 'no-seguido';

export type EstadoSincronizacion = 'sincronizado' | 'pendiente' | 'guardando' | 'error';

export type TipoComida = 'desayuno' | 'media-manana' | 'almuerzo' | 'merienda' | 'cena';

export interface UsuarioDemo {
  readonly usuarioId: string;
  readonly nombre: string;
  readonly rol: RolUsuario;
  readonly pacienteId?: number;
  readonly especialidad?: string;
}

export interface ComidaPlan {
  readonly tipo: TipoComida;
  readonly nombre: string;
  readonly horarioSugerido: string;
  readonly descripcion: string;
  readonly porcionesIdeales: string;
}

export interface PlantillaPlan {
  readonly id: string;
  readonly nombre: string;
  readonly objetivoClinico: string;
  readonly kcalEstimadas: number;
  readonly comidas: readonly ComidaPlan[];
}

export interface RegistroComida {
  readonly id: string;
  readonly pacienteId: number;
  readonly fecha: string; // YYYY-MM-DD
  readonly tipoComida: TipoComida;
  readonly nombreComida: string;
  readonly cumplimiento: NivelCumplimiento;
  readonly nota?: string;
  readonly estadoSincronizacion: EstadoSincronizacion;
  readonly creadoEn: string;
}

export interface MedicionSemanal {
  readonly semana: number;
  readonly etiqueta: string; // 'Sem 1' .. 'Sem 8'
  readonly fecha: string;
  readonly pesoKg: number;
  readonly imc: number;
  readonly adherenciaPorcentaje: number;
}

export interface IndicadoresPaciente {
  readonly imcActual: number;
  readonly clasificacionImc: string;
  readonly pesoActualKg: number;
  readonly cambioPesoKg: number;
  readonly resumenPesoNutricionista: string;
  readonly resumenPesoPaciente: string;
  readonly adherenciaActual: number;
  readonly adherenciaSemanaAnterior: number;
  readonly requiereAtencion: boolean;
  readonly diasCumplidosSemana: number;
  readonly totalDiasSemana: number;
  readonly mensajeProgresoSemanal: string;
}

export interface ValoracionClinica {
  readonly id: string;
  readonly pacienteId: number;
  readonly fecha: string;
  readonly datosGenerales: {
    readonly motivoConsulta: string;
    readonly gestante: boolean;
    readonly semanasGestacion: number | null;
  };
  readonly antropometria: {
    readonly pesoKg: number;
    readonly tallaCm: number;
    readonly circunferenciaCinturaCm: number;
  };
  readonly laboratorios: {
    readonly glucosaAyunasMgDl: number;
    readonly hba1cPorcentaje: number;
    readonly trigliceridosMgDl: number;
  };
  readonly habitos: {
    readonly horasSueno: number;
    readonly actividadFisicaMinSem: number;
    readonly consumoAguaLitros: number;
  };
  readonly objetivos: {
    readonly metaPrincipal: string;
    readonly proximoControlFecha: string;
  };
}

export interface PacienteResumen {
  readonly id: number;
  readonly nombre: string;
  readonly edad: number;
  readonly diagnostico: string;
  readonly tallaCm: number;
  readonly pesoActualKg: number;
  readonly pesoInicialKg: number;
  readonly imcActual: number;
  readonly clasificacionImc: string;
  readonly cambioPesoKg: number;
  readonly adherenciaActual: number;
  readonly adherenciaSemanaAnterior: number;
  readonly requiereAtencion: boolean;
  readonly proximoControl: string;
  readonly planAsignadoId: string;
  readonly planAsignadoNombre: string;
}

export interface FichaPacienteDetalle {
  readonly paciente: PacienteResumen;
  readonly planActivo: PlantillaPlan;
  readonly ultimaValoracion: ValoracionClinica | null;
}

export interface EvolucionPacienteData {
  readonly pacienteId: number;
  readonly tallaCm: number;
  readonly indicadores: IndicadoresPaciente;
  readonly mediciones: readonly MedicionSemanal[];
}

export interface HoyPacienteResponse {
  readonly fechaHoy: string;
  readonly paciente: PacienteResumen;
  readonly planActivo: PlantillaPlan;
  readonly registrosHoy: readonly RegistroComida[];
  readonly registrosSemana: readonly RegistroComida[];
}

export type ManifiestoFederacion = Record<string, string>;
