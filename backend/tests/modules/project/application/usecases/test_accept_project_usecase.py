from datetime import date
from unittest.mock import Mock
from uuid import uuid4
from pytest import mark, raises

from src.modules.project.domain.entities.project import Project
from src.modules.project.domain.entities.project_file import ProjectFile
from src.modules.project.domain.enums.category_enum import Category
from src.modules.project.domain.enums.order_status_enum import OrderStatus
from src.modules.project.domain.enums.urgency_enum import Urgency
from src.modules.printers.domain.entities.printer import Printer
from src.modules.printers.domain.entities.status_printer import StatusPrinter
from src.modules.project.application.usecases.accept_project_usecase import (
    AcceptProjectUsecase
)
from src.modules.project.domain.errors.project_errors import (
    PrinterNotOwnedByUserError,
    PrinterNotAvailableError
)


def test_accept_project_successfully():
    project_repository = Mock()
    printer_repository = Mock()

    user_id = uuid4()

    project = Project(
        title="Prótese de mão",
        date_end=date(2026, 12, 15),
        pieces_quantity=1,
        category=Category.PROSTHESIS,
        description="Prótese de mão para paciente",
        urgency=Urgency.HIGH,
        filament_id=uuid4(),
        files=[
            ProjectFile(
                title="Modelo 3D",
                object_key="projects/mock_ortese_craniana/01a1fa0d-bcb1-73ab-8108-733b38b4bad2.stl",
                size=123,
                content_type="model/stl",
            )
        ],
    )

    printer = Printer(
        apelido="Impressora 1",
        modelo="Ender 3",
        tecnologia_impressao="FDM",
        usuario_id=user_id,
        status=StatusPrinter.DISPONIVEL,
        largura=100,
        altura=100,
        profundidade=100,
    )

    project_repository.get_project.return_value = project
    printer_repository.get_printer.return_value = printer

    usecase = AcceptProjectUsecase(
        project_repository,
        printer_repository,
    )

    usecase(
        project_id=project.id,
        printer_id=printer.id,
        user_id=user_id,
    )

    assert project.current_order_status == OrderStatus.RECEIVED
    assert printer.status == StatusPrinter.EM_USO

    project_repository.accept_project.assert_called_once_with(
        project,
        printer,
    )

@mark.parametrize(
    "status",
    [StatusPrinter.EM_USO, StatusPrinter.INATIVA],
)
def test_cannot_accept_project_with_unavailable_printer(status):
    project_repository = Mock()
    printer_repository = Mock()

    project = Project(
        title="Prótese de mão",
        date_end=date(2026, 12, 15),
        pieces_quantity=1,
        category=Category.PROSTHESIS,
        description="Prótese de mão para paciente",
        urgency=Urgency.HIGH,
        filament_id=uuid4(),
        files=[
            ProjectFile(
                title="Modelo 3D",
                object_key="projects/mock_ortese_craniana/01a1fa0d-bcb1-73ab-8108-733b38b4bad2.stl",
                size=123,
                content_type="model/stl",
            )
        ],
    )

    printer = Printer(
        apelido="Impressora 1",
        modelo="Ender 3",
        tecnologia_impressao="FDM",
        usuario_id=uuid4(),
        status=status,
        largura=100,
        altura=100,
        profundidade=100,
    )

    project_repository.get_project.return_value = project
    printer_repository.get_printer.return_value = printer

    usecase = AcceptProjectUsecase(
        project_repository,
        printer_repository,
    )

    with raises(PrinterNotAvailableError):
        usecase(
            project_id=project.id,
            printer_id=printer.id,
            user_id=printer.usuario_id,
        )

    project_repository.accept_project.assert_not_called()

def test_cannot_accept_printer_owned_by_another_user():
    project_repository = Mock()
    printer_repository = Mock()

    project = Project(
        title="Prótese de mão",
        date_end=date(2026, 12, 15),
        pieces_quantity=1,
        category=Category.PROSTHESIS,
        description="Prótese de mão para paciente",
        urgency=Urgency.HIGH,
        filament_id=uuid4(),
        files=[
            ProjectFile(
                title="Modelo 3D",
                object_key="projects/mock_ortese_craniana/01a1fa0d-bcb1-73ab-8108-733b38b4bad2.stl",
                size=123,
                content_type="model/stl",
            )
        ],
    )

    printer = Printer(
        apelido="Impressora 1",
        modelo="Ender 3",
        tecnologia_impressao="FDM",
        usuario_id=uuid4(),
        status=StatusPrinter.DISPONIVEL,
        largura=100,
        altura=100,
        profundidade=100,
    )

    project_repository.get_project.return_value = project
    printer_repository.get_printer.return_value = printer

    usecase = AcceptProjectUsecase(
        project_repository,
        printer_repository,
    )

    with raises(PrinterNotOwnedByUserError):
        usecase(
            project_id=project.id,
            printer_id=printer.id,
            user_id=uuid4(),
        )

    project_repository.accept_project.assert_not_called()