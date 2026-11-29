from datetime import date
from uuid import uuid7

from fastapi import FastAPI
from fastapi.testclient import TestClient
from pytest import fixture, mark

from src.modules.printers.domain.entities.printer import Printer
from src.modules.printers.domain.entities.status_printer import StatusPrinter
from src.modules.printers.infra.repositories.printer_repository_mock import (
    PrinterRepositoryMock
)
from src.modules.project.application.controllers.accept_project_controller import (
    AcceptProjectController
)
from src.modules.project.application.usecases.accept_project_usecase import (
    AcceptProjectUsecase
)
from src.modules.project.application.web.routes.accept_project import (
    get_accept_project_dependencies,
    get_current_user
)
from src.modules.project.application.web.routes.index import project_router
from src.modules.project.domain.entities.project import Project
from src.modules.project.domain.entities.project_file import ProjectFile
from src.modules.project.domain.enums.order_status_enum import OrderStatus
from src.modules.project.infra.repositories.project_repository_mock import (
    ProjectRepositoryMock
)
from src.modules.user.domain.enums.role_enum import ROLE
from src.shared.errors.base_error import BaseError
from src.shared.web.error_handlers import base_error_handler


@fixture
def valid_project():
    return Project(
        title="Prótese de mão",
        date_end=date(2026, 12, 15),
        pieces_quantity=1,
        category="prosthesis",
        description="Projeto para reabilitação",
        urgency="high",
        filament_id=uuid7(),
        files=[
            ProjectFile(
                title="Modelo 3D",
                object_key="projects/mock/modelo.stl",
                size=123,
                content_type="model/stl",
            )
        ],
    )

def valid_printer(user_id, status=StatusPrinter.DISPONIVEL) -> Printer:
    return Printer(
        apelido="Impressora 1",
        modelo="Ender 3",
        tecnologia_impressao="FDM",
        usuario_id=user_id,
        status=status,
        largura=100,
        altura=100,
        profundidade=100,
    )

@fixture
def ctx():
    app = FastAPI()
    app.include_router(project_router, prefix="/projects")
    app.add_exception_handler(BaseError, base_error_handler)

    project_repo = ProjectRepositoryMock()
    printer_repo = PrinterRepositoryMock()
    controller = AcceptProjectController(
        AcceptProjectUsecase(project_repo, printer_repo)
    )

    user_id = uuid7()
    current = {"value": (user_id, ROLE.USER.value)}

    app.dependency_overrides[get_accept_project_dependencies] = lambda: controller
    app.dependency_overrides[get_current_user] = lambda: current["value"]

    with TestClient(app) as client:
        yield {
            "app": app,
            "client": client,
            "projects": project_repo,
            "printers": printer_repo,
            "user_id": user_id,
            "current": current,
        }

    app.dependency_overrides.clear()


class TestAcceptProjectRoute:
    def test_accept_project_successfully(self, ctx, valid_project):
        ctx["projects"].create_project(valid_project)
        printer = ctx["printers"].create_printer(valid_printer(ctx["user_id"]))

        response = ctx["client"].patch(
            f"/projects/accept/{valid_project.id}",
            json={"printer_id": str(printer.id)},
        )

        assert response.status_code == 200
        assert response.json()["id"] == str(valid_project.id)
        saved = ctx["projects"].get_project(valid_project.id)
        assert saved.current_order_status == OrderStatus.RECEIVED

    @mark.parametrize(
        "status", [StatusPrinter.EM_USO, StatusPrinter.INATIVA]
    )
    def test_cannot_accept_with_unavailable_printer(
        self, ctx, valid_project, status
    ):
        ctx["projects"].create_project(valid_project)
        printer = ctx["printers"].create_printer(
            valid_printer(ctx["user_id"], status)
        )

        response = ctx["client"].patch(
            f"/projects/accept/{valid_project.id}",
            json={"printer_id": str(printer.id)},
        )

        assert response.status_code == 409
        assert "not available" in response.json()["message"]
        saved = ctx["projects"].get_project(valid_project.id)
        assert saved.current_order_status != OrderStatus.RECEIVED

    def test_cannot_accept_with_printer_of_another_user(
        self, ctx, valid_project
    ):
        ctx["projects"].create_project(valid_project)
        printer = ctx["printers"].create_printer(valid_printer(uuid7()))

        response = ctx["client"].patch(
            f"/projects/accept/{valid_project.id}",
            json={"printer_id": str(printer.id)},
        )

        assert response.status_code == 403
        saved = ctx["projects"].get_project(valid_project.id)
        assert saved.current_order_status != OrderStatus.RECEIVED

    def test_forbidden_for_non_partner_role(self, ctx, valid_project):
        ctx["projects"].create_project(valid_project)
        printer = ctx["printers"].create_printer(valid_printer(ctx["user_id"]))
        ctx["current"]["value"] = (ctx["user_id"], ROLE.HOSPITAL.value)

        response = ctx["client"].patch(
            f"/projects/accept/{valid_project.id}",
            json={"printer_id": str(printer.id)},
        )

        assert response.status_code == 403

    def test_unauthenticated(self, ctx, valid_project):
        ctx["app"].dependency_overrides.pop(get_current_user)

        response = ctx["client"].patch(
            f"/projects/accept/{valid_project.id}",
            json={"printer_id": str(uuid7())},
        )

        assert response.status_code == 401

    def test_project_not_found(self, ctx):
        printer = ctx["printers"].create_printer(valid_printer(ctx["user_id"]))

        response = ctx["client"].patch(
            f"/projects/accept/{uuid7()}",
            json={"printer_id": str(printer.id)},
        )

        assert response.status_code == 404

    def test_printer_not_found(self, ctx, valid_project):
        ctx["projects"].create_project(valid_project)

        response = ctx["client"].patch(
            f"/projects/accept/{valid_project.id}",
            json={"printer_id": str(uuid7())},
        )

        assert response.status_code == 404

    def test_missing_printer_id(self, ctx, valid_project):
        ctx["projects"].create_project(valid_project)

        response = ctx["client"].patch(
            f"/projects/accept/{valid_project.id}", json={}
        )

        assert response.status_code == 422

    def test_invalid_project_id(self, ctx):
        response = ctx["client"].patch(
            "/projects/accept/invalid-uuid",
            json={"printer_id": str(uuid7())},
        )

        assert response.status_code == 422