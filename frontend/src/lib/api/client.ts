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
  }
}

export const api = {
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
        body: JSON.stringify(body),
      }),
    enviarMetricas: (sesionId: string, frames: unknown[]) =>
      fetchWithAuth(`/sesiones/${sesionId}/metricas/batch`, {
        method: "POST",
        body: JSON.stringify({ frames }),
      }),
    finalizar: (sesionId: string, body: Record<string, unknown>) =>
      fetchWithAuth(`/sesiones/${sesionId}/finalizar`, {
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
