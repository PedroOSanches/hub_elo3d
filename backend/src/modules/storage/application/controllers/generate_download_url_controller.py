from typing import Any

from src.modules.storage.application.usecases.generate_download_url_usecase import DownloadUsecase
from src.modules.storage.application.web.schemas.download_response_schema import DownloadResponseSchema


class DownloadController:
    def __init__(self, usecase: DownloadUsecase) -> None:
        self.usecase = usecase

    def __call__(self, object_key: str, file_name: str) -> DownloadResponseSchema:
        return DownloadResponseSchema(
            download_url=self.usecase(object_key, file_name)
            )