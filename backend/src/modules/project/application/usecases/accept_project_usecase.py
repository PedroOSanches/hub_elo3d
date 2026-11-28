from uuid import UUID

from src.modules.printers.domain.entities.status_printer import StatusPrinter
from src.modules.printers.domain.repositories.i_printer_repository import (
    IPrinterRepository,
)
from src.modules.project.domain.enums.order_status_enum import OrderStatus
from src.modules.project.domain.errors.project_errors import (
    PrinterNotAvailableError,
    PrinterNotOwnedByUserError,
)
from src.modules.project.domain.repositories.project_repository_interface import (
    IProjectRepository,
)


class AcceptProjectUsecase:
    def __init__(
        self,
        project_repository: IProjectRepository,
        printer_repository: IPrinterRepository,
    ):
        self.project_repository = project_repository
        self.printer_repository = printer_repository

    def __call__(
        self,
        project_id: UUID,
        printer_id: UUID,
        user_id: UUID,
    ):
        project = self.project_repository.get_project(project_id)
        printer = self.printer_repository.get_printer(printer_id)

        if printer.usuario_id != user_id:
            raise PrinterNotOwnedByUserError()

        if not printer.disponivel:
            raise PrinterNotAvailableError()

        project.register_order_status(
            OrderStatus.RECEIVED
        )
        printer.alterar_status(StatusPrinter.EM_USO)

        self.project_repository.accept_project(project, printer)

        return project