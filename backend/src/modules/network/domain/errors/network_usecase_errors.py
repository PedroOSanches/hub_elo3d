from src.shared.errors.usecase_error import ForbiddenAction, NotFoundError


class NotFoundNetwork(NotFoundError):
    def __init__(self,) -> None:
        super().__init__('Not found network')

class ForbiddenActionNetwork(ForbiddenAction):

    def __init__(self):
        super().__init__('')

        self.message = (
            "Access denied. "
            "You don't have permission to access the network panel."
            )