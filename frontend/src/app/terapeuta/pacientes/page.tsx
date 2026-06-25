export default function PacientesPage() {
  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Gestión de Pacientes</h1>
      <p className="text-slate-500 mb-8">Lista y seguimiento clínico de tus pacientes.</p>
      <div className="bg-white rounded-2xl border shadow-sm p-8 text-center text-slate-400">
        <p className="text-lg">No tienes pacientes asignados aún.</p>
        <p className="text-sm mt-2">Los pacientes aparecerán aquí una vez que se establezca la relación clínica.</p>
      </div>
    </div>
  )
}
