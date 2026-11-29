from src.modules.network.infra.repositories.network_repository_mock import (
    NetworkRepositoryMock,
)
from src.modules.network.infra.repositories.network_repository_neo import (
    NetworkRepositoryNeo,
)
from src.shared.environments.environments import STAGE, env
from src.shared.environments.neo4j_connection_factory import connection

_network_repository_mock = NetworkRepositoryMock()
def get_repo_network():
    if env.stage == STAGE.PROD:
        return NetworkRepositoryNeo(connection=connection)
    return _network_repository_mock