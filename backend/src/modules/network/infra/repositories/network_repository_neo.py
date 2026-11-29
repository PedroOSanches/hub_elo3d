from src.modules.network.domain.entities.printer_network import PrinterNetwork
from src.modules.network.domain.entities.project_network import ProjectNetwork
from src.modules.network.domain.entities.user_network import UserNetwork
from src.modules.network.domain.errors.network_usecase_errors import NotFoundNetwork
from src.modules.network.domain.repositories.network_repository_interface import (
    INetworkRepository,
)
from src.modules.network.infra.dto.network_dto import NetworkDTO
from src.shared.environments.neo4j_connection_factory import Neo4JConnectionFactory
from src.shared.errors.database_error import DatabaseError


class NetworkRepositoryNeo(INetworkRepository):

    def __init__(self, connection: Neo4JConnectionFactory) -> None:
        self.connection = connection
    
    def get_network(
        self,
    ) -> list[tuple[UserNetwork, list[PrinterNetwork], list[ProjectNetwork]]]:
        query = """
    MATCH (u:User)-[:HAS_ADDRESS]->(ad:Address)
    WHERE u.role <> 'hospital'
        AND u.role <> 'user_hospital'

    OPTIONAL MATCH (u)-[:HAS_PRINTER]->(p:Printer)
    WITH u, ad, collect(DISTINCT p) AS printers

    WITH u, ad, printers,
        [p IN printers WHERE p IS NOT NULL | p.id] AS printer_ids
    OPTIONAL MATCH (pr:Project)
    WHERE pr.printer_id IN printer_ids

    WITH u, ad, printers, collect(DISTINCT pr) AS projects

    RETURN
        properties(u) AS user,
        properties(ad) AS address,

        [
            p IN printers
            WHERE p IS NOT NULL |
            properties(p)
        ] AS printers,

        [
            pr IN projects
            WHERE pr IS NOT NULL |
            {
                project: properties(pr),
                statuses: [
                    (pr)-[:HAS_STATUS]->(st:ProjectStatus) |
                    properties(st)
                ]
            }
        ] AS projects
"""

        try:
            result = self.connection.execute_read(
                lambda tx: [
                    NetworkDTO.to_entitie(**record.data())
                    for record in tx.run(query)
                ]
            )

            if not result:
                raise NotFoundNetwork()

            return result

        except NotFoundNetwork:
            raise
        except Exception as err:
            raise DatabaseError() from err