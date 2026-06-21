from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.security import decode_token

bearer_scheme = HTTPBearer()


class TokenPayload:
    def __init__(self, user_id: UUID, rol: str):
        self.user_id = user_id
        self.rol = rol


def _extract_token(credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer_scheme)]) -> TokenPayload:
    try:
        payload = decode_token(credentials.credentials)
        if payload.get("type") != "access":
            raise ValueError("Tipo de token incorrecto")
        return TokenPayload(user_id=UUID(payload["sub"]), rol=payload["rol"])
    except (ValueError, KeyError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


def get_current_user(token: Annotated[TokenPayload, Depends(_extract_token)]) -> TokenPayload:
    return token


def require_role(*roles: str):
    """Dependency factory que restringe acceso a roles específicos."""
    def _check(token: Annotated[TokenPayload, Depends(get_current_user)]) -> TokenPayload:
        if token.rol not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Acceso restringido. Rol requerido: {', '.join(roles)}",
            )
        return token
    return _check


# Shortcuts para los dos roles principales
require_paciente = require_role("paciente")
require_terapeuta = require_role("fisioterapeuta")
require_any_auth = require_role("paciente", "fisioterapeuta", "admin")
