from fastapi import APIRouter, Depends, Request, status

from src.modules.printers.application.controllers.create_printer_controller import (
    CreatePrinterController,
)
from src.modules.printers.application.usecases.create_printer_usecase import (
    CreatePrinterUsecase,
)
from src.modules.printers.application.web.dependencies import (
    get_repo_printer,
    get_user_gateway,
)
from src.modules.printers.application.web.schemas.create_printer_schema import (
    CreatePrinterRequestSchema,
)
from src.modules.printers.application.web.schemas.printer_schema import (
    PrinterResponseSchema,
)

create_router = APIRouter()


def get_create_printer_dependencies() -> CreatePrinterController:
    repo = get_repo_printer()
    user_gateway = get_user_gateway()
    usecase = CreatePrinterUsecase(repo=repo, user_gateway=user_gateway)
    controller = CreatePrinterController(usecase)
    return controller


@create_router.post(
    "/create",
    status_code=status.HTTP_201_CREATED,
    response_model=PrinterResponseSchema,
)
async def create_printer(
    request: Request,
    body: CreatePrinterRequestSchema,
    controller: CreatePrinterController = Depends(get_create_printer_dependencies),
):
    user_id = request.state.current_user['user_id']
    return controller(body, user_id)