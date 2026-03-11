from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import os

from app.config import settings
from app.database import init_db
from app.routes import auth, users, meals, foods, mood, insights, chatbot, mobile


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: initialize DB tables
    await init_db()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="""
## NutriAI — AI-Powered Calorie Tracking

An intelligent nutrition platform powered by Claude AI (claude-opus-4-6) with:

- **AI Food Insights** — Personalized recommendations based on your characteristics & mood
- **Image Recognition** — Snap a photo to log meals automatically
- **AI Chatbot** — Mood-aware nutritionist available 24/7
- **Mobile Integration** — Syncs with Apple HealthKit & Google Fit
- **AI Model Training** — PostgreSQL backend for continuous improvement

### Key Features
- Calorie & macro tracking with AI validation
- Mood-food correlation analysis
- Streaming AI responses for real-time chat
- Extended thinking for complex nutritional calculations
""",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(auth.router, prefix="/api/v1")
app.include_router(users.router, prefix="/api/v1")
app.include_router(meals.router, prefix="/api/v1")
app.include_router(foods.router, prefix="/api/v1")
app.include_router(mood.router, prefix="/api/v1")
app.include_router(insights.router, prefix="/api/v1")
app.include_router(chatbot.router, prefix="/api/v1")
app.include_router(mobile.router, prefix="/api/v1")


@app.get("/health")
async def health_check():
    return {"status": "healthy", "app": settings.APP_NAME, "version": "1.0.0"}


@app.get("/")
async def root():
    return {
        "message": "Welcome to NutriAI API",
        "docs": "/docs",
        "redoc": "/redoc",
    }
