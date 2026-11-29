from datetime import UTC, datetime
from typing import Any

from src.modules.network.domain.entities.printer_network import PrinterNetwork
from src.modules.network.domain.entities.project_network import ProjectNetwork
from src.modules.network.domain.entities.user_network import UserNetwork


class NetworkDTO:

    @staticmethod
    def to_entitie(
        user: dict[str, Any],
        address: dict[str, Any],
        printers: list[dict[str, Any]],
        projects: list[dict[str, Any]]
    ) -> tuple[
        UserNetwork,
        list[PrinterNetwork],
        list[ProjectNetwork]
    ]:
        user_network = UserNetwork(
            user_id=user["user_id"],
            name=user["name"],
            email=user["email"],
            address=address,
            phone=user.get("phone"),
            created_at=user.get("created_at") or datetime.now(UTC),
        )

        printers_network = [
            PrinterNetwork(id=printer["id"])
            for printer in printers
        ]

        projects_network = [
            ProjectNetwork(
                id=item["project"]["id"],
                title=item["project"]["title"],
                date_end=item["project"]["date_end"],
                urgency=item["project"]["urgency"],
                order_status={
                    status["status"]: status["timestamp"]
                    for status in sorted(
                        item["statuses"],
                        key=lambda status: status.get("position", 0),
                    )
                },
            )
            for item in projects
        ]

        return (
            user_network,
            printers_network,
            projects_network
        )