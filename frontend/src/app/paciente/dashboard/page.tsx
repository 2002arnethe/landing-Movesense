import { requireRole } from "@/lib/auth/session";
import { DashboardGreeting } from "@/components/paciente/DashboardGreeting";
import { ModuleGrid } from "@/components/paciente/ModuleGrid";

export default async function PacienteDashboardPage() {
  const user = await requireRole("paciente");

  return (
    <div className="p-6 lg:p-10">
      <DashboardGreeting nombre={user.nombre} />
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {[
          { label: "Sesiones esta semana", value: "0", color: "bg-violet-50 text-violet-700" },
          { label: "Efectividad promedio", value: "—", color: "bg-emerald-50 text-emerald-700" },
          { label: "Próxima cita", value: "Sin agendar", color: "bg-amber-50 text-amber-700" },
        ].map(kpi => (
          <div key={kpi.label} className={`rounded-2xl p-5 ${kpi.color}`}>
            <p className="text-2xl font-bold">{kpi.value}</p>
            <p className="text-sm font-medium mt-1">{kpi.label}</p>
          </div>
        ))}
      </div>
      <ModuleGrid />
    </div>
  );
}
