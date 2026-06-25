'use client'
import { useEffect, useState } from 'react'

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'
function getToken() {
  if (typeof document === 'undefined') return ''
  return document.cookie.match(/(?:^|;\s*)access_token=([^;]+)/)?.[1] ?? ''
}

interface Sesion { sesion_id: string; ejercicio: string; fecha: string; completado: boolean; score_postura_promedio: number | null }

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']

export default function CalendarioPage() {
  const [sesiones, setSesiones] = useState<Sesion[]>([])
  const [hoy] = useState(new Date())
  const [mes, setMes] = useState(hoy.getMonth())
  const [anio, setAnio] = useState(hoy.getFullYear())
  const [diaSeleccionado, setDiaSeleccionado] = useState<string | null>(null)

  useEffect(() => {
    fetch(`${BASE}/paciente/mis-sesiones`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    }).then(r => r.json()).then(d => setSesiones(d.sesiones ?? []))
  }, [])

  const sesionesPorDia = sesiones.reduce<Record<string, Sesion[]>>((acc, s) => {
    const d = s.fecha.slice(0, 10)
    acc[d] = acc[d] ?? []
    acc[d].push(s)
    return acc
  }, {})

  const primerDia = new Date(anio, mes, 1).getDay()
  const diasEnMes = new Date(anio, mes + 1, 0).getDate()

  function cambiarMes(delta: number) {
    const d = new Date(anio, mes + delta, 1)
    setMes(d.getMonth())
    setAnio(d.getFullYear())
    setDiaSeleccionado(null)
  }

  function keyDia(dia: number) {
    return `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
  }

  const sesDelDia = diaSeleccionado ? (sesionesPorDia[diaSeleccionado] ?? []) : []

  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Mi Calendario</h1>
      <p className="text-slate-500 mb-8">Historial de sesiones realizadas.</p>

      <div className="bg-white rounded-2xl border shadow-sm p-6 max-w-2xl">
        {/* Cabecera mes */}
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => cambiarMes(-1)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-600">‹</button>
          <h2 className="font-semibold text-slate-800">{MESES[mes]} {anio}</h2>
          <button onClick={() => cambiarMes(1)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-600">›</button>
        </div>

        {/* Días de semana */}
        <div className="grid grid-cols-7 mb-2">
          {DIAS.map(d => (
            <div key={d} className="text-center text-xs font-semibold text-slate-400 py-1">{d}</div>
          ))}
        </div>

        {/* Grilla de días */}
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: primerDia }).map((_, i) => <div key={`e-${i}`} />)}
          {Array.from({ length: diasEnMes }).map((_, i) => {
            const dia = i + 1
            const key = keyDia(dia)
            const tiene = sesionesPorDia[key]
            const esHoy = key === hoy.toISOString().slice(0, 10)
            const seleccionado = diaSeleccionado === key
            return (
              <button
                key={key}
                onClick={() => setDiaSeleccionado(seleccionado ? null : key)}
                className={`aspect-square flex flex-col items-center justify-center rounded-xl text-sm transition-colors
                  ${seleccionado ? 'bg-violet-600 text-white' : esHoy ? 'bg-violet-100 text-violet-700 font-semibold' : 'hover:bg-slate-50 text-slate-700'}
                `}
              >
                {dia}
                {tiene && (
                  <span className={`w-1.5 h-1.5 rounded-full mt-0.5 ${seleccionado ? 'bg-white' : 'bg-violet-500'}`} />
                )}
              </button>
            )
          })}
        </div>

        {/* Detalle del día seleccionado */}
        {diaSeleccionado && (
          <div className="mt-6 border-t pt-5">
            <h3 className="font-semibold text-slate-700 mb-3">
              {new Date(diaSeleccionado + 'T12:00:00').toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })}
            </h3>
            {sesDelDia.length === 0 ? (
              <p className="text-sm text-slate-400">Sin sesiones este día.</p>
            ) : sesDelDia.map(s => (
              <div key={s.sesion_id} className="flex items-center justify-between py-2.5 border-b last:border-0">
                <div>
                  <p className="text-sm font-medium text-slate-800">{s.ejercicio}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${s.completado ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {s.completado ? 'Completado' : 'Incompleto'}
                  </span>
                </div>
                {s.score_postura_promedio != null && (
                  <span className={`text-sm font-semibold ${s.score_postura_promedio >= 70 ? 'text-emerald-600' : 'text-amber-500'}`}>
                    {Math.round(s.score_postura_promedio)}%
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
