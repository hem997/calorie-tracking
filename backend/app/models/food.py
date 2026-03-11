from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class FoodCategory(Base):
    __tablename__ = "food_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(Text)
    icon = Column(String(50))
    color = Column(String(7))  # Hex color for Bright OS UI

    foods = relationship("Food", back_populates="category")


class Food(Base):
    __tablename__ = "foods"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    brand = Column(String(255))
    barcode = Column(String(50), index=True)
    category_id = Column(Integer, ForeignKey("food_categories.id"))

    # Nutrition per 100g
    calories_per_100g = Column(Float, nullable=False, default=0)
    protein_per_100g = Column(Float, default=0)
    carbs_per_100g = Column(Float, default=0)
    fat_per_100g = Column(Float, default=0)
    fiber_per_100g = Column(Float, default=0)
    sugar_per_100g = Column(Float, default=0)
    sodium_per_100g = Column(Float, default=0)
    cholesterol_per_100g = Column(Float, default=0)

    # Vitamins and minerals (mg per 100g)
    vitamin_a = Column(Float, default=0)
    vitamin_c = Column(Float, default=0)
    vitamin_d = Column(Float, default=0)
    calcium = Column(Float, default=0)
    iron = Column(Float, default=0)
    potassium = Column(Float, default=0)

    # Standard serving
    serving_size_g = Column(Float, default=100)
    serving_description = Column(String(100))

    # AI metadata for training
    glycemic_index = Column(Float)
    inflammation_score = Column(Float)
    satiety_score = Column(Float)
    ai_tags = Column(Text)  # JSON: ["high-protein", "low-carb", etc.]

    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    category = relationship("FoodCategory", back_populates="foods")
    meal_entries = relationship("MealEntry", back_populates="food")
