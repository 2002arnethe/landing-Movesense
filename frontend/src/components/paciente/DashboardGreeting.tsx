export function DashboardGreeting({ nombre }: { nombre: string }) {
  const hora = new Date().getHours();
  const saludo =
    hora < 12 ? "Buenos días" : hora < 18 ? "Buenas tardes" : "Buenas noches";

  return (
    <header className="mb-8">
      <h1 className="text-3xl font-bold text-slate-800">
        {saludo}, <span className="text-violet-600">{nombre.split(" ")[0]}</span> 👋
      </h1>
      <p className="text-slate-500 mt-1">
        ¡Terapia inteligente para tu bienestar! Aquí tienes tu resumen de hoy.
      </p>
    </header>
  );
}
