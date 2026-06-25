from datetime import datetime, timedelta, timezone
from typing import Any
<<<<<<< HEAD
import hashlib
import uuid

import bcrypt
from jose import JWTError, jwt

from app.core.config import settings


def _prepare(plain: str) -> bytes:
    return hashlib.sha256(plain.encode()).hexdigest().encode()


def hash_password(plain: str) -> str:
    return bcrypt.hashpw(_prepare(plain), bcrypt.gensalt()).decode()


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(_prepare(plain), hashed.encode())
=======
import uuid

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(plain: str) -> str:
    return pwd_context.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)
>>>>>>> ac86a469e1c192cfa1255b70ce1af39ff955adad


def _build_token(subject: str, extra: dict[str, Any], expire_delta: timedelta) -> str:
    expire = datetime.now(timezone.utc) + expire_delta
    payload = {"sub": subject, "exp": expire, "jti": str(uuid.uuid4()), **extra}
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def create_access_token(user_id: str, rol: str) -> str:
    return _build_token(
        subject=user_id,
        extra={"rol": rol, "type": "access"},
        expire_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )


def create_refresh_token(user_id: str) -> str:
    return _build_token(
        subject=user_id,
        extra={"type": "refresh"},
        expire_delta=timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    )


def decode_token(token: str) -> dict[str, Any]:
    try:
        return jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    except JWTError as exc:
        raise ValueError("Token inválido o expirado") from exc
