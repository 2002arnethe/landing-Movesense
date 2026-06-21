from datetime import datetime, timedelta, timezone
from hashlib import sha256
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.security import create_access_token, create_refresh_token, hash_password, verify_password
from app.middleware.auth_middleware import get_current_user
from app.models.usuario import PerfilPaciente, PerfilTerapeuta, RefreshToken, Usuario
from app.schemas.auth import LoginRequest, RefreshRequest, RegisterRequest, TokenResponse

router = APIRouter(prefix="/auth", tags=["Autenticación"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(body: RegisterRequest, db: AsyncSession = Depends(get_db)):
    existing = await db.scalar(select(Usuario).where(Usuario.email == body.email))
    if existing:
        raise HTTPException(status_code=400, detail="El email ya está registrado.")

    usuario = Usuario(
        email=body.email,
        password_hash=hash_password(body.password),
        rol=body.rol,
        nombre=body.nombre,
        apellido=body.apellido,
        telefono=body.telefono,
    )
    db.add(usuario)
    await db.flush()  # obtiene el ID antes del commit

    if body.rol == "paciente":
        db.add(PerfilPaciente(usuario_id=usuario.id))
    elif body.rol == "fisioterapeuta":
        db.add(PerfilTerapeuta(usuario_id=usuario.id, numero_colegiatura=body.numero_colegiatura))

    access = create_access_token(str(usuario.id), usuario.rol)
    refresh = create_refresh_token(str(usuario.id))

    db.add(RefreshToken(
        usuario_id=usuario.id,
        token_hash=sha256(refresh.encode()).hexdigest(),
        expira_en=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    ))

    return TokenResponse(access_token=access, refresh_token=refresh, rol=usuario.rol, nombre=usuario.nombre_completo)


@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    usuario = await db.scalar(select(Usuario).where(Usuario.email == body.email, Usuario.activo == True))
    if not usuario or not verify_password(body.password, usuario.password_hash):
        raise HTTPException(status_code=401, detail="Credenciales incorrectas.")

    access = create_access_token(str(usuario.id), usuario.rol)
    refresh = create_refresh_token(str(usuario.id))

    db.add(RefreshToken(
        usuario_id=usuario.id,
        token_hash=sha256(refresh.encode()).hexdigest(),
        expira_en=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    ))

    return TokenResponse(access_token=access, refresh_token=refresh, rol=usuario.rol, nombre=usuario.nombre_completo)


@router.post("/refresh", response_model=TokenResponse)
async def refresh_tokens(body: RefreshRequest, db: AsyncSession = Depends(get_db)):
    token_hash = sha256(body.refresh_token.encode()).hexdigest()
    stored = await db.scalar(
        select(RefreshToken).where(
            RefreshToken.token_hash == token_hash,
            RefreshToken.revocado == False,
            RefreshToken.expira_en > datetime.now(timezone.utc),
        )
    )
    if not stored:
        raise HTTPException(status_code=401, detail="Refresh token inválido o expirado.")

    stored.revocado = True  # rotación: invalida el token usado
    usuario = await db.get(Usuario, stored.usuario_id)

    new_access = create_access_token(str(usuario.id), usuario.rol)
    new_refresh = create_refresh_token(str(usuario.id))

    db.add(RefreshToken(
        usuario_id=usuario.id,
        token_hash=sha256(new_refresh.encode()).hexdigest(),
        expira_en=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    ))

    return TokenResponse(access_token=new_access, refresh_token=new_refresh, rol=usuario.rol, nombre=usuario.nombre_completo)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(body: RefreshRequest, current_user=Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    token_hash = sha256(body.refresh_token.encode()).hexdigest()
    stored = await db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    if stored:
        stored.revocado = True
