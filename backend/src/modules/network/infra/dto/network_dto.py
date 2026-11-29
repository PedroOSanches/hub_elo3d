from typing import Any

from src.modules.network.domain.entities.printer_network import PrinterNetwork
from src.modules.network.domain.entities.project_network import ProjectNetwork
from src.modules.network.domain.entities.user_network import UserNetwork


class NetworkDTO:

    @staticmethod
    def to_entitie(
        user: dict,
        address: dict[str, Any] | None,
        printers: list[dict],
        projects: list[dict]
    ) -> tuple[
        UserNetwork,
        list[PrinterNetwork],
        list[ProjectNetwork]
    ]:
        user.pop('password_hash')
        user_network = UserNetwork(
            **{
                **user,
                'address': address
            }
        )

        printers_network = [
            PrinterNetwork(**{**printer, 'usuario_id': str(user_network.user_id)})
            for printer in printers
        ]

        projects_network = []

        for item in projects:

            project_data = {
                **item['project'],
                'filament_id': item['filament_id'],
                'order_status': {
                    status['status']: status['timestamp']
                    for status in item['statuses']
                },
                'files': item['files']
            }

            projects_network.append(
                ProjectNetwork(**project_data)
            )

        return (
            user_network,
            printers_network,
            projects_network
        )