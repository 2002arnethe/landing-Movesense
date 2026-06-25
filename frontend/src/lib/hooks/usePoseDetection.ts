'use client'
/**
 * Hook para detección de pose con MediaPipe Tasks Vision.
 * Calcula ángulos articulares y emite feedback por ejercicio.
 */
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
}

export interface PoseFeedback {
  correcto: boolean
  mensaje: string
  angulos: PoseAngles
  score: number // 0-100
}

type RunningMode = 'IMAGE' | 'VIDEO'

// Índices de landmarks de MediaPipe Pose (33 puntos)
const LM = {
  NOSE: 0,
  L_SHOULDER: 11, R_SHOULDER: 12,
  L_ELBOW: 13,    R_ELBOW: 14,
  L_WRIST: 15,    R_WRIST: 16,
  L_HIP: 23,      R_HIP: 24,
  L_KNEE: 25,     R_KNEE: 26,
  L_ANKLE: 27,    R_ANKLE: 28,
}

function angleBetween(
  a: { x: number; y: number },
  b: { x: number; y: number },
  c: { x: number; y: number }
): number {
  const ab = { x: a.x - b.x, y: a.y - b.y }
  const cb = { x: c.x - b.x, y: c.y - b.y }
  const dot = ab.x * cb.x + ab.y * cb.y
  const magAB = Math.sqrt(ab.x ** 2 + ab.y ** 2)
  const magCB = Math.sqrt(cb.x ** 2 + cb.y ** 2)
  if (magAB === 0 || magCB === 0) return 0
  return Math.round((Math.acos(Math.max(-1, Math.min(1, dot / (magAB * magCB)))) * 180) / Math.PI)
}

function evaluateExercise(ejercicioId: string, angles: PoseAngles): { correcto: boolean; mensaje: string; score: number } {
  switch (ejercicioId) {
    case 'flexion-codo': {
      const codo = angles.codo_izq ?? angles.codo_der
      if (codo === null) return { correcto: false, mensaje: 'Colócate de frente a la cámara', score: 0 }
      if (codo < 50) return { correcto: true, mensaje: '✓ ¡Buena flexión! Ahora extiende lentamente', score: 100 }
      if (codo < 100) return { correcto: true, mensaje: '↓ Flexiona un poco más el codo', score: 70 }
      return { correcto: false, mensaje: '↓ Dobla el codo — ángulo actual: ' + codo + '°', score: 30 }
    }
    case 'sentadilla': {
      const rodilla = angles.rodilla_izq ?? angles.rodilla_der
      if (rodilla === null) return { correcto: false, mensaje: 'Colócate de perfil a la cámara', score: 0 }
      if (rodilla >= 80 && rodilla <= 100) return { correcto: true, mensaje: '✓ ¡Ángulo perfecto! Mantén la posición', score: 100 }
      if (rodilla > 100 && rodilla < 130) return { correcto: true, mensaje: '↓ Baja un poco más', score: 60 }
      if (rodilla < 80) return { correcto: false, mensaje: '↑ Sube un poco — no bajes tanto', score: 50 }
      return { correcto: false, mensaje: 'Dobla las rodillas para hacer la sentadilla', score: 20 }
    }
    case 'rotacion-hombro': {
      const hombro = angles.hombro_izq ?? angles.hombro_der
      if (hombro === null) return { correcto: false, mensaje: 'Muestra los brazos a la cámara', score: 0 }
      return { correcto: true, mensaje: `↻ Continúa el movimiento circular — ${hombro}°`, score: 80 }
    }
    case 'extension-lumbar': {
      const cadera = angles.cadera_izq ?? angles.cadera_der
      if (cadera === null) return { correcto: false, mensaje: 'Colócate de perfil a la cámara', score: 0 }
      if (cadera > 160) return { correcto: true, mensaje: '✓ Buena extensión — mantén 2 segundos', score: 100 }
      return { correcto: false, mensaje: `Extiende la espalda — ángulo actual: ${cadera}°`, score: 40 }
    }
    case 'equilibrio-monopodal': {
      const rodilla = angles.rodilla_izq ?? angles.rodilla_der
      if (rodilla === null) return { correcto: false, mensaje: 'Muéstrate completo a la cámara', score: 0 }
      return { correcto: true, mensaje: '✓ Mantén el equilibrio — vista al frente', score: 90 }
    }
    case 'respiracion':
      return { correcto: true, mensaje: 'Inhala 4s... Exhala 6s... Repite', score: 100 }
    default:
      return { correcto: true, mensaje: 'Sigue el ejercicio', score: 70 }
  }
}

