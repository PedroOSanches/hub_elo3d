from datetime import date
from uuid import uuid4

from pytest import raises

from src.modules.printers.domain.entities.printer import Printer
from src.modules.printers.domain.entities.status_printer import StatusPrinter
from src.modules.project.domain.entities.project import Project
from src.modules.project.domain.entities.project_file import ProjectFile
from src.modules.project.domain.enums.category_enum import Category
from src.modules.project.domain.enums.order_status_enum import OrderStatus
from src.modules.project.domain.enums.urgency_enum import Urgency
from src.modules.project.domain.errors.project_errors import ProjectNotFoundError
from src.modules.project.infra.repositories.project_repository_mock import (
    ProjectRepositoryMock,
)


def valid_project() -> Project:
    return Project(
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
                object_key="projects/teste/modelo.stl",
                size=123,
                content_type="model/stl",
            )
        ],
    )

def valid_printer() -> Printer:
    return Printer(
        apelido="Impressora 1",
        modelo="Ender 3",
        tecnologia_impressao="FDM",
        usuario_id=uuid4(),
        status=StatusPrinter.DISPONIVEL,
        largura=100,
        altura=100,
        profundidade=100,
    )

def test_accept_project_persists_project():
    repo = ProjectRepositoryMock()
    project = repo.create_project(valid_project())
    project.register_order_status(OrderStatus.RECEIVED)

    repo.accept_project(project, valid_printer())

    saved = repo.get_project(project.id)
    assert saved.current_order_status == OrderStatus.RECEIVED

def test_accept_project_not_found():
    repo = ProjectRepositoryMock()

    with raises(ProjectNotFoundError):
        repo.accept_project(valid_project(), valid_printer())