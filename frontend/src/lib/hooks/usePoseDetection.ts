'use client'
import { useEffect, useRef, useState, useCallback } from 'react'

export interface PoseAngles {
  codo_izq: number | null
  codo_der: number | null
  rodilla_izq: number | null
  rodilla_der: number | null
  hombro_izq: number | null
  hombro_der: number | null
  cadera_izq: number | null
  cadera_der: number | null
  tobillo_izq: number | null
  tobillo_der: number | null
  columna: number | null
}

export interface PoseFeedback {
  correcto: boolean
  mensaje: string
  angulos: PoseAngles
  score: number
}

type RunningMode = 'IMAGE' | 'VIDEO'

const LM = {
  NOSE: 0,
  L_SHOULDER: 11, R_SHOULDER: 12,
  L_ELBOW: 13,    R_ELBOW: 14,
  L_WRIST: 15,    R_WRIST: 16,
  L_HIP: 23,      R_HIP: 24,
  L_KNEE: 25,     R_KNEE: 26,
  L_ANKLE: 27,    R_ANKLE: 28,
  L_HEEL: 29,     R_HEEL: 30,
}

// Conexiones del esqueleto para dibujar
const SKELETON_CONNECTIONS: [number, number][] = [
  [LM.NOSE, LM.L_SHOULDER], [LM.NOSE, LM.R_SHOULDER],
  [LM.L_SHOULDER, LM.R_SHOULDER],
  [LM.L_SHOULDER, LM.L_ELBOW], [LM.L_ELBOW, LM.L_WRIST],
  [LM.R_SHOULDER, LM.R_ELBOW], [LM.R_ELBOW, LM.R_WRIST],
  [LM.L_SHOULDER, LM.L_HIP], [LM.R_SHOULDER, LM.R_HIP],
  [LM.L_HIP, LM.R_HIP],
  [LM.L_HIP, LM.L_KNEE], [LM.L_KNEE, LM.L_ANKLE],
  [LM.R_HIP, LM.R_KNEE], [LM.R_KNEE, LM.R_ANKLE],
  [LM.L_ANKLE, LM.L_HEEL], [LM.R_ANKLE, LM.R_HEEL],
]

function angleBetween(
  a: { x: number; y: number },
  b: { x: number; y: number },
  c: { x: number; y: number }
): number {
  const ab = { x: a.x - b.x, y: a.y - b.y }
  const cb = { x: c.x - b.x, y: c.y - b.y }
  const dot = ab.x * cb.x + ab.y * cb.y
  const mag = Math.sqrt(ab.x ** 2 + ab.y ** 2) * Math.sqrt(cb.x ** 2 + cb.y ** 2)
  if (mag === 0) return 0
  return Math.round((Math.acos(Math.max(-1, Math.min(1, dot / mag))) * 180) / Math.PI)
}

