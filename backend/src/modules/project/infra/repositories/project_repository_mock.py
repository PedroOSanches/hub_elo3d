
from datetime import date
from uuid import UUID

from src.modules.printers.domain.entities.printer import Printer
from src.modules.project.domain.entities.project import Project
from src.modules.project.domain.entities.project_file import ProjectFile
from src.modules.project.domain.enums.category_enum import Category
from src.modules.project.domain.enums.urgency_enum import Urgency
from src.modules.project.domain.errors.project_errors import ProjectNotFoundError
from src.modules.project.domain.repositories.project_repository_interface import (
    IProjectRepository,
)


class ProjectRepositoryMock(IProjectRepository):

    def __init__(self):
        self.projects: dict[UUID, Project] = {}
        # no banco isso é o relacionamento User <- HAS_PRINTER - Printer
        self.printers_by_user: dict[UUID, set[UUID]] = {}

    def add_user_printer(self, user_id: UUID, printer_id: UUID) -> None:
        self.printers_by_user.setdefault(user_id, set()).add(printer_id)

    def create_project(self, project: Project) -> Project:
        self.projects[project.id] = project
        return project

    def get_project(self, project_id: UUID) -> Project:
        project = self.projects.get(project_id)

        if project is None:
            raise ProjectNotFoundError(project_id)

        return project

    def get_all_projects(self, user_id: UUID | None = None) -> list[Project]:
        projects = list(self.projects.values())

        if user_id is None:
            return projects

        printers = self.printers_by_user.get(user_id, set())
        return [p for p in projects if p.printer_id in printers]

    def update_project(
        self,
        project_id: UUID,
        updated_project: Project
    ) -> Project:
        if project_id not in self.projects:
            raise ProjectNotFoundError(project_id)

        if updated_project.id != project_id:
            raise ValueError("Project ID cannot be changed")

        self.projects[project_id] = updated_project

        return updated_project

    def delete_project(self, project_id: UUID) -> Project:
        if project_id not in self.projects:
            raise ProjectNotFoundError(project_id)

        deleted_project = self.projects.pop(project_id)

        return deleted_project

    def accept_project(self, project: Project, printer: Printer) -> None:
        if project.id not in self.projects:
            raise ProjectNotFoundError(project.id)

        self.projects[project.id] = project
    
    def available_projects(self, user_id: UUID) -> list[Project]:
        return [
            Project(
                title='Teste',
                date_end=date(2026, 12, 24),
                pieces_quantity=1,
                category=Category('prosthesis'),
                description='Teste',
                urgency=Urgency('low'),
                filament_id=UUID('01a2147b-0a56-773c-9462-412976ac7b86'),
                files=[
                    ProjectFile(
                        title='test.txt',
                        object_key='projects/teste/test.txt',
                        size=1000,
                        content_type='text/plain'
                    )
                ]
            )
        ]