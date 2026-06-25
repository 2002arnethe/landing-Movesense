"""
Mensajería interna entre paciente y fisioterapeuta.
"""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import or_, and_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.middleware.auth_middleware import TokenPayload, get_current_user
from app.models.mensaje import Mensaje
from app.models.usuario import Usuario

router = APIRouter(prefix="/mensajes", tags=["Mensajería"])


class EnviarMensajeRequest(BaseModel):
    destinatario_id: UUID
    contenido: str = Field(min_length=1, max_length=2000)


@router.post("/enviar", status_code=201)
async def enviar_mensaje(
    body: EnviarMensajeRequest,
    current_user: TokenPayload = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    destinatario = await db.get(Usuario, body.destinatario_id)
    if not destinatario or not destinatario.activo:
        raise HTTPException(status_code=404, detail="Destinatario no encontrado.")
    if body.destinatario_id == current_user.user_id:
        raise HTTPException(status_code=400, detail="No puedes enviarte mensajes a ti mismo.")

    msg = Mensaje(
        remitente_id=current_user.user_id,
        destinatario_id=body.destinatario_id,
        contenido=body.contenido.strip(),
    )
    db.add(msg)
    await db.flush()
    return {"id": str(msg.id), "creado_en": msg.creado_en.isoformat()}


@router.get("/conversacion/{otro_id}")
async def obtener_conversacion(
    otro_id: UUID,
    current_user: TokenPayload = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Devuelve todos los mensajes entre el usuario actual y otro_id, marcando los no leídos como leídos."""
    rows = await db.execute(
        select(Mensaje, Usuario)
        .join(Usuario, Usuario.id == Mensaje.remitente_id)
        .where(
            or_(
                and_(Mensaje.remitente_id == current_user.user_id, Mensaje.destinatario_id == otro_id),
                and_(Mensaje.remitente_id == otro_id, Mensaje.destinatario_id == current_user.user_id),
            )
        )
        .order_by(Mensaje.creado_en.asc())
        .limit(100)
    )

    mensajes = []
    ids_no_leidos = []
    for msg, remitente in rows.all():
        mensajes.append({
            "id": str(msg.id),
            "remitente_id": str(msg.remitente_id),
            "remitente_nombre": remitente.nombre_completo,
            "es_propio": msg.remitente_id == current_user.user_id,
            "contenido": msg.contenido,
            "leido": msg.leido,
            "creado_en": msg.creado_en.isoformat(),
        })
        if not msg.leido and msg.destinatario_id == current_user.user_id:
            ids_no_leidos.append(msg.id)

    if ids_no_leidos:
        await db.execute(
            update(Mensaje).where(Mensaje.id.in_(ids_no_leidos)).values(leido=True)
        )

    otro = await db.get(Usuario, otro_id)
    return {
        "otro": {"id": str(otro_id), "nombre": otro.nombre_completo if otro else ""},
        "mensajes": mensajes,
    }


@router.get("/no-leidos")
async def contar_no_leidos(
    current_user: TokenPayload = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import func
    count = await db.scalar(
        select(func.count()).where(
            Mensaje.destinatario_id == current_user.user_id,
            Mensaje.leido == False,
        )
    )
    return {"no_leidos": count or 0}


@router.get("/contactos")
async def listar_contactos(
    current_user: TokenPayload = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Lista los usuarios con los que el usuario actual puede mensajearse (sus vinculaciones)."""
    from app.models.relacion import RelacionTerapeutaPaciente
    from sqlalchemy import func

    if current_user.rol == "paciente":
        relaciones = await db.execute(
            select(RelacionTerapeutaPaciente.terapeuta_id)
            .where(RelacionTerapeutaPaciente.paciente_id == current_user.user_id, RelacionTerapeutaPaciente.activo == True)
        )
        contacto_ids = [r[0] for r in relaciones.all()]
    else:
        relaciones = await db.execute(
            select(RelacionTerapeutaPaciente.paciente_id)
            .where(RelacionTerapeutaPaciente.terapeuta_id == current_user.user_id, RelacionTerapeutaPaciente.activo == True)
        )
        contacto_ids = [r[0] for r in relaciones.all()]

    contactos = []
    for cid in contacto_ids:
        usuario = await db.get(Usuario, cid)
        no_leidos = await db.scalar(
            select(func.count()).where(
                Mensaje.remitente_id == cid,
                Mensaje.destinatario_id == current_user.user_id,
                Mensaje.leido == False,
            )
        )
        ultimo = await db.scalar(
            select(Mensaje).where(
                or_(
                    and_(Mensaje.remitente_id == current_user.user_id, Mensaje.destinatario_id == cid),
                    and_(Mensaje.remitente_id == cid, Mensaje.destinatario_id == current_user.user_id),
                )
            ).order_by(Mensaje.creado_en.desc()).limit(1)
        )
        contactos.append({
            "id": str(cid),
            "nombre": usuario.nombre_completo if usuario else "",
            "rol": usuario.rol if usuario else "",
            "no_leidos": no_leidos or 0,
            "ultimo_mensaje": ultimo.contenido[:50] if ultimo else None,
            "ultimo_mensaje_en": ultimo.creado_en.isoformat() if ultimo else None,
        })

    return {"contactos": contactos}
