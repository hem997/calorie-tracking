from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
import enum


class MoodLevel(str, enum.Enum):
    very_bad = "very_bad"
    bad = "bad"
    neutral = "neutral"
    good = "good"
    very_good = "very_good"


class EnergyLevel(str, enum.Enum):
    exhausted = "exhausted"
    tired = "tired"
    normal = "normal"
    energetic = "energetic"
    very_energetic = "very_energetic"


class StressLevel(str, enum.Enum):
    none = "none"
    low = "low"
    moderate = "moderate"
    high = "high"
    extreme = "extreme"


class MoodEntry(Base):
    __tablename__ = "mood_entries"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)

    # Core mood metrics (manual input)
    mood = Column(Enum(MoodLevel), nullable=False)
    energy_level = Column(Enum(EnergyLevel), nullable=False)
    stress_level = Column(Enum(StressLevel), default=StressLevel.low)
    mood_score = Column(Integer, default=5)  # 1-10 numeric score

    # Qualitative data
    emotions = Column(Text)  # JSON: ["happy", "anxious", "excited"]
    notes = Column(Text)

    # Context
    sleep_hours = Column(Float)
    hydration_level = Column(Integer)  # Glasses of water
    exercise_today = Column(String(255))

    # AI-generated food recommendation based on mood
    ai_food_recommendation = Column(Text)

    recorded_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="mood_entries")