function evaluateExercise(id: string, a: PoseAngles): { correcto: boolean; mensaje: string; score: number } {
  switch (id) {
    case 'flexion-codo': {
      const codo = a.codo_izq ?? a.codo_der
      if (codo === null) return { correcto: false, mensaje: 'Colócate de frente a la cámara', score: 0 }
      if (codo < 50)  return { correcto: true,  mensaje: `✓ ¡Excelente flexión! (${codo}°) Extiende lentamente`, score: 100 }
      if (codo < 100) return { correcto: true,  mensaje: `↓ Flexiona un poco más el codo (${codo}°)`, score: 70 }
      return { correcto: false, mensaje: `↓ Dobla el codo más — ahora en ${codo}°, meta < 90°`, score: 30 }
    }
    case 'sentadilla': {
      const rod = a.rodilla_izq ?? a.rodilla_der
      if (rod === null) return { correcto: false, mensaje: 'Colócate de perfil a la cámara', score: 0 }
      if (rod >= 80 && rod <= 105) return { correcto: true,  mensaje: `✓ ¡Ángulo perfecto! (${rod}°) Mantén`, score: 100 }
      if (rod > 105 && rod < 140)  return { correcto: true,  mensaje: `↓ Baja un poco más (${rod}°)`, score: 65 }
      if (rod < 80)                return { correcto: false, mensaje: `↑ Sube un poco — no bajes tanto (${rod}°)`, score: 45 }
      return { correcto: false, mensaje: 'Dobla las rodillas para la sentadilla', score: 20 }
    }
    case 'rotacion-hombro': {
      const hom = a.hombro_izq ?? a.hombro_der
      if (hom === null) return { correcto: false, mensaje: 'Muestra los brazos a la cámara', score: 0 }
      return { correcto: true, mensaje: `↻ Continúa el movimiento circular — ${hom}°`, score: 85 }
    }
    case 'extension-lumbar': {
      const col = a.columna ?? a.cadera_izq ?? a.cadera_der
      if (col === null) return { correcto: false, mensaje: 'Colócate de perfil a la cámara', score: 0 }
      if (col > 160) return { correcto: true,  mensaje: `✓ Buena extensión (${col}°) — mantén 2s`, score: 100 }
      return { correcto: false, mensaje: `Extiende la espalda más — ángulo: ${col}°`, score: 40 }
    }
    case 'equilibrio-monopodal': {
      const rod = a.rodilla_izq ?? a.rodilla_der
      if (rod === null) return { correcto: false, mensaje: 'Muéstrate completo a la cámara', score: 0 }
      return { correcto: true, mensaje: '✓ Mantén el equilibrio — vista al frente', score: 90 }
    }
    case 'respiracion':
      return { correcto: true, mensaje: 'Inhala 4s... Exhala 6s... Repite', score: 100 }
    default:
      return { correcto: true, mensaje: 'Sigue el ejercicio indicado', score: 70 }
  }
}

