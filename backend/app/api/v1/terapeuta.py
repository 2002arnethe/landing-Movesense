"""
Panel del Fisioterapeuta:
  - Dashboard: métricas globales de sus pacientes
  - Analítica por paciente: historial de sesiones y ROM evolution
  - Prescripción de rutinas
"""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.middleware.auth_middleware import TokenPayload, require_terapeuta
from app.models.sesion import ResumenSesion, SesionEjercicio
from app.models.usuario import Usuario
from app.models.rutina import Rutina, RutinaEjercicio

router = APIRouter(prefix="/terapeuta", tags=["Fisioterapeuta"])


@router.get("/dashboard")
async def dashboard_terapeuta(
    current_user: TokenPayload = Depends(require_terapeuta),
    db: AsyncSession = Depends(get_db),
):
    """
    KPIs globales del terapeuta:
    - Pacientes activos asignados
    - Tasa de cumplimiento semanal promedio
    - Pacientes con alerta de inactividad (>3 días sin sesión)
    """
    from app.models.relacion import RelacionTerapeutaPaciente
    from datetime import datetime, timedelta, timezone

    relaciones = await db.execute(
        select(RelacionTerapeutaPaciente.paciente_id).where(
            RelacionTerapeutaPaciente.terapeuta_id == current_user.user_id,
            RelacionTerapeutaPaciente.activo == True,
        )
    )
    paciente_ids = [r[0] for r in relaciones.all()]

    tres_dias_atras = datetime.now(timezone.utc) - timedelta(days=3)

    sesiones_recientes = await db.execute(
        select(SesionEjercicio.paciente_id)
        .where(
            SesionEjercicio.paciente_id.in_(paciente_ids),
            SesionEjercicio.inicio_en >= tres_dias_atras,
        )
        .distinct()
    )
    activos_recientes = {r[0] for r in sesiones_recientes.all()}
    inactivos = [pid for pid in paciente_ids if pid not in activos_recientes]

    efectividades = await db.execute(
        select(func.avg(ResumenSesion.efectividad_pct)).join(SesionEjercicio).where(
            SesionEjercicio.paciente_id.in_(paciente_ids),
            SesionEjercicio.inicio_en >= datetime.now(timezone.utc) - timedelta(days=7),
        )
    )
    tasa_cumplimiento = efectividades.scalar()

    return {
        "pacientes_activos": len(paciente_ids),
        "alertas_inactividad": len(inactivos),
        "tasa_cumplimiento_semanal_pct": round(tasa_cumplimiento or 0, 1),
        "pacientes_inactivos_ids": [str(p) for p in inactivos],
    }


@router.get("/pacientes/{paciente_id}/analitica")
async def analitica_paciente(
    paciente_id: UUID,
    current_user: TokenPayload = Depends(require_terapeuta),
    db: AsyncSession = Depends(get_db),
):
    """
    Vista de analítica avanzada por paciente:
    - Evolución del ROM (últimas N sesiones)
    - Historial de scores de postura
    - Efectividad por sesión
    """
    await _verificar_relacion(current_user.user_id, paciente_id, db)

    sesiones_q = await db.execute(
        select(SesionEjercicio, ResumenSesion)
        .join(ResumenSesion, ResumenSesion.sesion_id == SesionEjercicio.id, isouter=True)
        .where(SesionEjercicio.paciente_id == paciente_id, SesionEjercicio.completado == True)
        .order_by(SesionEjercicio.inicio_en.desc())
        .limit(30)
    )
    rows = sesiones_q.all()

    evolucion = []
    for sesion, resumen in rows:
        evolucion.append({
            "sesion_id": str(sesion.id),
            "fecha": sesion.inicio_en.isoformat(),
            "duracion_seg": sesion.duracion_real_seg,
            "efectividad_pct": float(resumen.efectividad_pct) if resumen and resumen.efectividad_pct else None,
            "score_postura_promedio": float(resumen.score_postura_promedio) if resumen and resumen.score_postura_promedio else None,
            "rom_maximo": resumen.rom_maximo_json if resumen else None,
            "alertas": resumen.alertas_generadas if resumen else 0,
        })

    return {"paciente_id": str(paciente_id), "evolucion_sesiones": evolucion}


