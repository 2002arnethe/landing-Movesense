import uuid
from datetime import datetime

from sqlalchemy import Boolean, Date, ForeignKey, Text, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class RelacionTerapeutaPaciente(Base):
    __tablename__ = "relacion_terapeuta_paciente"
    __table_args__ = (UniqueConstraint("terapeuta_id", "paciente_id"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    terapeuta_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False, index=True)
    paciente_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False)
    activo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    fecha_inicio: Mapped[datetime] = mapped_column(Date, server_default=func.current_date())
    fecha_fin: Mapped[datetime | None] = mapped_column(Date)
    notas: Mapped[str | None] = mapped_column(Text)
