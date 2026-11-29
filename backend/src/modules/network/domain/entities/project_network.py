from datetime import UTC, date, datetime
from uuid import UUID, uuid7

from pydantic import BaseModel, ConfigDict, Field

from src.modules.network.domain.entities.project_file_network import ProjectFileNetwork


class ProjectNetwork(BaseModel):
    id: UUID = Field(
        default_factory = uuid7,
        description = "ID do projeto"
    )

    title: str = Field(
        ...,
        min_length = 3,
        description = "Título do projeto"
    )

    date_end: date = Field(
        ...,
        description = "Prazo estimado para término do projeto"
    )

    pieces_quantity: int = Field(
        ...,
        gt = 0,
        description = "Quantidade de peças necessárias para o projeto"
    )

    category: str = Field(
        ...,
        description = "Categoria do projeto"
    )

    description: str = Field(
        ...,
        min_length = 1,
        max_length = 280,
        description = "Descrição do projeto"
    )

    technical_info: str | None = Field(
        default = None,
        description = "Informações técnicas adicionais do projeto"
    )

    urgency: str = Field(
        ...,
        description = "Nível de prioridade do projeto"
    )

    order_status: dict[str, datetime] = Field(
        default = {'waiting_for_partner': datetime.now(UTC)},
        description = "Status do pedido e o timestamp de quando foi atualizado"
    )

    printer_id: UUID | None = Field(
        default = None,
        description = "ID da impressora associada ao projeto"
    )

    filament_id: UUID = Field(
        ...,
        description = "ID do filamento associado ao projeto"
    )

    files: list[ProjectFileNetwork] = Field(
        ...,
        min_length = 1,
        description = "Lista de arquivos anexados ao projeto"
    )

    model_config = ConfigDict(
        extra = "forbid",
        populate_by_name = True
    )