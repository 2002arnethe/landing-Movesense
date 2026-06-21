"""
Valida si el movimiento ejecutado por el paciente está dentro de los rangos objetivo
definidos en el ejercicio (angulos_objetivo del DB).
"""
from dataclasses import dataclass


@dataclass
class ValidationResult:
    correcto: bool
    score_postura: float          # 0-100
    calidad_postura: str          # excelente | buena | regular | deficiente
    retroalimentacion: str


QUALITY_THRESHOLDS = [
    (85, "excelente"),
    (70, "buena"),
    (50, "regular"),
    (0,  "deficiente"),
]


def validar_movimiento(angulos_actuales: dict[str, float], angulos_objetivo: dict) -> ValidationResult:
    """
    angulos_objetivo formato:
      {"angulo_codo_der": {"min": 80, "max": 160}, ...}
    """
    if not angulos_objetivo:
        return ValidationResult(correcto=True, score_postura=100.0, calidad_postura="excelente", retroalimentacion="")

    puntos_posibles = len(angulos_objetivo)
    puntos_obtenidos = 0
    feedback_parts = []

    for articulacion, rango in angulos_objetivo.items():
        valor_actual = angulos_actuales.get(articulacion)
        if valor_actual is None:
            continue

        min_val = rango.get("min", 0)
        max_val = rango.get("max", 360)

        if min_val <= valor_actual <= max_val:
            puntos_obtenidos += 1
        else:
            nombre_legible = articulacion.replace("angulo_", "").replace("_", " ").title()
            if valor_actual < min_val:
                feedback_parts.append(f"Extiende más el {nombre_legible} ({valor_actual:.0f}° — mínimo {min_val}°)")
            else:
                feedback_parts.append(f"Reduce el ángulo del {nombre_legible} ({valor_actual:.0f}° — máximo {max_val}°)")

    score = round((puntos_obtenidos / puntos_posibles) * 100, 1) if puntos_posibles > 0 else 100.0
    calidad = next(q for threshold, q in QUALITY_THRESHOLDS if score >= threshold)
    correcto = score >= 70
    retroalimentacion = " | ".join(feedback_parts) if feedback_parts else "¡Excelente ejecución!"

    return ValidationResult(correcto=correcto, score_postura=score, calidad_postura=calidad, retroalimentacion=retroalimentacion)