function drawSkeleton(
  canvas: HTMLCanvasElement,
  lm: { x: number; y: number; z: number; visibility?: number }[],
  correcto: boolean
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  const W = canvas.width
  const H = canvas.height
  const lineColor = correcto ? 'rgba(74, 222, 128, 0.9)' : 'rgba(248, 113, 113, 0.9)'
  const dotColor  = correcto ? 'rgba(34, 197, 94, 1)'    : 'rgba(239, 68, 68, 1)'

  // Líneas de conexión
  ctx.lineWidth = 3
  ctx.strokeStyle = lineColor
  ctx.lineCap = 'round'
  for (const [i, j] of SKELETON_CONNECTIONS) {
    const a = lm[i], b = lm[j]
    if (!a || !b) continue
    if ((a.visibility ?? 1) < 0.3 || (b.visibility ?? 1) < 0.3) continue
    ctx.beginPath()
    ctx.moveTo(a.x * W, a.y * H)
    ctx.lineTo(b.x * W, b.y * H)
    ctx.stroke()
  }

  // Puntos articulares
  for (const pt of lm) {
    if ((pt.visibility ?? 1) < 0.3) continue
    ctx.beginPath()
    ctx.arc(pt.x * W, pt.y * H, 5, 0, Math.PI * 2)
    ctx.fillStyle = dotColor
    ctx.fill()
    ctx.strokeStyle = 'white'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
}

export function usePoseDetection(ejercicioId: string) {
  const [feedback, setFeedback] = useState<PoseFeedback>({
    correcto: false,
    mensaje: 'Inicia la sesión para comenzar',
    angulos: {
      codo_izq: null, codo_der: null, rodilla_izq: null, rodilla_der: null,
      hombro_izq: null, hombro_der: null, cadera_izq: null, cadera_der: null,
      tobillo_izq: null, tobillo_der: null, columna: null,
    },
    score: 0,
  })
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const poseLandmarkerRef = useRef<any>(null)
  const animRef = useRef<number | null>(null)
  const lastVideoTimeRef = useRef(-1)

  const cargarModelo = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      const { PoseLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision')
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      )
      poseLandmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO' as RunningMode,
        numPoses: 1,
      })
    } catch (e) {
      console.error('[MediaPipe]', e)
      setError('No se pudo cargar el modelo de IA. Verifica tu conexión a internet.')
    } finally {
      setCargando(false)
    }
  }, [])

  const iniciarDeteccion = useCallback((
    video: HTMLVideoElement,
    canvas: HTMLCanvasElement,
    onFrame: (f: Record<string, unknown>) => void
  ) => {
    if (!poseLandmarkerRef.current) return

    function loop() {
      if (!poseLandmarkerRef.current || !video || video.paused) return
      const now = performance.now()

      if (video.currentTime !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = video.currentTime
        const results = poseLandmarkerRef.current.detectForVideo(video, now)

        if (results.landmarks?.length > 0) {
          const lm = results.landmarks[0]

          const angles: PoseAngles = {
            codo_izq:    angleBetween(lm[LM.L_SHOULDER], lm[LM.L_ELBOW], lm[LM.L_WRIST]),
            codo_der:    angleBetween(lm[LM.R_SHOULDER], lm[LM.R_ELBOW], lm[LM.R_WRIST]),
            hombro_izq:  angleBetween(lm[LM.L_HIP],      lm[LM.L_SHOULDER], lm[LM.L_ELBOW]),
            hombro_der:  angleBetween(lm[LM.R_HIP],      lm[LM.R_SHOULDER], lm[LM.R_ELBOW]),
            rodilla_izq: angleBetween(lm[LM.L_HIP],  lm[LM.L_KNEE], lm[LM.L_ANKLE]),
            rodilla_der: angleBetween(lm[LM.R_HIP],  lm[LM.R_KNEE], lm[LM.R_ANKLE]),
            cadera_izq:  angleBetween(lm[LM.L_SHOULDER], lm[LM.L_HIP], lm[LM.L_KNEE]),
            cadera_der:  angleBetween(lm[LM.R_SHOULDER], lm[LM.R_HIP], lm[LM.R_KNEE]),
            tobillo_izq: angleBetween(lm[LM.L_KNEE], lm[LM.L_ANKLE], lm[LM.L_HEEL]),
            tobillo_der: angleBetween(lm[LM.R_KNEE], lm[LM.R_ANKLE], lm[LM.R_HEEL]),
            columna:     angleBetween(lm[LM.L_SHOULDER], lm[LM.L_HIP], lm[LM.L_KNEE]),
          }

          const eval_ = evaluateExercise(ejercicioId, angles)
          const fb: PoseFeedback = { ...eval_, angulos: angles }
          setFeedback(fb)

          // Dibujar esqueleto sobre el canvas
          drawSkeleton(canvas, lm, eval_.correcto)

          const calidad = eval_.score >= 80 ? 'buena' : eval_.score >= 50 ? 'regular' : 'deficiente'

          onFrame({
            timestamp_ms: Math.round(now),
            angulo_codo_izq:    angles.codo_izq,
            angulo_codo_der:    angles.codo_der,
            angulo_hombro_izq:  angles.hombro_izq,
            angulo_hombro_der:  angles.hombro_der,
            angulo_rodilla_izq: angles.rodilla_izq,
            angulo_rodilla_der: angles.rodilla_der,
            angulo_cadera_izq:  angles.cadera_izq,
            angulo_cadera_der:  angles.cadera_der,
            angulo_tobillo_izq: angles.tobillo_izq,
            angulo_tobillo_der: angles.tobillo_der,
            angulo_columna:     angles.columna,
            movimiento_correcto: eval_.correcto,
            score_postura:       eval_.score,
            retroalimentacion:   eval_.mensaje,
            calidad_postura:     calidad,
          })
        } else {
          // Sin persona detectada — limpiar canvas
          const ctx = canvas.getContext('2d')
          ctx?.clearRect(0, 0, canvas.width, canvas.height)
        }
      }
      animRef.current = requestAnimationFrame(loop)
    }

    loop()
  }, [ejercicioId])

  const detener = useCallback(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current)
  }, [])

  useEffect(() => () => { if (animRef.current) cancelAnimationFrame(animRef.current) }, [])

  return { feedback, cargando, error, cargarModelo, iniciarDeteccion, detener }
}
