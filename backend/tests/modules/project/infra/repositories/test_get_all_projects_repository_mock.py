from datetime import date
from uuid import uuid4

from pytest import fixture

from src.modules.project.domain.entities.project import Project
from src.modules.project.domain.entities.project_file import ProjectFile
from src.modules.project.infra.repositories.project_repository_mock import (
    ProjectRepositoryMock,
)


@fixture
def repo():
    return ProjectRepositoryMock()

@fixture
def valid_project():
    return Project(
        title="Prótese de mão",
        date_end=date(2026, 11, 15),
        pieces_quantity=1,
        category="prosthesis",
        description="Projeto para reabilitação",
        urgency="high",
        filament_id=uuid4(),
        files=[
            ProjectFile(
                title="Modelo 3D",
                object_key="01a1eb3e-d77e-738b-97ef-cb486c7ad4ab",
                size=123,
                content_type='model/stl'
            )
        ],
    )

class TestGetAllProjectsRepositoryMock:
    def test_get_all_projects_success(self, repo, valid_project):
        second_project = valid_project.model_copy(update={"id": uuid4(), "title": "Prótese de perna", "category": "prosthesis"})

        repo.create_project(valid_project)
        repo.create_project(second_project)

        response = repo.get_all_projects()

        assert len(response) == 2
        assert valid_project in response
        assert second_project in response

    def test_get_all_projects_empty(self, repo):
        response = repo.get_all_projects()

        assert response == []

    def test_get_all_projects_returns_only_projects_created(self, repo, valid_project):
        repo.create_project(valid_project)

        response = repo.get_all_projects()

        assert len(response) == 1
        assert response[0] is valid_project

    def test_get_all_projects_by_user_returns_only_user_printers(self, repo, valid_project):
        user_id, printer_id = uuid4(), uuid4()
        mine = valid_project.model_copy(update={"printer_id": printer_id})
        other = valid_project.model_copy(update={"id": uuid4(), "printer_id": uuid4()})
        no_printer = valid_project.model_copy(update={"id": uuid4()})

        for project in [mine, other, no_printer]:
            repo.create_project(project)
        repo.add_user_printer(user_id, printer_id)

        assert repo.get_all_projects(user_id) == [mine]
        assert len(repo.get_all_projects()) == 3

    def test_get_all_projects_by_user_without_printers(self, repo, valid_project):
        repo.create_project(valid_project)

        assert repo.get_all_projects(uuid4()) == []