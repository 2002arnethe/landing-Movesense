import uuid
from datetime import datetime

from sqlalchemy import BigInteger, Boolean, DateTime, Enum, ForeignKey, Integer, Numeric, SmallInteger, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class SesionEjercicio(Base):
    __tablename__ = "sesiones_ejercicio"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    paciente_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("usuarios.id"), nullable=False, index=True)
    rutina_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("rutinas.id"))
    ejercicio_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("ejercicios.id"))
<<<<<<< HEAD
    nombre_ejercicio: Mapped[str | None] = mapped_column(String(200))
=======
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad
    cita_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("citas.id"))
    inicio_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    fin_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    duracion_real_seg: Mapped[int | None] = mapped_column(Integer)
    completado: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    porcentaje_completado: Mapped[float] = mapped_column(Numeric(5, 2), default=0)
    nivel_dolor_post: Mapped[int | None] = mapped_column(SmallInteger)
    notas_paciente: Mapped[str | None] = mapped_column(Text)

    paciente: Mapped["Usuario"] = relationship(back_populates="sesiones", foreign_keys=[paciente_id])
    metricas: Mapped[list["MetricaVision"]] = relationship(back_populates="sesion", cascade="all, delete-orphan")
    resumen: Mapped["ResumenSesion | None"] = relationship(back_populates="sesion", uselist=False)


class MetricaVision(Base):
    """Datos brutos de MediaPipe Pose por frame. Ingesta de alta frecuencia."""
    __tablename__ = "metricas_vision"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    sesion_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("sesiones_ejercicio.id", ondelete="CASCADE"), nullable=False, index=True)
    timestamp_ms: Mapped[int] = mapped_column(BigInteger, nullable=False)
    frame_numero: Mapped[int | None] = mapped_column(Integer)

    # Ángulos articulares
    angulo_codo_der: Mapped[float | None] = mapped_column(Numeric(6, 2))
    angulo_codo_izq: Mapped[float | None] = mapped_column(Numeric(6, 2))
    angulo_hombro_der: Mapped[float | None] = mapped_column(Numeric(6, 2))
    angulo_hombro_izq: Mapped[float | None] = mapped_column(Numeric(6, 2))
    angulo_rodilla_der: Mapped[float | None] = mapped_column(Numeric(6, 2))
    angulo_rodilla_izq: Mapped[float | None] = mapped_column(Numeric(6, 2))
    angulo_cadera_der: Mapped[float | None] = mapped_column(Numeric(6, 2))
    angulo_cadera_izq: Mapped[float | None] = mapped_column(Numeric(6, 2))
    angulo_tobillo_der: Mapped[float | None] = mapped_column(Numeric(6, 2))
    angulo_tobillo_izq: Mapped[float | None] = mapped_column(Numeric(6, 2))
    angulo_columna: Mapped[float | None] = mapped_column(Numeric(6, 2))
    angulo_cuello: Mapped[float | None] = mapped_column(Numeric(6, 2))

    # Métricas de postura
    calidad_postura: Mapped[str | None] = mapped_column(Enum("excelente", "buena", "regular", "deficiente", name="posture_quality"))
    score_postura: Mapped[float | None] = mapped_column(Numeric(5, 2))
    simetria_corporal: Mapped[float | None] = mapped_column(Numeric(5, 2))
    estabilidad_core: Mapped[float | None] = mapped_column(Numeric(5, 2))

    keypoints_json: Mapped[dict | None] = mapped_column(JSONB)
    movimiento_correcto: Mapped[bool | None] = mapped_column(Boolean)
    confianza_deteccion: Mapped[float | None] = mapped_column(Numeric(4, 3))
    retroalimentacion: Mapped[str | None] = mapped_column(Text)

    sesion: Mapped["SesionEjercicio"] = relationship(back_populates="metricas")


class ResumenSesion(Base):
    """Agregados calculados al finalizar una sesión."""
    __tablename__ = "resumen_sesion"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    sesion_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("sesiones_ejercicio.id", ondelete="CASCADE"), unique=True, nullable=False)

    rom_maximo_json: Mapped[dict | None] = mapped_column(JSONB)
    rom_promedio_json: Mapped[dict | None] = mapped_column(JSONB)
    rom_minimo_json: Mapped[dict | None] = mapped_column(JSONB)

    score_postura_promedio: Mapped[float | None] = mapped_column(Numeric(5, 2))
    score_postura_max: Mapped[float | None] = mapped_column(Numeric(5, 2))
    total_repeticiones: Mapped[int | None] = mapped_column(SmallInteger)
    repeticiones_correctas: Mapped[int | None] = mapped_column(SmallInteger)
    efectividad_pct: Mapped[float | None] = mapped_column(Numeric(5, 2))
    tiempo_postura_correcta: Mapped[int | None] = mapped_column(Integer)
    alertas_generadas: Mapped[int] = mapped_column(SmallInteger, default=0)
    video_resumen_url: Mapped[str | None] = mapped_column(Text)
    calculado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    sesion: Mapped["SesionEjercicio"] = relationship(back_populates="resumen")
