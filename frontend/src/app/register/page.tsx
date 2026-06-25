'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    email: '', password: '', nombre: '', apellido: '',
    rol: 'paciente' as 'paciente' | 'fisioterapeuta',
    numero_colegiatura: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const body: any = { ...form }
      if (form.rol === 'paciente') delete body.numero_colegiatura
      let res: Response
      try {
        res = await fetch(`${BASE}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
      } catch (networkErr: any) {
        throw new Error(`No se pudo conectar al servidor (${BASE}). Verifica que el backend esté corriendo en http://localhost:8000`)
      }
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail ?? `Error ${res.status}: ${JSON.stringify(data)}`)

      document.cookie = `access_token=${data.access_token}; path=/; max-age=1800`
      document.cookie = `refresh_token=${data.refresh_token}; path=/; max-age=604800`

      if (data.rol === 'paciente') router.push('/paciente/dashboard')
      else router.push('/terapeuta/dashboard')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-violet-50 to-blue-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-violet-700">Movesense</h1>
          <p className="text-slate-500 mt-1">Crear cuenta</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nombre</label>
              <input type="text" required value={form.nombre}
                onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
                className="w-full border border-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-violet-500"
                placeholder="Juan" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Apellido</label>
              <input type="text" required value={form.apellido}
                onChange={e => setForm(f => ({ ...f, apellido: e.target.value }))}
                className="w-full border border-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-violet-500"
                placeholder="Pérez" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Correo electrónico</label>
            <input type="email" required value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              className="w-full border border-slate-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-violet-500"
              placeholder="tu@email.com" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
            <input type="password" required minLength={8} value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              className="w-full border border-slate-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-violet-500"
              placeholder="Mínimo 8 caracteres" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Soy...</label>
            <div className="grid grid-cols-2 gap-3">
              {(['paciente', 'fisioterapeuta'] as const).map(rol => (
                <button key={rol} type="button"
                  onClick={() => setForm(f => ({ ...f, rol }))}
                  className={`py-2.5 rounded-xl border-2 font-medium capitalize transition-colors ${
                    form.rol === rol
                      ? 'border-violet-600 bg-violet-50 text-violet-700'
                      : 'border-slate-200 text-slate-600 hover:border-violet-300'
                  }`}>
                  {rol === 'paciente' ? 'Paciente' : 'Fisioterapeuta'}
                </button>
              ))}
            </div>
          </div>

          {form.rol === 'fisioterapeuta' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">N° de Colegiatura</label>
              <input type="text" required value={form.numero_colegiatura}
                onChange={e => setForm(f => ({ ...f, numero_colegiatura: e.target.value }))}
                className="w-full border border-slate-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-violet-500"
                placeholder="CFP-12345" />
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">{error}</div>
          )}

          <button type="submit" disabled={loading}
            className="bg-violet-600 hover:bg-violet-700 disabled:bg-violet-400 text-white font-semibold py-3 rounded-xl transition-colors">
            {loading ? 'Registrando...' : 'Crear cuenta'}
          </button>
        </form>

        <p className="text-center text-slate-500 text-sm mt-6">
          ¿Ya tienes cuenta?{' '}
          <Link href="/login" className="text-violet-600 font-semibold hover:underline">Inicia sesión</Link>
        </p>
      </div>
    </main>
  )
}
