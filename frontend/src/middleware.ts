/**
 * Next.js Middleware — RBAC Guard
 * Verifica el JWT y redirige según el rol antes de que la página se renderice.
 * Corre en el Edge Runtime (sin acceso a Node.js APIs).
 */
import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET_KEY!);

const ROLE_PREFIXES: Record<string, string> = {
  paciente: "/paciente",
  fisioterapeuta: "/terapeuta",
  admin: "/admin",
};

const PUBLIC_PATHS = ["/", "/login", "/register", "/api/auth"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const token = request.cookies.get("access_token")?.value;

  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const rol = payload.rol as string;
    const allowedPrefix = ROLE_PREFIXES[rol];

    // Redirige si el rol no corresponde a la ruta solicitada
    if (allowedPrefix && !pathname.startsWith(allowedPrefix)) {
      return NextResponse.redirect(new URL(allowedPrefix + "/dashboard", request.url));
    }

    // Propaga el rol y user_id como headers para Server Components
    const response = NextResponse.next();
    response.headers.set("x-user-id", payload.sub as string);
    response.headers.set("x-user-rol", rol);
    return response;
  } catch {
    const response = NextResponse.redirect(new URL("/login", request.url));
    response.cookies.delete("access_token");
    return response;
  }
}

export const config = {
  matcher: ["/paciente/:path*", "/terapeuta/:path*", "/admin/:path*"],
};
