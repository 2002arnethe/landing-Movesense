'use client'
import { useSearchParams, useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, Suspense } from 'react'

const EJERCICIOS: Record<string, { nombre: string; instruccion: string; duracion: number }> = {
  'flexion-codo':         { nombre: 'Flexión de codo', instruccion: 'Flexiona el codo hasta 90° y vuelve lentamente', duracion: 45 },
  'sentadilla':           { nombre: 'Sentadilla asistida', instruccion: 'Baja hasta 90° de rodilla, mantén la espalda recta', duracion: 60 },
  'rotacion-hombro':      { nombre: 'Rotación de hombro', instruccion: 'Realiza círculos lentos con el hombro', duracion: 30 },
  'extension-lumbar':     { nombre: 'Extensión lumbar', instruccion: 'Extiende suavemente la columna hacia atrás', duracion: 40 },
  'equilibrio-monopodal': { nombre: 'Equilibrio monopodal', instruccion: 'Mantente sobre un pie con la vista al frente', duracion: 30 },
  'respiracion':          { nombre: 'Respiración diafragmática', instruccion: 'Inhala profundo por la nariz, exhala por la boca', duracion: 120 },
}

type Estado = 'idle' | 'activa' | 'completada'

function SesionContent() {
  const params = useSearchParams()
  const router = useRouter()
  const ejercicioId = params.get('ejercicio') ?? 'flexion-codo'
  const ejercicio = EJERCICIOS[ejercicioId] ?? EJERCICIOS['flexion-codo']

  const videoRef = useRef<HTMLVideoElement>(null)
  const [estado, setEstado] = useState<Estado>('idle')
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [tiempoRestante, setTiempoRestante] = useState(ejercicio.duracion)
  const [repeticiones, setRepeticiones] = useState(0)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const repTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  async function iniciar() {
    setCameraError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setEstado('activa')
      setTiempoRestante(ejercicio.duracion)
      setRepeticiones(0)

      // Cuenta regresiva
      timerRef.current = setInterval(() => {
        setTiempoRestante(prev => {
          if (prev <= 1) {
            finalizar()
            return 0
          }
          return prev - 1
        })
      }, 1000)

      // Simula repeticiones detectadas (placeholder hasta integrar MediaPipe WASM)
      repTimerRef.current = setInterval(() => {
        setRepeticiones(prev => prev + 1)
      }, 4000)

    } catch {
      setCameraError('No se pudo acceder a la cámara. Verifica que hayas dado permiso en el navegador.')
    }
  }

  const finalizar = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    if (repTimerRef.current) clearInterval(repTimerRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
    setEstado('completada')
  }, [])

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current)
    if (repTimerRef.current) clearInterval(repTimerRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
  }, [])

  const progreso = Math.round(((ejercicio.duracion - tiempoRestante) / ejercicio.duracion) * 100)

  if (estado === 'completada') {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-8">
        <div className="bg-gray-800 rounded-2xl p-10 text-center max-w-md w-full">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-2xl font-bold mb-2">¡Sesión completada!</h2>
          <p className="text-gray-400 mb-2">{ejercicio.nombre}</p>
          <p className="text-violet-400 font-semibold mb-6">{repeticiones} repeticiones realizadas</p>
          <div className="flex gap-3">
            <button onClick={() => router.push('/paciente/biblioteca')}
              className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 rounded-xl transition-colors">
              Otra vez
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
        <button onClick={() => router.back()} className="text-gray-400 hover:text-white transition-colors text-sm">
          ← Volver
        </button>
        <h1 className="text-xl font-bold">{ejercicio.nombre}</h1>
        {estado === 'activa' && (
          <span className="ml-auto bg-red-600 text-white text-xs px-3 py-1 rounded-full animate-pulse font-bold">
            ● EN VIVO
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cámara */}
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl overflow-hidden bg-black aspect-video relative">
            <video
              ref={videoRef}
              className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
              muted
              playsInline
            />
            {estado === 'idle' && !cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/80 gap-3 p-6 text-center">
                <div className="text-5xl">📷</div>
                <p className="text-gray-300">Presiona <strong className="text-white">Iniciar</strong> para activar la cámara</p>
                <p className="text-gray-500 text-sm">{ejercicio.instruccion}</p>
              </div>
            )}
            {cameraError && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-900/90 text-red-400 text-center p-6">
                <div>
                  <div className="text-4xl mb-3">📵</div>
                  <p>{cameraError}</p>
                </div>
              </div>
            )}
          </div>

          {/* Controles */}
          <div className="flex gap-3">
            {estado === 'idle' ? (
              <button onClick={iniciar}
                className="flex-1 bg-violet-600 hover:bg-violet-700 text-white font-bold py-3 rounded-xl transition-colors">
                ▶ Iniciar sesión
              </button>
            ) : (
              <button onClick={finalizar}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-colors">
                ■ Finalizar
              </button>
            )}
          </div>
        </div>

        {/* Panel lateral */}
        <div className="flex flex-col gap-4">
          {/* Instrucción */}
          <div className="bg-gray-800 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-2">Instrucción</h3>
            <p className="text-white">{ejercicio.instruccion}</p>
          </div>

          {/* Tiempo */}
          <div className="bg-gray-800 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">Tiempo restante</h3>
            <div className="text-5xl font-bold text-violet-400 text-center mb-3">
              {String(Math.floor(tiempoRestante / 60)).padStart(2, '0')}:{String(tiempoRestante % 60).padStart(2, '0')}
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-violet-500 h-2 rounded-full transition-all duration-1000"
                style={{ width: `${progreso}%` }}
              />
            </div>
          </div>

          {/* Repeticiones */}
          <div className="bg-gray-800 rounded-2xl p-5 text-center">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-2">Repeticiones detectadas</h3>
            <div className="text-6xl font-bold text-green-400">{repeticiones}</div>
            {estado === 'idle' && (
              <p className="text-gray-500 text-xs mt-2">Inicia la sesión para comenzar el conteo</p>
            )}
          </div>

          {/* Estado IA */}
          <div className={`rounded-2xl p-5 ${estado === 'activa' ? 'bg-green-900/40 border border-green-700' : 'bg-gray-800'}`}>
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-2">Estado</h3>
            <p className={`font-semibold ${estado === 'activa' ? 'text-green-400' : 'text-gray-500'}`}>
              {estado === 'idle' ? 'Esperando inicio...' : estado === 'activa' ? '✓ Sesión activa — cámara encendida' : 'Completado'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function SesionPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">Cargando...</div>}>
      <SesionContent />
    </Suspense>
  )
}
