"use client";
/**
 * Gráfico de evolución del ROM o de score/efectividad.
 * Usa Recharts para renderizado en el cliente.
 */
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { EvolucionSesion } from "@/lib/types";

interface Props {
  sesiones: EvolucionSesion[];
  mode?: "rom" | "postura";
}

const ROM_KEYS = ["angulo_codo_der", "angulo_hombro_der", "angulo_rodilla_der"] as const;
const ROM_COLORS = ["#6366f1", "#10b981", "#f59e0b"];

export function RomEvolutionChart({ sesiones, mode = "rom" }: Props) {
  const data = sesiones.map((s) => ({
    fecha: new Date(s.fecha).toLocaleDateString("es-PE", { month: "short", day: "numeric" }),
    efectividad: s.efectividad_pct,
    postura: s.score_postura_promedio,
    ...(s.rom_maximo
      ? Object.fromEntries(ROM_KEYS.map((k) => [k, s.rom_maximo?.[k] ?? null]))
      : {}),
  }));

  return (
    <ResponsiveContainer width="100%" height={250}>
      <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
        <XAxis dataKey="fecha" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} unit={mode === "rom" ? "°" : "%"} domain={[0, mode === "rom" ? 180 : 100]} />
        <Tooltip formatter={(v: number) => `${v?.toFixed(1)}${mode === "rom" ? "°" : "%"}`} />
        <Legend />
        {mode === "rom"
          ? ROM_KEYS.map((key, i) => (
              <Line
                key={key}
                type="monotone"
                dataKey={key}
                name={key.replace("angulo_", "").replace("_", " ")}
                stroke={ROM_COLORS[i]}
                strokeWidth={2}
                dot={false}
                connectNulls
              />
            ))
          : [
              <Line key="postura" type="monotone" dataKey="postura" name="Score Postura" stroke="#6366f1" strokeWidth={2} dot={false} />,
              <Line key="efect" type="monotone" dataKey="efectividad" name="Efectividad" stroke="#10b981" strokeWidth={2} dot={false} />,
            ]}
      </LineChart>
    </ResponsiveContainer>
  );
}
