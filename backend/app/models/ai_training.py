from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Boolean, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
import enum


class RecordType(str, enum.Enum):
    food_recommendation = "food_recommendation"
    meal_analysis = "meal_analysis"
    mood_food_correlation = "mood_food_correlation"
    nutritional_insight = "nutritional_insight"
    goal_tracking = "goal_tracking"


class AITrainingRecord(Base):
    """Stores AI interaction data for model training and improvement."""
    __tablename__ = "ai_training_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    record_type = Column(Enum(RecordType), nullable=False)

    # Input features
    input_data = Column(Text, nullable=False)  # JSON: user characteristics + context
    ai_response = Column(Text, nullable=False)  # What AI recommended

    # Feedback
    user_rating = Column(Integer)  # 1-5 stars
    user_followed_recommendation = Column(Boolean)
    outcome_notes = Column(Text)

    # Model metadata
    model_version = Column(String(50), default="claude-opus-4-6")
    tokens_used = Column(Integer)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="ai_records")


class ChatHistory(Base):
    """Stores chatbot conversation history."""
    __tablename__ = "chat_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    session_id = Column(String(100), nullable=False, index=True)

    role = Column(String(20), nullable=False)  # "user" or "assistant"
    content = Column(Text, nullable=False)

    # Context at time of message
    mood_at_time = Column(String(50))
    calories_consumed_today = Column(Float)
    tokens_used = Column(Integer)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="chat_history")
