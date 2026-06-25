'use client'
import { useEffect, useState } from 'react'

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'
function getToken() {
  if (typeof document === 'undefined') return ''
  return document.cookie.match(/(?:^|;\s*)access_token=([^;]+)/)?.[1] ?? ''
}

interface RomData {
  angulo_codo_der?: number; angulo_codo_izq?: number
  angulo_hombro_der?: number; angulo_hombro_izq?: number
  angulo_rodilla_der?: number; angulo_rodilla_izq?: number
  angulo_cadera_der?: number; angulo_cadera_izq?: number
  angulo_tobillo_der?: number; angulo_tobillo_izq?: number
  angulo_columna?: number; angulo_cuello?: number
}

interface Sesion {
  sesion_id: string
  paciente_nombre: string
  ejercicio: string
  fecha: string
  duracion_seg: number | null
  porcentaje_completado: number | null
  repeticiones_correctas: number | null
  score_postura_promedio: number | null
  efectividad_pct: number | null
  rom_maximo: RomData | null
  rom_promedio: RomData | null
  alertas: number
}

const ROM_LABELS: Record<string, string> = {
  angulo_codo_der: 'Codo der.',
  angulo_codo_izq: 'Codo izq.',
  angulo_hombro_der: 'Hombro der.',
  angulo_hombro_izq: 'Hombro izq.',
  angulo_rodilla_der: 'Rodilla der.',
  angulo_rodilla_izq: 'Rodilla izq.',
  angulo_cadera_der: 'Cadera der.',
  angulo_cadera_izq: 'Cadera izq.',
  angulo_tobillo_der: 'Tobillo der.',
  angulo_tobillo_izq: 'Tobillo izq.',
  angulo_columna: 'Columna',
  angulo_cuello: 'Cuello',
}

function ScoreBadge({ score }: { score: number | null }) {
  if (score === null) return <span className="text-slate-400 text-sm">—</span>
  const color = score >= 80 ? 'bg-green-100 text-green-700' : score >= 50 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
  return <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${color}`}>{Math.round(score)}%</span>
}

function RomBar({ label, max, avg }: { label: string; max: number; avg?: number }) {
  const pct = Math.min(100, (max / 180) * 100)
  const avgPct = avg != null ? Math.min(100, (avg / 180) * 100) : null
  return (
    <div className="mb-2">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-500">{label}</span>
        <span className="font-mono text-slate-700 font-semibold">{Math.round(max)}°{avg != null ? ` / ${Math.round(avg)}°` : ''}</span>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-2 relative">
        <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${pct}%` }} />
        {avgPct != null && (
          <div className="absolute top-0 h-2 w-0.5 bg-blue-800" style={{ left: `${avgPct}%` }} />
        )}
      </div>
    </div>
  )
}

