/**
 * Página de sesión en tiempo real con visión artificial.
 * Layout: columna izquierda = cámara; columna derecha = retroalimentación IA.
 */
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CameraView } from "@/components/paciente/CameraView";
import { MovementFeedback } from "@/components/paciente/MovementFeedback";
import { SessionControls } from "@/components/paciente/SessionControls";
import { useExerciseSession } from "@/lib/hooks/useExerciseSession";

export default function SesionPage() {
  const { sesionId, estado, feedback, metricas, iniciar, finalizar } = useExerciseSession();

  return (
    <main className="min-h-screen bg-gray-900 text-white p-4 lg:p-8">
      <h1 className="text-2xl font-bold mb-6">Sesión de Ejercicio</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Panel izquierdo — Vista de la Cámara */}
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl overflow-hidden bg-black aspect-video relative">
            <CameraView onFrame={metricas.onFrame} activa={estado === "activa"} />
            {estado === "activa" && (
              <div className="absolute top-3 left-3 bg-red-600 text-white text-xs px-3 py-1 rounded-full animate-pulse font-bold">
                ● EN VIVO
              </div>
            )}
          </div>
          <SessionControls estado={estado} onIniciar={iniciar} onFinalizar={finalizar} />
        </div>

        {/* Panel derecho — Validación de movimiento */}
        <div className="flex flex-col gap-4">
          <MovementFeedback feedback={feedback} />
        </div>
      </div>
    </main>
  );
}
