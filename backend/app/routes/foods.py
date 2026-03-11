from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_
from typing import List, Optional

from app.database import get_db
from app.models.food import Food, FoodCategory
from app.models.user import User
from app.routes.auth import get_current_user
from pydantic import BaseModel

router = APIRouter(prefix="/foods", tags=["Foods"])


class FoodResponse(BaseModel):
    id: int
    name: str
    brand: Optional[str]
    calories_per_100g: float
    protein_per_100g: float
    carbs_per_100g: float
    fat_per_100g: float
    fiber_per_100g: float
    serving_size_g: float
    serving_description: Optional[str]
    category_id: Optional[int]
    is_verified: bool

    class Config:
        from_attributes = True


class FoodCreate(BaseModel):
    name: str
    brand: Optional[str] = None
    calories_per_100g: float
    protein_per_100g: float = 0
    carbs_per_100g: float = 0
    fat_per_100g: float = 0
    fiber_per_100g: float = 0
    serving_size_g: float = 100
    serving_description: Optional[str] = None
    category_id: Optional[int] = None


@router.get("/search", response_model=List[FoodResponse])
async def search_foods(
    q: str = Query(..., min_length=2),
    limit: int = Query(20, le=50),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Food)
        .where(or_(
            Food.name.ilike(f"%{q}%"),
            Food.brand.ilike(f"%{q}%"),
        ))
        .limit(limit)
    )
    return result.scalars().all()


@router.get("/categories")
async def get_categories(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(FoodCategory))
    categories = result.scalars().all()
    return [{"id": c.id, "name": c.name, "icon": c.icon, "color": c.color} for c in categories]


@router.get("/{food_id}", response_model=FoodResponse)
async def get_food(
    food_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Food).where(Food.id == food_id))
    food = result.scalar_one_or_none()
    if not food:
        raise HTTPException(status_code=404, detail="Food not found")
    return food


@router.post("/", response_model=FoodResponse, status_code=201)
async def create_food(
    food_data: FoodCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    food = Food(**food_data.model_dump())
    db.add(food)
    await db.commit()
    await db.refresh(food)
    return food
