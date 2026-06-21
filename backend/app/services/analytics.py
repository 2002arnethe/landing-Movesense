"""
Servicio de analítica: agrega las métricas raw de una sesión y genera el resumen.
Corre en background tras finalizar cada sesión.
"""
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.sesion import MetricaVision, ResumenSesion, SesionEjercicio

ANGLE_COLUMNS = [
    "angulo_codo_der", "angulo_codo_izq",
    "angulo_hombro_der", "angulo_hombro_izq",
    "angulo_rodilla_der", "angulo_rodilla_izq",
    "angulo_cadera_der", "angulo_cadera_izq",
    "angulo_tobillo_der", "angulo_tobillo_izq",
    "angulo_columna", "angulo_cuello",
]


async def calcular_resumen_sesion(sesion_id: UUID, db: AsyncSession) -> None:
    metricas_q = select(MetricaVision).where(MetricaVision.sesion_id == sesion_id)
    result = await db.execute(metricas_q)
    metricas: list[MetricaVision] = result.scalars().all()

    if not metricas:
        return

    rom_max = {}
    rom_min = {}
    rom_avg = {}

    for col in ANGLE_COLUMNS:
        values = [getattr(m, col) for m in metricas if getattr(m, col) is not None]
        if values:
            rom_max[col] = round(max(values), 2)
            rom_min[col] = round(min(values), 2)
            rom_avg[col] = round(sum(values) / len(values), 2)

    scores = [m.score_postura for m in metricas if m.score_postura is not None]
    score_avg = round(sum(scores) / len(scores), 2) if scores else None
    score_max = round(max(scores), 2) if scores else None

    total_reps = len([m for m in metricas if m.movimiento_correcto is not None])
    correctas = len([m for m in metricas if m.movimiento_correcto is True])
    efectividad = round(correctas / total_reps * 100, 2) if total_reps > 0 else None

    alertas = len([m for m in metricas if m.calidad_postura in ("regular", "deficiente")])

    resumen_existente = await db.scalar(select(ResumenSesion).where(ResumenSesion.sesion_id == sesion_id))

    if resumen_existente:
        resumen = resumen_existente
    else:
        resumen = ResumenSesion(sesion_id=sesion_id)
        db.add(resumen)

    resumen.rom_maximo_json = rom_max
    resumen.rom_minimo_json = rom_min
    resumen.rom_promedio_json = rom_avg
    resumen.score_postura_promedio = score_avg
    resumen.score_postura_max = score_max
    resumen.total_repeticiones = total_reps
    resumen.repeticiones_correctas = correctas
    resumen.efectividad_pct = efectividad
    resumen.alertas_generadas = alertas

    await db.commit()
