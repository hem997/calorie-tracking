from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import date, datetime
from typing import Optional

from app.database import get_db
from app.models.meal import Meal
from app.models.mood import MoodEntry
from app.models.user import User
from app.services.ai_service import get_food_insights, calculate_targets
from app.routes.auth import get_current_user
from pydantic import BaseModel

router = APIRouter(prefix="/insights", tags=["AI Insights"])


class InsightResponse(BaseModel):
    insight: str
    generated_at: str


class TargetUpdateResponse(BaseModel):
    daily_calorie_target: int
    daily_protein_target: float
    daily_carb_target: float
    daily_fat_target: float
    bmr: Optional[float] = None
    tdee: Optional[float] = None
    reasoning: Optional[str] = None


@router.get("/today", response_model=InsightResponse)
async def get_today_insights(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate personalized AI insights for today's nutrition."""
    today_start = datetime.combine(date.today(), datetime.min.time())
    today_end = datetime.combine(date.today(), datetime.max.time())

    # Get today's meals
    result = await db.execute(
        select(Meal)
        .where(Meal.user_id == current_user.id)
        .where(Meal.logged_at.between(today_start, today_end))
        .order_by(Meal.logged_at)
    )
    meals = result.scalars().all()

    recent_meals = [
        {
            "type": m.meal_type.value,
            "calories": m.total_calories,
            "protein": m.total_protein,
            "carbs": m.total_carbs,
            "fat": m.total_fat,
            "time": m.logged_at.strftime("%H:%M"),
        }
        for m in meals
    ]

    daily_stats = {
        "calories": sum(m.total_calories or 0 for m in meals),
        "protein": sum(m.total_protein or 0 for m in meals),
        "carbs": sum(m.total_carbs or 0 for m in meals),
        "fat": sum(m.total_fat or 0 for m in meals),
    }

    # Get today's mood
    result = await db.execute(
        select(MoodEntry)
        .where(MoodEntry.user_id == current_user.id)
        .where(MoodEntry.recorded_at >= today_start)
        .order_by(MoodEntry.recorded_at.desc())
        .limit(1)
    )
    mood_entry = result.scalar_one_or_none()
    current_mood = None
    if mood_entry:
        current_mood = {
            "mood": mood_entry.mood.value,
            "energy_level": mood_entry.energy_level.value,
            "stress_level": mood_entry.stress_level.value,
            "mood_score": mood_entry.mood_score,
        }

    user_profile = {
        "age": current_user.age,
        "gender": current_user.gender,
        "height_cm": current_user.height_cm,
        "weight_kg": current_user.weight_kg,
        "goal": current_user.goal.value if current_user.goal else "maintain",
        "activity_level": current_user.activity_level.value if current_user.activity_level else "moderate",
        "dietary_preference": current_user.dietary_preference.value if current_user.dietary_preference else "none",
        "daily_calorie_target": current_user.daily_calorie_target,
        "daily_protein_target": current_user.daily_protein_target,
        "daily_carb_target": current_user.daily_carb_target,
        "daily_fat_target": current_user.daily_fat_target,
        "full_name": current_user.full_name,
    }

    try:
        insight = await get_food_insights(user_profile, recent_meals, current_mood, daily_stats)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI service error: {str(e)}")

    return InsightResponse(
        insight=insight,
        generated_at=datetime.utcnow().isoformat(),
    )


@router.post("/recalculate-targets", response_model=TargetUpdateResponse)
async def recalculate_nutritional_targets(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Recalculate nutritional targets using AI based on updated profile."""
    if not all([current_user.age, current_user.height_cm, current_user.weight_kg]):
        raise HTTPException(
            status_code=400,
            detail="Please complete your profile (age, height, weight) to get personalized targets"
        )

    user_profile = {
        "age": current_user.age,
        "gender": current_user.gender,
        "height_cm": current_user.height_cm,
        "weight_kg": current_user.weight_kg,
        "target_weight_kg": current_user.target_weight_kg,
        "activity_level": current_user.activity_level.value if current_user.activity_level else "moderate",
        "goal": current_user.goal.value if current_user.goal else "maintain",
        "dietary_preference": current_user.dietary_preference.value if current_user.dietary_preference else "none",
    }

    try:
        targets = await calculate_targets(user_profile)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI calculation failed: {str(e)}")

    # Update user targets
    current_user.daily_calorie_target = targets.get("daily_calorie_target", current_user.daily_calorie_target)
    current_user.daily_protein_target = targets.get("daily_protein_target", current_user.daily_protein_target)
    current_user.daily_carb_target = targets.get("daily_carb_target", current_user.daily_carb_target)
    current_user.daily_fat_target = targets.get("daily_fat_target", current_user.daily_fat_target)

    await db.commit()
    return TargetUpdateResponse(**targets)
