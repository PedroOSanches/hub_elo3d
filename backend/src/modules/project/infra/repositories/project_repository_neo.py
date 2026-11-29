from uuid import UUID

from src.modules.printers.domain.entities.printer import Printer
from src.modules.project.domain.entities.project import Project
from src.modules.project.domain.errors.project_errors import (
    NoProjectsAvailable,
    ProjectNotFoundError,
)
from src.modules.project.domain.repositories.project_repository_interface import (
    IProjectRepository,
)
from src.modules.project.infra.dto.project_dto import ProjectDTO
from src.shared.environments.neo4j_connection_factory import Neo4JConnectionFactory
from src.shared.errors.database_error import DatabaseError


class ProjectRepositoryNeo(IProjectRepository):

    def __init__(self, connection_factory: Neo4JConnectionFactory):
        self.connection_factory = connection_factory

    def create_project(
            self,
            project: Project
    ) -> Project:
        query = """
            CREATE (p:Project)
            SET p = $project

            MERGE (filament:Filament {filament_id: $filament_id})
            CREATE (p)-[:USES_FILAMENT]->(filament)

            FOREACH (file IN $files |
                CREATE (file_node:ProjectFile)
                SET file_node = file
                CREATE (p)-[:HAS_FILE]->(file_node)
            )

            FOREACH (status IN $statuses |
                CREATE (s:ProjectStatus)
                SET s = status
                CREATE (p)-[:HAS_STATUS]->(s)
            )

            RETURN p
        """

        project_data, files_data, statuses_data = (
            ProjectDTO.entity_to_dict(project)
        )

        filament_id = project_data.pop("filament_id")

        try:
            result = self.connection_factory.execute_write(
                lambda tx: tx.run(
                    query,
                    project=project_data,
                    files=files_data,
                    statuses=statuses_data,
                    filament_id=str(filament_id)
                ).single()
            )
        except Exception as e:
            raise DatabaseError() from e

        if result is None:
            raise DatabaseError()

        return project

    def get_project(
        self,
        project_id: UUID
    ) -> Project:
        query = """
            MATCH (p:Project {id: $project_id})

            OPTIONAL MATCH (p)-[:USES_FILAMENT]->(filament:Filament)
            WITH p, filament

            OPTIONAL MATCH (p)-[:HAS_FILE]->(f:ProjectFile)
            WITH p, filament, collect(properties(f)) AS files

            OPTIONAL MATCH (p)-[:HAS_STATUS]->(s:ProjectStatus)

            RETURN
                properties(p) AS project,
                properties(filament) AS filament,
                files,
                collect(properties(s)) AS statuses
        """

        try:
            result = self.connection_factory.execute_read(
                lambda tx: tx.run(
                    query,
                    project_id=str(project_id)
                ).single()
            )
        except Exception as e:
            raise DatabaseError() from e

        if result is None:
            raise ProjectNotFoundError(project_id)

        data = result.data()

        return ProjectDTO.dict_to_entity(
            project_data=data["project"],
            files_data=data["files"],
            statuses_data=data["statuses"],
            filament_data=data["filament"]
        )

    def get_all_projects(
        self,
        user_id: UUID | None = None
    ) -> list[Project]:
        # com user_id, a consulta já começa pelas impressoras do usuário
        if user_id is None:
            match_projects = "MATCH (p:Project)"
            params = {}
        else:
            match_projects = """
            MATCH (u:User)<-[:HAS_PRINTER]-(:Printer)<-[:USE_PRINTER]-(p:Project)
            WHERE u.user_id = $user_id
            WITH DISTINCT p
            """
            params = {"user_id": str(user_id)}

        query = f"""
            {match_projects}

            OPTIONAL MATCH (p)-[:USES_FILAMENT]->(filament:Filament)
            WITH p, filament

            OPTIONAL MATCH (p)-[:HAS_FILE]->(f:ProjectFile)
            WITH p, filament, collect(properties(f)) AS files

            OPTIONAL MATCH (p)-[:HAS_STATUS]->(s:ProjectStatus)

            RETURN
                properties(p) AS project,
                properties(filament) AS filament,
                files,
                collect(properties(s)) AS statuses
            ORDER BY project.id
        """

        try:
            results = self.connection_factory.execute_read(
                lambda tx: [
                    result.data()
                    for result in tx.run(query, **params)
                ]
            )
        except Exception as e:
            raise DatabaseError() from e

        return [
            ProjectDTO.dict_to_entity(
                project_data=data["project"],
                files_data=data["files"],
                statuses_data=data["statuses"],
                filament_data=data["filament"]
            )
            for data in results
        ]

    def update_project(
        self,
        project_id: UUID,
        updated_project: Project
    ) -> Project:
        
        if updated_project.id != project_id:
            raise ValueError("Project ID mismatch")

        query = """
            MATCH (p:Project {id: $project_id})

            OPTIONAL MATCH (p)-[:HAS_FILE|HAS_STATUS]->(old)
            WITH p, collect(DISTINCT old) AS old_nodes

            FOREACH (old IN old_nodes |
                DETACH DELETE old
            )

            OPTIONAL MATCH (p)-[old_filament:USES_FILAMENT]->()
            DELETE old_filament

            SET p = $project

            MERGE (filament:Filament {filament_id: $filament_id})
            CREATE (p)-[:USES_FILAMENT]->(filament)

            FOREACH (file IN $files |
                CREATE (f:ProjectFile)
                SET f = file
                CREATE (p)-[:HAS_FILE]->(f)
            )

            FOREACH (status IN $statuses |
                CREATE (s:ProjectStatus)
                SET s = status
                CREATE (p)-[:HAS_STATUS]->(s)
            )

            RETURN p
        """

        project_data, files_data, statuses_data = (
            ProjectDTO.entity_to_dict(updated_project)
        )

        filament_id = project_data.pop("filament_id")

        try:
            result = self.connection_factory.execute_write(
                lambda tx: tx.run(
                    query,
                    project_id=str(project_id),
                    project=project_data,
                    files=files_data,
                    statuses=statuses_data,
                    filament_id=str(filament_id)
                ).single()
            )
        except Exception as e:
            raise DatabaseError() from e

        if result is None:
            raise ProjectNotFoundError(project_id)

        return updated_project

    def delete_project(
        self,
        project_id: UUID
    ) -> Project:
        query = """
            MATCH (p:Project {id: $project_id})

            OPTIONAL MATCH (p)-[:HAS_FILE]->(f:ProjectFile)
            WITH
                p,
                collect(f) AS file_nodes,
                collect(properties(f)) AS files

            OPTIONAL MATCH (p)-[:HAS_STATUS]->(s:ProjectStatus)
            WITH
                p,
                file_nodes,
                files,
                collect(s) AS status_nodes,
                collect(properties(s)) AS statuses

            OPTIONAL MATCH (p)-[:USES_FILAMENT]->(filament:Filament)
            WITH
                p,
                file_nodes,
                files,
                status_nodes,
                statuses,
                properties(filament) AS filament

            WITH
                p,
                file_nodes + status_nodes AS nodes,
                properties(p) AS project,
                filament,
                files,
                statuses

            FOREACH (node IN nodes |
                DETACH DELETE node
            )

            DETACH DELETE p

            RETURN project, filament, files, statuses
        """

        try:
            result = self.connection_factory.execute_write(
                lambda tx: tx.run(
                    query,
                    project_id=str(project_id)
                ).single()
            )
        except Exception as e:
            raise DatabaseError() from e

        if result is None:
            raise ProjectNotFoundError(project_id)

        data = result.data()

        return ProjectDTO.dict_to_entity(
            project_data=data["project"],
            files_data=data["files"],
            statuses_data=data["statuses"],
            filament_data=data["filament"]
        )

    def accept_project(self, project: Project, printer: Printer) -> None:
        query = """
            MATCH (pr:Project {id: $project_id})
            MATCH (pt:Printer {id: $printer_id})

            OPTIONAL MATCH (pr)-[:HAS_STATUS]->(old:ProjectStatus)
            WITH pr, pt, collect(old) AS old_statuses

            FOREACH (old IN old_statuses |
                DETACH DELETE old
            )

            SET pt.status = $printer_status

            MERGE (pr)-[:USE_PRINTER]->(pt)

            FOREACH (status IN $statuses |
                CREATE (s:ProjectStatus)
                SET s = status
                CREATE (pr)-[:HAS_STATUS]->(s)
            )

            RETURN pr
        """

        _, _, statuses_data = ProjectDTO.entity_to_dict(project)

        try:
            result = self.connection_factory.execute_write(
                lambda tx: tx.run(
                    query,
                    project_id=str(project.id),
                    printer_id=str(printer.id),
                    printer_status=printer.status.value,
                    statuses=statuses_data,
                ).single()
            )
        except Exception as e:
            raise DatabaseError() from e

        if result is None:
            raise ProjectNotFoundError(project.id)

    def available_projects(self, user_id: UUID) -> list[Project]:
        query = """
        MATCH (u:User)-[:HAS_PRINTER]->(p:Printer {status: 'disponivel'})
        -[:HAS_FILAMENT]->(f:Filament)
        <-[:USES_FILAMENT]-(pr:Project)
        -[:HAS_STATUS]->(st:ProjectStatus)

        WHERE u.user_id = $user_id
            AND st.status = 'waiting_for_partner'

        WITH DISTINCT pr, f

        MATCH (pr)-[:HAS_STATUS]->(all_status:ProjectStatus)

        WITH pr, f,
            count(DISTINCT all_status) AS status_count,
            collect(DISTINCT all_status) AS statuses

        WHERE status_count = 1
            AND statuses[0].status = 'waiting_for_partner'

        OPTIONAL MATCH (pr)-[:HAS_FILE]->(pf:ProjectFile)

        RETURN
            properties(pr) AS project,
            properties(f) AS filament,
            [s IN statuses | properties(s)] AS status,
            collect(DISTINCT properties(pf)) AS files
        """

        try:
            result = self.connection_factory.execute_read(
                lambda tx: tx.run(
                    query,
                    user_id=str(user_id)
                ).data()
            )
        except Exception as err:
            raise DatabaseError() from err

        if not result:
            raise NoProjectsAvailable()

        return [
            ProjectDTO.dict_to_entity(
                project_data=data.get('project'),
                filament_data=data.get('filament'),
                statuses_data=data.get('status'),
                files_data=data.get('files')
            )
            for data in result
        ]