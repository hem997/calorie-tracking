from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.meal import MealType


class MealEntryCreate(BaseModel):
    food_id: int
    quantity_g: float = 100
    servings: float = 1


class MealEntryResponse(BaseModel):
    id: int
    food_id: int
    food_name: Optional[str] = None
    quantity_g: float
    calories: float
    protein: float
    carbs: float
    fat: float
    fiber: float

    class Config:
        from_attributes = True


class MealCreate(BaseModel):
    meal_type: MealType
    name: Optional[str] = None
    notes: Optional[str] = None
    entries: List[MealEntryCreate] = []
    mood_id: Optional[int] = None
    logged_at: Optional[datetime] = None


class MealResponse(BaseModel):
    id: int
    meal_type: MealType
    name: Optional[str]
    notes: Optional[str]
    total_calories: float
    total_protein: float
    total_carbs: float
    total_fat: float
    total_fiber: float
    image_url: Optional[str]
    ai_insight: Optional[str]
    entries: List[MealEntryResponse] = []
    logged_at: datetime

    class Config:
        from_attributes = True


class DailyStats(BaseModel):
    date: str
    total_calories: float
    total_protein: float
    total_carbs: float
    total_fat: float
    total_fiber: float
    calorie_target: int
    protein_target: float
    carb_target: float
    fat_target: float
    meals_count: int
    meals: List[MealResponse] = []
