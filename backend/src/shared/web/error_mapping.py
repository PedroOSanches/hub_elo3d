from src.shared.errors.controller_error import MissingParameters, WrongTypeParameter
from src.shared.errors.domain_error import EntitieError, UnauthorizedAction
from src.shared.errors.usecase_error import (
    DuplicatedError,
    ForbiddenAction,
    NotFoundError,
    ConflictError,
    UnprocessableEntity,
)

ERROR_STATUS_CODES = {
    WrongTypeParameter: 400,
    MissingParameters: 400,
    UnauthorizedAction: 401,
    ForbiddenAction: 403,
    NotFoundError: 404,
    ConflictError: 409,
    EntitieError: 406,
    DuplicatedError: 409,
    UnprocessableEntity: 422
}


def get_status_code(error: Exception) -> int:
    for error_class in type(error).__mro__:
        if error_class in ERROR_STATUS_CODES:
            return ERROR_STATUS_CODES[error_class]

    return 500