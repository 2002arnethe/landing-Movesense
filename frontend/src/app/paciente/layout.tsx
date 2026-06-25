import Link from 'next/link'
import { BookOpen, CalendarDays, ClipboardList, MessageCircle, Stethoscope, Home, TrendingUp } from 'lucide-react'
import LogoutButton from '../components/LogoutButton'

const NAV = [
  { href: '/paciente/dashboard', icon: Home, label: 'Inicio' },
  { href: '/paciente/fisioterapeutas', icon: Stethoscope, label: 'Fisioterapeutas' },
  { href: '/paciente/biblioteca', icon: BookOpen, label: 'Ejercicios' },
  { href: '/paciente/mis-rutinas', icon: ClipboardList, label: 'Mis Rutinas' },
  { href: '/paciente/progreso', icon: TrendingUp, label: 'Progreso' },
  { href: '/paciente/mensajes', icon: MessageCircle, label: 'Mensajes' },
]

export default function PacienteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden md:flex flex-col w-60 bg-white border-r border-slate-200 p-4 gap-1">
        <div className="px-3 py-4 mb-4">
          <h2 className="text-xl font-bold text-violet-700">Movesense</h2>
          <p className="text-xs text-slate-400">Panel del Paciente</p>
        </div>
        {NAV.map(({ href, icon: Icon, label }) => (
          <Link key={href} href={href}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-600 hover:bg-violet-50 hover:text-violet-700 transition-colors text-sm font-medium">
            <Icon className="w-5 h-5" />
            {label}
          </Link>
        ))}
        <div className="mt-auto">
          <LogoutButton />
        </div>
      </aside>
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  )
}
