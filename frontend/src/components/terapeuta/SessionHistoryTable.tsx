"use client";
import Link from "next/link";
import type { EvolucionSesion } from "@/lib/types";

const QUALITY_BADGE: Record<string, string> = {
  excelente: "bg-green-100 text-green-700",
  buena: "bg-blue-100 text-blue-700",
  regular: "bg-amber-100 text-amber-700",
  deficiente: "bg-red-100 text-red-700",
};

function qualityFromScore(score: number | null): string {
  if (!score) return "–";
  if (score >= 85) return "excelente";
  if (score >= 70) return "buena";
  if (score >= 50) return "regular";
  return "deficiente";
}

export function SessionHistoryTable({ sesiones }: { sesiones: EvolucionSesion[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead>
          <tr className="border-b text-slate-500 text-xs uppercase tracking-wide">
            <th className="py-3 pr-4">Fecha</th>
            <th className="py-3 pr-4">Duración</th>
            <th className="py-3 pr-4">Efectividad</th>
            <th className="py-3 pr-4">Calidad Postura</th>
            <th className="py-3 pr-4">Alertas</th>
            <th className="py-3">Detalle</th>
          </tr>
        </thead>
        <tbody>
          {sesiones.map((s) => {
            const quality = qualityFromScore(s.score_postura_promedio);
            return (
              <tr key={s.sesion_id} className="border-b hover:bg-slate-50 transition-colors">
                <td className="py-3 pr-4 text-slate-700">
                  {new Date(s.fecha).toLocaleDateString("es-PE")}
                </td>
                <td className="py-3 pr-4 text-slate-600">
                  {s.duracion_seg ? `${Math.round(s.duracion_seg / 60)} min` : "–"}
                </td>
                <td className="py-3 pr-4 font-semibold text-slate-800">
                  {s.efectividad_pct !== null ? `${s.efectividad_pct.toFixed(1)}%` : "–"}
                </td>
                <td className="py-3 pr-4">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${QUALITY_BADGE[quality] ?? ""}`}>
                    {quality}
                  </span>
                </td>
                <td className="py-3 pr-4">
                  {s.alertas > 0 ? (
                    <span className="text-red-600 font-bold">{s.alertas}</span>
                  ) : (
                    <span className="text-green-600">0</span>
                  )}
                </td>
                <td className="py-3">
                  <Link
                    href={`/terapeuta/sesiones/${s.sesion_id}`}
                    className="text-blue-600 hover:underline text-xs"
                  >
                    Ver reporte →
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
