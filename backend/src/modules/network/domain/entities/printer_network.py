from uuid import UUID, uuid7

from pydantic import BaseModel, ConfigDict, Field


class PrinterNetwork(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, validate_assignment=True)

    id: UUID = Field(default_factory=uuid7)
