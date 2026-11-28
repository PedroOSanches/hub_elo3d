import uuid

from pydantic import Field

from src.modules.printers.application.web.schemas.base_request_schema import (
    BaseRequestSchema,
)
from src.modules.printers.domain.entities.status_printer import StatusPrinter


class CreatePrinterRequestSchema(BaseRequestSchema):
    campos_obrigatorios = (
        "apelido",
        "modelo",
        "tecnologia_impressao",
        "altura",
        "largura",
        "profundidade",
    )

    apelido: str = Field(..., min_length=1, description="Apelido da printer")
    modelo: str = Field(..., min_length=1, description="Modelo da printer")
    tecnologia_impressao: str = Field(..., min_length=1, description="Ex.: FDM, SLA")
    filamentos_aceitos: list[uuid.UUID] = Field(default_factory=list)
    status: StatusPrinter = Field(
        default=StatusPrinter.DISPONIVEL,
        description="Status atual da impressora"
    )

    altura: int
    largura: int
    profundidade: int