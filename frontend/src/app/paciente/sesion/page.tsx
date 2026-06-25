<<<<<<< HEAD
'use client'
import { useSearchParams, useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, Suspense } from 'react'
import { usePoseDetection } from '@/lib/hooks/usePoseDetection'
import { api } from '@/lib/api/client'

const EJERCICIOS: Record<string, { nombre: string; instruccion: string; duracion: number; tips: string[] }> = {
  'flexion-codo':         { nombre: 'Flexión de codo', instruccion: 'Flexiona el codo hasta 90° y vuelve lentamente', duracion: 45, tips: ['Mantén el codo pegado al cuerpo', 'Movimiento lento y controlado', 'Respira al flexionar'] },
  'sentadilla':           { nombre: 'Sentadilla asistida', instruccion: 'Baja hasta 90° de rodilla con espalda recta', duracion: 60, tips: ['Rodillas sobre los pies', 'Peso en los talones', 'Espalda recta'] },
  'rotacion-hombro':      { nombre: 'Rotación de hombro', instruccion: 'Realiza círculos lentos con el hombro', duracion: 30, tips: ['Movimiento suave y circular', 'Hacia adelante y luego atrás', 'Sin forzar'] },
  'extension-lumbar':     { nombre: 'Extensión lumbar', instruccion: 'Extiende suavemente la columna hacia atrás', duracion: 40, tips: ['Movimiento controlado', 'Para si hay dolor', 'Sostén 2 segundos'] },
  'equilibrio-monopodal': { nombre: 'Equilibrio monopodal', instruccion: 'Mantente sobre un pie con la vista al frente', duracion: 30, tips: ['Vista fija en un punto', 'Núcleo contraído', 'Usa pared si necesitas'] },
  'respiracion':          { nombre: 'Respiración diafragmática', instruccion: 'Inhala 4s por nariz, exhala 6s por boca', duracion: 120, tips: ['Mano en el abdomen', 'El abdomen sube al inhalar', 'Ritmo lento y constante'] },
}

type Estado = 'idle' | 'cargando_ia' | 'activa' | 'finalizando' | 'completada'

const BATCH_INTERVAL_MS = 3000
const BATCH_SIZE = 15

