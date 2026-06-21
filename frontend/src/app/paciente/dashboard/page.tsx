import { requireRole } from "@/lib/auth/session";
import { DashboardGreeting } from "@/components/paciente/DashboardGreeting";
import { ProgressIndicators } from "@/components/paciente/ProgressIndicators";
import { ModuleGrid } from "@/components/paciente/ModuleGrid";

export default async function PacienteDashboardPage() {
  // Server-side RBAC: redirige si no es paciente
  const user = await requireRole("paciente");

  return (
    <main className="min-h-screen bg-slate-50 p-6 lg:p-10">
      <DashboardGreeting nombre={user.nombre} />
      <ProgressIndicators pacienteId={user.id} />
      <ModuleGrid />
    </main>
  );
}
