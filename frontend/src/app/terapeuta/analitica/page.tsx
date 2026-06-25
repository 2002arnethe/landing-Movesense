'use client'
import { useEffect, useState } from 'react'

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'
function getToken() {
  if (typeof document === 'undefined') return ''
  return document.cookie.match(/(?:^|;\s*)access_token=([^;]+)/)?.[1] ?? ''
}

export default function AnaliticaPage() {
  const [codigo, setCodigo] = useState<string | null>(null)
  const [nombre, setNombre] = useState('')
  const [cargando, setCargando] = useState(true)
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    fetch(`${BASE}/vinculacion/mi-codigo`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
      .then(r => r.json())
      .then(data => {
        setCodigo(data.codigo)
        setNombre(data.nombre ?? '')
      })
      .catch(console.error)
      .finally(() => setCargando(false))
  }, [])

  function copiar() {
    if (codigo) {
      navigator.clipboard.writeText(codigo)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    }
  }

  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Código de Vinculación</h1>
      <p className="text-slate-500 mb-8">Comparte este código con tus pacientes para conectarte con ellos en la plataforma.</p>

      <div className="max-w-md">
        <div className="bg-white rounded-2xl border shadow-sm p-8 text-center">
          {cargando ? (
            <div className="text-slate-400">Generando código...</div>
          ) : (
            <>
              <p className="text-slate-500 text-sm mb-4">Tu código personal de fisioterapeuta:</p>
              <div className="text-5xl font-bold font-mono tracking-widest text-blue-700 mb-6 bg-blue-50 py-4 rounded-xl">
                {codigo}
              </div>
              <button onClick={copiar}
                className={`w-full py-3 rounded-xl font-semibold transition-colors ${copiado ? 'bg-green-600 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>
                {copiado ? '✓ Copiado!' : 'Copiar código'}
              </button>
              <p className="text-xs text-slate-400 mt-4">
                El paciente ingresa este código en su dashboard para vincularse contigo.
                Una vez vinculado, verás todas sus sesiones en la sección "Sesiones de Pacientes".
              </p>
            </>
          )}
        </div>

        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 mt-4">
          <h3 className="font-semibold text-slate-700 mb-2 text-sm">¿Cómo funciona?</h3>
          <ol className="space-y-2 text-sm text-slate-500">
            <li><span className="font-semibold text-slate-700">1.</span> Copia el código y compártelo con tu paciente (por WhatsApp, email, etc.)</li>
            <li><span className="font-semibold text-slate-700">2.</span> El paciente lo ingresa en la sección "Mi Fisioterapeuta" de su dashboard.</li>
            <li><span className="font-semibold text-slate-700">3.</span> Quedan vinculados y puedes ver todas sus sesiones de ejercicio con datos de postura, ángulos articulares y repeticiones.</li>
          </ol>
        </div>
      </div>
    </div>
  )
}
