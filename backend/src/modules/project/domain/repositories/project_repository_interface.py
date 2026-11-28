from abc import ABC, abstractmethod
from uuid import UUID

from src.modules.project.domain.entities.project import Project
from src.modules.printers.domain.entities.printer import Printer


class IProjectRepository(ABC):
    @abstractmethod
    def get_project(self, project_id: UUID) -> Project:
        pass

    @abstractmethod
    def get_all_projects(self) -> list[Project]:
        pass

    @abstractmethod
    def create_project(self, project: Project) -> Project:
        pass

    @abstractmethod
    def update_project(
        self,
        project_id: UUID,
        updated_project: Project
    ) -> Project:
        pass

    @abstractmethod
    def delete_project(self, project_id: UUID) -> Project:
        pass

    @abstractmethod
    def available_projects(self, user_id: UUID) -> list[Project]:
        """
        Retorna projetos que o usuário tem capacidade de produzir
        """
        pass

    @abstractmethod
    def accept_project(self, project: Project, printer: Printer) -> None:
        raise NotImplementedError