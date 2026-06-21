/**
 * Panel de Analítica Avanzada — vista por paciente.
 * Muestra evolución del ROM, scores de postura y efectividad por sesión.
 */
import { requireRole } from "@/lib/auth/session";
import { RomEvolutionChart } from "@/components/terapeuta/RomEvolutionChart";
import { SessionHistoryTable } from "@/components/terapeuta/SessionHistoryTable";

interface Props {
  params: { pacienteId: string };
}

async function fetchAnalitica(terapeutaId: string, pacienteId: string) {
  const res = await fetch(
    `${process.env.INTERNAL_API_URL}/api/v1/terapeuta/pacientes/${pacienteId}/analitica`,
    {
      headers: { "x-internal-service": "frontend", "x-user-id": terapeutaId },
      next: { revalidate: 30 },
    }
  );
  if (!res.ok) throw new Error("No se pudo cargar la analítica.");
  return res.json();
}

export default async function AnaliticaPacientePage({ params }: Props) {
  const user = await requireRole("fisioterapeuta");
  const data = await fetchAnalitica(user.id, params.pacienteId);

  return (
    <main className="min-h-screen bg-slate-50 p-6 lg:p-10">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Analítica Avanzada</h1>
        <p className="text-slate-500">Evolución del paciente · últimas 30 sesiones</p>
      </header>

      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-2xl p-6 shadow-sm border">
          <h2 className="font-semibold text-slate-700 mb-4">Evolución del Rango de Movimiento (ROM)</h2>
          <RomEvolutionChart sesiones={data.evolucion_sesiones} />
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border">
          <h2 className="font-semibold text-slate-700 mb-4">Score de Postura y Efectividad</h2>
          <RomEvolutionChart sesiones={data.evolucion_sesiones} mode="postura" />
        </div>
      </section>

      <div className="bg-white rounded-2xl p-6 shadow-sm border">
        <h2 className="font-semibold text-slate-700 mb-4">Historial de Sesiones</h2>
        <SessionHistoryTable sesiones={data.evolucion_sesiones} />
      </div>
    </main>
  );
}
