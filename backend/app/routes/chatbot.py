from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import date, datetime
import json

from app.database import get_db
from app.models.meal import Meal
from app.models.mood import MoodEntry
from app.models.ai_training import ChatHistory
from app.models.user import User
from app.schemas.mood import ChatRequest, ChatResponse
from app.services.ai_service import stream_chatbot_response
from app.routes.auth import get_current_user

router = APIRouter(prefix="/chat", tags=["AI Chatbot"])


@router.post("/stream")
async def chat_stream(
    request: ChatRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Stream chatbot response with full user context."""
    # Build context
    today_start = datetime.combine(date.today(), datetime.min.time())

    result = await db.execute(
        select(Meal)
        .where(Meal.user_id == current_user.id)
        .where(Meal.logged_at >= today_start)
    )
    meals = result.scalars().all()
    calories_today = sum(m.total_calories or 0 for m in meals)

    result = await db.execute(
        select(MoodEntry)
        .where(MoodEntry.user_id == current_user.id)
        .where(MoodEntry.recorded_at >= today_start)
        .order_by(MoodEntry.recorded_at.desc())
        .limit(1)
    )
    mood_entry = result.scalar_one_or_none()

    current_context = {
        "calories_today": calories_today,
        "current_mood": mood_entry.mood.value if mood_entry else "unknown",
        "energy_level": mood_entry.energy_level.value if mood_entry else "unknown",
    }

    user_profile = {
        "full_name": current_user.full_name or current_user.username,
        "goal": current_user.goal.value if current_user.goal else "maintain",
        "dietary_preference": current_user.dietary_preference.value if current_user.dietary_preference else "none",
        "daily_calorie_target": current_user.daily_calorie_target,
        "daily_protein_target": current_user.daily_protein_target,
        "age": current_user.age,
        "activity_level": current_user.activity_level.value if current_user.activity_level else "moderate",
    }

    # Build message history for Claude
    messages = []
    for msg in request.history[-20:]:  # Keep last 20 messages
        messages.append({"role": msg.role, "content": msg.content})
    messages.append({"role": "user", "content": request.message})

    # Save user message to history
    user_msg = ChatHistory(
        user_id=current_user.id,
        session_id=request.session_id,
        role="user",
        content=request.message,
        mood_at_time=mood_entry.mood.value if mood_entry else None,
        calories_consumed_today=calories_today,
    )
    db.add(user_msg)
    await db.commit()

    async def generate():
        full_response = ""
        async for chunk in stream_chatbot_response(messages, user_profile, current_context):
            full_response += chunk
            yield f"data: {json.dumps({'chunk': chunk})}\n\n"

        # Save assistant response
        async with db.begin():
            assistant_msg = ChatHistory(
                user_id=current_user.id,
                session_id=request.session_id,
                role="assistant",
                content=full_response,
                mood_at_time=mood_entry.mood.value if mood_entry else None,
                calories_consumed_today=calories_today,
            )
            db.add(assistant_msg)

        yield f"data: {json.dumps({'done': True})}\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/history/{session_id}")
async def get_chat_history(
    session_id: str,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ChatHistory)
        .where(
            ChatHistory.user_id == current_user.id,
            ChatHistory.session_id == session_id,
        )
        .order_by(ChatHistory.created_at)
        .limit(limit)
    )
    messages = result.scalars().all()
    return [{"role": m.role, "content": m.content, "created_at": m.created_at.isoformat()} for m in messages]
