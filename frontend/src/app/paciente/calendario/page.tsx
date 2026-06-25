export default function CalendarioPage() {
  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Mi Calendario</h1>
      <p className="text-slate-500 mb-8">Tus citas y sesiones programadas.</p>
      <div className="bg-white rounded-2xl border shadow-sm p-8 text-center text-slate-400">
        <p className="text-lg">No tienes citas programadas.</p>
        <p className="text-sm mt-2">Tu fisioterapeuta agendará citas contigo.</p>
      </div>
    </div>
  )
}
