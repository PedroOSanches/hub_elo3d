
from uuid import uuid7

from src.modules.storage.application.usecases.generate_upload_url_usecase import (
    UploadUrlUsecase,
)
from src.modules.storage.application.web.schemas.generate_upload_urls_request import (
    GenerateUrlRequestSchema,
)
from src.modules.storage.application.web.schemas.upload_urls_response import (
    UploadUrlResponseSchema,
)


class UploadUrlController:

    def __init__(self, usecase: UploadUrlUsecase) -> None:
        self.usecase = usecase

    def __call__(
            self, 
            request: GenerateUrlRequestSchema
            ) -> list[UploadUrlResponseSchema]:

        project_name = "_".join(request.project_name.lower().split())
        return self.usecase(
            path=f'/{project_name}_{uuid7()}',
            files=request.files
        )