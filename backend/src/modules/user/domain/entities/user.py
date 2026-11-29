from datetime import UTC, datetime
import uuid
from typing import Any
from zoneinfo import ZoneInfo

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    ModelWrapValidatorHandler,
    ValidationError,
    model_validator,
)
from pydantic_extra_types.phone_numbers import PhoneNumber

from src.modules.user.domain.enums.role_enum import ROLE
from src.shared.errors.domain_error import EntitieError

from .address import Address


class User(BaseModel):
    user_id: uuid.UUID = Field(
        default_factory=uuid.uuid7,
        description="Identificador único de usuário"
    ) 
    name: str = Field(
        ...,
        min_length=3,
        description="Nome do Usuário"
    )

    email: EmailStr = Field(
        ...,
        description="Email do usuário",
        examples=["user@example.com", "user@aacd.com"]
    )

    address: Address = Field(
        ...,
        description="Endereço do usuário"
    )

    phone: PhoneNumber | None = Field(
        ...,
        description="Número de telefone do usuário"
    )
    password_hash: str | None = Field(
        default=None,
        description="Hash da senha do usuário",
        min_length=2,
    )

    institution_id: uuid.UUID | None = Field(
        default=None,
        description='Id do usuário institucional da AACD'
    )

    role: ROLE = Field(
        ...,
        description="As funções que o usuário tem no sistema"
    )

    created_at: datetime =  Field(
        default=datetime.now(UTC)
    )


    model_config = ConfigDict(
        use_enum_values=True,
        extra='forbid',
        populate_by_name=True
    )

    @model_validator(mode='wrap')
    @classmethod
    def validar_modelo(cls, data: Any, handler: ModelWrapValidatorHandler) -> User:
        try:
            return handler(data)
        except ValidationError as err:
            raise EntitieError(str(err.errors()[0]["loc"][0])) from err
    