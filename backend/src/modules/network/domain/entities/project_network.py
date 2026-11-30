from datetime import UTC, date, datetime
from uuid import UUID, uuid7

from pydantic import BaseModel, ConfigDict, Field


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

    urgency: str = Field(
        ...,
        description = "Nível de prioridade do projeto"
    )

    order_status: dict[str, datetime] = Field(
        default = {'waiting_for_partner': datetime.now(UTC)},
        description = "Status do pedido e o timestamp de quando foi atualizado"
    )

    model_config = ConfigDict(
        extra = "forbid",
        populate_by_name = True
    )