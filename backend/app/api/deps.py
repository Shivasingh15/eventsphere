from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.database.session import get_db
from app.models.user import User, UserRole
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.repositories.user_repository import UserRepository
from app.services.admin_service import AdminService
from app.services.auth_service import AuthService
from app.services.booking_service import BookingService
from app.services.event_service import EventService

bearer_scheme = HTTPBearer(auto_error=False)


def get_auth_service(db: Session = Depends(get_db)) -> AuthService:
    """Build AuthService wired with a request-scoped UserRepository."""
    return AuthService(UserRepository(db))


def get_event_service(db: Session = Depends(get_db)) -> EventService:
    """Build EventService wired with EventRepository and BookingRepository."""
    return EventService(EventRepository(db), BookingRepository(db))


def get_booking_service(db: Session = Depends(get_db)) -> BookingService:
    """Build BookingService wired with BookingRepository and EventRepository."""
    return BookingService(BookingRepository(db), EventRepository(db))


def get_admin_service(db: Session = Depends(get_db)) -> AdminService:
    """Build AdminService wired with BookingRepository."""
    return AdminService(BookingRepository(db))


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    auth_service: AuthService = Depends(get_auth_service),
) -> User:
    """Validate Bearer JWT token and return the authenticated user."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise UnauthorizedError(
            "Authentication credentials were not provided.",
            code="NOT_AUTHENTICATED",
        )
    return auth_service.get_user_from_token(credentials.credentials)


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Ensure the authenticated user has administrator privileges."""
    if current_user.role != UserRole.ADMIN.value:
        raise ForbiddenError(
            "Administrator privileges are required for this action.",
            code="ADMIN_REQUIRED",
        )
    return current_user
