import uuid

from sqlalchemy.exc import IntegrityError

from app.core.exceptions import ConflictError, UnauthorizedError
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.models.user import User, UserRole
from app.repositories.user_repository import UserRepository
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest, UserResponse


class AuthService:
    """Business logic for registration, login, and token verification."""

    def __init__(self, user_repo: UserRepository) -> None:
        self.user_repo = user_repo

    def register(self, payload: RegisterRequest) -> AuthResponse:
        existing = self.user_repo.get_by_email(payload.email)
        if existing is not None:
            raise ConflictError(
                "An account with this email already exists.",
                code="EMAIL_ALREADY_EXISTS",
            )

        try:
            user = self.user_repo.create(
                full_name=payload.full_name,
                email=payload.email,
                hashed_password=hash_password(payload.password),
                # Public registration always assigns customer role to prevent privilege escalation.
                role=UserRole.CUSTOMER.value,
            )
        except IntegrityError as exc:
            self.user_repo.db.rollback()
            raise ConflictError(
                "An account with this email already exists.",
                code="EMAIL_ALREADY_EXISTS",
            ) from exc
        return self._build_auth_response(user)

    def login(self, payload: LoginRequest) -> AuthResponse:
        user = self.user_repo.get_by_email(payload.email)
        if user is None or not verify_password(payload.password, user.hashed_password):
            raise UnauthorizedError(
                "Invalid email or password.",
                code="INVALID_CREDENTIALS",
            )
        return self._build_auth_response(user)

    def get_user_from_token(self, token: str) -> User:
        payload = decode_access_token(token)
        try:
            user_id = uuid.UUID(str(payload["sub"]))
        except ValueError as exc:
            raise UnauthorizedError("Invalid token subject.", code="INVALID_TOKEN") from exc

        user = self.user_repo.get_by_id(user_id)
        if user is None:
            raise UnauthorizedError("User account no longer exists.", code="USER_NOT_FOUND")
        return user

    @staticmethod
    def _build_auth_response(user: User) -> AuthResponse:
        token = create_access_token(subject=str(user.id), role=user.role)
        return AuthResponse(
            access_token=token,
            user=UserResponse.model_validate(user),
        )
