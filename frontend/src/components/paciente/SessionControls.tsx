"use client";
import { Loader2, Play, Square } from "lucide-react";

type SessionState = "idle" | "iniciando" | "activa" | "finalizando" | "completada";

interface Props {
  estado: SessionState;
  onIniciar: () => void;
  onFinalizar: () => void;
}

export function SessionControls({ estado, onIniciar, onFinalizar }: Props) {
  return (
    <div className="flex gap-3">
      {(estado === "idle" || estado === "completada") && (
        <button
          onClick={onIniciar}
          className="flex-1 flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 text-white font-semibold py-3 rounded-xl transition-colors"
        >
          <Play className="w-5 h-5" />
          {estado === "completada" ? "Nueva Sesión" : "Iniciar Sesión"}
        </button>
      )}
      {estado === "iniciando" && (
        <button disabled className="flex-1 flex items-center justify-center gap-2 bg-violet-400 text-white font-semibold py-3 rounded-xl">
          <Loader2 className="w-5 h-5 animate-spin" />
          Iniciando...
        </button>
      )}
      {estado === "activa" && (
        <button
          onClick={onFinalizar}
          className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-xl transition-colors"
        >
          <Square className="w-5 h-5" />
          Finalizar Sesión
        </button>
      )}
      {estado === "finalizando" && (
        <button disabled className="flex-1 flex items-center justify-center gap-2 bg-red-400 text-white font-semibold py-3 rounded-xl">
          <Loader2 className="w-5 h-5 animate-spin" />
          Guardando sesión...
        </button>
      )}
    </div>
  );
}
