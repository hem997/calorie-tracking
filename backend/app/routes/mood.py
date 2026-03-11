from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
import json

from app.database import get_db
from app.models.mood import MoodEntry
from app.models.user import User
from app.schemas.mood import MoodCreate, MoodResponse
from app.services.ai_service import get_mood_food_recommendation
from app.routes.auth import get_current_user

router = APIRouter(prefix="/mood", tags=["Mood Tracking"])


@router.post("/", response_model=MoodResponse, status_code=201)
async def log_mood(
    mood_data: MoodCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    entry = MoodEntry(
        user_id=current_user.id,
        mood=mood_data.mood,
        energy_level=mood_data.energy_level,
        stress_level=mood_data.stress_level,
        mood_score=mood_data.mood_score,
        emotions=json.dumps(mood_data.emotions) if mood_data.emotions else None,
        notes=mood_data.notes,
        sleep_hours=mood_data.sleep_hours,
        hydration_level=mood_data.hydration_level,
        exercise_today=mood_data.exercise_today,
    )

    # Get AI food recommendation based on mood
    try:
        user_profile = {
            "goal": current_user.goal.value if current_user.goal else "maintain",
            "dietary_preference": current_user.dietary_preference.value if current_user.dietary_preference else "none",
        }
        mood_dict = mood_data.model_dump()
        entry.ai_food_recommendation = await get_mood_food_recommendation(mood_dict, user_profile)
    except Exception:
        pass

    db.add(entry)
    await db.commit()
    await db.refresh(entry)
    return entry


@router.get("/today", response_model=MoodResponse)
async def get_today_mood(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from datetime import date, datetime
    today_start = datetime.combine(date.today(), datetime.min.time())

    result = await db.execute(
        select(MoodEntry)
        .where(MoodEntry.user_id == current_user.id)
        .where(MoodEntry.recorded_at >= today_start)
        .order_by(MoodEntry.recorded_at.desc())
        .limit(1)
    )
    entry = result.scalar_one_or_none()
    if not entry:
        raise HTTPException(status_code=404, detail="No mood logged today")
    return entry


@router.get("/history", response_model=List[MoodResponse])
async def get_mood_history(
    limit: int = 30,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(MoodEntry)
        .where(MoodEntry.user_id == current_user.id)
        .order_by(MoodEntry.recorded_at.desc())
        .limit(limit)
    )
    return result.scalars().all()
