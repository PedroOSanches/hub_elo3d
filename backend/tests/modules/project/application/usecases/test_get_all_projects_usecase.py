from unittest.mock import Mock
from uuid import uuid4

from pytest import fixture, mark

from src.modules.project.application.usecases.get_all_projects_usecase import (
    GetAllProjectsUsecase,
)
from src.modules.project.domain.entities.project import Project
from src.modules.project.domain.repositories.project_repository_interface import (
    IProjectRepository,
)


@fixture
def repo():
    return Mock(spec=IProjectRepository)

class TestGetAllProjectsUsecase:
    @mark.parametrize("role", ["hospital", "user_hospital"])
    def test_hospital_gets_all_projects(self, repo, role):
        projects = [
            Mock(spec=Project),
            Mock(spec=Project)
        ]

        repo.get_all_projects.return_value = projects
        usecase = GetAllProjectsUsecase(repo)
        response = usecase(uuid4(), role)

        assert response is projects
        assert len(response) == 2

        repo.get_all_projects.assert_called_once_with()

    def test_partner_gets_only_own_projects(self, repo):
        user_id = uuid4()
        projects = [Mock(spec=Project)]

        repo.get_all_projects.return_value = projects
        usecase = GetAllProjectsUsecase(repo)
        response = usecase(user_id, "user")

        assert response is projects

        repo.get_all_projects.assert_called_once_with(user_id)

    def test_unknown_role_is_treated_as_partner(self, repo):
        user_id = uuid4()
        repo.get_all_projects.return_value = []

        GetAllProjectsUsecase(repo)(user_id, "xpto")

        repo.get_all_projects.assert_called_once_with(user_id)

    def test_get_all_projects_empty(self, repo):
        repo.get_all_projects.return_value = []

        usecase = GetAllProjectsUsecase(repo)
        response = usecase(uuid4(), "hospital")

        assert response == []

        repo.get_all_projects.assert_called_once_with()