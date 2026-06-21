"""
Motor de detección de pose con MediaPipe Pose Landmarker.
Procesa frames de la cámara del paciente y extrae los 33 keypoints.
"""
import math
from dataclasses import dataclass, field
from typing import NamedTuple

import cv2
import mediapipe as mp
import numpy as np


# Índices de landmarks MediaPipe Pose (modelo BlazePose GHUM)
class LandmarkIndex:
    NOSE = 0
    LEFT_SHOULDER = 11; RIGHT_SHOULDER = 12
    LEFT_ELBOW = 13;    RIGHT_ELBOW = 14
    LEFT_WRIST = 15;    RIGHT_WRIST = 16
    LEFT_HIP = 23;      RIGHT_HIP = 24
    LEFT_KNEE = 25;     RIGHT_KNEE = 26
    LEFT_ANKLE = 27;    RIGHT_ANKLE = 28
    LEFT_HEEL = 29;     RIGHT_HEEL = 30


@dataclass
class PoseFrame:
    frame_numero: int
    timestamp_ms: int
    keypoints_json: dict          # 33 landmarks {index: {x,y,z,visibility}}
    angulos: dict[str, float]     # ángulos calculados
    confianza: float              # promedio de visibilidad de keypoints
    movimiento_correcto: bool | None = None
    retroalimentacion: str | None = None


class PoseDetector:
    def __init__(self, min_detection_confidence: float = 0.6, min_tracking_confidence: float = 0.5):
        self._mp_pose = mp.solutions.pose
        self._pose = self._mp_pose.Pose(
            static_image_mode=False,
            model_complexity=1,
            smooth_landmarks=True,
            min_detection_confidence=min_detection_confidence,
            min_tracking_confidence=min_tracking_confidence,
        )
        self._frame_count = 0
        self._start_ms: int | None = None

    def process_frame(self, frame_bgr: np.ndarray, timestamp_ms: int) -> PoseFrame | None:
        if self._start_ms is None:
            self._start_ms = timestamp_ms

        rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        results = self._pose.process(rgb)

        if not results.pose_landmarks:
            return None

        self._frame_count += 1
        landmarks = results.pose_landmarks.landmark

        keypoints = {
            i: {
                "x": round(lm.x, 4),
                "y": round(lm.y, 4),
                "z": round(lm.z, 4),
                "visibility": round(lm.visibility, 3),
            }
            for i, lm in enumerate(landmarks)
        }

        confianza = float(np.mean([lm.visibility for lm in landmarks]))
        angulos = self._calcular_angulos(landmarks)

        return PoseFrame(
            frame_numero=self._frame_count,
            timestamp_ms=timestamp_ms - self._start_ms,
            keypoints_json=keypoints,
            angulos=angulos,
            confianza=round(confianza, 3),
        )

    def _calcular_angulos(self, landmarks) -> dict[str, float]:
        def angulo(a_idx: int, b_idx: int, c_idx: int) -> float | None:
            """Ángulo en el vértice B formado por los puntos A-B-C."""
            lms = landmarks
            a = np.array([lms[a_idx].x, lms[a_idx].y])
            b = np.array([lms[b_idx].x, lms[b_idx].y])
            c = np.array([lms[c_idx].x, lms[c_idx].y])
            ba = a - b
            bc = c - b
            cos_angle = np.dot(ba, bc) / (np.linalg.norm(ba) * np.linalg.norm(bc) + 1e-9)
            return round(math.degrees(math.acos(np.clip(cos_angle, -1.0, 1.0))), 2)

        L = LandmarkIndex
        return {
            "angulo_codo_der":    angulo(L.RIGHT_SHOULDER, L.RIGHT_ELBOW, L.RIGHT_WRIST),
            "angulo_codo_izq":    angulo(L.LEFT_SHOULDER, L.LEFT_ELBOW, L.LEFT_WRIST),
            "angulo_hombro_der":  angulo(L.RIGHT_HIP, L.RIGHT_SHOULDER, L.RIGHT_ELBOW),
            "angulo_hombro_izq":  angulo(L.LEFT_HIP, L.LEFT_SHOULDER, L.LEFT_ELBOW),
            "angulo_rodilla_der": angulo(L.RIGHT_HIP, L.RIGHT_KNEE, L.RIGHT_ANKLE),
            "angulo_rodilla_izq": angulo(L.LEFT_HIP, L.LEFT_KNEE, L.LEFT_ANKLE),
            "angulo_cadera_der":  angulo(L.RIGHT_SHOULDER, L.RIGHT_HIP, L.RIGHT_KNEE),
            "angulo_cadera_izq":  angulo(L.LEFT_SHOULDER, L.LEFT_HIP, L.LEFT_KNEE),
        }

    def release(self):
        self._pose.close()
