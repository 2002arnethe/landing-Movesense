"""
Orquestador del AI Engine.
Captura frames de la cámara → detecta pose → valida movimiento → envía lote al backend.
Corre en el navegador del paciente vía un WebSocket o en el cliente Python local.
"""
import asyncio
import time
from collections import deque
from typing import Any

import aiohttp
import cv2

from ai_engine.detectors.pose_detector import PoseDetector, PoseFrame
from ai_engine.calculators.movement_validator import validar_movimiento

BATCH_SIZE = 15          # frames por batch enviado
BATCH_INTERVAL_SEC = 3   # frecuencia de envío


class SessionProcessor:
    def __init__(self, sesion_id: str, api_base_url: str, access_token: str, angulos_objetivo: dict):
        self.sesion_id = sesion_id
        self.api_url = f"{api_base_url}/sesiones/{sesion_id}/metricas/batch"
        self.headers = {"Authorization": f"Bearer {access_token}"}
        self.angulos_objetivo = angulos_objetivo
        self._detector = PoseDetector()
        self._buffer: deque[dict] = deque(maxlen=BATCH_SIZE * 2)
        self._running = False

    async def run(self, camera_index: int = 0):
        cap = cv2.VideoCapture(camera_index)
        self._running = True
        last_send = time.time()

        try:
            async with aiohttp.ClientSession(headers=self.headers) as http:
                while self._running:
                    ret, frame = cap.read()
                    if not ret:
                        break

                    timestamp_ms = int(time.time() * 1000)
                    pose_frame = self._detector.process_frame(frame, timestamp_ms)

                    if pose_frame and pose_frame.confianza >= 0.6:
                        validation = validar_movimiento(pose_frame.angulos, self.angulos_objetivo)
                        frame_data = self._build_frame_payload(pose_frame, validation)
                        self._buffer.append(frame_data)

                    if time.time() - last_send >= BATCH_INTERVAL_SEC and self._buffer:
                        await self._flush(http)
                        last_send = time.time()

                    await asyncio.sleep(0)  # yield al event loop

        finally:
            if self._buffer:
                async with aiohttp.ClientSession(headers=self.headers) as http:
                    await self._flush(http)
            self._detector.release()
            cap.release()

    async def _flush(self, http: aiohttp.ClientSession):
        batch = list(self._buffer)
        self._buffer.clear()
        payload = {"frames": batch[:BATCH_SIZE]}
        try:
            async with http.post(self.api_url, json=payload) as resp:
                if resp.status not in (200, 202):
                    print(f"[AI Engine] Error al enviar batch: {resp.status}")
        except aiohttp.ClientError as e:
            print(f"[AI Engine] Error de red: {e}")

    def _build_frame_payload(self, frame: PoseFrame, validation) -> dict[str, Any]:
        return {
            "timestamp_ms": frame.timestamp_ms,
            "frame_numero": frame.frame_numero,
            **frame.angulos,
            "calidad_postura": validation.calidad_postura,
            "score_postura": validation.score_postura,
            "keypoints_json": frame.keypoints_json,
            "movimiento_correcto": validation.correcto,
            "confianza_deteccion": frame.confianza,
            "retroalimentacion": validation.retroalimentacion,
        }

    def stop(self):
        self._running = False
