from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.user import User
from app.schemas.user import UserResponse, UserUpdate
from app.routes.auth import get_current_user
from app.services.ai_service import calculate_targets

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserResponse)
async def get_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.patch("/me", response_model=UserResponse)
async def update_profile(
    update_data: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    for field, value in update_data.model_dump(exclude_none=True).items():
        setattr(current_user, field, value)

    # Recalculate targets if physical characteristics changed
    physical_fields = {"age", "height_cm", "weight_kg", "target_weight_kg", "activity_level", "goal"}
    if any(f in update_data.model_dump(exclude_none=True) for f in physical_fields):
        if all([current_user.age, current_user.height_cm, current_user.weight_kg]):
            try:
                profile = {
                    "age": current_user.age,
                    "gender": current_user.gender,
                    "height_cm": current_user.height_cm,
                    "weight_kg": current_user.weight_kg,
                    "target_weight_kg": current_user.target_weight_kg,
                    "activity_level": current_user.activity_level.value,
                    "goal": current_user.goal.value,
                    "dietary_preference": current_user.dietary_preference.value,
                }
                targets = await calculate_targets(profile)
                current_user.daily_calorie_target = targets.get("daily_calorie_target", current_user.daily_calorie_target)
                current_user.daily_protein_target = targets.get("daily_protein_target", current_user.daily_protein_target)
                current_user.daily_carb_target = targets.get("daily_carb_target", current_user.daily_carb_target)
                current_user.daily_fat_target = targets.get("daily_fat_target", current_user.daily_fat_target)
            except Exception:
                pass

    await db.commit()
    await db.refresh(current_user)
    return current_user
