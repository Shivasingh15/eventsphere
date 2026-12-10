from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.core.security import create_access_token, hash_password
from app.database.session import Base, get_db
from app.main import app
from app.models.user import User, UserRole

settings = get_settings()
test_engine = create_engine(settings.test_database_url, pool_pre_ping=True, future=True)
TestingSessionLocal = sessionmaker(
    bind=test_engine,
    autocommit=False,
    autoflush=False,
    class_=Session,
)


@pytest.fixture(scope="session", autouse=True)
def prepare_test_database() -> Generator[None, None, None]:
    """Create all tables in the PostgreSQL test database once per test session."""
    import app.models  # noqa: F401 - ensure all ORM models are registered on Base.metadata

    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture(autouse=True)
def clean_tables() -> Generator[None, None, None]:
    """Truncate all tables before each test to keep PostgreSQL state isolated."""
    table_names = [table.name for table in reversed(Base.metadata.sorted_tables)]
    if table_names:
        with test_engine.begin() as conn:
            conn.execute(
                text(f"TRUNCATE TABLE {', '.join(table_names)} RESTART IDENTITY CASCADE")
            )
    yield


@pytest.fixture
def db_session() -> Generator[Session, None, None]:
    """Provide a clean SQLAlchemy session bound to the PostgreSQL test database."""
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(db_session: Session) -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient wired to the PostgreSQL test database."""

    def override_get_db() -> Generator[Session, None, None]:
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def customer_user(db_session: Session) -> User:
    """Create and persist a standard customer user for test scenarios."""
    user = User(
        full_name="Test Customer",
        email="customer@eventsphere.io",
        hashed_password=hash_password("Customer@123"),
        role=UserRole.CUSTOMER.value,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def second_customer_user(db_session: Session) -> User:
    """Create and persist a second customer user for ownership and concurrency tests."""
    user = User(
        full_name="Second Customer",
        email="customer2@eventsphere.io",
        hashed_password=hash_password("Customer@123"),
        role=UserRole.CUSTOMER.value,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def admin_user(db_session: Session) -> User:
    """Create and persist an administrator user for test scenarios."""
    user = User(
        full_name="Test Admin",
        email="admin@eventsphere.io",
        hashed_password=hash_password("Admin@123"),
        role=UserRole.ADMIN.value,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def customer_headers(customer_user: User) -> dict[str, str]:
    """Return Bearer auth headers for the standard customer user."""
    token = create_access_token(subject=str(customer_user.id), role=customer_user.role)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def second_customer_headers(second_customer_user: User) -> dict[str, str]:
    """Return Bearer auth headers for the second customer user."""
    token = create_access_token(
        subject=str(second_customer_user.id),
        role=second_customer_user.role,
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def admin_headers(admin_user: User) -> dict[str, str]:
    """Return Bearer auth headers for the admin user."""
    token = create_access_token(subject=str(admin_user.id), role=admin_user.role)
    return {"Authorization": f"Bearer {token}"}
