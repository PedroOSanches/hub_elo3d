from typing import Any
from uuid import UUID

from src.modules.project.application.usecases.accept_project_usecase import (
    AcceptProjectUsecase,
)
from src.modules.project.application.web.schemas.accept_project_schema import (
    AcceptProjectResponseSchema,
)


class AcceptProjectController:
    def __init__(self, usecase: AcceptProjectUsecase):
        self.usecase = usecase

    def __call__(
        self,
        project_id: UUID,
        printer_id: UUID,
        user_id: UUID,
    ) -> dict[str, Any]:
        project = self.usecase(project_id, printer_id, user_id)

        response = AcceptProjectResponseSchema.model_validate(project)

        return response.model_dump(mode="json")