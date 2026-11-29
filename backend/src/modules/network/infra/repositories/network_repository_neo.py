from src.modules.network.domain.errors.network_usecase_errors import NotFoundNetwork
from src.modules.network.domain.repositories.network_repository_interface import INetworkRepository
from src.modules.network.infra.dto.network_dto import NetworkDTO
from src.shared.errors.database_error import DatabaseError
from src.shared.environments.neo4j_connection_factory import Neo4JConnectionFactory

class NetworkRepositoryNeo(INetworkRepository):

    def __init__(self, connection: Neo4JConnectionFactory) -> None:
        self.connection = connection
    
    def get_network(self):
    
            query = """
    MATCH (u:User)
    WHERE u.role <> 'hospital'
        AND u.role <> 'user_hospital'

    OPTIONAL MATCH (u)-[:HAS_ADDRESS]->(ad:Address)
    WITH u, ad

    OPTIONAL MATCH (u)-[:HAS_PRINTER]->(p:Printer)
    WITH u, ad, collect(DISTINCT p) AS printers

    OPTIONAL MATCH (u)-[:HAS_PRINTER]->(:Printer)
        <-[:USE_PRINTER]-(pr:Project)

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

                filament_id: head([
                    (pr)-[:USES_FILAMENT]->(f:Filament) |
                    f.filament_id
                ]),

                statuses: [
                    (pr)-[:HAS_STATUS]->(st:ProjectStatus) |
                    properties(st)
                ],

                
                files: [
                    (pr)-[:HAS_FILE]->(pf:ProjectFile) |
                    {
                        title: pf.title,
                        object_key: pf.object_key,
                        size: pf.size,
                        content_type: pf.content_type
                    }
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
            