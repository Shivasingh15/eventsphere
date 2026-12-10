from fastapi import APIRouter, Depends

from app.api.deps import get_admin_service, require_admin
from app.models.user import User
from app.schemas.booking import AdminStatsResponse
from app.services.admin_service import AdminService

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/stats", response_model=AdminStatsResponse)
def get_admin_stats(
    _admin: User = Depends(require_admin),
    admin_service: AdminService = Depends(get_admin_service),
) -> AdminStatsResponse:
    """Return aggregated platform statistics (Administrator only)."""
    return admin_service.get_stats()
