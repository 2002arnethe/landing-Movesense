'use client'
import { useEffect, useState } from 'react'

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'
function getToken() {
  if (typeof document === 'undefined') return ''
  return document.cookie.match(/(?:^|;\s*)access_token=([^;]+)/)?.[1] ?? ''
}
function apiFetch(path: string) {
  return fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
  })
}

interface Sesion {
  sesion_id: string
  ejercicio: string
  fecha: string
  duracion_seg: number | null
  completado: boolean
  repeticiones_correctas: number | null
  score_postura_promedio: number | null
}

export default function ProgresoPage() {
  const [sesiones, setSesiones] = useState<Sesion[]>([])
  const [stats, setStats] = useState<{ sesiones_semana: number; efectividad_promedio: number | null } | null>(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    Promise.all([
      apiFetch('/paciente/mis-sesiones').then(r => r.json()),
      apiFetch('/paciente/stats-semana').then(r => r.json()),
    ]).then(([sesData, statsData]) => {
      setSesiones(sesData.sesiones ?? [])
      setStats(statsData)
    }).finally(() => setCargando(false))
  }, [])

  const diasActivos = new Set(sesiones.filter(s => s.completado).map(s => s.fecha.slice(0, 10))).size
  const scoresProm = sesiones.filter(s => s.score_postura_promedio != null).map(s => s.score_postura_promedio!)
  const scoreGlobal = scoresProm.length ? Math.round(scoresProm.reduce((a, b) => a + b, 0) / scoresProm.length) : null

  function formatFecha(iso: string) {
    return new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
  }
  function formatDuracion(seg: number | null) {
    if (!seg) return '—'
    const m = Math.floor(seg / 60), s = seg % 60
    return m > 0 ? `${m}m ${s}s` : `${s}s`
  }

  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Mi Progreso</h1>
      <p className="text-slate-500 mb-8">Análisis de tu rendimiento y métricas de postura.</p>

      {cargando ? (
        <div className="text-center text-slate-400 py-16">Cargando datos...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="rounded-2xl p-6 bg-violet-50 text-violet-700">
              <p className="text-3xl font-bold">{stats?.sesiones_semana ?? 0}</p>
              <p className="font-medium mt-1">Sesiones esta semana</p>
            </div>
            <div className="rounded-2xl p-6 bg-emerald-50 text-emerald-700">
              <p className="text-3xl font-bold">
                {(stats?.efectividad_promedio ?? scoreGlobal) != null
                  ? `${stats?.efectividad_promedio ?? scoreGlobal}%`
                  : '—'}
              </p>
              <p className="font-medium mt-1">Efectividad promedio</p>
            </div>
            <div className="rounded-2xl p-6 bg-blue-50 text-blue-700">
              <p className="text-3xl font-bold">{diasActivos}</p>
              <p className="font-medium mt-1">Días activos en total</p>
            </div>
          </div>

          {sesiones.length === 0 ? (
            <div className="bg-white rounded-2xl border shadow-sm p-8 text-center text-slate-400">
              <p>Completa tu primera sesión para ver tu progreso aquí.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b">
                <h2 className="font-semibold text-slate-700">Historial de sesiones</h2>
              </div>
              <div className="divide-y">
                {sesiones.map(s => (
                  <div key={s.sesion_id} className="px-6 py-4 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-800 truncate">{s.ejercicio}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{formatFecha(s.fecha)}</p>
                    </div>
                    <div className="text-center hidden sm:block">
                      <p className="text-sm text-slate-500">{formatDuracion(s.duracion_seg)}</p>
                      <p className="text-xs text-slate-400">duración</p>
                    </div>
                    {s.repeticiones_correctas != null && (
                      <div className="text-center">
                        <p className="text-sm font-semibold text-violet-700">{s.repeticiones_correctas}</p>
                        <p className="text-xs text-slate-400">reps</p>
                      </div>
                    )}
                    {s.score_postura_promedio != null && (
                      <div className="text-center">
                        <p className={`text-sm font-semibold ${s.score_postura_promedio >= 70 ? 'text-emerald-600' : 'text-amber-500'}`}>
                          {Math.round(s.score_postura_promedio)}%
                        </p>
                        <p className="text-xs text-slate-400">postura</p>
                      </div>
                    )}
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${s.completado ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {s.completado ? 'Completado' : 'Incompleto'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
