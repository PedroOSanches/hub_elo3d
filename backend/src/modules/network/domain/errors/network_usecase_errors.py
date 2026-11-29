from src.shared.errors.usecase_error import NotFoundError

class NotFoundNetwork(NotFoundError):
    def __init__(self,) -> None:
        super().__init__('Not found network')