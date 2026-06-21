"use client";
import Link from "next/link";
import { BookOpen, CalendarDays, ClipboardList, Dumbbell, TrendingUp } from "lucide-react";

const MODULES = [
  {
    href: "/paciente/biblioteca",
    icon: BookOpen,
    title: "Biblioteca de Rutinas",
    description: "Explora ejercicios disponibles para tu recuperación.",
    color: "bg-blue-50 border-blue-200 hover:bg-blue-100",
    iconColor: "text-blue-600",
  },
  {
    href: "/paciente/mis-rutinas",
    icon: ClipboardList,
    title: "Mis Rutinas",
    description: "Rutinas asignadas personalmente por tu terapeuta.",
    color: "bg-green-50 border-green-200 hover:bg-green-100",
    iconColor: "text-green-600",
  },
  {
    href: "/paciente/sesion",
    icon: Dumbbell,
    title: "Hacer Mis Ejercicios",
    description: "Sesión en tiempo real con validación por cámara.",
    color: "bg-violet-50 border-violet-200 hover:bg-violet-100",
    iconColor: "text-violet-600",
    destacado: true,
  },
  {
    href: "/paciente/calendario",
    icon: CalendarDays,
    title: "Mi Calendario",
    description: "Agenda de citas y recordatorios de tu terapeuta.",
    color: "bg-amber-50 border-amber-200 hover:bg-amber-100",
    iconColor: "text-amber-600",
  },
  {
    href: "/paciente/progreso",
    icon: TrendingUp,
    title: "Mi Progreso",
    description: "Análisis de rendimiento, logros y métricas de postura.",
    color: "bg-rose-50 border-rose-200 hover:bg-rose-100",
    iconColor: "text-rose-600",
  },
] as const;

export function ModuleGrid() {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold text-slate-700 mb-4">¿Qué quieres hacer hoy?</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.href}
              href={mod.href}
              className={`relative flex flex-col gap-3 rounded-2xl border-2 p-6 transition-all duration-200 ${mod.color} ${
                mod.destacado ? "ring-2 ring-violet-400 ring-offset-2" : ""
              }`}
            >
              {mod.destacado && (
                <span className="absolute top-3 right-3 text-xs font-bold bg-violet-600 text-white px-2 py-0.5 rounded-full">
                  INICIAR
                </span>
              )}
              <Icon className={`w-8 h-8 ${mod.iconColor}`} />
              <div>
                <p className="font-semibold text-slate-800">{mod.title}</p>
                <p className="text-sm text-slate-500 mt-1">{mod.description}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
