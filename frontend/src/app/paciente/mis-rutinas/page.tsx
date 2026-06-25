export default function MisRutinasPage() {
  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Mis Rutinas</h1>
      <p className="text-slate-500 mb-8">Rutinas asignadas por tu fisioterapeuta.</p>
      <div className="bg-white rounded-2xl border shadow-sm p-8 text-center text-slate-400">
        <p className="text-lg">No tienes rutinas asignadas aún.</p>
        <p className="text-sm mt-2">Tu fisioterapeuta te asignará rutinas personalizadas.</p>
      </div>
    </div>
  )
}
