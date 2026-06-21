import uuid
from datetime import datetime

from sqlalchemy import Boolean, Date, DateTime, Enum, ForeignKey, Integer, SmallInteger, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Ejercicio(Base):
    __tablename__ = "ejercicios"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    descripcion: Mapped[str | None] = mapped_column(Text)
    categoria: Mapped[str] = mapped_column(
        Enum("miembro_superior", "miembro_inferior", "columna", "equilibrio", "respiratorio", name="exercise_category"),
        nullable=False,
    )
    grupo_muscular: Mapped[str | None] = mapped_column(String(100))
    duracion_segundos: Mapped[int] = mapped_column(Integer, default=30)
    repeticiones: Mapped[int | None] = mapped_column(SmallInteger)
    series: Mapped[int | None] = mapped_column(SmallInteger, default=3)
    nivel_dificultad: Mapped[int | None] = mapped_column(SmallInteger)
    video_url: Mapped[str | None] = mapped_column(Text)
    imagen_url: Mapped[str | None] = mapped_column(Text)
    puntos_clave_json: Mapped[dict | None] = mapped_column(JSONB)
    angulos_objetivo: Mapped[dict | None] = mapped_column(JSONB)
    instrucciones_ia: Mapped[dict | None] = mapped_column(JSONB)
    creado_por: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("usuarios.id"))
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Rutina(Base):
    __tablename__ = "rutinas"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    nombre: Mapped[str] = mapped_column(String(200), nullable=False)
    descripcion: Mapped[str | None] = mapped_column(Text)
    es_publica: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    terapeuta_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("usuarios.id"))
    paciente_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("usuarios.id"), index=True)
    duracion_total: Mapped[int | None] = mapped_column(Integer)
    frecuencia_semana: Mapped[int | None] = mapped_column(SmallInteger, default=3)
    fecha_inicio: Mapped[datetime | None] = mapped_column(Date)
    fecha_fin: Mapped[datetime | None] = mapped_column(Date)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    actualizado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    ejercicios: Mapped[list["RutinaEjercicio"]] = relationship(back_populates="rutina", order_by="RutinaEjercicio.orden")


class RutinaEjercicio(Base):
    __tablename__ = "rutina_ejercicios"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rutina_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("rutinas.id", ondelete="CASCADE"), nullable=False)
    ejercicio_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("ejercicios.id", ondelete="CASCADE"), nullable=False)
    orden: Mapped[int] = mapped_column(SmallInteger, default=1, nullable=False)
    repeticiones: Mapped[int | None] = mapped_column(SmallInteger)
    series: Mapped[int | None] = mapped_column(SmallInteger)
    descanso_seg: Mapped[int | None] = mapped_column(Integer, default=30)
    notas_terapeuta: Mapped[str | None] = mapped_column(Text)

    rutina: Mapped["Rutina"] = relationship(back_populates="ejercicios")
    ejercicio: Mapped["Ejercicio"] = relationship()
