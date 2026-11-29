from typing import Any

from src.modules.network.domain.repositories.network_repository_interface import (
    INetworkRepository,
)


class NetworkUsecase:

    def __init__(self, repo: INetworkRepository) -> None:
        self.repo = repo

    def __call__(self) -> Any:

        return self.repo.get_network()