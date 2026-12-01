from fastapi import APIRouter

from src.modules.storage.application.web.routes.generate_upload_url_route import (
    generate_upload_route,
)
from src.modules.storage.application.web.routes.generete_download_url_router import (
    download_route,
)

storage_router = APIRouter()

storage_router.include_router(generate_upload_route)
storage_router.include_router(download_route)
