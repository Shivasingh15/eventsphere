from fastapi.testclient import TestClient


def test_health_endpoint_returns_ok(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_register_customer_success(client: TestClient) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Shiva Singh",
            "email": "shiva@example.com",
            "password": "Password@123",
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data["user"]["email"] == "shiva@example.com"
    assert data["user"]["full_name"] == "Shiva Singh"
    assert data["user"]["role"] == "customer"
    assert "hashed_password" not in data["user"]
    assert "password" not in data["user"]
    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_register_duplicate_email_case_insensitive_returns_409(client: TestClient) -> None:
    payload = {
        "full_name": "First User",
        "email": "Alex@Example.com",
        "password": "Password@123",
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    duplicate = client.post(
        "/api/auth/register",
        json={
            "full_name": "Second User",
            "email": "alex@example.com",
            "password": "Password@456",
        },
    )
    assert duplicate.status_code == 409


def test_register_cannot_self_assign_admin_role(client: TestClient) -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Sneaky User",
            "email": "sneaky@example.com",
            "password": "Password@123",
            "role": "admin",
        },
    )

    assert response.status_code == 201
    assert response.json()["user"]["role"] == "customer"


def test_register_rejects_short_password_and_invalid_email(client: TestClient) -> None:
    bad_email = client.post(
        "/api/auth/register",
        json={
            "full_name": "Bad Email",
            "email": "not-an-email",
            "password": "Password@123",
        },
    )
    assert bad_email.status_code == 422

    short_pass = client.post(
        "/api/auth/register",
        json={
            "full_name": "Short Pass",
            "email": "valid@example.com",
            "password": "123",
        },
    )
    assert short_pass.status_code == 422


def test_login_success_returns_jwt_and_user(client: TestClient) -> None:
    client.post(
        "/api/auth/register",
        json={
            "full_name": "Maya Rao",
            "email": "maya@example.com",
            "password": "Password@123",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={"email": "MAYA@example.com", "password": "Password@123"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["token_type"] == "bearer"
    assert data["access_token"]
    assert data["user"]["email"] == "maya@example.com"
    assert data["user"]["role"] == "customer"


def test_login_invalid_credentials_returns_401(client: TestClient) -> None:
    client.post(
        "/api/auth/register",
        json={
            "full_name": "Maya Rao",
            "email": "maya@example.com",
            "password": "Password@123",
        },
    )

    wrong_pw = client.post(
        "/api/auth/login",
        json={"email": "maya@example.com", "password": "WrongPassword@1"},
    )
    assert wrong_pw.status_code == 401

    unknown_user = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "Password@123"},
    )
    assert unknown_user.status_code == 401


def test_auth_me_requires_valid_bearer_token(client: TestClient) -> None:
    no_auth = client.get("/api/auth/me")
    assert no_auth.status_code == 401

    bad_auth = client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.token.here"})
    assert bad_auth.status_code == 401

    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Profile User",
            "email": "profile@example.com",
            "password": "Password@123",
        },
    )
    token = reg.json()["access_token"]

    ok_auth = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert ok_auth.status_code == 200
    assert ok_auth.json()["email"] == "profile@example.com"
    assert ok_auth.json()["full_name"] == "Profile User"
