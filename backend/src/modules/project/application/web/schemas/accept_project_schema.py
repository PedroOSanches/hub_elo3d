from uuid import UUID

from pydantic import BaseModel, ConfigDict

from src.modules.project.application.web.schemas.create_project_schema import (
    CreateProjectResponseSchema,
)


class AcceptProjectRequestSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    printer_id: UUID

class AcceptProjectResponseSchema(CreateProjectResponseSchema):
    pass