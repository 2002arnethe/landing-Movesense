"""
Endpoints de vinculación terapeuta-paciente y perfil del paciente.
Flujo:
  1. Fisioterapeuta genera código único de 6 chars → GET /vinculacion/mi-codigo
  2. Paciente ingresa el código → POST /vinculacion/conectar
  3. Se crea la relación en la DB
  4. Paciente ve su terapeuta → GET /paciente/mi-terapeuta
  5. Paciente ve sus últimas sesiones → GET /paciente/mis-sesiones
"""
import random
import string
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.middleware.auth_middleware import TokenPayload, require_paciente, require_terapeuta, get_current_user
from app.models.relacion import RelacionTerapeutaPaciente
from app.models.sesion import ResumenSesion, SesionEjercicio
from app.models.usuario import PerfilTerapeuta, Usuario

router = APIRouter(tags=["Vinculación"])


# ── Directorio público de fisioterapeutas ─────────────────────

@router.get("/terapeutas/directorio")
async def directorio_terapeutas(
    db: AsyncSession = Depends(get_db),
):
    """Lista pública de fisioterapeutas disponibles en la plataforma."""
    rows = await db.execute(
        select(Usuario, PerfilTerapeuta)
        .join(PerfilTerapeuta, PerfilTerapeuta.usuario_id == Usuario.id)
        .where(Usuario.activo == True, Usuario.rol == "fisioterapeuta")
        .order_by(Usuario.nombre)
    )
    terapeutas = []
    for usuario, perfil in rows.all():
        terapeutas.append({
            "id": str(usuario.id),
            "nombre": usuario.nombre_completo,
            "especialidad": perfil.especialidad,
            "colegiatura": perfil.numero_colegiatura,
            "anos_experiencia": perfil.anos_experiencia,
            "institucion": perfil.institucion,
            "codigo_vinculacion": perfil.codigo_vinculacion,
        })
    return {"terapeutas": terapeutas}


# ── Fisioterapeuta ────────────────────────────────────────────

@router.get("/vinculacion/mi-codigo")
async def obtener_codigo_vinculacion(
    current_user: TokenPayload = Depends(require_terapeuta),
    db: AsyncSession = Depends(get_db),
):
    """Devuelve (o genera) el código de 6 chars para que los pacientes se vinculen."""
    perfil = await db.scalar(select(PerfilTerapeuta).where(PerfilTerapeuta.usuario_id == current_user.user_id))
    if not perfil:
        raise HTTPException(status_code=404, detail="Perfil de terapeuta no encontrado.")

    if not perfil.codigo_vinculacion:
        while True:
            codigo = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
            existe = await db.scalar(select(PerfilTerapeuta).where(PerfilTerapeuta.codigo_vinculacion == codigo))
            if not existe:
                break
        perfil.codigo_vinculacion = codigo

    terapeuta = await db.get(Usuario, current_user.user_id)
    return {
        "codigo": perfil.codigo_vinculacion,
        "nombre": terapeuta.nombre_completo,
        "instruccion": f"Comparte el código '{perfil.codigo_vinculacion}' con tus pacientes para que puedan vincularse.",
    }


# ── Paciente ──────────────────────────────────────────────────

