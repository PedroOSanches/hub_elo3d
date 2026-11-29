import uuid
from datetime import UTC, datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
)
from pydantic_extra_types.phone_numbers import PhoneNumber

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

    created_at: datetime = Field(
        default_factory=lambda: datetime.now(UTC)
    )


    model_config = ConfigDict(
        use_enum_values=True,
        extra='forbid',
        populate_by_name=True
    )