function SesionContent() {
  const params = useSearchParams()
  const router = useRouter()
  const ejercicioId = params.get('ejercicio') ?? 'flexion-codo'
  const ejercicio = EJERCICIOS[ejercicioId] ?? EJERCICIOS['flexion-codo']

  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const sesionIdRef = useRef<string | null>(null)
  const frameBufferRef = useRef<Record<string, unknown>[]>([])
  const batchTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const tiempoRef = useRef(ejercicio.duracion)

  const [estado, setEstado] = useState<Estado>('idle')
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [backendError, setBackendError] = useState<string | null>(null)
  const [tiempoRestante, setTiempoRestante] = useState(ejercicio.duracion)
  const [repeticionesCorrectas, setRepeticionesCorrectas] = useState(0)
  const [totalFrames, setTotalFrames] = useState(0)
  const [personaDetectada, setPersonaDetectada] = useState(false)
  const [resumen, setResumen] = useState<{ repeticiones: number; score: number; ejercicio: string } | null>(null)

  const { feedback, cargando: cargandoIA, error: errorIA, cargarModelo, iniciarDeteccion, detener: detenerDeteccion } = usePoseDetection(ejercicioId)

  const prevCorrectoRef = useRef(false)

  useEffect(() => {
    tiempoRef.current = tiempoRestante
  }, [tiempoRestante])

  // Cuenta repeticiones: transición incorrecto→correcto
  useEffect(() => {
    if (estado !== 'activa') return
    const nuevaPersona = feedback.angulos.codo_izq !== null || feedback.angulos.codo_der !== null ||
      feedback.angulos.rodilla_izq !== null || feedback.angulos.rodilla_der !== null
    setPersonaDetectada(nuevaPersona)
    if (feedback.correcto && !prevCorrectoRef.current) {
      setRepeticionesCorrectas(prev => prev + 1)
    }
    prevCorrectoRef.current = feedback.correcto
  }, [feedback, estado])

  const flushFrames = useCallback(async () => {
    if (!sesionIdRef.current || frameBufferRef.current.length === 0) return
    const batch = frameBufferRef.current.splice(0, BATCH_SIZE)
    try {
      await api.sesiones.enviarMetricas(sesionIdRef.current, batch)
    } catch (e) {
      console.warn('[Sesión] Error enviando métricas:', e)
    }
  }, [])

  const onFrame = useCallback((frameData: Record<string, unknown>) => {
    frameBufferRef.current.push(frameData)
    setTotalFrames(prev => prev + 1)
  }, [])

  const finalizar = useCallback(async () => {
    setEstado('finalizando')
    if (timerRef.current) clearInterval(timerRef.current)
    if (batchTimerRef.current) clearInterval(batchTimerRef.current)
    detenerDeteccion()
    streamRef.current?.getTracks().forEach(t => t.stop())
    // Limpiar canvas
    if (canvasRef.current) {
      canvasRef.current.getContext('2d')?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
    }
    await flushFrames()

    const pct = Math.round(((ejercicio.duracion - tiempoRef.current) / ejercicio.duracion) * 100)

    if (sesionIdRef.current) {
      try {
        await api.sesiones.finalizar(sesionIdRef.current, { porcentaje_completado: pct })
        const res = await api.sesiones.resumen(sesionIdRef.current)
        setResumen({
          repeticiones: res?.repeticiones_correctas ?? repeticionesCorrectas,
          score: res?.score_postura_promedio != null ? Math.round(res.score_postura_promedio) : feedback.score,
          ejercicio: ejercicio.nombre,
        })
      } catch {
        setResumen({ repeticiones: repeticionesCorrectas, score: feedback.score, ejercicio: ejercicio.nombre })
      }
    } else {
      setResumen({ repeticiones: repeticionesCorrectas, score: feedback.score, ejercicio: ejercicio.nombre })
    }
    setEstado('completada')
  }, [detenerDeteccion, flushFrames, ejercicio.duracion, ejercicio.nombre, repeticionesCorrectas, feedback.score])

  const iniciar = useCallback(async () => {
    setCameraError(null)
    setBackendError(null)
    setEstado('cargando_ia')
    await cargarModelo()

    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } })
    } catch (e: any) {
      const msg = e?.name === 'NotAllowedError'
        ? 'Permiso de cámara denegado. Ve a la configuración del navegador y habilita la cámara.'
        : e?.name === 'NotFoundError'
        ? 'No se encontró ninguna cámara en este dispositivo.'
        : 'No se pudo acceder a la cámara. Verifica que no esté siendo usada por otra aplicación.'
      setCameraError(msg)
      setEstado('idle')
      return
    }

    streamRef.current = stream
    if (videoRef.current) {
      videoRef.current.srcObject = stream
      await videoRef.current.play()
    }

    try {
      const sesion = await api.sesiones.iniciar({ nombre_ejercicio: ejercicio.nombre })
      sesionIdRef.current = sesion.id
    } catch (e: any) {
      setBackendError(`Sesión en modo local (sin conexión al servidor): ${e?.message ?? 'error desconocido'}`)
    }

    setEstado('activa')
    setTiempoRestante(ejercicio.duracion)
    tiempoRef.current = ejercicio.duracion
    setRepeticionesCorrectas(0)
    setTotalFrames(0)
    setPersonaDetectada(false)
    prevCorrectoRef.current = false

    timerRef.current = setInterval(() => {
      setTiempoRestante(prev => {
        if (prev <= 1) { finalizar(); return 0 }
        return prev - 1
      })
    }, 1000)

    batchTimerRef.current = setInterval(flushFrames, BATCH_INTERVAL_MS)

    if (videoRef.current && canvasRef.current) {
      iniciarDeteccion(videoRef.current, canvasRef.current, onFrame)
    }
  }, [cargarModelo, ejercicio.duracion, ejercicio.nombre, finalizar, flushFrames, iniciarDeteccion, onFrame])

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current)
    if (batchTimerRef.current) clearInterval(batchTimerRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
    detenerDeteccion()
  }, [detenerDeteccion])

  const progreso = Math.round(((ejercicio.duracion - tiempoRestante) / ejercicio.duracion) * 100)
  const scoreColor = feedback.score >= 80 ? 'text-green-400' : feedback.score >= 50 ? 'text-yellow-400' : 'text-red-400'

  if (estado === 'completada' && resumen) {
    const scoreLabel = resumen.score >= 80 ? '¡Excelente!' : resumen.score >= 60 ? 'Bien hecho' : 'Sigue practicando'
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-8">
        <div className="bg-gray-800 rounded-2xl p-10 text-center max-w-md w-full shadow-2xl">
          <div className="text-6xl mb-4">{resumen.score >= 70 ? '🎉' : '💪'}</div>
          <h2 className="text-2xl font-bold mb-1">¡Sesión completada!</h2>
          <p className="text-gray-400 mb-6">{resumen.ejercicio}</p>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gray-700 rounded-xl p-4">
              <div className="text-3xl font-bold text-green-400">{resumen.repeticiones}</div>
              <div className="text-xs text-gray-400 mt-1">Repeticiones correctas</div>
            </div>
            <div className="bg-gray-700 rounded-xl p-4">
              <div className={`text-3xl font-bold ${resumen.score >= 70 ? 'text-violet-400' : 'text-yellow-400'}`}>
                {resumen.score}%
              </div>
              <div className="text-xs text-gray-400 mt-1">Calidad del movimiento</div>
            </div>
          </div>
          <div className="mb-6">
            <div className="w-full bg-gray-700 rounded-full h-3 mb-2">
              <div
                className={`h-3 rounded-full transition-all ${resumen.score >= 70 ? 'bg-violet-500' : 'bg-yellow-500'}`}
                style={{ width: `${resumen.score}%` }}
              />
            </div>
            <p className="text-sm text-gray-400">{scoreLabel}</p>
          </div>
          <p className="text-gray-500 text-sm mb-6">
            {sesionIdRef.current
              ? 'Tu fisioterapeuta puede revisar los ángulos articulares y postura de esta sesión.'
              : 'Sesión guardada localmente (sin conexión al servidor).'}
          </p>
          <div className="flex gap-3">
            <button onClick={() => router.push('/paciente/biblioteca')}
              className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 rounded-xl transition-colors">
              Otro ejercicio
            </button>
            <button onClick={() => router.push('/paciente/progreso')}
              className="flex-1 bg-violet-600 hover:bg-violet-700 text-white font-semibold py-3 rounded-xl transition-colors">
              Ver progreso
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 lg:p-8">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => { streamRef.current?.getTracks().forEach(t => t.stop()); router.back() }}
          className="text-gray-400 hover:text-white text-sm transition-colors">
          ← Volver
        </button>
        <h1 className="text-xl font-bold">{ejercicio.nombre}</h1>
        {estado === 'activa' && <span className="ml-auto bg-red-600 text-xs px-3 py-1 rounded-full animate-pulse font-bold">● EN VIVO</span>}
      </div>

      {/* Aviso backend no disponible */}
      {backendError && (
        <div className="mb-4 bg-yellow-900/40 border border-yellow-700 rounded-xl px-4 py-3 text-yellow-300 text-sm flex items-start gap-2">
          <span>⚠</span>
          <span>{backendError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cámara */}
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl overflow-hidden bg-black aspect-video relative">
            <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover scale-x-[-1]" muted playsInline />
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full scale-x-[-1] pointer-events-none" width={640} height={480} />

            {(estado === 'idle' || estado === 'cargando_ia') && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/90 gap-4 p-6 text-center">
                {estado === 'cargando_ia' ? (
                  <>
                    <div className="w-12 h-12 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-gray-300 font-medium">Cargando modelo de IA...</p>
                    <p className="text-gray-500 text-sm">Esto puede tardar unos segundos</p>
                  </>
                ) : (
                  <>
                    <div className="text-5xl">📷</div>
                    <p className="text-gray-200 font-medium text-lg">{ejercicio.instruccion}</p>
                    <p className="text-gray-500 text-sm">La IA detectará tu cuerpo y analizará tu postura en tiempo real</p>
                  </>
                )}
              </div>
            )}

            {estado === 'finalizando' && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80">
                <div className="flex flex-col items-center gap-3">
                  <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-gray-300">Guardando resultados...</p>
                </div>
              </div>
            )}

            {cameraError && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-900/95 p-6">
                <div className="text-center">
                  <div className="text-5xl mb-4">📵</div>
                  <p className="text-red-400 font-medium mb-2">Sin acceso a la cámara</p>
                  <p className="text-gray-400 text-sm">{cameraError}</p>
                </div>
              </div>
            )}

            {errorIA && estado === 'activa' && (
              <div className="absolute bottom-3 left-3 right-3 bg-yellow-900/80 text-yellow-300 text-xs p-3 rounded-xl">
                ⚠ Modelo IA no disponible — la sesión continúa sin análisis de postura
              </div>
            )}

            {estado === 'activa' && !personaDetectada && !errorIA && (
              <div className="absolute top-3 left-0 right-0 flex justify-center">
                <div className="bg-gray-900/80 text-yellow-300 text-xs px-4 py-2 rounded-full">
                  🔍 Buscando persona... Colócate frente a la cámara
                </div>
              </div>
            )}
          </div>

          {/* Controles */}
          {estado === 'idle' && (
            <button onClick={iniciar}
              className="w-full bg-violet-600 hover:bg-violet-700 active:scale-95 text-white font-bold py-4 rounded-xl transition-all">
              ▶ Iniciar sesión con IA
            </button>
          )}
          {estado === 'cargando_ia' && (
            <button disabled className="w-full bg-violet-900 text-violet-500 font-bold py-4 rounded-xl cursor-not-allowed">
              Preparando IA...
            </button>
          )}
          {estado === 'activa' && (
            <button onClick={finalizar}
              className="w-full bg-red-600 hover:bg-red-700 active:scale-95 text-white font-bold py-4 rounded-xl transition-all">
              ■ Finalizar sesión
            </button>
          )}

          {/* Tips */}
          <div className="bg-gray-800 rounded-2xl p-4">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Consejos</h3>
            <ul className="space-y-1.5">
              {ejercicio.tips.map(tip => (
                <li key={tip} className="text-sm text-gray-300 flex gap-2">
                  <span className="text-violet-400 mt-0.5">•</span>{tip}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Panel derecho */}
        <div className="flex flex-col gap-4">
          {/* Feedback IA */}
          <div className={`rounded-2xl p-5 border-2 transition-all duration-300 ${
            feedback.correcto
              ? 'bg-green-900/30 border-green-600'
              : estado === 'activa'
              ? 'bg-red-900/20 border-red-800'
              : 'bg-gray-800 border-gray-700'
          }`}>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Análisis de postura IA</h3>
            <p className={`text-lg font-semibold ${
              feedback.correcto ? 'text-green-400' : estado === 'activa' ? 'text-red-300' : 'text-gray-500'
            }`}>
              {feedback.mensaje}
            </p>
            {estado === 'activa' && (
              <div className="mt-3">
                <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                  <span>Calidad del movimiento</span>
                  <span className={`font-bold ${scoreColor}`}>{feedback.score}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2.5">
                  <div
                    className={`h-2.5 rounded-full transition-all duration-500 ${
                      feedback.score >= 80 ? 'bg-green-500' : feedback.score >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${feedback.score}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Ángulos articulares */}
          {estado === 'activa' && (
            <div className="bg-gray-800 rounded-2xl p-5">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                Ángulos articulares detectados
              </h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {([
                  ['Codo izq.', feedback.angulos.codo_izq],
                  ['Codo der.', feedback.angulos.codo_der],
                  ['Hombro izq.', feedback.angulos.hombro_izq],
                  ['Hombro der.', feedback.angulos.hombro_der],
                  ['Rodilla izq.', feedback.angulos.rodilla_izq],
                  ['Rodilla der.', feedback.angulos.rodilla_der],
                  ['Cadera izq.', feedback.angulos.cadera_izq],
                  ['Cadera der.', feedback.angulos.cadera_der],
                  ['Tobillo izq.', feedback.angulos.tobillo_izq],
                  ['Tobillo der.', feedback.angulos.tobillo_der],
                  ['Columna', feedback.angulos.columna],
                ] as [string, number | null][]).map(([label, val]) => (
                  <div key={label} className={`flex justify-between rounded-lg px-3 py-2 transition-colors ${
                    val !== null ? 'bg-gray-700/60' : 'bg-gray-700/20'
                  }`}>
                    <span className="text-gray-400">{label}</span>
                    <span className={`font-mono font-bold ${val !== null ? 'text-white' : 'text-gray-600'}`}>
                      {val !== null ? `${val}°` : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tiempo */}
          <div className="bg-gray-800 rounded-2xl p-5">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Tiempo restante</h3>
            <div className="text-5xl font-bold text-violet-400 text-center mb-3 font-mono">
              {String(Math.floor(tiempoRestante / 60)).padStart(2, '0')}:{String(tiempoRestante % 60).padStart(2, '0')}
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2.5">
              <div className="bg-violet-500 h-2.5 rounded-full transition-all duration-1000" style={{ width: `${progreso}%` }} />
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-800 rounded-2xl p-4 text-center">
              <div className="text-3xl font-bold text-green-400">{repeticionesCorrectas}</div>
              <div className="text-xs text-gray-400 mt-1">Reps. correctas</div>
            </div>
            <div className="bg-gray-800 rounded-2xl p-4 text-center">
              <div className="text-3xl font-bold text-blue-400">{totalFrames}</div>
              <div className="text-xs text-gray-400 mt-1">Frames analizados</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function SesionPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-400">Cargando sesión...</p>
        </div>
      </div>
    }>
      <SesionContent />
    </Suspense>
  )
=======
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
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad
}
