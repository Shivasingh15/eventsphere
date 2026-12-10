# EventSphere API Documentation

Interactive OpenAPI / Swagger UI is served at `http://localhost:8000/docs` when running the backend.

## Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new customer account (always assigned `customer` role). |
| `POST` | `/api/auth/login` | Public | Authenticate with email & password and receive a JWT bearer token. |
| `GET` | `/api/auth/me` | Authenticated | Retrieve the authenticated user's profile. |

## Events (`/api/events`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events` | Admin | Create a new event with unique `event_code`. |
| `GET` | `/api/events` | Authenticated | List upcoming events ordered by `date_time` ascending. |
| `GET` | `/api/events/search` | Authenticated | Filter by `q`, `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, `max_price`, `include_past`, `sort_by`. |
| `GET` | `/api/events/{id}` | Authenticated | Fetch single event details by UUID. |
| `PUT` | `/api/events/{id}` | Admin | Update event fields while enforcing unique `event_code`. |
| `DELETE` | `/api/events/{id}` | Admin | Delete an event by UUID. |
| `POST` | `/api/events/{id}/book` | Authenticated | Book `{ "tickets": N }` seats atomically. |
| `POST` | `/api/events/{id}/add-seats` | Admin | Add `{ "seats": N }` to `seats_available` and `total_seats`. |

## Bookings & Admin (`/api/bookings`, `/api/admin`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/bookings/me` | Authenticated | List the authenticated user's bookings (newest first). |
| `POST` | `/api/bookings/{id}/cancel` | Booking Owner | Cancel a confirmed booking before event start and restore seats. |
| `GET` | `/api/admin/stats` | Admin | Retrieve event, booking, seat, cancellation rate, and revenue metrics. |
| `GET` | `/health` | Public | Health check endpoint (`{"status": "ok"}`). |
