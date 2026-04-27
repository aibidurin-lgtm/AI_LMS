import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.middleware.auth import get_current_user, require_admin
from app.models.user import User
from app.schemas.assessment import AdminAnalytics, UserAnalytics
from app.services.assessment_service import (
    get_admin_analytics,
    get_user_analytics,
    get_user_results,
)

router = APIRouter(prefix="/api/results", tags=["Results"])


@router.get("/{user_id}")
async def get_results(
    user_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "admin" and current_user.id != user_id:
        user_id = current_user.id

    results = await get_user_results(db, user_id)
    return {"results": results}


@router.get("/analytics/me", response_model=UserAnalytics)
async def get_my_analytics(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    analytics = await get_user_analytics(db, user.id)
    return UserAnalytics(**analytics)


@router.get("/analytics/admin", response_model=AdminAnalytics)
async def get_analytics_admin(
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    analytics = await get_admin_analytics(db)
    return AdminAnalytics(**analytics)
