/**
 * Server Component — indicadores de progreso del paciente.
 * Diario / Semanal / Total (% sesiones completadas).
 */

interface ProgressRingProps {
  value: number;
  label: string;
  color: string;
}

function ProgressRing({ value, label, color }: ProgressRingProps) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width="96" height="96" viewBox="0 0 96 96">
        <circle cx="48" cy="48" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="8" />
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 48 48)"
          className="transition-all duration-700"
        />
        <text x="48" y="53" textAnchor="middle" className="font-bold" fontSize="18" fill="#1e293b">
          {value}%
        </text>
      </svg>
      <span className="text-sm font-medium text-slate-500">{label}</span>
    </div>
  );
}

async function fetchProgress(pacienteId: string) {
  try {
    const res = await fetch(
      `${process.env.INTERNAL_API_URL}/api/v1/pacientes/${pacienteId}/progreso-resumen`,
      { next: { revalidate: 300 } }
    );
    if (!res.ok) return { diario: 0, semanal: 0, total: 0 };
    return res.json();
  } catch {
    return { diario: 0, semanal: 0, total: 0 };
  }
}

export async function ProgressIndicators({ pacienteId }: { pacienteId: string }) {
  const progreso = await fetchProgress(pacienteId);

  return (
    <div className="bg-white rounded-2xl border shadow-sm p-6">
      <h2 className="text-base font-semibold text-slate-700 mb-6">Tu Progreso</h2>
      <div className="flex justify-around">
        <ProgressRing value={progreso.diario} label="Hoy" color="#8b5cf6" />
        <ProgressRing value={progreso.semanal} label="Esta semana" color="#10b981" />
        <ProgressRing value={progreso.total} label="Total del programa" color="#3b82f6" />
      </div>
    </div>
  );
}
