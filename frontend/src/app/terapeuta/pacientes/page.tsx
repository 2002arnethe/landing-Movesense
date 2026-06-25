'use client'
import { useEffect, useState } from 'react'

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

function getToken() {
  if (typeof document === 'undefined') return ''
  return document.cookie.match(/(?:^|;\s*)access_token=([^;]+)/)?.[1] ?? ''
}

interface Sesion {
  sesion_id: string
  paciente_nombre: string
  fecha: string
  duracion_seg: number | null
  porcentaje_completado: number | null
  repeticiones_correctas: number | null
  score_postura_promedio: number | null
  efectividad_pct: number | null
  rom_maximo: Record<string, number> | null
}

function ScoreBadge({ score }: { score: number | null }) {
  if (score === null) return <span className="text-slate-400 text-sm">—</span>
  const color = score >= 80 ? 'bg-green-100 text-green-700' : score >= 50 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
  return <span className={`text-xs font-semibold px-2 py-1 rounded-full ${color}`}>{Math.round(score)}%</span>
}

export default function PacientesPage() {
  const [sesiones, setSesiones] = useState<Sesion[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`${BASE}/terapeuta/mis-pacientes/sesiones-recientes`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
      .then(r => {
        if (!r.ok) throw new Error(`Error ${r.status}`)
        return r.json()
      })
      .then(data => setSesiones(data.sesiones ?? []))
      .catch(e => setError(e.message))
      .finally(() => setCargando(false))
  }, [])

  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Sesiones de Pacientes</h1>
      <p className="text-slate-500 mb-8">Revisa el rendimiento y adherencia de tus pacientes en tiempo real.</p>

      {cargando && (
        <div className="bg-white rounded-2xl border shadow-sm p-8 text-center text-slate-400">Cargando sesiones...</div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-red-600 text-sm mb-4">{error}</div>
      )}

      {!cargando && !error && sesiones.length === 0 && (
        <div className="bg-white rounded-2xl border shadow-sm p-10 text-center text-slate-400">
          <p className="text-lg mb-2">Sin sesiones registradas aún.</p>
          <p className="text-sm">Cuando tus pacientes completen ejercicios, los datos aparecerán aquí con ángulos articulares y scores de postura.</p>
        </div>
      )}

      {!cargando && sesiones.length > 0 && (
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="text-left px-5 py-3 text-slate-500 font-semibold">Paciente</th>
                <th className="text-left px-5 py-3 text-slate-500 font-semibold">Fecha</th>
                <th className="text-center px-4 py-3 text-slate-500 font-semibold">Duración</th>
                <th className="text-center px-4 py-3 text-slate-500 font-semibold">Reps. correctas</th>
                <th className="text-center px-4 py-3 text-slate-500 font-semibold">Score postura</th>
                <th className="text-center px-4 py-3 text-slate-500 font-semibold">Completado</th>
                <th className="text-left px-4 py-3 text-slate-500 font-semibold">ROM máximo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sesiones.map(s => (
                <tr key={s.sesion_id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-4 font-medium text-slate-800">{s.paciente_nombre}</td>
                  <td className="px-5 py-4 text-slate-500">
                    {new Date(s.fecha).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="px-4 py-4 text-center text-slate-600">
                    {s.duracion_seg ? `${Math.floor(s.duracion_seg / 60)}m ${s.duracion_seg % 60}s` : '—'}
                  </td>
                  <td className="px-4 py-4 text-center">
                    {s.repeticiones_correctas !== null
                      ? <span className="font-bold text-blue-600">{s.repeticiones_correctas}</span>
                      : <span className="text-slate-400">—</span>}
                  </td>
                  <td className="px-4 py-4 text-center"><ScoreBadge score={s.score_postura_promedio} /></td>
                  <td className="px-4 py-4 text-center">
                    {s.porcentaje_completado !== null
                      ? <span className={`text-xs font-semibold px-2 py-1 rounded-full ${s.porcentaje_completado >= 80 ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                          {s.porcentaje_completado}%
                        </span>
                      : <span className="text-slate-400">—</span>}
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-500">
                    {s.rom_maximo
                      ? Object.entries(s.rom_maximo).slice(0, 3).map(([k, v]) => (
                          <span key={k} className="mr-2 inline-block">{k.replace('angulo_', '').replace('_', ' ')}: <strong>{Math.round(v)}°</strong></span>
                        ))
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
