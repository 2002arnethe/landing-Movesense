import Link from 'next/link'
import { BarChart3, CalendarRange, ClipboardPlus, Home, Users2 } from 'lucide-react'

const NAV = [
  { href: '/terapeuta/dashboard', icon: Home, label: 'Dashboard' },
  { href: '/terapeuta/pacientes', icon: Users2, label: 'Pacientes' },
  { href: '/terapeuta/analitica', icon: BarChart3, label: 'Analítica' },
  { href: '/terapeuta/prescriptor', icon: ClipboardPlus, label: 'Prescriptor' },
  { href: '/terapeuta/agenda', icon: CalendarRange, label: 'Agenda' },
]

export default function TerapeutaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden md:flex flex-col w-60 bg-white border-r border-slate-200 p-4 gap-1">
        <div className="px-3 py-4 mb-4">
          <h2 className="text-xl font-bold text-blue-700">Movesense</h2>
          <p className="text-xs text-slate-400">Panel Clínico</p>
        </div>
        {NAV.map(({ href, icon: Icon, label }) => (
          <Link key={href} href={href}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-600 hover:bg-blue-50 hover:text-blue-700 transition-colors text-sm font-medium">
            <Icon className="w-5 h-5" />
            {label}
          </Link>
        ))}
        <div className="mt-auto">
          <Link href="/login"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors text-sm"
            onClick={() => { document.cookie = 'access_token=; max-age=0'; document.cookie = 'refresh_token=; max-age=0' }}>
            Cerrar sesión
          </Link>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  )
}
