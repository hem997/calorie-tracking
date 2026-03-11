from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.mood import MoodLevel, EnergyLevel, StressLevel


class MoodCreate(BaseModel):
    mood: MoodLevel
    energy_level: EnergyLevel
    stress_level: StressLevel = StressLevel.low
    mood_score: int = 5
    emotions: Optional[List[str]] = []
    notes: Optional[str] = None
    sleep_hours: Optional[float] = None
    hydration_level: Optional[int] = None
    exercise_today: Optional[str] = None


class MoodResponse(BaseModel):
    id: int
    mood: MoodLevel
    energy_level: EnergyLevel
    stress_level: StressLevel
    mood_score: int
    emotions: Optional[str]
    notes: Optional[str]
    sleep_hours: Optional[float]
    hydration_level: Optional[int]
    exercise_today: Optional[str]
    ai_food_recommendation: Optional[str]
    recorded_at: datetime

    class Config:
        from_attributes = True


class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    session_id: str
    history: List[ChatMessage] = []


class ChatResponse(BaseModel):
    response: str
    session_id: str
    tokens_used: Optional[int] = None
