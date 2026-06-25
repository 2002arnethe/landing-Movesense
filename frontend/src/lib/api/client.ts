<<<<<<< HEAD
'use client'
/**
 * Cliente HTTP tipado para el Frontend → FastAPI.
 * Lee el access_token de la cookie y lo envía como Bearer header.
 */

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'

function getToken(): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(/(?:^|;\s*)access_token=([^;]+)/)
  return match ? match[1] : null
}

function getRefreshToken(): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(/(?:^|;\s*)refresh_token=([^;]+)/)
  return match ? match[1] : null
}

async function fetchWithAuth<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${BASE}${path}`, { ...init, headers })

  if (res.status === 401) {
    const refreshed = await tryRefresh()
    if (refreshed) {
      const newToken = getToken()
      if (newToken) headers['Authorization'] = `Bearer ${newToken}`
      const retry = await fetch(`${BASE}${path}`, { ...init, headers })
      if (retry.ok) return retry.json()
    }
    window.location.href = '/login'
    throw new Error('No autorizado')
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as any).detail ?? `Error ${res.status}`)
  }

  return res.json()
}

async function tryRefresh(): Promise<boolean> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false
  try {
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
    if (res.ok) {
      const data = await res.json()
      document.cookie = `access_token=${data.access_token}; path=/; max-age=1800`
      document.cookie = `refresh_token=${data.refresh_token}; path=/; max-age=604800`
      return true
    }
    return false
  } catch {
    return false
=======
"use client";
/**
 * Cliente HTTP tipado para el Frontend → FastAPI.
 * Maneja renovación automática de tokens con el refresh token.
 */
import type { TokenPayload } from "@/lib/types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

async function fetchWithAuth<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...init.headers },
  });

  if (res.status === 401) {
    // Intenta refresh automático
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      const retry = await fetch(`${BASE}${path}`, {
        ...init,
        credentials: "include",
        headers: { "Content-Type": "application/json", ...init.headers },
      });
      if (retry.ok) return retry.json();
    }
    window.location.href = "/login";
    throw new Error("No autorizado");
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail ?? `Error ${res.status}`);
  }

  return res.json();
}

async function refreshAccessToken(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    return res.ok;
  } catch {
    return false;
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad
  }
}

export const api = {
<<<<<<< HEAD
  sesiones: {
    iniciar: (body: Record<string, unknown>) =>
      fetchWithAuth<{ id: string }>('/sesiones/iniciar', {
        method: 'POST',
=======
  auth: {
    login: (email: string, password: string) =>
      fetchWithAuth<TokenPayload>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    register: (data: Record<string, unknown>) =>
      fetchWithAuth<TokenPayload>("/auth/register", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    logout: (refreshToken: string) =>
      fetchWithAuth("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refresh_token: refreshToken }),
      }),
  },

  sesiones: {
    iniciar: (body: Record<string, unknown>) =>
      fetchWithAuth<{ id: string }>("/sesiones/iniciar", {
        method: "POST",
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad
        body: JSON.stringify(body),
      }),
    enviarMetricas: (sesionId: string, frames: unknown[]) =>
      fetchWithAuth(`/sesiones/${sesionId}/metricas/batch`, {
<<<<<<< HEAD
        method: 'POST',
=======
        method: "POST",
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad
        body: JSON.stringify({ frames }),
      }),
    finalizar: (sesionId: string, body: Record<string, unknown>) =>
      fetchWithAuth(`/sesiones/${sesionId}/finalizar`, {
<<<<<<< HEAD
        method: 'POST',
        body: JSON.stringify(body),
      }),
    resumen: (sesionId: string) =>
      fetchWithAuth<{
        sesion_id: string
        score_postura_promedio: number | null
        repeticiones_correctas: number | null
        efectividad_pct: number | null
        rom_maximo_json: Record<string, number> | null
      }>(`/sesiones/${sesionId}/resumen`),
  },

  terapeuta: {
    dashboard: () => fetchWithAuth<any>('/terapeuta/dashboard'),
    analiticaPaciente: (pacienteId: string) =>
      fetchWithAuth<any>(`/terapeuta/pacientes/${pacienteId}/analitica`),
  },
}
=======
        method: "POST",
        body: JSON.stringify(body),
      }),
    resumen: (sesionId: string) =>
      fetchWithAuth(`/sesiones/${sesionId}/resumen`),
  },

  terapeuta: {
    dashboard: () => fetchWithAuth("/terapeuta/dashboard"),
    analiticaPaciente: (pacienteId: string) =>
      fetchWithAuth(`/terapeuta/pacientes/${pacienteId}/analitica`),
    asignarRutina: (pacienteId: string, rutina: Record<string, unknown>) =>
      fetchWithAuth(`/terapeuta/pacientes/${pacienteId}/rutinas`, {
        method: "POST",
        body: JSON.stringify(rutina),
      }),
  },
};
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad
