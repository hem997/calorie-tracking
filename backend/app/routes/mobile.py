"""
Mobile Integration Endpoints
Supports Apple HealthKit and Google Fit data sync.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel

from app.database import get_db
from app.models.user import User
from app.models.meal import Meal, MealEntry
from app.routes.auth import get_current_user

router = APIRouter(prefix="/mobile", tags=["Mobile Integration"])


# ── Apple HealthKit ───────────────────────────────────────────────────────────

class HealthKitWorkout(BaseModel):
    activity_type: str
    duration_minutes: float
    calories_burned: float
    start_time: str
    end_time: str


class HealthKitSync(BaseModel):
    steps: Optional[int] = None
    active_calories: Optional[float] = None
    resting_calories: Optional[float] = None
    heart_rate_avg: Optional[float] = None
    sleep_hours: Optional[float] = None
    water_ml: Optional[float] = None
    workouts: List[HealthKitWorkout] = []
    sync_date: str


class HealthKitConnectRequest(BaseModel):
    healthkit_token: str


@router.post("/apple/connect")
async def connect_apple_healthkit(
    request: HealthKitConnectRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Connect Apple HealthKit to the user's account."""
    current_user.apple_healthkit_token = request.healthkit_token
    await db.commit()
    return {"status": "connected", "provider": "Apple HealthKit"}


@router.post("/apple/sync")
async def sync_apple_healthkit(
    data: HealthKitSync,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Receive health data from Apple HealthKit."""
    if not current_user.apple_healthkit_token:
        raise HTTPException(status_code=403, detail="Apple HealthKit not connected")

    # In production: validate token, store in dedicated health_metrics table
    summary = {
        "synced": True,
        "sync_date": data.sync_date,
        "steps": data.steps,
        "active_calories": data.active_calories,
        "sleep_hours": data.sleep_hours,
        "workouts_logged": len(data.workouts),
        "provider": "Apple HealthKit",
    }
    return summary


@router.get("/apple/export")
async def export_to_healthkit(
    target_date: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Export nutrition data in HealthKit-compatible format."""
    if not current_user.apple_healthkit_token:
        raise HTTPException(status_code=403, detail="Apple HealthKit not connected")

    from datetime import date
    day = date.fromisoformat(target_date) if target_date else date.today()

    from sqlalchemy import select
    from datetime import datetime
    start = datetime(day.year, day.month, day.day)
    end = datetime(day.year, day.month, day.day, 23, 59, 59)

    result = await db.execute(
        select(Meal)
        .where(Meal.user_id == current_user.id)
        .where(Meal.logged_at.between(start, end))
    )
    meals = result.scalars().all()

    # HealthKit HKMetadataKeyFoodType format
    healthkit_entries = []
    for meal in meals:
        healthkit_entries.append({
            "type": "HKQuantityTypeIdentifierDietaryEnergyConsumed",
            "value": meal.total_calories,
            "unit": "kcal",
            "startDate": meal.logged_at.isoformat(),
            "endDate": meal.logged_at.isoformat(),
            "metadata": {
                "HKMetadataKeyFoodType": meal.name or meal.meal_type.value,
                "protein": meal.total_protein,
                "carbohydrates": meal.total_carbs,
                "totalFat": meal.total_fat,
                "dietaryFiber": meal.total_fiber,
            }
        })

    return {"healthkit_data": healthkit_entries, "date": day.isoformat()}


# ── Google Fit ────────────────────────────────────────────────────────────────

class GoogleFitConnectRequest(BaseModel):
    access_token: str
    refresh_token: str


class GoogleFitSync(BaseModel):
    steps: Optional[int] = None
    calories_expended: Optional[float] = None
    active_minutes: Optional[float] = None
    heart_points: Optional[float] = None
    sleep_duration_ms: Optional[float] = None
    hydration_ml: Optional[float] = None
    sync_timestamp: str


@router.post("/google/connect")
async def connect_google_fit(
    request: GoogleFitConnectRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Connect Google Fit to the user's account."""
    import json
    current_user.google_fit_token = json.dumps({
        "access_token": request.access_token,
        "refresh_token": request.refresh_token,
    })
    await db.commit()
    return {"status": "connected", "provider": "Google Fit"}


@router.post("/google/sync")
async def sync_google_fit(
    data: GoogleFitSync,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Receive fitness data from Google Fit."""
    if not current_user.google_fit_token:
        raise HTTPException(status_code=403, detail="Google Fit not connected")

    return {
        "synced": True,
        "steps": data.steps,
        "calories_expended": data.calories_expended,
        "active_minutes": data.active_minutes,
        "sleep_hours": (data.sleep_duration_ms or 0) / 3600000 if data.sleep_duration_ms else None,
        "provider": "Google Fit",
    }


@router.get("/google/export")
async def export_to_google_fit(
    target_date: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Export nutrition data in Google Fit format."""
    if not current_user.google_fit_token:
        raise HTTPException(status_code=403, detail="Google Fit not connected")

    from datetime import date
    from sqlalchemy import select

    day = date.fromisoformat(target_date) if target_date else date.today()
    start = datetime(day.year, day.month, day.day)
    end = datetime(day.year, day.month, day.day, 23, 59, 59)

    result = await db.execute(
        select(Meal)
        .where(Meal.user_id == current_user.id)
        .where(Meal.logged_at.between(start, end))
    )
    meals = result.scalars().all()

    # Google Fit dataStreamId format
    google_fit_points = []
    for meal in meals:
        start_ns = int(meal.logged_at.timestamp() * 1e9)
        google_fit_points.append({
            "dataTypeName": "com.google.nutrition",
            "startTimeNanos": str(start_ns),
            "endTimeNanos": str(start_ns + int(30 * 60 * 1e9)),
            "value": [{
                "mapVal": [
                    {"key": "calories", "value": {"fpVal": meal.total_calories}},
                    {"key": "protein", "value": {"fpVal": meal.total_protein}},
                    {"key": "carbs.total", "value": {"fpVal": meal.total_carbs}},
                    {"key": "fat.total", "value": {"fpVal": meal.total_fat}},
                ],
            }]
        })

    return {"google_fit_data": google_fit_points, "date": day.isoformat()}


# ── Webhook for Push Notifications ───────────────────────────────────────────

@router.get("/status")
async def get_integration_status(current_user: User = Depends(get_current_user)):
    """Get connected mobile integration status."""
    return {
        "apple_healthkit": {
            "connected": bool(current_user.apple_healthkit_token),
            "features": ["nutrition_sync", "workout_import", "sleep_import"],
        },
        "google_fit": {
            "connected": bool(current_user.google_fit_token),
            "features": ["nutrition_sync", "activity_import", "sleep_import"],
        },
    }
