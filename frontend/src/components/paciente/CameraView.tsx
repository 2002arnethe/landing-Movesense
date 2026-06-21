"use client";
/**
 * Captura el stream de la cámara del usuario, aplica detección de pose
 * con MediaPipe en el navegador (WASM) y emite los datos via onFrame.
 */
import { useEffect, useRef, useState } from "react";

interface Props {
  activa: boolean;
  onFrame: (data: Record<string, unknown>) => void;
}

export function CameraView({ activa, onFrame }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activa) return;

    let stream: MediaStream;
    let animId: number;

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: "user" },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        // En producción: inicializar MediaPipe Pose WASM aquí
        // y en el loop de animación llamar a pose.send({ image: videoRef.current })
        // Los resultados se pasan a onFrame() con los ángulos calculados.
        processFrames();
      } catch {
        setError("No se pudo acceder a la cámara. Verifica los permisos.");
      }
    }

    function processFrames() {
      if (!videoRef.current || !canvasRef.current) return;
      const ctx = canvasRef.current.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, 640, 480);
        // Placeholder: en producción MediaPipe procesa el frame
        // y retorna los landmarks para calcular ángulos y llamar a onFrame()
      }
      animId = requestAnimationFrame(processFrames);
    }

    start();

    return () => {
      cancelAnimationFrame(animId);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [activa, onFrame]);

  return (
    <div className="relative w-full aspect-video bg-black">
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
        muted
        playsInline
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full object-cover scale-x-[-1] opacity-70"
        width={640}
        height={480}
      />
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 text-red-400 text-center p-6">
          <p>{error}</p>
        </div>
      )}
      {!activa && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/60 text-gray-300 text-lg">
          Presiona <strong className="mx-1 text-white">Iniciar Sesión</strong> para activar la cámara
        </div>
      )}
    </div>
  );
}
