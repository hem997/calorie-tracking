from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from app.models.user import ActivityLevel, Goal, DietaryPreference


class UserCreate(BaseModel):
    email: EmailStr
    username: str
    password: str
    full_name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    target_weight_kg: Optional[float] = None
    activity_level: ActivityLevel = ActivityLevel.moderate
    goal: Goal = Goal.maintain
    dietary_preference: DietaryPreference = DietaryPreference.none


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    target_weight_kg: Optional[float] = None
    activity_level: Optional[ActivityLevel] = None
    goal: Optional[Goal] = None
    dietary_preference: Optional[DietaryPreference] = None
    allergies: Optional[str] = None
    health_conditions: Optional[str] = None


class UserResponse(BaseModel):
    id: int
    email: str
    username: str
    full_name: Optional[str]
    age: Optional[int]
    gender: Optional[str]
    height_cm: Optional[float]
    weight_kg: Optional[float]
    target_weight_kg: Optional[float]
    activity_level: Optional[ActivityLevel]
    goal: Optional[Goal]
    dietary_preference: Optional[DietaryPreference]
    daily_calorie_target: int
    daily_protein_target: float
    daily_carb_target: float
    daily_fat_target: float
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


class LoginRequest(BaseModel):
    email: EmailStr
    password: str
