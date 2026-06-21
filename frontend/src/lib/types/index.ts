export type UserRole = "paciente" | "fisioterapeuta" | "admin";

export interface AuthUser {
  id: string;
  nombre: string;
  rol: UserRole;
  email: string;
}

export interface TokenPayload {
  access_token: string;
  refresh_token: string;
  token_type: string;
  rol: UserRole;
  nombre: string;
}

// ── Sesiones y Métricas ──────────────────────────────────────

export interface FrameMetrica {
  timestamp_ms: number;
  frame_numero?: number;
  angulo_codo_der?: number;
  angulo_codo_izq?: number;
  angulo_hombro_der?: number;
  angulo_hombro_izq?: number;
  angulo_rodilla_der?: number;
  angulo_rodilla_izq?: number;
  angulo_cadera_der?: number;
  angulo_cadera_izq?: number;
  angulo_columna?: number;
  calidad_postura?: "excelente" | "buena" | "regular" | "deficiente";
  score_postura?: number;
  movimiento_correcto?: boolean;
  confianza_deteccion?: number;
  retroalimentacion?: string;
}

export interface ResumenSesion {
  sesion_id: string;
  rom_maximo_json: Record<string, number> | null;
  rom_promedio_json: Record<string, number> | null;
  score_postura_promedio: number | null;
  efectividad_pct: number | null;
  total_repeticiones: number | null;
  repeticiones_correctas: number | null;
  alertas_generadas: number;
  calculado_en: string;
}

export interface EvolucionSesion {
  sesion_id: string;
  fecha: string;
  duracion_seg: number | null;
  efectividad_pct: number | null;
  score_postura_promedio: number | null;
  rom_maximo: Record<string, number> | null;
  alertas: number;
}

// ── Rutinas ──────────────────────────────────────────────────

export interface Ejercicio {
  id: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  duracion_segundos: number;
  repeticiones: number;
  series: number;
  nivel_dificultad: number;
  video_url?: string;
  imagen_url?: string;
}

export interface Rutina {
  id: string;
  nombre: string;
  descripcion: string;
  frecuencia_semana: number;
  fecha_inicio?: string;
  fecha_fin?: string;
  ejercicios: Ejercicio[];
}

// ── Dashboard Terapeuta ──────────────────────────────────────

export interface DashboardTerapeuta {
  pacientes_activos: number;
  alertas_inactividad: number;
  tasa_cumplimiento_semanal_pct: number;
  pacientes_inactivos_ids: string[];
}
