export default function AgendaPage() {
  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Agenda de Citas</h1>
      <p className="text-slate-500 mb-8">Gestiona tus sesiones sincrónicas y asincrónicas.</p>
      <div className="bg-white rounded-2xl border shadow-sm p-8 text-center text-slate-400">
        <p className="text-lg">No hay citas programadas.</p>
        <p className="text-sm mt-2">Aquí aparecerán las citas con tus pacientes.</p>
      </div>
    </div>
  )
}
