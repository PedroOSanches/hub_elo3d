from uuid import UUID

from src.modules.project.domain.entities.project import Project
from src.modules.project.domain.repositories.project_repository_interface import (
    IProjectRepository,
)

HOSPITAL_ROLES = {"hospital", "user_hospital"}


class GetAllProjectsUsecase:
    def __init__(self, repo: IProjectRepository):
        self.repo = repo

    def __call__(self, user_id: UUID, role: str) -> list[Project]:
        # hospital vê todos, parceiro só os das suas impressoras
        if role in HOSPITAL_ROLES:
            return self.repo.get_all_projects()
        return self.repo.get_all_projects(user_id)