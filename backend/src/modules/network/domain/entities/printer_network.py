from uuid import UUID, uuid7

from pydantic import BaseModel, ConfigDict, Field, field_validator



class PrinterNetwork(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, validate_assignment=True)

    id: UUID = Field(default_factory=uuid7)
    apelido: str = Field(min_length=1)
    modelo: str = Field(min_length=1)
    tecnologia_impressao: str = Field(min_length=1)
    usuario_id: UUID 
    filamentos_aceitos: list[UUID] = Field(default_factory=list)
    status: str = 'disponivel'

    @field_validator("filamentos_aceitos")
    @classmethod
    def _sem_duplicados(cls, v: list[int]) -> list[int]:
        return list(dict.fromkeys(v))