export default function PacientesPage() {
  const [sesiones, setSesiones] = useState<Sesion[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expandida, setExpandida] = useState<string | null>(null)

  useEffect(() => {
    fetch(`${BASE}/terapeuta/mis-pacientes/sesiones-recientes`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
      .then(async r => {
        if (r.status === 401) throw new Error('Sesión expirada. Recarga e inicia sesión nuevamente.')
        if (r.status === 403) throw new Error('No tienes permiso para ver esta sección.')
        if (!r.ok) {
          const body = await r.json().catch(() => ({}))
          throw new Error((body as any).detail ?? `Error del servidor (${r.status})`)
        }
        return r.json()
      })
      .then(data => setSesiones(data.sesiones ?? []))
      .catch(e => setError(e.message))
      .finally(() => setCargando(false))
  }, [])

  function toggleExpand(id: string) {
    setExpandida(prev => prev === id ? null : id)
  }

  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Sesiones de Pacientes</h1>
      <p className="text-slate-500 mb-6">
        Ángulos articulares, scores de postura y ROM detectados por IA en tiempo real.
      </p>

      {cargando && (
        <div className="bg-white rounded-2xl border shadow-sm p-12 text-center">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-400">Cargando sesiones...</p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3 text-red-700 mb-4">
          <span className="text-xl">⚠</span>
          <div>
            <p className="font-semibold">No se pudieron cargar las sesiones</p>
            <p className="text-sm mt-1 text-red-500">{error}</p>
          </div>
        </div>
      )}

      {!cargando && !error && sesiones.length === 0 && (
        <div className="bg-white rounded-2xl border shadow-sm p-12 text-center text-slate-400">
          <p className="text-4xl mb-4">🏃</p>
          <p className="text-lg font-medium mb-2">Sin sesiones registradas aún</p>
          <p className="text-sm">Cuando tus pacientes completen ejercicios con la cámara activada, los datos de ángulos articulares y postura aparecerán aquí.</p>
        </div>
      )}

      {!cargando && sesiones.length > 0 && (
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="text-left px-5 py-3.5 text-slate-500 font-semibold">Paciente</th>
                <th className="text-left px-4 py-3.5 text-slate-500 font-semibold">Ejercicio</th>
                <th className="text-left px-4 py-3.5 text-slate-500 font-semibold">Fecha</th>
                <th className="text-center px-4 py-3.5 text-slate-500 font-semibold">Dur.</th>
                <th className="text-center px-4 py-3.5 text-slate-500 font-semibold">Reps</th>
                <th className="text-center px-4 py-3.5 text-slate-500 font-semibold">Score</th>
                <th className="text-center px-4 py-3.5 text-slate-500 font-semibold">Completado</th>
                <th className="text-center px-4 py-3.5 text-slate-500 font-semibold">Alertas</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sesiones.map(s => (
                <>
                  <tr
                    key={s.sesion_id}
                    className="hover:bg-slate-50 transition-colors cursor-pointer"
                    onClick={() => toggleExpand(s.sesion_id)}
                  >
                    <td className="px-5 py-4 font-medium text-slate-800">{s.paciente_nombre}</td>
                    <td className="px-4 py-4 text-slate-600">{s.ejercicio ?? '—'}</td>
                    <td className="px-4 py-4 text-slate-500 whitespace-nowrap">
                      {new Date(s.fecha).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-4 py-4 text-center text-slate-600">
                      {s.duracion_seg ? `${Math.floor(s.duracion_seg / 60)}m ${s.duracion_seg % 60}s` : '—'}
                    </td>
                    <td className="px-4 py-4 text-center">
                      {s.repeticiones_correctas != null
                        ? <span className="font-bold text-blue-600">{s.repeticiones_correctas}</span>
                        : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-4 text-center"><ScoreBadge score={s.score_postura_promedio} /></td>
                    <td className="px-4 py-4 text-center">
                      {s.porcentaje_completado != null
                        ? <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${Number(s.porcentaje_completado) >= 80 ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                            {Math.round(Number(s.porcentaje_completado))}%
                          </span>
                        : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-4 text-center">
                      {s.alertas > 0
                        ? <span className="bg-red-100 text-red-600 text-xs font-bold px-2 py-1 rounded-full">{s.alertas}</span>
                        : <span className="text-slate-300">0</span>}
                    </td>
                    <td className="px-3 py-4 text-center text-slate-400">
                      {expandida === s.sesion_id ? '▲' : '▼'}
                    </td>
                  </tr>

                  {expandida === s.sesion_id && (
                    <tr key={`${s.sesion_id}-detail`}>
                      <td colSpan={9} className="px-5 py-5 bg-blue-50/50 border-b border-blue-100">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* ROM Máximo */}
                          <div>
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">
                              ROM Máximo detectado (máx / promedio)
                            </h4>
                            {s.rom_maximo && Object.keys(s.rom_maximo).length > 0 ? (
                              Object.entries(s.rom_maximo).map(([key, maxVal]) => (
                                <RomBar
                                  key={key}
                                  label={ROM_LABELS[key] ?? key}
                                  max={maxVal}
                                  avg={s.rom_promedio?.[key as keyof RomData]}
                                />
                              ))
                            ) : (
                              <p className="text-sm text-slate-400">Sin datos de ángulos. El paciente debe activar la cámara durante la sesión.</p>
                            )}
                          </div>

                          {/* Métricas resumen */}
                          <div>
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">
                              Resumen de la sesión
                            </h4>
                            <div className="space-y-2.5">
                              {[
                                ['Efectividad', s.efectividad_pct != null ? `${Math.round(s.efectividad_pct)}%` : '—'],
                                ['Score postura promedio', s.score_postura_promedio != null ? `${Math.round(s.score_postura_promedio)}%` : '—'],
                                ['Repeticiones correctas', s.repeticiones_correctas ?? '—'],
                                ['Duración total', s.duracion_seg ? `${Math.floor(s.duracion_seg / 60)}m ${s.duracion_seg % 60}s` : '—'],
                                ['% completado', s.porcentaje_completado != null ? `${Math.round(Number(s.porcentaje_completado))}%` : '—'],
                                ['Alertas de postura', s.alertas],
                              ].map(([label, val]) => (
                                <div key={label as string} className="flex justify-between items-center py-1.5 border-b border-slate-100 last:border-0">
                                  <span className="text-sm text-slate-500">{label}</span>
                                  <span className="text-sm font-semibold text-slate-800">{val}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
