import { requireRole } from "@/lib/auth/session";
import { TherapistKPICards } from "@/components/terapeuta/TherapistKPICards";
import { TherapistModuleGrid } from "@/components/terapeuta/TherapistModuleGrid";

export default async function TerapeutaDashboardPage() {
  const user = await requireRole("fisioterapeuta");

  return (
    <main className="min-h-screen bg-slate-50 p-6 lg:p-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800">
          Panel Clínico
        </h1>
        <p className="text-slate-500 mt-1">Bienvenido, {user.nombre}</p>
      </header>

      <TherapistKPICards terapeutaId={user.id} />

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-700 mb-4">Módulos de Gestión</h2>
        <TherapistModuleGrid />
      </section>
    </main>
  );
}
