import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'

export default async function Home() {
  const user = await getSession()
  if (!user) redirect('/login')
  if (user.rol === 'paciente') redirect('/paciente/dashboard')
  if (user.rol === 'fisioterapeuta') redirect('/terapeuta/dashboard')
  redirect('/login')
}
