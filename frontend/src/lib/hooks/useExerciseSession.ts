"use client";
/**
 * Hook que gestiona el ciclo de vida completo de una sesión de ejercicio:
 * inicio → captura de frames → envío por lotes → finalización.
 */
import { useCallback, useRef, useState } from "react";
import { api } from "@/lib/api/client";

type SessionState = "idle" | "iniciando" | "activa" | "finalizando" | "completada";

const BATCH_INTERVAL_MS = 3000;
const BATCH_SIZE = 15;

export function useExerciseSession() {
  const [sesionId, setSesionId] = useState<string | null>(null);
  const [estado, setEstado] = useState<SessionState>("idle");
  const [feedback, setFeedback] = useState({
    mensaje: "",
    calidad: null as any,
    score: null as number | null,
    correctas: 0,
    total: 0,
    angulos: {} as Record<string, number>,
  });

  const frameBuffer = useRef<unknown[]>([]);
  const batchTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const sesionIdRef = useRef<string | null>(null);

  const flushBuffer = useCallback(async () => {
    if (!sesionIdRef.current || frameBuffer.current.length === 0) return;
    const batch = frameBuffer.current.splice(0, BATCH_SIZE);
    try {
      await api.sesiones.enviarMetricas(sesionIdRef.current, batch);
    } catch (err) {
      console.error("[Session] Error al enviar métricas:", err);
    }
  }, []);

  const iniciar = useCallback(async (rutinaId?: string, ejercicioId?: string) => {
    setEstado("iniciando");
    try {
      const sesion = await api.sesiones.iniciar({ rutina_id: rutinaId, ejercicio_id: ejercicioId }) as { id: string };
      setSesionId(sesion.id);
      sesionIdRef.current = sesion.id;
      setEstado("activa");
      batchTimer.current = setInterval(flushBuffer, BATCH_INTERVAL_MS);
    } catch (err) {
      console.error("[Session] Error al iniciar:", err);
      setEstado("idle");
    }
  }, [flushBuffer]);

  const finalizar = useCallback(async (porcentaje = 100, nivelDolor?: number) => {
    setEstado("finalizando");
    if (batchTimer.current) clearInterval(batchTimer.current);
    await flushBuffer();

    if (!sesionIdRef.current) return;
    try {
      await api.sesiones.finalizar(sesionIdRef.current, {
        porcentaje_completado: porcentaje,
        nivel_dolor_post: nivelDolor,
      });
      setEstado("completada");
    } catch (err) {
      console.error("[Session] Error al finalizar:", err);
    }
  }, [flushBuffer]);

  const onFrame = useCallback((frameData: Record<string, unknown>) => {
    frameBuffer.current.push(frameData);

    // Actualiza feedback en tiempo real desde el frame recibido
    setFeedback((prev) => ({
      mensaje: (frameData.retroalimentacion as string) || prev.mensaje,
      calidad: (frameData.calidad_postura as any) || prev.calidad,
      score: (frameData.score_postura as number) ?? prev.score,
      correctas: prev.correctas + (frameData.movimiento_correcto ? 1 : 0),
      total: prev.total + (frameData.movimiento_correcto !== undefined ? 1 : 0),
      angulos: extractAngulos(frameData),
    }));
  }, []);

  return { sesionId, estado, feedback, metricas: { onFrame }, iniciar, finalizar };
}

function extractAngulos(frame: Record<string, unknown>): Record<string, number> {
  const keys = Object.keys(frame).filter((k) => k.startsWith("angulo_"));
  return Object.fromEntries(
    keys
      .filter((k) => typeof frame[k] === "number")
      .map((k) => [k, frame[k] as number])
  );
}
