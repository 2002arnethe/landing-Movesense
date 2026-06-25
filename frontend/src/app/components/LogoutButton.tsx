'use client'
import { useRouter } from 'next/navigation'

export default function LogoutButton() {
  const router = useRouter()

  function logout() {
    document.cookie = 'access_token=; max-age=0; path=/'
    document.cookie = 'refresh_token=; max-age=0; path=/'
    router.push('/login')
  }

  return (
    <button
      onClick={logout}
      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors text-sm w-full text-left"
    >
      Cerrar sesión
    </button>
  )
}
