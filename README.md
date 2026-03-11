# NutriAI — AI-Powered Calorie Tracking

> A full-stack calorie tracking application powered by **Claude Opus 4.6** with mood-aware AI insights, food image recognition, and seamless mobile integrations.

![NutriAI](https://img.shields.io/badge/AI-Claude%20Opus%204.6-orange) ![DB](https://img.shields.io/badge/DB-PostgreSQL%2018.3-blue) ![Stack](https://img.shields.io/badge/Stack-FastAPI%20%2B%20React-green)

---

## Features

### 🧠 AI Intelligence (Claude Opus 4.6)
- **Personalized Food Insights** — Daily analysis based on your characteristics, goals, and today's nutrition
- **Mood-Aware Recommendations** — Food suggestions adapting to your current emotional state and energy
- **AI Chatbot** — Streaming nutrition coach with full context of your meals, mood, and goals
- **Food Image Recognition** — Claude's vision API identifies foods and estimates nutrition from photos
- **Nutritional Target Calculation** — AI-computed targets using Mifflin-St Jeor + adaptive thinking

### 📊 Calorie Tracking
- Search from a seeded database of 40+ common foods
- Log meals by type (Breakfast, Lunch, Dinner, Snack, Pre/Post Workout)
- Real-time macro tracking (Calories, Protein, Carbs, Fat, Fiber)
- Beautiful circular progress rings and macro bars

### 😊 Mood Tracking
- Manual mood, energy, stress input
- Emotion tagging (Happy, Anxious, Stressed, etc.)
- Sleep & hydration tracking
- Instant AI food recommendation based on mood
- 30-day mood history

### 📱 Mobile Integrations
- **Apple HealthKit** — Bidirectional sync (read steps/sleep, write nutrition)
- **Google Fit / Health Connect** — Full Android support
- Export nutrition data in native HealthKit/Google Fit formats
- React Native integration guide included

### 🗄️ PostgreSQL AI Training Backend
- `ai_training_records` — Stores all AI recommendation history for model improvement
- `chat_history` — Full conversation logs for training data extraction
- `mood_entries` — Mood-nutrition correlations for ML analysis
- GIN trigram indexes for fast food search
- Optimized for PostgreSQL 18.3

---

## Quick Start

### With Docker (Recommended)

```bash
# 1. Clone and configure
cp .env.example .env
# Edit .env — set your ANTHROPIC_API_KEY

# 2. Start all services
docker-compose up -d

# 3. App is running at:
# Frontend: http://localhost:3000
# API docs: http://localhost:8000/docs
```

### Local Development

```bash
# Backend
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # Add ANTHROPIC_API_KEY
uvicorn app.main:app --reload

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

### Database Setup

```bash
# Start PostgreSQL 18.3
createdb calorie_tracking
psql calorie_tracking < migrations/init.sql

# Tables auto-created on startup via SQLAlchemy
```

---

## Architecture

```
nutriai/
├── backend/                    # FastAPI Python backend
│   └── app/
│       ├── main.py             # App entry point + CORS
│       ├── config.py           # Environment settings
│       ├── database.py         # Async SQLAlchemy + PostgreSQL
│       ├── models/             # SQLAlchemy ORM models
│       │   ├── user.py         # User + profile characteristics
│       │   ├── food.py         # Food database (40+ items seeded)
│       │   ├── meal.py         # Meals + entries with nutrition
│       │   ├── mood.py         # Mood tracking entries
│       │   └── ai_training.py  # AI records + chat history
│       ├── routes/
│       │   ├── auth.py         # JWT auth (register/login)
│       │   ├── meals.py        # Meal logging + image analysis
│       │   ├── foods.py        # Food search API
│       │   ├── mood.py         # Mood tracking
│       │   ├── insights.py     # AI insights endpoint
│       │   ├── chatbot.py      # Streaming SSE chatbot
│       │   └── mobile.py       # Apple/Android integrations
│       └── services/
│           └── ai_service.py   # All Claude API calls
│
├── frontend/                   # React + Vite + TailwindCSS
│   └── src/
│       ├── pages/
│       │   ├── Dashboard.jsx   # Calorie ring + daily overview
│       │   ├── LogFood.jsx     # Food search + image upload
│       │   ├── AIInsights.jsx  # AI recommendations
│       │   ├── Chatbot.jsx     # Streaming SSE chat UI
│       │   ├── MoodTracker.jsx # Mood logging
│       │   └── Profile.jsx     # User settings + mobile integrations
│       └── components/
│           ├── MacroRing.jsx   # SVG calorie ring + progress bars
│           └── MoodSelector.jsx # Mood/energy/emotion pickers
│
├── mobile/
│   └── integration_guide.md   # Swift + Kotlin + React Native code
│
├── migrations/
│   └── init.sql               # PostgreSQL schema + 40 seeded foods
│
└── docker-compose.yml         # Full stack orchestration
```

---

## AI Model Details

All AI features use **Claude Opus 4.6** (`claude-opus-4-6`):

| Feature | Method | Notes |
|---------|--------|-------|
| Food Insights | `messages.create` with `thinking: {type: "adaptive"}` | Deep nutritional analysis |
| Nutritional Targets | `messages.create` with adaptive thinking | Mifflin-St Jeor calculation |
| Chatbot | `messages.stream` (SSE streaming) | Real-time responses |
| Image Recognition | Vision API (base64) | Identifies foods from photos |
| Mood Recommendations | `messages.create` | Instant mood-food correlation |

---

## API Documentation

Interactive docs at `http://localhost:8000/docs` (Swagger UI)

### Key Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register with AI target calculation |
| POST | `/api/v1/auth/login` | Login |
| GET | `/api/v1/meals/daily` | Today's meals + macro totals |
| POST | `/api/v1/meals/` | Log a meal |
| POST | `/api/v1/meals/analyze-image` | AI food image analysis |
| GET | `/api/v1/insights/today` | AI nutrition insights |
| POST | `/api/v1/chat/stream` | SSE streaming chatbot |
| POST | `/api/v1/mood/` | Log mood (triggers AI recommendation) |
| GET | `/api/v1/foods/search?q=chicken` | Search food database |

---

## Environment Variables

See `.env.example` for all configuration options.

**Required:**
- `ANTHROPIC_API_KEY` — Get from console.anthropic.com

---

## Mobile Integration

See `mobile/integration_guide.md` for:
- **iOS/Swift** — HealthKit read/write + NutriAI API sync
- **Android/Kotlin** — Health Connect integration
- **React Native** — Cross-platform bridge code

---

## License

MIT
