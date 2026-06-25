'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'
function getToken() {
  if (typeof document === 'undefined') return ''
  return document.cookie.match(/(?:^|;\s*)access_token=([^;]+)/)?.[1] ?? ''
}

interface Terapeuta {
  id: string; nombre: string; especialidad: string | null
  colegiatura: string | null; anos_experiencia: number | null
  institucion: string | null; codigo_vinculacion: string | null
}

export default function FisioterapeutasPage() {
  const router = useRouter()
  const [terapeutas, setTerapeutas] = useState<Terapeuta[]>([])
  const [cargando, setCargando] = useState(true)
  const [conectando, setConectando] = useState<string | null>(null)
  const [mensajes, setMensajes] = useState<Record<string, string>>({})

  useEffect(() => {
    fetch(`${BASE}/terapeutas/directorio`)
      .then(r => r.json())
      .then(data => setTerapeutas(data.terapeutas ?? []))
      .finally(() => setCargando(false))
  }, [])

  async function conectar(t: Terapeuta) {
    if (!t.codigo_vinculacion) return
    setConectando(t.id)
    try {
      const res = await fetch(`${BASE}/vinculacion/conectar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ codigo: t.codigo_vinculacion }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail)
      setMensajes(prev => ({ ...prev, [t.id]: `✓ ${data.mensaje}` }))
      setTimeout(() => router.push('/paciente/dashboard'), 1500)
    } catch (e: any) {
      setMensajes(prev => ({ ...prev, [t.id]: `✗ ${e.message}` }))
    } finally {
      setConectando(null)
    }
  }

  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Fisioterapeutas disponibles</h1>
      <p className="text-slate-500 mb-8">Elige al profesional que te acompañará en tu recuperación.</p>

      {cargando && (
        <div className="text-center text-slate-400 py-12">Cargando directorio...</div>
      )}

      {!cargando && terapeutas.length === 0 && (
        <div className="bg-white rounded-2xl border shadow-sm p-10 text-center text-slate-400">
          <p className="text-lg mb-2">No hay fisioterapeutas registrados aún.</p>
          <p className="text-sm">Si tienes un código de tu terapeuta, ingrésalo en tu dashboard.</p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {terapeutas.map(t => (
          <div key={t.id} className="bg-white rounded-2xl border shadow-sm p-6 flex flex-col hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xl flex-shrink-0">
                {t.nombre.charAt(0)}
              </div>
              <div>
                <p className="font-bold text-slate-800">{t.nombre}</p>
                {t.especialidad && <p className="text-sm text-blue-600">{t.especialidad}</p>}
              </div>
            </div>

            <div className="space-y-1.5 text-sm text-slate-500 mb-5 flex-1">
              {t.colegiatura && (
                <p>🪪 CMP: <span className="text-slate-700 font-medium">{t.colegiatura}</span></p>
              )}
              {t.anos_experiencia && (
                <p>📅 <span className="text-slate-700 font-medium">{t.anos_experiencia} años</span> de experiencia</p>
              )}
              {t.institucion && (
                <p>🏥 {t.institucion}</p>
              )}
            </div>

            {mensajes[t.id] ? (
              <p className={`text-sm font-medium text-center py-2 rounded-xl ${mensajes[t.id].startsWith('✓') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                {mensajes[t.id]}
              </p>
            ) : (
              <button
                onClick={() => conectar(t)}
                disabled={conectando === t.id || !t.codigo_vinculacion}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-2.5 rounded-xl transition-colors text-sm"
              >
                {conectando === t.id ? 'Conectando...' : 'Conectarme con este fisioterapeuta'}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