export function usePoseDetection(ejercicioId: string) {
  const [feedback, setFeedback] = useState<PoseFeedback>({
    correcto: false,
    mensaje: 'Inicia la sesión para comenzar',
    angulos: { codo_izq: null, codo_der: null, rodilla_izq: null, rodilla_der: null, hombro_izq: null, hombro_der: null, cadera_izq: null, cadera_der: null },
    score: 0,
  })
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const poseLandmarkerRef = useRef<any>(null)
  const animRef = useRef<number | null>(null)
  const lastVideoTimeRef = useRef(-1)

  const cargarModelo = useCallback(async () => {
    setCargando(true)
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
      setError('No se pudo cargar el modelo de IA. Verifica tu conexión a internet.')
      console.error('[MediaPipe]', e)
    } finally {
      setCargando(false)
    }
  }, [])

  const iniciarDeteccion = useCallback((video: HTMLVideoElement, onFrame: (f: Record<string, unknown>) => void) => {
    if (!poseLandmarkerRef.current) return

    function loop() {
      if (!poseLandmarkerRef.current || !video || video.paused) return
      const now = performance.now()
      if (video.currentTime !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = video.currentTime
        const results = poseLandmarkerRef.current.detectForVideo(video, now)

        if (results.landmarks && results.landmarks.length > 0) {
          const lm = results.landmarks[0]
          const angles: PoseAngles = {
            codo_izq:   angleBetween(lm[LM.L_SHOULDER], lm[LM.L_ELBOW], lm[LM.L_WRIST]),
            codo_der:   angleBetween(lm[LM.R_SHOULDER], lm[LM.R_ELBOW], lm[LM.R_WRIST]),
            hombro_izq: angleBetween(lm[LM.L_HIP],      lm[LM.L_SHOULDER], lm[LM.L_ELBOW]),
            hombro_der: angleBetween(lm[LM.R_HIP],      lm[LM.R_SHOULDER], lm[LM.R_ELBOW]),
            rodilla_izq: angleBetween(lm[LM.L_HIP],  lm[LM.L_KNEE], lm[LM.L_ANKLE]),
            rodilla_der: angleBetween(lm[LM.R_HIP],  lm[LM.R_KNEE], lm[LM.R_ANKLE]),
            cadera_izq:  angleBetween(lm[LM.L_SHOULDER], lm[LM.L_HIP], lm[LM.L_KNEE]),
            cadera_der:  angleBetween(lm[LM.R_SHOULDER], lm[LM.R_HIP], lm[LM.R_KNEE]),
          }

          const eval_ = evaluateExercise(ejercicioId, angles)
          const fb: PoseFeedback = { ...eval_, angulos: angles }
          setFeedback(fb)

          onFrame({
            angulo_codo_izq: angles.codo_izq,
            angulo_codo_der: angles.codo_der,
            angulo_rodilla_izq: angles.rodilla_izq,
            angulo_rodilla_der: angles.rodilla_der,
            angulo_hombro_izq: angles.hombro_izq,
            angulo_hombro_der: angles.hombro_der,
            angulo_cadera_izq: angles.cadera_izq,
            angulo_cadera_der: angles.cadera_der,
            movimiento_correcto: eval_.correcto,
            score_postura: eval_.score,
            retroalimentacion: eval_.mensaje,
            calidad_postura: eval_.score >= 80 ? 'buena' : eval_.score >= 50 ? 'aceptable' : 'mala',
          })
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
