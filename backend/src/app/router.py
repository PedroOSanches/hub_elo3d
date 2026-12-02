from fastapi import APIRouter

from src.app.easter_egg import teapot
from src.modules.auth.application.web.routes.index import auth_router
from src.modules.filaments.application.web.routes.index import router as filament_router
from src.modules.network.application.web.routes import router as network
from src.modules.printers.application.web.routes.index import router as printers_router
from src.modules.project.application.web.routes.index import project_router
from src.modules.storage.application.web.routes import storage_router
from src.modules.user.application.web.routes.index import user_router

api_router = APIRouter(prefix="/api")

api_router.include_router(user_router, prefix='/user', tags=['User'])
api_router.include_router(auth_router, prefix='/auth', tags=['Auth'])
api_router.include_router(printers_router, prefix='/printer', tags=['Printer'])
api_router.include_router(project_router, prefix="/projects", tags=["Projects"])
api_router.include_router(storage_router, prefix='/projects/storage', tags=[
    'Projects', 
    'Storage'
    ])
api_router.include_router(filament_router, prefix='/filament', tags=['Filament'])
api_router.include_router(network, prefix='/network', tags=['Network'])
api_router.include_router(teapot)