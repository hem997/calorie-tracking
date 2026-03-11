from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
import enum


class MealType(str, enum.Enum):
    breakfast = "breakfast"
    lunch = "lunch"
    dinner = "dinner"
    snack = "snack"
    pre_workout = "pre_workout"
    post_workout = "post_workout"


class Meal(Base):
    __tablename__ = "meals"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    meal_type = Column(Enum(MealType), nullable=False)
    name = Column(String(255))
    notes = Column(Text)

    # Aggregated nutrition (computed from entries)
    total_calories = Column(Float, default=0)
    total_protein = Column(Float, default=0)
    total_carbs = Column(Float, default=0)
    total_fat = Column(Float, default=0)
    total_fiber = Column(Float, default=0)

    # Image for AI food recognition
    image_url = Column(String(512))
    image_analysis = Column(Text)  # AI analysis result

    # Mood at time of eating
    mood_id = Column(Integer, ForeignKey("mood_entries.id"))

    # AI insight for this meal
    ai_insight = Column(Text)

    logged_at = Column(DateTime(timezone=True), server_default=func.now())
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="meals")
    entries = relationship("MealEntry", back_populates="meal", cascade="all, delete-orphan")
    mood = relationship("MoodEntry", foreign_keys=[mood_id])


class MealEntry(Base):
    __tablename__ = "meal_entries"

    id = Column(Integer, primary_key=True, index=True)
    meal_id = Column(Integer, ForeignKey("meals.id"), nullable=False)
    food_id = Column(Integer, ForeignKey("foods.id"), nullable=False)

    quantity_g = Column(Float, nullable=False, default=100)
    servings = Column(Float, default=1)

    # Computed nutrition for this entry
    calories = Column(Float, default=0)
    protein = Column(Float, default=0)
    carbs = Column(Float, default=0)
    fat = Column(Float, default=0)
    fiber = Column(Float, default=0)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    meal = relationship("Meal", back_populates="entries")
    food = relationship("Food", back_populates="meal_entries")
