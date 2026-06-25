"""
Endpoints de sesiones de ejercicio e ingesta de métricas de visión artificial.
El flujo es:
  1. POST /sesiones/iniciar  — paciente abre la cámara, se crea la sesión
  2. POST /sesiones/{id}/metricas/batch — el motor IA envía lotes de frames procesados
  3. POST /sesiones/{id}/finalizar — cierra la sesión y dispara el cálculo de resumen
  4. GET  /sesiones/{id}/resumen — terapeuta o paciente consultan el resultado
"""

from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.middleware.auth_middleware import TokenPayload, require_paciente, require_any_auth
from app.models.sesion import MetricaVision, ResumenSesion, SesionEjercicio
from app.schemas.sesion import (
    FinalizarSesionRequest,
    IniciarSesionRequest,
    MetricaBatchRequest,
    ResumenSesionResponse,
    SesionResponse,
)
from app.services.analytics import calcular_resumen_sesion

router = APIRouter(prefix="/sesiones", tags=["Sesiones de Ejercicio"])


@router.post("/iniciar", response_model=SesionResponse, status_code=status.HTTP_201_CREATED)
async def iniciar_sesion(
    body: IniciarSesionRequest,
    current_user: TokenPayload = Depends(require_paciente),
    db: AsyncSession = Depends(get_db),
):
    sesion = SesionEjercicio(
        paciente_id=current_user.user_id,
        rutina_id=body.rutina_id,
        ejercicio_id=body.ejercicio_id,
<<<<<<< HEAD
        nombre_ejercicio=body.nombre_ejercicio,
=======
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad
        cita_id=body.cita_id,
    )
    db.add(sesion)
    await db.flush()
    return SesionResponse.model_validate(sesion)


@router.post("/{sesion_id}/metricas/batch", status_code=status.HTTP_202_ACCEPTED)
async def ingestar_metricas(
    sesion_id: UUID,
    body: MetricaBatchRequest,
    current_user: TokenPayload = Depends(require_paciente),
    db: AsyncSession = Depends(get_db),
):
    """
    Recibe un lote de hasta 50 frames procesados por el motor de visión.
    El cliente del AI Engine llama este endpoint cada ~3 segundos.
    """
    sesion = await _get_sesion_owned(sesion_id, current_user.user_id, db)

<<<<<<< HEAD
    import time
    now_ms = int(time.time() * 1000)
    metricas = [
        MetricaVision(
            sesion_id=sesion.id,
            **{k: v for k, v in frame.model_dump().items() if k != 'timestamp_ms'},
            timestamp_ms=frame.timestamp_ms if frame.timestamp_ms is not None else now_ms + i,
        )
        for i, frame in enumerate(body.frames)
=======
    metricas = [
        MetricaVision(sesion_id=sesion.id, **frame.model_dump())
        for frame in body.frames
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad
    ]
    db.add_all(metricas)
    return {"aceptados": len(metricas)}


@router.post("/{sesion_id}/finalizar", response_model=ResumenSesionResponse)
async def finalizar_sesion(
    sesion_id: UUID,
    body: FinalizarSesionRequest,
    background_tasks: BackgroundTasks,
    current_user: TokenPayload = Depends(require_paciente),
    db: AsyncSession = Depends(get_db),
):
    sesion = await _get_sesion_owned(sesion_id, current_user.user_id, db)
    if sesion.completado:
        raise HTTPException(status_code=400, detail="La sesión ya fue finalizada.")

    from datetime import datetime, timezone
    sesion.fin_en = datetime.now(timezone.utc)
    sesion.completado = True
    sesion.porcentaje_completado = body.porcentaje_completado
    sesion.nivel_dolor_post = body.nivel_dolor_post
    sesion.notas_paciente = body.notas_paciente

    if sesion.inicio_en and sesion.fin_en:
        sesion.duracion_real_seg = int((sesion.fin_en - sesion.inicio_en).total_seconds())

    await db.flush()
    background_tasks.add_task(calcular_resumen_sesion, sesion_id, db)

    return ResumenSesionResponse(sesion_id=sesion_id, mensaje="Sesión finalizada. El resumen estará disponible en breve.")


@router.get("/{sesion_id}/resumen", response_model=ResumenSesionResponse)
async def obtener_resumen(
    sesion_id: UUID,
    current_user: TokenPayload = Depends(require_any_auth),
    db: AsyncSession = Depends(get_db),
):
    resumen = await db.scalar(select(ResumenSesion).where(ResumenSesion.sesion_id == sesion_id))
    if not resumen:
        raise HTTPException(status_code=404, detail="Resumen no disponible aún.")
    return ResumenSesionResponse.model_validate(resumen)


async def _get_sesion_owned(sesion_id: UUID, paciente_id: UUID, db: AsyncSession) -> SesionEjercicio:
    sesion = await db.scalar(
        select(SesionEjercicio).where(
            SesionEjercicio.id == sesion_id,
            SesionEjercicio.paciente_id == paciente_id,
        )
    )
    if not sesion:
        raise HTTPException(status_code=404, detail="Sesión no encontrada.")
    return sesion
