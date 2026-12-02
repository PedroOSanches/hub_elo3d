from src.shared.errors.usecase_error import (
    DuplicatedError,
    NotFoundError,
    UnprocessableEntity,
)


class NoUsersFound(NotFoundError):
    def __init__(self, message: str):
        super().__init__(f'No users found for {message}')

class DuplicatedUser(DuplicatedError):
    def __init__(self, message: str):
        super().__init__(f'The user already exists for this {message}')

class PasswordNotValid(UnprocessableEntity):
    def __init__(self, msg: str) -> None:
        super().__init__(msg)