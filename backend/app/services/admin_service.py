from app.repositories.booking_repository import BookingRepository
from app.schemas.booking import AdminStatsResponse


class AdminService:
    """Service providing administrative operational metrics."""

    def __init__(self, booking_repo: BookingRepository) -> None:
        self.booking_repo = booking_repo

    def get_stats(self) -> AdminStatsResponse:
        raw_stats = self.booking_repo.get_admin_stats()
        return AdminStatsResponse(**raw_stats)
