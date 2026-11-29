from typing import Any

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    ModelWrapValidatorHandler,
    ValidationError,
    model_validator,
)

from src.shared.errors.domain_error import EntitieError


class AddressNetwork(BaseModel):

    street: str = Field(
        ...,
        min_length=5,
        examples=["Praça Mauá", "Av. dos states"]
    )

    number: str = Field(
        ...,
        min_length=1,
        examples=["S/N", "234"]
    )
    neighborhood: str = Field(
        ...,
        examples=["Sé", "Jardim Bela Vista"]
    )
    city: str = Field(
        ...,
        examples=['São Bernardo do Campo', 'São Paulo', 'Teresina']
    )
    state: str = Field(
        ...,
        min_length=2,
        max_length=2,
        examples=["SP", "MG", "PI"]
    )

    cep: str = Field(
        ...,
        min_length=9,
        max_length=9,
        examples=["12980-000", "09572-550"]
    )

    address_details: str | None = Field(
        default=None,
        examples=["Apto. 51", "Casa"]
    )

    model_config = ConfigDict(
        from_attributes=True,
        use_enum_values=True,
        extra="forbid",
        populate_by_name=True
    )

    @model_validator(mode='wrap')
    @classmethod
    def validar_modelo(
        cls, 
        data: Any, 
        handler: ModelWrapValidatorHandler
        ) -> AddressNetwork:
        try:
            return handler(data)
        except ValidationError as err:
            raise EntitieError(str(err.errors()[0]["loc"][0])) from err
