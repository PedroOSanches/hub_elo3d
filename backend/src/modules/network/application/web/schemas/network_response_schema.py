from pydantic import BaseModel

from src.modules.network.domain.entities.printer_network import PrinterNetwork
from src.modules.network.domain.entities.project_network import ProjectNetwork
from src.modules.network.domain.entities.user_network import UserNetwork


class NetworkResponseSchema(BaseModel):
    user: UserNetwork
    projects: list[ProjectNetwork]
    printers: list[PrinterNetwork]