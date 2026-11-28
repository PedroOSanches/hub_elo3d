from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status

from src.modules.project.application.controllers.get_all_projects_controller import (
    GetAllProjectsController,
)
from src.modules.project.application.usecases.get_all_projects_usecase import (
    GetAllProjectsUsecase,
)
from src.modules.project.application.web.dependencies import get_repo_project
from src.modules.project.application.web.schemas.get_all_projects_schema import (
    GetAllProjectsResponseSchema,
)

get_all_projects_router = APIRouter()

def get_get_all_projects_dependencies() -> GetAllProjectsController:
    repo = get_repo_project()
    usecase = GetAllProjectsUsecase(repo)
    controller = GetAllProjectsController(usecase)

    return controller

def get_get_all_projects_user(request: Request) -> tuple[UUID, str]:
    current_user = getattr(request.state, "current_user", None)

    if not isinstance(current_user, dict):
        raise HTTPException(status_code=401, detail="Usuário não autenticado")

    try:
        return UUID(current_user["user_id"]), str(current_user["role"])
    except (KeyError, ValueError, TypeError):
        raise HTTPException(
            status_code=401, detail="Usuário não autenticado"
        ) from None

@get_all_projects_router.get(
    "/get_all",
    status_code=status.HTTP_200_OK,
    response_model=GetAllProjectsResponseSchema
)
async def get_all_projects(
    controller: GetAllProjectsController = Depends(get_get_all_projects_dependencies),
    current_user: tuple[UUID, str] = Depends(get_get_all_projects_user)
):
    user_id, role = current_user
    return controller(user_id, role)