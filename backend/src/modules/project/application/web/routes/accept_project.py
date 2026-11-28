from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status

from src.modules.printers.application.web.dependencies import get_repo_printer
from src.modules.project.application.controllers.accept_project_controller import (
    AcceptProjectController,
)
from src.modules.project.application.usecases.accept_project_usecase import (
    AcceptProjectUsecase,
)
from src.modules.project.application.web.dependencies import get_repo_project
from src.modules.project.application.web.schemas.accept_project_schema import (
    AcceptProjectRequestSchema,
    AcceptProjectResponseSchema,
)
from src.modules.user.domain.enums.role_enum import ROLE

accept_project_router = APIRouter()


def get_accept_project_dependencies() -> AcceptProjectController:
    project_repo = get_repo_project()
    printer_repo = get_repo_printer()
    usecase = AcceptProjectUsecase(project_repo, printer_repo)
    return AcceptProjectController(usecase)

def get_current_user(request: Request) -> tuple[UUID, str]:
    current_user = getattr(request.state, "current_user", None)

    if not isinstance(current_user, dict):
        raise HTTPException(status_code=401, detail="Usuário não autenticado")

    try:
        return UUID(current_user["user_id"]), str(current_user["role"])
    except (KeyError, ValueError, TypeError):
        raise HTTPException(
            status_code=401, detail="Usuário não autenticado"
        ) from None

@accept_project_router.patch(
    "/accept/{project_id}",
    status_code=status.HTTP_200_OK,
    response_model=AcceptProjectResponseSchema,
)
async def accept_project(
    project_id: UUID,
    body: AcceptProjectRequestSchema,
    controller: AcceptProjectController = Depends(
        get_accept_project_dependencies
    ),
    current_user: tuple[UUID, str] = Depends(get_current_user),
):
    user_id, role = current_user

    if role != ROLE.USER.value:
        raise HTTPException(
            status_code=403,
            detail="Sem permissão para aceitar projetos",
        )

    return controller(project_id, body.printer_id, user_id)