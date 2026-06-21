"use client";
import { CheckCircle, XCircle, AlertTriangle } from "lucide-react";

interface FeedbackState {
  mensaje: string;
  calidad: "excelente" | "buena" | "regular" | "deficiente" | null;
  score: number | null;
  correctas: number;
  total: number;
  angulos: Record<string, number>;
}

const QUALITY_CONFIG = {
  excelente: { color: "text-green-400", bg: "bg-green-900/40", Icon: CheckCircle },
  buena: { color: "text-blue-400", bg: "bg-blue-900/40", Icon: CheckCircle },
  regular: { color: "text-amber-400", bg: "bg-amber-900/40", Icon: AlertTriangle },
  deficiente: { color: "text-red-400", bg: "bg-red-900/40", Icon: XCircle },
};

export function MovementFeedback({ feedback }: { feedback: FeedbackState }) {
  const quality = feedback.calidad ? QUALITY_CONFIG[feedback.calidad] : null;
  const Icon = quality?.Icon ?? AlertTriangle;
  const efectividad = feedback.total > 0 ? Math.round((feedback.correctas / feedback.total) * 100) : 0;

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Score de postura */}
      <div className={`rounded-2xl p-6 ${quality?.bg ?? "bg-gray-800"}`}>
        <div className="flex items-center gap-3 mb-2">
          <Icon className={`w-6 h-6 ${quality?.color ?? "text-gray-400"}`} />
          <span className={`font-bold text-xl ${quality?.color ?? "text-gray-400"}`}>
            {feedback.calidad?.toUpperCase() ?? "ESPERANDO..."}
          </span>
        </div>
        {feedback.score !== null && (
          <div className="mt-2">
            <div className="flex justify-between text-sm text-gray-300 mb-1">
              <span>Score de postura</span>
              <span>{feedback.score.toFixed(0)}%</span>
            </div>
            <div className="h-3 rounded-full bg-gray-700 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  feedback.score >= 85 ? "bg-green-500" :
                  feedback.score >= 70 ? "bg-blue-500" :
                  feedback.score >= 50 ? "bg-amber-500" : "bg-red-500"
                }`}
                style={{ width: `${feedback.score}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Retroalimentación textual */}
      <div className="rounded-2xl bg-gray-800 p-6">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-2">
          Retroalimentación IA
        </h3>
        <p className="text-white text-base leading-relaxed">
          {feedback.mensaje || "Inicia tu sesión para recibir retroalimentación en tiempo real."}
        </p>
      </div>

      {/* Ángulos actuales */}
      {Object.keys(feedback.angulos).length > 0 && (
        <div className="rounded-2xl bg-gray-800 p-6">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
            Ángulos Articulares
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(feedback.angulos).map(([key, val]) => (
              <div key={key} className="bg-gray-700 rounded-lg px-3 py-2">
                <p className="text-xs text-gray-400 truncate">{key.replace("angulo_", "").replace("_", " ")}</p>
                <p className="text-white font-mono font-bold">{val.toFixed(1)}°</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Contador de repeticiones */}
      <div className="rounded-2xl bg-gray-800 p-6 flex justify-around text-center">
        <div>
          <p className="text-3xl font-bold text-white">{feedback.correctas}</p>
          <p className="text-xs text-gray-400 mt-1">Correctas</p>
        </div>
        <div className="w-px bg-gray-700" />
        <div>
          <p className="text-3xl font-bold text-white">{feedback.total}</p>
          <p className="text-xs text-gray-400 mt-1">Total</p>
        </div>
        <div className="w-px bg-gray-700" />
        <div>
          <p className="text-3xl font-bold text-emerald-400">{efectividad}%</p>
          <p className="text-xs text-gray-400 mt-1">Efectividad</p>
        </div>
      </div>
    </div>
  );
}
