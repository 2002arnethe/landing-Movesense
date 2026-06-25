import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    rol: Mapped[str] = mapped_column(Enum("paciente", "fisioterapeuta", "admin", name="user_role"), nullable=False)
    nombre: Mapped[str] = mapped_column(String(100), nullable=False)
    apellido: Mapped[str] = mapped_column(String(100), nullable=False)
    telefono: Mapped[str | None] = mapped_column(String(20))
    foto_url: Mapped[str | None] = mapped_column(Text)
    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    actualizado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    perfil_paciente: Mapped["PerfilPaciente | None"] = relationship(back_populates="usuario", uselist=False)
    perfil_terapeuta: Mapped["PerfilTerapeuta | None"] = relationship(back_populates="usuario", uselist=False)
    sesiones: Mapped[list["SesionEjercicio"]] = relationship(back_populates="paciente", foreign_keys="SesionEjercicio.paciente_id")
    refresh_tokens: Mapped[list["RefreshToken"]] = relationship(back_populates="usuario", cascade="all, delete-orphan")

    @property
    def nombre_completo(self) -> str:
        return f"{self.nombre} {self.apellido}"


class PerfilPaciente(Base):
    __tablename__ = "perfiles_paciente"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    usuario_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), unique=True)
    fecha_nacimiento: Mapped[datetime | None] = mapped_column(DateTime)
    diagnostico: Mapped[str | None] = mapped_column(Text)
    condicion_medica: Mapped[str | None] = mapped_column(Text)
    objetivo_terapia: Mapped[str | None] = mapped_column(Text)
    nivel_dolor: Mapped[int | None] = mapped_column()
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    usuario: Mapped["Usuario"] = relationship(back_populates="perfil_paciente")


class PerfilTerapeuta(Base):
    __tablename__ = "perfiles_terapeuta"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    usuario_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), unique=True)
    numero_colegiatura: Mapped[str | None] = mapped_column(String(50), unique=True)
    especialidad: Mapped[str | None] = mapped_column(String(150))
    anos_experiencia: Mapped[int | None] = mapped_column()
    institucion: Mapped[str | None] = mapped_column(String(200))
<<<<<<< HEAD
    codigo_vinculacion: Mapped[str | None] = mapped_column(String(8), unique=True, index=True)
=======
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    usuario: Mapped["Usuario"] = relationship(back_populates="perfil_terapeuta")


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    usuario_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"))
    token_hash: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    expira_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revocado: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    usuario: Mapped["Usuario"] = relationship(back_populates="refresh_tokens")
