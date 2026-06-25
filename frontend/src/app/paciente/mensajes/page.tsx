'use client'
import { useEffect, useRef, useState } from 'react'

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'
function getToken() {
  if (typeof document === 'undefined') return ''
  return document.cookie.match(/(?:^|;\s*)access_token=([^;]+)/)?.[1] ?? ''
}
function apiFetch(path: string, init?: RequestInit) {
  return fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}`, ...(init?.headers ?? {}) },
  })
}

interface Contacto { id: string; nombre: string; no_leidos: number; ultimo_mensaje: string | null }
interface Mensaje { id: string; remitente_id: string; remitente_nombre: string; es_propio: boolean; contenido: string; creado_en: string }

export default function MensajesPage() {
  const [contactos, setContactos] = useState<Contacto[]>([])
  const [seleccionado, setSeleccionado] = useState<Contacto | null>(null)
  const [mensajes, setMensajes] = useState<Mensaje[]>([])
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    cargarContactos()
  }, [])

  useEffect(() => {
    if (seleccionado) {
      cargarMensajes(seleccionado.id)
      pollRef.current = setInterval(() => cargarMensajes(seleccionado.id), 5000)
    }
    return () => { if (pollRef.current) clearInterval(pollRef.current) }
  }, [seleccionado?.id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensajes])

  async function cargarContactos() {
    const r = await apiFetch('/mensajes/contactos')
    const data = await r.json()
    setContactos(data.contactos ?? [])
    if (!seleccionado && data.contactos?.length > 0) setSeleccionado(data.contactos[0])
  }

  async function cargarMensajes(id: string) {
    const r = await apiFetch(`/mensajes/conversacion/${id}`)
    if (r.ok) {
      const data = await r.json()
      setMensajes(data.mensajes ?? [])
    }
  }

  async function enviar() {
    if (!texto.trim() || !seleccionado || enviando) return
    setEnviando(true)
    await apiFetch('/mensajes/enviar', {
      method: 'POST',
      body: JSON.stringify({ destinatario_id: seleccionado.id, contenido: texto.trim() }),
    })
    setTexto('')
    await cargarMensajes(seleccionado.id)
    setEnviando(false)
  }

  function formatHora(iso: string) {
    return new Date(iso).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
  }
  function formatFecha(iso: string) {
    return new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' })
  }

  return (
    <div className="h-screen flex flex-col p-0">
      <div className="p-6 pb-0">
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Mensajes</h1>
        <p className="text-slate-500 text-sm mb-4">Comunícate con tu equipo de salud.</p>
      </div>

      <div className="flex flex-1 overflow-hidden mx-6 mb-6 mt-4 rounded-2xl border shadow-sm bg-white">
        {/* Sidebar de contactos */}
        <div className="w-72 border-r flex flex-col flex-shrink-0">
          <div className="p-4 border-b">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Contactos</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {contactos.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-sm">
                Sin contactos aún.<br />Vincúlate con un fisioterapeuta primero.
              </div>
            ) : contactos.map(c => (
              <button key={c.id} onClick={() => setSeleccionado(c)}
                className={`w-full text-left px-4 py-3 border-b hover:bg-slate-50 transition-colors ${seleccionado?.id === c.id ? 'bg-violet-50 border-l-2 border-l-violet-600' : ''}`}>
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-medium text-slate-800 text-sm">{c.nombre}</span>
                  {c.no_leidos > 0 && (
                    <span className="bg-violet-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{c.no_leidos}</span>
                  )}
                </div>
                {c.ultimo_mensaje && <p className="text-xs text-slate-400 truncate">{c.ultimo_mensaje}</p>}
              </button>
            ))}
          </div>
        </div>

        {/* Área de chat */}
        {seleccionado ? (
          <div className="flex flex-col flex-1 overflow-hidden">
            <div className="px-5 py-4 border-b flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-bold text-sm flex-shrink-0">
                {seleccionado.nombre.charAt(0)}
              </div>
              <div>
                <p className="font-semibold text-slate-800 text-sm">{seleccionado.nombre}</p>
                <p className="text-xs text-green-500">● En línea</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {mensajes.map(m => (
                <div key={m.id} className={`flex ${m.es_propio ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-xs lg:max-w-md rounded-2xl px-4 py-2.5 ${m.es_propio ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-800'}`}>
                    <p className="text-sm leading-relaxed">{m.contenido}</p>
                    <p className={`text-xs mt-1 ${m.es_propio ? 'text-violet-200' : 'text-slate-400'}`}>{formatHora(m.creado_en)}</p>
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            <div className="p-4 border-t flex gap-3">
              <input
                value={texto}
                onChange={e => setTexto(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && enviar()}
                placeholder="Escribe un mensaje..."
                className="flex-1 border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <button onClick={enviar} disabled={!texto.trim() || enviando}
                className="bg-violet-600 hover:bg-violet-700 disabled:bg-violet-300 text-white font-semibold px-5 py-2.5 rounded-xl transition-colors text-sm">
                {enviando ? '...' : 'Enviar'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-400">
            Selecciona un contacto para chatear
          </div>
        )}
      </div>
    </div>
  )
}
