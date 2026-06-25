from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

<<<<<<< HEAD
from app.api.v1 import auth, sesiones, terapeuta, vinculacion, mensajes
=======
from app.api.v1 import auth, sesiones, terapeuta
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad
from app.core.config import settings
from app.core.database import engine, Base


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/v1")
app.include_router(sesiones.router, prefix="/api/v1")
app.include_router(terapeuta.router, prefix="/api/v1")
<<<<<<< HEAD
app.include_router(vinculacion.router, prefix="/api/v1")
app.include_router(mensajes.router, prefix="/api/v1")
=======
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad


@app.get("/health")
async def health():
    return {"status": "ok", "version": settings.APP_VERSION}
