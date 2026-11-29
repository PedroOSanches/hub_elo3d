from abc import ABC, abstractmethod


class INetworkRepository(ABC):

    @abstractmethod
    def get_network(self):
        pass