<<<<<<< HEAD
@router.get("/mis-pacientes/sesiones-recientes")
async def sesiones_recientes_pacientes(
    current_user: TokenPayload = Depends(require_terapeuta),
    db: AsyncSession = Depends(get_db),
):
    """Lista las últimas sesiones de todos los pacientes del terapeuta."""
    from app.models.relacion import RelacionTerapeutaPaciente
    from datetime import datetime, timedelta, timezone

    relaciones = await db.execute(
        select(RelacionTerapeutaPaciente.paciente_id).where(
            RelacionTerapeutaPaciente.terapeuta_id == current_user.user_id,
            RelacionTerapeutaPaciente.activo == True,
        )
    )
    paciente_ids = [r[0] for r in relaciones.all()]
    if not paciente_ids:
        return {"sesiones": []}

    rows = await db.execute(
        select(SesionEjercicio, ResumenSesion, Usuario)
        .join(ResumenSesion, ResumenSesion.sesion_id == SesionEjercicio.id, isouter=True)
        .join(Usuario, Usuario.id == SesionEjercicio.paciente_id)
        .where(SesionEjercicio.paciente_id.in_(paciente_ids), SesionEjercicio.completado == True)
        .order_by(SesionEjercicio.inicio_en.desc())
        .limit(20)
    )

    sesiones = []
    for sesion, resumen, paciente in rows.all():
        sesiones.append({
            "sesion_id": str(sesion.id),
            "paciente_nombre": f"{paciente.nombre} {paciente.apellido}",
            "ejercicio": sesion.nombre_ejercicio or "Ejercicio libre",
            "fecha": sesion.inicio_en.isoformat(),
            "duracion_seg": sesion.duracion_real_seg,
            "porcentaje_completado": float(sesion.porcentaje_completado) if sesion.porcentaje_completado else None,
            "repeticiones_correctas": resumen.repeticiones_correctas if resumen else None,
            "score_postura_promedio": float(resumen.score_postura_promedio) if resumen and resumen.score_postura_promedio else None,
            "efectividad_pct": float(resumen.efectividad_pct) if resumen and resumen.efectividad_pct else None,
            "rom_maximo": resumen.rom_maximo_json if resumen else None,
            "rom_promedio": resumen.rom_promedio_json if resumen else None,
            "alertas": resumen.alertas_generadas if resumen else 0,
        })

    return {"sesiones": sesiones}


=======
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad
@router.post("/pacientes/{paciente_id}/rutinas")
async def asignar_rutina(
    paciente_id: UUID,
    body: dict,
    current_user: TokenPayload = Depends(require_terapeuta),
    db: AsyncSession = Depends(get_db),
):
    """Prescriptor: asigna una rutina personalizada a un paciente."""
    await _verificar_relacion(current_user.user_id, paciente_id, db)

    rutina = Rutina(
        nombre=body["nombre"],
        descripcion=body.get("descripcion"),
        terapeuta_id=current_user.user_id,
        paciente_id=paciente_id,
        frecuencia_semana=body.get("frecuencia_semana", 3),
        fecha_inicio=body.get("fecha_inicio"),
        fecha_fin=body.get("fecha_fin"),
    )
    db.add(rutina)
    await db.flush()

    for idx, ej in enumerate(body.get("ejercicios", []), start=1):
        db.add(RutinaEjercicio(
            rutina_id=rutina.id,
            ejercicio_id=ej["ejercicio_id"],
            orden=idx,
            repeticiones=ej.get("repeticiones"),
            series=ej.get("series"),
            descanso_seg=ej.get("descanso_seg", 30),
            notas_terapeuta=ej.get("notas"),
        ))

    return {"rutina_id": str(rutina.id), "mensaje": "Rutina asignada correctamente."}


async def _verificar_relacion(terapeuta_id: UUID, paciente_id: UUID, db: AsyncSession):
    from app.models.relacion import RelacionTerapeutaPaciente
    rel = await db.scalar(
        select(RelacionTerapeutaPaciente).where(
            RelacionTerapeutaPaciente.terapeuta_id == terapeuta_id,
            RelacionTerapeutaPaciente.paciente_id == paciente_id,
            RelacionTerapeutaPaciente.activo == True,
        )
    )
    if not rel:
        raise HTTPException(status_code=403, detail="No tienes acceso a este paciente.")
