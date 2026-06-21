"use client";
import Link from "next/link";
import { BarChart3, CalendarRange, ClipboardPlus, Users2 } from "lucide-react";

const MODULES = [
  {
    href: "/terapeuta/pacientes",
    icon: Users2,
    title: "Gestión de Pacientes",
    description: "Lista, diagnósticos, estados e historial clínico de tus pacientes.",
    color: "bg-blue-50 border-blue-200 hover:bg-blue-100",
    iconColor: "text-blue-700",
  },
  {
    href: "/terapeuta/analitica",
    icon: BarChart3,
    title: "Analítica Avanzada",
    description: "Evolución ROM, histogramas de ángulos y reportes de sesión por paciente.",
    color: "bg-violet-50 border-violet-200 hover:bg-violet-100",
    iconColor: "text-violet-700",
  },
  {
    href: "/terapeuta/prescriptor",
    icon: ClipboardPlus,
    title: "Prescriptor de Rutinas",
    description: "Diseña y asigna ejercicios personalizados a cada paciente.",
    color: "bg-emerald-50 border-emerald-200 hover:bg-emerald-100",
    iconColor: "text-emerald-700",
  },
  {
    href: "/terapeuta/agenda",
    icon: CalendarRange,
    title: "Agenda de Citas",
    description: "Programa y gestiona sesiones sincrónicas y asincrónicas.",
    color: "bg-amber-50 border-amber-200 hover:bg-amber-100",
    iconColor: "text-amber-700",
  },
] as const;

export function TherapistModuleGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {MODULES.map((mod) => {
        const Icon = mod.icon;
        return (
          <Link
            key={mod.href}
            href={mod.href}
            className={`flex gap-4 items-start rounded-2xl border-2 p-6 transition-all duration-200 ${mod.color}`}
          >
            <div className={`p-3 rounded-xl bg-white shadow-sm ${mod.iconColor}`}>
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <p className="font-semibold text-slate-800">{mod.title}</p>
              <p className="text-sm text-slate-500 mt-1 leading-relaxed">{mod.description}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
