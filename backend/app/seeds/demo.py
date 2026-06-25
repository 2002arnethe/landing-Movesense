"""
Script de seed: crea cuentas de demo para fisioterapeuta y paciente.

Ejecutar dentro del contenedor:
  docker compose exec backend python -m app.seeds.demo

Credenciales:
  Fisioterapeuta: fisio@movesense.demo / Demo1234!
  Paciente:       paciente@movesense.demo / Demo1234!
"""
import asyncio
import uuid

from sqlalchemy import select, text

from app.core.database import AsyncSessionLocal, engine
from app.core.security import hash_password
from app.models.mensaje import Mensaje
from app.models.relacion import RelacionTerapeutaPaciente
from app.models.sesion import ResumenSesion, SesionEjercicio
from app.models.usuario import PerfilPaciente, PerfilTerapeuta, Usuario


async def aplicar_migraciones():
    """Aplica columnas faltantes que se añadieron después de la creación inicial del schema."""
    async with engine.begin() as conn:
        migraciones = [
            "ALTER TABLE perfiles_terapeuta ADD COLUMN IF NOT EXISTS codigo_vinculacion VARCHAR(8) UNIQUE",
            "ALTER TABLE sesiones_ejercicio ADD COLUMN IF NOT EXISTS nombre_ejercicio VARCHAR(200)",
            "CREATE TABLE IF NOT EXISTS mensajes (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), remitente_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, destinatario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, contenido TEXT NOT NULL, leido BOOLEAN NOT NULL DEFAULT FALSE, creado_en TIMESTAMPTZ DEFAULT now())",
            "CREATE INDEX IF NOT EXISTS ix_mensajes_remitente ON mensajes(remitente_id)",
            "CREATE INDEX IF NOT EXISTS ix_mensajes_destinatario ON mensajes(destinatario_id)",
        ]
        for sql in migraciones:
            try:
                await conn.execute(text(sql))
                print(f"  ✓ migración: {sql[:60]}...")
            except Exception as e:
                print(f"  ⚠ {e}")
    print("✓ Migraciones aplicadas\n")


async def main():
    await aplicar_migraciones()
    async with AsyncSessionLocal() as db:
        # ── Fisioterapeuta ─────────────────────────────────────────
        fisio = await db.scalar(select(Usuario).where(Usuario.email == "fisio@movesense.demo"))
        if not fisio:
            fisio = Usuario(
                email="fisio@movesense.demo",
                password_hash=hash_password("Demo1234!"),
                rol="fisioterapeuta",
                nombre="Dr. Carlos",
                apellido="Ramírez",
            )
            db.add(fisio)
            await db.flush()
            db.add(PerfilTerapeuta(
                usuario_id=fisio.id,
                numero_colegiatura="CFP-00123",
                especialidad="Rehabilitación Neurológica",
                anos_experiencia=8,
                institucion="Clínica San Felipe",
                codigo_vinculacion="DEMO01",
            ))
            print(f"✓ Fisioterapeuta creado: {fisio.email}")
        else:
            perfil = await db.scalar(select(PerfilTerapeuta).where(PerfilTerapeuta.usuario_id == fisio.id))
            if perfil and not perfil.codigo_vinculacion:
                perfil.codigo_vinculacion = "DEMO01"
            print(f"⚠ Fisioterapeuta ya existe: {fisio.email}")

        # ── Paciente ──────────────────────────────────────────────
        paciente = await db.scalar(select(Usuario).where(Usuario.email == "paciente@movesense.demo"))
        if not paciente:
            paciente = Usuario(
                email="paciente@movesense.demo",
                password_hash=hash_password("Demo1234!"),
                rol="paciente",
                nombre="Ana",
                apellido="García",
            )
            db.add(paciente)
            await db.flush()
            db.add(PerfilPaciente(usuario_id=paciente.id))
            print(f"✓ Paciente creado: {paciente.email}")
        else:
            print(f"⚠ Paciente ya existe: {paciente.email}")

        # ── Relación ──────────────────────────────────────────────
        rel = await db.scalar(
            select(RelacionTerapeutaPaciente).where(
                RelacionTerapeutaPaciente.terapeuta_id == fisio.id,
                RelacionTerapeutaPaciente.paciente_id == paciente.id,
            )
        )
        if not rel:
            db.add(RelacionTerapeutaPaciente(
                terapeuta_id=fisio.id,
                paciente_id=paciente.id,
            ))
            print("✓ Relación terapeuta-paciente creada")

        # ── Mensaje de bienvenida ──────────────────────────────────
        existe_msg = await db.scalar(select(Mensaje).where(Mensaje.remitente_id == fisio.id))
        if not existe_msg:
            db.add(Mensaje(
                remitente_id=fisio.id,
                destinatario_id=paciente.id,
                contenido="Hola Ana, soy el Dr. Carlos Ramírez. Estoy aquí para guiar tu rehabilitación. ¿Cómo te has sentido esta semana?",
            ))
            db.add(Mensaje(
                remitente_id=paciente.id,
                destinatario_id=fisio.id,
                contenido="¡Hola doctor! Bien gracias. Ya completé los ejercicios de flexión de codo del lunes. ¿Los pudo ver en el sistema?",
            ))
            db.add(Mensaje(
                remitente_id=fisio.id,
                destinatario_id=paciente.id,
                contenido="Sí, excelente. Vi que llegaste a 85° de flexión. Para esta semana intenta llegar a 90°. ¡Muy buen progreso!",
            ))
            print("✓ Mensajes de demo creados")

        await db.commit()
        print("\n✅ Seed completado.")
        print("   Fisioterapeuta: fisio@movesense.demo / Demo1234!  (código: DEMO01)")
        print("   Paciente:       paciente@movesense.demo / Demo1234!")


if __name__ == "__main__":
    asyncio.run(main())
