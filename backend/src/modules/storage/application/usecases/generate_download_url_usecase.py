from typing import Any

from src.modules.storage.domain.gateways.gateway_storage_interface import (
    IGatewayStorage,
)


class DownloadUsecase:
    def __init__(self, gateway: IGatewayStorage) -> None:
        self.gateway = gateway

    def __call__(self, object_key: str, file_name: str) -> Any:
        return self.gateway.generate_download_url(
            object_key=object_key,
            file_name=file_name
        )