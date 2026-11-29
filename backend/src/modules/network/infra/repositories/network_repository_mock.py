from datetime import UTC, date, datetime
from uuid import UUID

from src.modules.network.domain.entities.address_network import AddressNetwork
from src.modules.network.domain.entities.printer_network import PrinterNetwork
from src.modules.network.domain.entities.project_network import ProjectNetwork
from src.modules.network.domain.entities.user_network import UserNetwork
from src.modules.network.domain.repositories.network_repository_interface import (
    INetworkRepository,
)


class NetworkRepositoryMock(INetworkRepository):

    def get_network(
        self,
    ) -> list[tuple[UserNetwork, list[PrinterNetwork], list[ProjectNetwork]]]:
        return [
            (
                UserNetwork(
                    user_id=UUID('00000000-0000-4000-8000-000000000001'),
                    name='Test User',
                    email='user@example.com',
                    address=AddressNetwork(
                        street='123 Example Street',
                        number='1',
                        neighborhood='Test District',
                        city='Example City',
                        state='SP',
                        cep='00000-000',
                        address_details=None,
                    ),
                    phone=None,
                    created_at=datetime(
                        2025, 1, 1, 12, 0, 0, tzinfo=UTC
                    ),
                ),
                [
                    PrinterNetwork(
                        id=UUID('00000000-0000-4000-8000-000000000101'),
                    ),
                    PrinterNetwork(
                        id=UUID('00000000-0000-4000-8000-000000000102'),
                    ),
                    PrinterNetwork(
                        id=UUID('00000000-0000-4000-8000-000000000103'),
                    ),
                ],
                [
                    ProjectNetwork(
                        id=UUID('00000000-0000-4000-8000-000000000201'),
                        title='Example Project',
                        date_end=date(2025, 12, 31),
                        urgency='medium',
                        order_status={
                            'waiting_for_partner': datetime(
                                2025, 1, 1, 12, 0, 0, tzinfo=UTC
                            ),
                        },
                    ),
                ],
            )
        ]
