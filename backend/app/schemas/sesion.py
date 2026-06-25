from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class IniciarSesionRequest(BaseModel):
    rutina_id: UUID | None = None
    ejercicio_id: UUID | None = None
<<<<<<< HEAD
    nombre_ejercicio: str | None = None
=======
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad
    cita_id: UUID | None = None


class FrameMetricaDTO(BaseModel):
<<<<<<< HEAD
    timestamp_ms: int | None = None
=======
    timestamp_ms: int
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad
    frame_numero: int | None = None
    angulo_codo_der: float | None = None
    angulo_codo_izq: float | None = None
    angulo_hombro_der: float | None = None
    angulo_hombro_izq: float | None = None
    angulo_rodilla_der: float | None = None
    angulo_rodilla_izq: float | None = None
    angulo_cadera_der: float | None = None
    angulo_cadera_izq: float | None = None
    angulo_tobillo_der: float | None = None
    angulo_tobillo_izq: float | None = None
    angulo_columna: float | None = None
    angulo_cuello: float | None = None
    calidad_postura: str | None = None
    score_postura: float | None = None
    simetria_corporal: float | None = None
    estabilidad_core: float | None = None
    keypoints_json: dict | None = None
    movimiento_correcto: bool | None = None
    confianza_deteccion: float | None = None
    retroalimentacion: str | None = None


class MetricaBatchRequest(BaseModel):
    frames: list[FrameMetricaDTO] = Field(max_length=50)


class FinalizarSesionRequest(BaseModel):
    porcentaje_completado: float = Field(ge=0, le=100)
    nivel_dolor_post: int | None = Field(default=None, ge=0, le=10)
    notas_paciente: str | None = None


class SesionResponse(BaseModel):
    model_config = {"from_attributes": True}

    id: UUID
    paciente_id: UUID
    rutina_id: UUID | None
    ejercicio_id: UUID | None
    inicio_en: datetime
    completado: bool


class ResumenSesionResponse(BaseModel):
    model_config = {"from_attributes": True}

    sesion_id: UUID
    mensaje: str | None = None
    rom_maximo_json: dict | None = None
    rom_promedio_json: dict | None = None
    score_postura_promedio: float | None = None
    score_postura_max: float | None = None
    total_repeticiones: int | None = None
    repeticiones_correctas: int | None = None
    efectividad_pct: float | None = None
    tiempo_postura_correcta: int | None = None
    alertas_generadas: int | None = None
    calculado_en: datetime | None = None
