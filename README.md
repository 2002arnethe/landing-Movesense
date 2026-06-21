# Movesense — Plataforma de Telerehabilitación con Visión Artificial

Monorepo para el sistema Movesense: plataforma web de telerehabilitación basada en visión artificial, orientada a hogares en Perú, con RBAC para Pacientes y Fisioterapeutas.

## Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS, Zustand, React Query |
| Backend | FastAPI (Python 3.11), SQLAlchemy 2.0, Pydantic v2 |
| IA / Visión | MediaPipe Pose, OpenCV, NumPy |
| Base de Datos | PostgreSQL 15, Redis (sesiones/caché) |
| Auth | JWT (access + refresh tokens), bcrypt |
| Infra | Docker Compose, Nginx reverse proxy |

## Estructura del Monorepo

```
movesense/
├── frontend/               # Next.js 14 App Router
├── backend/                # FastAPI REST API
├── ai_engine/              # Motor de visión artificial
├── database/               # Migraciones SQL y seeds
├── infra/                  # Docker, Nginx
└── docker-compose.yml
```

## Inicio Rápido

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000/docs
- pgAdmin: http://localhost:5050

## Roles del Sistema

- **Paciente**: Ejecución de rutinas, progreso personal, calendario de citas.
- **Fisioterapeuta**: Gestión clínica, analítica avanzada, prescripción de rutinas, agenda.
