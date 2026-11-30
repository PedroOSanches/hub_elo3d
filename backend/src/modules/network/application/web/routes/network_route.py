from fastapi import APIRouter, Depends, Request, status

from src.modules.network.application.controllers.network_controller import (
    NetworkController,
)
from src.modules.network.application.usecases.network_usecase import NetworkUsecase
from src.modules.network.application.web.dependencies import get_repo_network
from src.modules.network.application.web.schemas.network_response_schema import (
    NetworkResponseSchema,
)
from src.modules.network.domain.errors.network_usecase_errors import (
    ForbiddenActionNetwork,
)


def get_dependencies_network():
    repo = get_repo_network()
    usecase = NetworkUsecase(repo=repo)
    return NetworkController(usecase)

network_router = APIRouter()


@network_router.get(
        '/',
        status_code=status.HTTP_200_OK,
        response_model=list[NetworkResponseSchema]
        )
def network(
    request: Request,
    controller: NetworkController = Depends(get_dependencies_network)
    ):
    role = request.state.current_user['role']
    if role not in ('hospital', 'user_hospital'):
        raise ForbiddenActionNetwork()

    return controller()
    
    