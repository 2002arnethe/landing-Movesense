"use server";
/**
 * Helpers de sesión para Server Components y Server Actions.
 * Lee el token desde cookies HttpOnly — nunca expuesto al cliente.
 */
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import type { AuthUser, UserRole } from "@/lib/types";
import { redirect } from "next/navigation";

const SECRET = new TextEncoder().encode(process.env.JWT_SECRET_KEY!);

const ROLE_DASHBOARD: Record<UserRole, string> = {
  paciente: "/paciente/dashboard",
  fisioterapeuta: "/terapeuta/dashboard",
  admin: "/admin/dashboard",
};

export async function getSession(): Promise<AuthUser | null> {
  const token = cookies().get("access_token")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return {
      id: payload.sub as string,
      nombre: payload.nombre as string,
      rol: payload.rol as UserRole,
      email: payload.email as string,
    };
  } catch {
    return null;
  }
}

export async function requireSession(): Promise<AuthUser> {
  const user = await getSession();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(role: UserRole): Promise<AuthUser> {
  const user = await requireSession();
  if (user.rol !== role) redirect(ROLE_DASHBOARD[user.rol]);
  return user;
}