@router.post("/vinculacion/conectar")
async def conectar_con_terapeuta(
    body: dict,
    current_user: TokenPayload = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """El paciente ingresa el código de 6 chars para vincularse a su terapeuta."""
    if current_user.rol != "paciente":
        raise HTTPException(status_code=400, detail="Solo los pacientes pueden conectarse con un fisioterapeuta. Inicia sesión como paciente.")
    codigo = str(body.get("codigo", "")).strip().upper()
    if not codigo:
        raise HTTPException(status_code=400, detail="Código requerido.")

    perfil = await db.scalar(select(PerfilTerapeuta).where(PerfilTerapeuta.codigo_vinculacion == codigo))
    if not perfil:
        raise HTTPException(status_code=404, detail="Código inválido. Verifica con tu fisioterapeuta.")

    # Verifica si ya existe la relación
    existente = await db.scalar(
        select(RelacionTerapeutaPaciente).where(
            RelacionTerapeutaPaciente.terapeuta_id == perfil.usuario_id,
            RelacionTerapeutaPaciente.paciente_id == current_user.user_id,
        )
    )
    if existente:
        if existente.activo:
            raise HTTPException(status_code=400, detail="Ya estás vinculado con este fisioterapeuta.")
        existente.activo = True
    else:
        db.add(RelacionTerapeutaPaciente(
            terapeuta_id=perfil.usuario_id,
            paciente_id=current_user.user_id,
        ))

    terapeuta = await db.get(Usuario, perfil.usuario_id)
    return {
        "mensaje": f"¡Vinculado correctamente con {terapeuta.nombre_completo}!",
        "terapeuta_nombre": terapeuta.nombre_completo,
        "terapeuta_id": str(perfil.usuario_id),
    }


@router.get("/paciente/mi-terapeuta")
async def mi_terapeuta(
    current_user: TokenPayload = Depends(require_paciente),
    db: AsyncSession = Depends(get_db),
):
    """Devuelve el terapeuta asignado al paciente (o null si no tiene)."""
    relacion = await db.scalar(
        select(RelacionTerapeutaPaciente).where(
            RelacionTerapeutaPaciente.paciente_id == current_user.user_id,
            RelacionTerapeutaPaciente.activo == True,
        )
    )
    if not relacion:
        return {"terapeuta": None}

    terapeuta = await db.get(Usuario, relacion.terapeuta_id)
    perfil = await db.scalar(select(PerfilTerapeuta).where(PerfilTerapeuta.usuario_id == relacion.terapeuta_id))
    return {
        "terapeuta": {
            "id": str(terapeuta.id),
            "nombre": terapeuta.nombre_completo,
            "especialidad": perfil.especialidad if perfil else None,
            "colegiatura": perfil.numero_colegiatura if perfil else None,
            "email": terapeuta.email,
            "vinculado_desde": relacion.fecha_inicio.isoformat() if relacion.fecha_inicio else None,
        }
    }


@router.get("/paciente/mis-sesiones")
async def mis_sesiones(
    current_user: TokenPayload = Depends(require_paciente),
    db: AsyncSession = Depends(get_db),
):
    """Historial de sesiones del paciente con sus resúmenes."""
    rows = await db.execute(
        select(SesionEjercicio, ResumenSesion)
        .join(ResumenSesion, ResumenSesion.sesion_id == SesionEjercicio.id, isouter=True)
        .where(SesionEjercicio.paciente_id == current_user.user_id)
        .order_by(SesionEjercicio.inicio_en.desc())
        .limit(20)
    )

    sesiones = []
    for sesion, resumen in rows.all():
        sesiones.append({
            "sesion_id": str(sesion.id),
            "ejercicio": sesion.nombre_ejercicio or "Ejercicio libre",
            "fecha": sesion.inicio_en.isoformat(),
            "duracion_seg": sesion.duracion_real_seg,
            "completado": sesion.completado,
            "porcentaje_completado": float(sesion.porcentaje_completado) if sesion.porcentaje_completado else 0,
            "repeticiones_correctas": resumen.repeticiones_correctas if resumen else None,
            "score_postura_promedio": float(resumen.score_postura_promedio) if resumen and resumen.score_postura_promedio else None,
            "rom_maximo": resumen.rom_maximo_json if resumen else None,
        })

    return {"sesiones": sesiones}


@router.get("/paciente/stats-semana")
async def stats_semana(
    current_user: TokenPayload = Depends(require_paciente),
    db: AsyncSession = Depends(get_db),
):
    """KPIs de la semana actual para el dashboard del paciente."""
    from datetime import datetime, timedelta, timezone
    from sqlalchemy import func as sqlfunc

    inicio_semana = datetime.now(timezone.utc) - timedelta(days=7)

    rows = await db.execute(
        select(SesionEjercicio, ResumenSesion)
        .join(ResumenSesion, ResumenSesion.sesion_id == SesionEjercicio.id, isouter=True)
        .where(
            SesionEjercicio.paciente_id == current_user.user_id,
            SesionEjercicio.inicio_en >= inicio_semana,
            SesionEjercicio.completado == True,
        )
    )
    sesiones_semana = rows.all()
    scores = [float(r.score_postura_promedio) for _, r in sesiones_semana if r and r.score_postura_promedio]

    return {
        "sesiones_semana": len(sesiones_semana),
        "efectividad_promedio": round(sum(scores) / len(scores), 1) if scores else None,
    }
