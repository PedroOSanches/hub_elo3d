from fastapi import APIRouter, Depends

from ....application.web.dependencies import get_gateway_s3
from ....application.web.schemas.generate_download_url_request_schema import (
    DownloadUrlRequestSchema,
)
from ...controllers.generate_download_url_controller import (
    DownloadController,
)
from ...usecases.generate_download_url_usecase import (
    DownloadUsecase,
)


def get_dependencies_upload_url():
    
    gateway = get_gateway_s3()
    usecase = DownloadUsecase(gateway)
    return DownloadController(usecase)

download_route = APIRouter()

@download_route.post('/download')
def get_download_urls(
    files: list[DownloadUrlRequestSchema],
    controller: DownloadController = Depends(get_dependencies_upload_url)
):
    return [
        controller(file.object_key, file.file_name)
        for file in files
    ]