/**
 * Server Component: obtiene los KPIs del dashboard del terapeuta directamente.
 */
import { AlertTriangle, CheckCircle2, Users } from "lucide-react";

interface KPICardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  color: string;
  Icon: React.ElementType;
}

function KPICard({ label, value, sublabel, color, Icon }: KPICardProps) {
  return (
    <div className={`rounded-2xl p-6 ${color} flex items-start gap-4`}>
      <div className="p-3 bg-white/50 rounded-xl">
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-3xl font-bold">{value}</p>
        <p className="font-semibold mt-0.5">{label}</p>
        {sublabel && <p className="text-sm opacity-70 mt-1">{sublabel}</p>}
      </div>
    </div>
  );
}

async function fetchDashboard(terapeutaId: string) {
  const res = await fetch(
    `${process.env.INTERNAL_API_URL}/api/v1/terapeuta/dashboard`,
    {
      headers: { "x-internal-service": "frontend", "x-user-id": terapeutaId },
      next: { revalidate: 60 },
    }
  );
  if (!res.ok) return null;
  return res.json();
}

export async function TherapistKPICards({ terapeutaId }: { terapeutaId: string }) {
  const data = await fetchDashboard(terapeutaId);

  const kpis = [
    {
      label: "Pacientes Activos",
      value: data?.pacientes_activos ?? "–",
      color: "bg-blue-100 text-blue-800",
      Icon: Users,
      sublabel: "Bajo tu cuidado",
    },
    {
      label: "Alertas de Inactividad",
      value: data?.alertas_inactividad ?? "–",
      color: data?.alertas_inactividad > 0 ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800",
      Icon: AlertTriangle,
      sublabel: "Sin sesión en +3 días",
    },
    {
      label: "Cumplimiento Semanal",
      value: data ? `${data.tasa_cumplimiento_semanal_pct}%` : "–",
      color: "bg-emerald-100 text-emerald-800",
      Icon: CheckCircle2,
      sublabel: "Efectividad promedio",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {kpis.map((kpi) => (
        <KPICard key={kpi.label} {...kpi} />
      ))}
    </div>
  );
}
