from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Enum, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
import enum


class ActivityLevel(str, enum.Enum):
    sedentary = "sedentary"
    light = "light"
    moderate = "moderate"
    active = "active"
    very_active = "very_active"


class Goal(str, enum.Enum):
    lose_weight = "lose_weight"
    maintain = "maintain"
    gain_muscle = "gain_muscle"
    improve_health = "improve_health"


class DietaryPreference(str, enum.Enum):
    none = "none"
    vegetarian = "vegetarian"
    vegan = "vegan"
    keto = "keto"
    paleo = "paleo"
    gluten_free = "gluten_free"
    dairy_free = "dairy_free"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255))

    # Physical characteristics for AI personalization
    age = Column(Integer)
    gender = Column(String(20))
    height_cm = Column(Float)
    weight_kg = Column(Float)
    target_weight_kg = Column(Float)
    activity_level = Column(Enum(ActivityLevel), default=ActivityLevel.moderate)
    goal = Column(Enum(Goal), default=Goal.maintain)
    dietary_preference = Column(Enum(DietaryPreference), default=DietaryPreference.none)
    allergies = Column(Text)  # JSON array stored as text
    health_conditions = Column(Text)  # JSON array

    # Calculated targets (updated by AI)
    daily_calorie_target = Column(Integer, default=2000)
    daily_protein_target = Column(Float, default=150.0)
    daily_carb_target = Column(Float, default=250.0)
    daily_fat_target = Column(Float, default=65.0)

    # Mobile integration tokens
    apple_healthkit_token = Column(String(512))
    google_fit_token = Column(String(512))

    # App metadata
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    meals = relationship("Meal", back_populates="user", cascade="all, delete-orphan")
    mood_entries = relationship("MoodEntry", back_populates="user", cascade="all, delete-orphan")
    chat_history = relationship("ChatHistory", back_populates="user", cascade="all, delete-orphan")
    ai_records = relationship("AITrainingRecord", back_populates="user", cascade="all, delete-orphan")
