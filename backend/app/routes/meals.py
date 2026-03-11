from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from datetime import date, datetime
from typing import Optional, List
import json

from app.database import get_db
from app.models.meal import Meal, MealEntry, MealType
from app.models.food import Food
from app.models.mood import MoodEntry
from app.models.user import User
from app.schemas.meal import MealCreate, MealResponse, DailyStats, MealEntryResponse
from app.services.ai_service import analyze_food_image, get_food_insights
from app.routes.auth import get_current_user

router = APIRouter(prefix="/meals", tags=["Meals"])


def compute_entry_nutrition(food: Food, quantity_g: float) -> dict:
    factor = quantity_g / 100
    return {
        "calories": round(food.calories_per_100g * factor, 1),
        "protein": round(food.protein_per_100g * factor, 1),
        "carbs": round(food.carbs_per_100g * factor, 1),
        "fat": round(food.fat_per_100g * factor, 1),
        "fiber": round(food.fiber_per_100g * factor, 1),
    }


@router.post("/", response_model=MealResponse, status_code=201)
async def create_meal(
    meal_data: MealCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    meal = Meal(
        user_id=current_user.id,
        meal_type=meal_data.meal_type,
        name=meal_data.name,
        notes=meal_data.notes,
        mood_id=meal_data.mood_id,
        logged_at=meal_data.logged_at or datetime.utcnow(),
    )
    db.add(meal)
    await db.flush()

    total = {"calories": 0, "protein": 0, "carbs": 0, "fat": 0, "fiber": 0}

    for entry_data in meal_data.entries:
        result = await db.execute(select(Food).where(Food.id == entry_data.food_id))
        food = result.scalar_one_or_none()
        if not food:
            raise HTTPException(status_code=404, detail=f"Food {entry_data.food_id} not found")

        nutrition = compute_entry_nutrition(food, entry_data.quantity_g)
        entry = MealEntry(
            meal_id=meal.id,
            food_id=food.id,
            quantity_g=entry_data.quantity_g,
            servings=entry_data.servings,
            **nutrition,
        )
        db.add(entry)
        for key in total:
            total[key] += nutrition[key]

    meal.total_calories = round(total["calories"], 1)
    meal.total_protein = round(total["protein"], 1)
    meal.total_carbs = round(total["carbs"], 1)
    meal.total_fat = round(total["fat"], 1)
    meal.total_fiber = round(total["fiber"], 1)

    await db.commit()
    await db.refresh(meal)

    # Load relationships
    result = await db.execute(
        select(Meal)
        .options(selectinload(Meal.entries).selectinload(MealEntry.food))
        .where(Meal.id == meal.id)
    )
    meal = result.scalar_one()

    entries = [
        MealEntryResponse(
            id=e.id,
            food_id=e.food_id,
            food_name=e.food.name if e.food else None,
            quantity_g=e.quantity_g,
            calories=e.calories,
            protein=e.protein,
            carbs=e.carbs,
            fat=e.fat,
            fiber=e.fiber,
        )
        for e in meal.entries
    ]

    return MealResponse(
        id=meal.id,
        meal_type=meal.meal_type,
        name=meal.name,
        notes=meal.notes,
        total_calories=meal.total_calories,
        total_protein=meal.total_protein,
        total_carbs=meal.total_carbs,
        total_fat=meal.total_fat,
        total_fiber=meal.total_fiber,
        image_url=meal.image_url,
        ai_insight=meal.ai_insight,
        entries=entries,
        logged_at=meal.logged_at,
    )


@router.get("/daily", response_model=DailyStats)
async def get_daily_stats(
    target_date: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if target_date:
        day = date.fromisoformat(target_date)
    else:
        day = date.today()

    start = datetime(day.year, day.month, day.day)
    end = datetime(day.year, day.month, day.day, 23, 59, 59)

    result = await db.execute(
        select(Meal)
        .options(selectinload(Meal.entries).selectinload(MealEntry.food))
        .where(Meal.user_id == current_user.id)
        .where(Meal.logged_at.between(start, end))
        .order_by(Meal.logged_at)
    )
    meals = result.scalars().all()

    totals = {"calories": 0, "protein": 0, "carbs": 0, "fat": 0, "fiber": 0}
    meal_responses = []

    for meal in meals:
        totals["calories"] += meal.total_calories or 0
        totals["protein"] += meal.total_protein or 0
        totals["carbs"] += meal.total_carbs or 0
        totals["fat"] += meal.total_fat or 0
        totals["fiber"] += meal.total_fiber or 0

        entries = [
            MealEntryResponse(
                id=e.id,
                food_id=e.food_id,
                food_name=e.food.name if e.food else None,
                quantity_g=e.quantity_g,
                calories=e.calories,
                protein=e.protein,
                carbs=e.carbs,
                fat=e.fat,
                fiber=e.fiber,
            )
            for e in meal.entries
        ]
        meal_responses.append(MealResponse(
            id=meal.id,
            meal_type=meal.meal_type,
            name=meal.name,
            notes=meal.notes,
            total_calories=meal.total_calories,
            total_protein=meal.total_protein,
            total_carbs=meal.total_carbs,
            total_fat=meal.total_fat,
            total_fiber=meal.total_fiber,
            image_url=meal.image_url,
            ai_insight=meal.ai_insight,
            entries=entries,
            logged_at=meal.logged_at,
        ))

    return DailyStats(
        date=day.isoformat(),
        total_calories=round(totals["calories"], 1),
        total_protein=round(totals["protein"], 1),
        total_carbs=round(totals["carbs"], 1),
        total_fat=round(totals["fat"], 1),
        total_fiber=round(totals["fiber"], 1),
        calorie_target=current_user.daily_calorie_target,
        protein_target=current_user.daily_protein_target,
        carb_target=current_user.daily_carb_target,
        fat_target=current_user.daily_fat_target,
        meals_count=len(meals),
        meals=meal_responses,
    )


@router.post("/analyze-image")
async def analyze_meal_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """Upload a food photo for AI nutritional analysis."""
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    contents = await file.read()
    if len(contents) > 10 * 1024 * 1024:  # 10MB limit
        raise HTTPException(status_code=400, detail="Image too large (max 10MB)")

    try:
        analysis = await analyze_food_image(contents, file.content_type)
        return {"analysis": analysis, "status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image analysis failed: {str(e)}")


@router.delete("/{meal_id}", status_code=204)
async def delete_meal(
    meal_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Meal).where(Meal.id == meal_id, Meal.user_id == current_user.id))
    meal = result.scalar_one_or_none()
    if not meal:
        raise HTTPException(status_code=404, detail="Meal not found")

    await db.delete(meal)
    await db.commit()
