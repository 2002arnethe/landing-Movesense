export default function ProgresoPage() {
  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Mi Progreso</h1>
      <p className="text-slate-500 mb-8">Análisis de tu rendimiento y métricas de postura.</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Sesiones completadas', value: '0', color: 'bg-violet-50 text-violet-700' },
          { label: 'Efectividad promedio', value: '—', color: 'bg-emerald-50 text-emerald-700' },
          { label: 'Días activos', value: '0', color: 'bg-blue-50 text-blue-700' },
        ].map(kpi => (
          <div key={kpi.label} className={`rounded-2xl p-6 ${kpi.color}`}>
            <p className="text-3xl font-bold">{kpi.value}</p>
            <p className="font-medium mt-1">{kpi.label}</p>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-2xl border shadow-sm p-8 text-center text-slate-400">
        <p>Completa tu primera sesión para ver tu progreso aquí.</p>
      </div>
    </div>
  )
}
