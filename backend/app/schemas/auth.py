from typing import Literal
from pydantic import BaseModel, EmailStr, Field, field_validator


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    rol: Literal["paciente", "fisioterapeuta"]
    nombre: str = Field(min_length=2, max_length=100)
    apellido: str = Field(min_length=2, max_length=100)
    telefono: str | None = None
    numero_colegiatura: str | None = None  # solo para terapeutas

    @field_validator("numero_colegiatura")
    @classmethod
    def colegiatura_required_for_terapeuta(cls, v, info):
        if info.data.get("rol") == "fisioterapeuta" and not v:
            raise ValueError("El número de colegiatura es obligatorio para fisioterapeutas.")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    rol: str
    nombre: str
