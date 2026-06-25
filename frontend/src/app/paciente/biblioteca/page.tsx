'use client'
import { useRouter } from 'next/navigation'

const EJERCICIOS = [
  { id: 'flexion-codo', nombre: 'Flexión de codo', categoria: 'Miembro Superior', nivel: 2, duracion: 45, descripcion: 'Flexiona y extiende el codo lentamente. Mantén el codo pegado al cuerpo.' },
  { id: 'sentadilla', nombre: 'Sentadilla asistida', categoria: 'Miembro Inferior', nivel: 3, duracion: 60, descripcion: 'Baja hasta 90° de rodilla. Mantén la espalda recta y rodillas sobre los pies.' },
  { id: 'rotacion-hombro', nombre: 'Rotación de hombro', categoria: 'Miembro Superior', nivel: 1, duracion: 30, descripcion: 'Realiza círculos con el hombro hacia adelante y atrás de forma controlada.' },
  { id: 'extension-lumbar', nombre: 'Extensión lumbar', categoria: 'Columna', nivel: 2, duracion: 40, descripcion: 'De pie, extiende suavemente la columna hacia atrás. Evita forzar el movimiento.' },
  { id: 'equilibrio-monopodal', nombre: 'Equilibrio monopodal', categoria: 'Equilibrio', nivel: 3, duracion: 30, descripcion: 'Mantente sobre un pie. Usa una pared como apoyo si es necesario.' },
  { id: 'respiracion', nombre: 'Respiración diafragmática', categoria: 'Respiratorio', nivel: 1, duracion: 120, descripcion: 'Inhala profundo inflando el abdomen. Exhala lentamente por la boca.' },
]

const CATEGORIA_COLOR: Record<string, string> = {
  'Miembro Superior': 'bg-blue-100 text-blue-700',
  'Miembro Inferior': 'bg-green-100 text-green-700',
  'Columna': 'bg-orange-100 text-orange-700',
  'Equilibrio': 'bg-purple-100 text-purple-700',
  'Respiratorio': 'bg-teal-100 text-teal-700',
}

export default function BibliotecaPage() {
  const router = useRouter()

  function iniciarEjercicio(id: string) {
    router.push(`/paciente/sesion?ejercicio=${id}`)
  }

  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Biblioteca de Ejercicios</h1>
      <p className="text-slate-500 mb-8">Explora todos los ejercicios disponibles para tu recuperación.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {EJERCICIOS.map((ej) => (
          <div key={ej.id} className="bg-white rounded-2xl border shadow-sm p-6 hover:shadow-md transition-shadow flex flex-col">
            <span className={`text-xs font-semibold px-2 py-1 rounded-full w-fit ${CATEGORIA_COLOR[ej.categoria] ?? 'bg-violet-100 text-violet-700'}`}>
              {ej.categoria}
            </span>
            <h3 className="font-semibold text-slate-800 mt-3 mb-1">{ej.nombre}</h3>
            <p className="text-sm text-slate-500 mb-1">Duración: {ej.duracion}s · Nivel {ej.nivel}/5</p>
            <p className="text-xs text-slate-400 mb-4 flex-1">{ej.descripcion}</p>
            <button
              onClick={() => iniciarEjercicio(ej.id)}
              className="w-full bg-violet-600 hover:bg-violet-700 active:scale-95 text-white text-sm font-semibold py-2.5 rounded-xl transition-all"
            >
              Iniciar ejercicio →
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
