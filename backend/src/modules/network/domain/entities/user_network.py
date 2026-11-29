from datetime import UTC, datetime
import uuid
from typing import Any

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

from src.shared.errors.domain_error import EntitieError

from .address_network import AddressNetwork


class UserNetwork(BaseModel):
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

    address: AddressNetwork = Field(
        ...,
        description="Endereço do usuário"
    )

    phone: PhoneNumber | None = Field(
        ...,
        description="Número de telefone do usuário"
    )


    institution_id: uuid.UUID | None = Field(
        default=None,
        description='Id do usuário institucional da AACD'
    )

    role: str = Field(
        ...,
        description="As funções que o usuário tem no sistema"
    )

    created_at: datetime = Field(
        default=datetime.now(UTC)
    )


    model_config = ConfigDict(
        use_enum_values=True,
        extra='forbid',
        populate_by_name=True
    )

    @model_validator(mode='wrap')
    @classmethod
    def validar_modelo(cls, data: Any, handler: ModelWrapValidatorHandler) -> UserNetwork:
        try:
            return handler(data)
        except ValidationError as err:
            raise EntitieError(str(err.errors()[0]["loc"][0])) from err
    