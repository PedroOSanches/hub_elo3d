from src.modules.network.application.usecases.network_usecase import NetworkUsecase
from src.modules.network.application.web.schemas.network_response_schema import (
    NetworkResponseSchema,
)


class NetworkController:

    def __init__(self, usecase: NetworkUsecase) -> None:
        self.usecase = usecase

    def __call__(self) -> list[NetworkResponseSchema]:
        
        network = self.usecase()

        return [
            NetworkResponseSchema(
                user=user,
                printers=printers,
                projects=projects,
            )
            for user, printers, projects in network
        ]