<<<<<<< HEAD
'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

function getToken() {
  if (typeof document === 'undefined') return ''
  return document.cookie.match(/(?:^|;\s*)access_token=([^;]+)/)?.[1] ?? ''
}

function apiFetch(path: string) {
  return fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${getToken()}` } }).then(r => r.json())
}

interface Terapeuta {
  id: string; nombre: string; especialidad: string | null
  colegiatura: string | null; email: string; vinculado_desde: string | null
}

interface Sesion {
  sesion_id: string; ejercicio: string; fecha: string
  duracion_seg: number | null; score_postura_promedio: number | null
  repeticiones_correctas: number | null; porcentaje_completado: number
}

export default function PacienteDashboardPage() {
  const router = useRouter()
  const [terapeuta, setTerapeuta] = useState<Terapeuta | null>(null)
  const [sesiones, setSesiones] = useState<Sesion[]>([])
  const [stats, setStats] = useState<{ sesiones_semana: number; efectividad_promedio: number | null } | null>(null)
  const [codigo, setCodigo] = useState('')
  const [vinculando, setVinculando] = useState(false)
  const [msgVinculacion, setMsgVinculacion] = useState('')
  const [nombre, setNombre] = useState('')

  useEffect(() => {
    const token = getToken()
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        setNombre(payload.nombre || '')
      } catch {}
    }
    Promise.all([
      apiFetch('/paciente/mi-terapeuta'),
      apiFetch('/paciente/mis-sesiones'),
      apiFetch('/paciente/stats-semana'),
    ]).then(([t, s, st]) => {
      setTerapeuta(t.terapeuta)
      setSesiones(s.sesiones ?? [])
      setStats(st)
    }).catch(console.error)
  }, [])

  async function conectar() {
    if (!codigo.trim()) return
    setVinculando(true)
    setMsgVinculacion('')
    try {
      const res = await fetch(`${BASE}/vinculacion/conectar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ codigo: codigo.toUpperCase() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail)
      setMsgVinculacion(`✓ ${data.mensaje}`)
      setCodigo('')
      const t = await apiFetch('/paciente/mi-terapeuta')
      setTerapeuta(t.terapeuta)
    } catch (e: any) {
      setMsgVinculacion(`✗ ${e.message}`)
    } finally {
      setVinculando(false)
    }
  }

  return (
    <div className="p-6 lg:p-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">Bienvenido{nombre ? `, ${nombre}` : ''} 👋</h1>
        <p className="text-slate-500 mt-1">Aquí tienes el resumen de tu recuperación.</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="rounded-2xl p-5 bg-violet-50 text-violet-700">
          <p className="text-3xl font-bold">{stats?.sesiones_semana ?? '—'}</p>
          <p className="text-sm font-medium mt-1">Sesiones esta semana</p>
        </div>
        <div className="rounded-2xl p-5 bg-emerald-50 text-emerald-700">
          <p className="text-3xl font-bold">
            {stats?.efectividad_promedio != null ? `${stats.efectividad_promedio}%` : '—'}
          </p>
          <p className="text-sm font-medium mt-1">Score promedio de postura</p>
        </div>
        <div className="rounded-2xl p-5 bg-amber-50 text-amber-700">
          <p className="text-3xl font-bold">{sesiones.length}</p>
          <p className="text-sm font-medium mt-1">Sesiones totales</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Terapeuta asignado */}
        <div className="bg-white rounded-2xl border shadow-sm p-6">
          <h2 className="font-bold text-slate-800 mb-4">Mi Fisioterapeuta</h2>
          {terapeuta ? (
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-lg flex-shrink-0">
                {terapeuta.nombre.charAt(0)}
              </div>
              <div>
                <p className="font-semibold text-slate-800">{terapeuta.nombre}</p>
                {terapeuta.especialidad && <p className="text-sm text-slate-500">{terapeuta.especialidad}</p>}
                {terapeuta.colegiatura && <p className="text-xs text-slate-400">CMP: {terapeuta.colegiatura}</p>}
                <p className="text-xs text-slate-400 mt-1">{terapeuta.email}</p>
                {terapeuta.vinculado_desde && (
                  <p className="text-xs text-emerald-600 mt-1">
                    ✓ Vinculado desde {new Date(terapeuta.vinculado_desde).toLocaleDateString('es-PE')}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div>
              <p className="text-slate-500 text-sm mb-4">Aún no tienes un fisioterapeuta asignado.</p>
              <p className="text-xs text-slate-400 mb-3">Ingresa el código que te dio tu terapeuta:</p>
              <div className="flex gap-2">
                <input
                  value={codigo}
                  onChange={e => setCodigo(e.target.value.toUpperCase())}
                  maxLength={6}
                  placeholder="ABC123"
                  className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono tracking-widest uppercase focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <button onClick={conectar} disabled={vinculando || codigo.length < 6}
                  className="bg-violet-600 hover:bg-violet-700 disabled:bg-violet-300 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors">
                  {vinculando ? '...' : 'Conectar'}
                </button>
              </div>
              {msgVinculacion && (
                <p className={`text-xs mt-2 ${msgVinculacion.startsWith('✓') ? 'text-emerald-600' : 'text-red-500'}`}>
                  {msgVinculacion}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Accesos rápidos */}
        <div className="bg-white rounded-2xl border shadow-sm p-6">
          <h2 className="font-bold text-slate-800 mb-4">Accesos rápidos</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { href: '/paciente/biblioteca', label: '🏋️ Ejercicios', desc: 'Inicia una sesión' },
              { href: '/paciente/mis-rutinas', label: '📋 Mis Rutinas', desc: 'Rutinas asignadas' },
              { href: '/paciente/progreso', label: '📈 Progreso', desc: 'Historial de sesiones' },
              { href: '/paciente/calendario', label: '📅 Calendario', desc: 'Próximas citas' },
            ].map(item => (
              <Link key={item.href} href={item.href}
                className="border border-slate-200 rounded-xl p-4 hover:border-violet-300 hover:bg-violet-50 transition-colors">
                <p className="font-medium text-slate-800 text-sm">{item.label}</p>
                <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Últimas sesiones */}
      <div className="bg-white rounded-2xl border shadow-sm p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-bold text-slate-800">Mis últimas sesiones</h2>
          <Link href="/paciente/progreso" className="text-violet-600 text-sm hover:underline">Ver todas →</Link>
        </div>
        {sesiones.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <p>Aún no tienes sesiones.</p>
            <Link href="/paciente/biblioteca" className="text-violet-600 text-sm mt-2 inline-block hover:underline">
              Ir a ejercicios →
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {sesiones.slice(0, 5).map(s => (
              <div key={s.sesion_id} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
                <div>
                  <p className="font-medium text-slate-800 text-sm">{s.ejercicio}</p>
                  <p className="text-xs text-slate-400">
                    {new Date(s.fecha).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    {s.duracion_seg ? ` · ${Math.floor(s.duracion_seg / 60)}m ${s.duracion_seg % 60}s` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-right">
                  {s.repeticiones_correctas !== null && (
                    <div>
                      <p className="text-sm font-bold text-blue-600">{s.repeticiones_correctas}</p>
                      <p className="text-xs text-slate-400">reps</p>
                    </div>
                  )}
                  {s.score_postura_promedio !== null && (
                    <div>
                      <p className={`text-sm font-bold ${s.score_postura_promedio >= 80 ? 'text-green-600' : s.score_postura_promedio >= 50 ? 'text-yellow-600' : 'text-red-500'}`}>
                        {Math.round(s.score_postura_promedio)}%
                      </p>
                      <p className="text-xs text-slate-400">postura</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-bold text-slate-600">{s.porcentaje_completado}%</p>
                    <p className="text-xs text-slate-400">completado</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
=======
import { requireRole } from "@/lib/auth/session";
import { DashboardGreeting } from "@/components/paciente/DashboardGreeting";
import { ProgressIndicators } from "@/components/paciente/ProgressIndicators";
import { ModuleGrid } from "@/components/paciente/ModuleGrid";

export default async function PacienteDashboardPage() {
  // Server-side RBAC: redirige si no es paciente
  const user = await requireRole("paciente");

  return (
    <main className="min-h-screen bg-slate-50 p-6 lg:p-10">
      <DashboardGreeting nombre={user.nombre} />
      <ProgressIndicators pacienteId={user.id} />
      <ModuleGrid />
    </main>
  );
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad
}
