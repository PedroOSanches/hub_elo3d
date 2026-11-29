from abc import ABC, abstractmethod

from src.modules.network.domain.entities.printer_network import PrinterNetwork
from src.modules.network.domain.entities.project_network import ProjectNetwork
from src.modules.network.domain.entities.user_network import UserNetwork


class INetworkRepository(ABC):

    @abstractmethod
    def get_network(self) -> list[
        tuple[
                            UserNetwork, 
                            list[PrinterNetwork], 
                            list[ProjectNetwork]
                        ]
                ]:
        pass