export default function BibliotecaPage() {
  const ejercicios = [
    { nombre: 'Flexión de codo', categoria: 'Miembro Superior', nivel: 2, duracion: 45 },
    { nombre: 'Sentadilla asistida', categoria: 'Miembro Inferior', nivel: 3, duracion: 60 },
    { nombre: 'Rotación de hombro', categoria: 'Miembro Superior', nivel: 1, duracion: 30 },
    { nombre: 'Extensión lumbar', categoria: 'Columna', nivel: 2, duracion: 40 },
    { nombre: 'Equilibrio monopodal', categoria: 'Equilibrio', nivel: 3, duracion: 30 },
    { nombre: 'Respiración diafragmática', categoria: 'Respiratorio', nivel: 1, duracion: 120 },
  ]

  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Biblioteca de Ejercicios</h1>
      <p className="text-slate-500 mb-8">Explora todos los ejercicios disponibles para tu recuperación.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ejercicios.map((ej) => (
          <div key={ej.nombre} className="bg-white rounded-2xl border shadow-sm p-6 hover:shadow-md transition-shadow">
            <span className="text-xs font-semibold bg-violet-100 text-violet-700 px-2 py-1 rounded-full">
              {ej.categoria}
            </span>
            <h3 className="font-semibold text-slate-800 mt-3 mb-1">{ej.nombre}</h3>
            <p className="text-sm text-slate-500">Duración: {ej.duracion}s · Nivel {ej.nivel}/5</p>
            <button className="mt-4 w-full bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold py-2 rounded-xl transition-colors">
              Ver ejercicio
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
