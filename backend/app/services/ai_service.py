import anthropic
import json
import base64
from typing import AsyncGenerator, Optional
from app.config import settings


client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)


SYSTEM_PROMPT = """You are NutriAI, an expert AI nutritionist and wellness coach embedded in the NutriAI calorie tracking app.

You have deep expertise in:
- Nutrition science and dietetics
- Sports performance nutrition
- Mental wellness and food psychology
- Meal planning based on individual characteristics
- Food-mood relationships

Your personality is warm, encouraging, science-based, and practical. You speak like a knowledgeable friend, not a lecture.

When making food recommendations, always consider:
1. The user's physical characteristics (age, gender, height, weight, goals)
2. Their current mood and energy levels
3. Time of day and recent meals
4. Dietary preferences and restrictions
5. Progress toward their goals

Keep responses concise but actionable. Use emojis sparingly for warmth. Always be encouraging."""


async def get_food_insights(
    user_profile: dict,
    recent_meals: list,
    current_mood: Optional[dict],
    daily_stats: dict,
) -> str:
    """Generate personalized food insights and recommendations."""
    context = f"""
User Profile:
- Age: {user_profile.get('age', 'unknown')} years
- Gender: {user_profile.get('gender', 'unknown')}
- Height: {user_profile.get('height_cm', 'unknown')} cm
- Weight: {user_profile.get('weight_kg', 'unknown')} kg
- Goal: {user_profile.get('goal', 'unknown').replace('_', ' ')}
- Activity Level: {user_profile.get('activity_level', 'unknown').replace('_', ' ')}
- Dietary Preference: {user_profile.get('dietary_preference', 'none')}
- Daily Calorie Target: {user_profile.get('daily_calorie_target', 2000)} kcal

Today's Progress:
- Calories consumed: {daily_stats.get('calories', 0):.0f} / {user_profile.get('daily_calorie_target', 2000)} kcal
- Protein: {daily_stats.get('protein', 0):.1f}g / {user_profile.get('daily_protein_target', 150)}g
- Carbs: {daily_stats.get('carbs', 0):.1f}g / {user_profile.get('daily_carb_target', 250)}g
- Fat: {daily_stats.get('fat', 0):.1f}g / {user_profile.get('daily_fat_target', 65)}g

Recent Meals Today:
{json.dumps(recent_meals, indent=2) if recent_meals else "No meals logged yet today"}

Current Mood & Energy:
{json.dumps(current_mood, indent=2) if current_mood else "No mood data for today"}
"""

    response = client.messages.create(
        model="claude-opus-4-6",
        max_tokens=1024,
        thinking={"type": "adaptive"},
        system=SYSTEM_PROMPT,
        messages=[{
            "role": "user",
            "content": f"""Based on this user's profile and today's data, provide:
1. A brief assessment of their nutrition today (2-3 sentences)
2. What to eat next (specific meal/snack recommendation)
3. One key insight about their pattern or mood-food relationship
4. A motivational tip

{context}

Keep it conversational, specific, and under 300 words."""
        }]
    )

    return response.content[-1].text


async def analyze_food_image(image_data: bytes, mime_type: str = "image/jpeg") -> dict:
    """Analyze a food image and identify nutritional content."""
    image_b64 = base64.standard_b64encode(image_data).decode("utf-8")

    response = client.messages.create(
        model="claude-opus-4-6",
        max_tokens=1024,
        system=SYSTEM_PROMPT,
        messages=[{
            "role": "user",
            "content": [
                {
                    "type": "image",
                    "source": {
                        "type": "base64",
                        "media_type": mime_type,
                        "data": image_b64,
                    }
                },
                {
                    "type": "text",
                    "text": """Analyze this food image and provide:
1. Identify all foods/dishes visible
2. Estimate portion sizes in grams
3. Estimate nutritional content (calories, protein, carbs, fat)
4. Confidence level (low/medium/high)
5. Any notable health considerations

Respond in this exact JSON format:
{
  "foods_identified": [
    {
      "name": "food name",
      "estimated_quantity_g": 100,
      "calories": 0,
      "protein_g": 0,
      "carbs_g": 0,
      "fat_g": 0
    }
  ],
  "total_estimated_calories": 0,
  "confidence": "medium",
  "health_notes": "brief note",
  "meal_type_suggestion": "breakfast/lunch/dinner/snack"
}"""
                }
            ]
        }]
    )

    text = response.content[0].text
    # Extract JSON from response
    start = text.find("{")
    end = text.rfind("}") + 1
    if start != -1 and end > start:
        return json.loads(text[start:end])
    return {"error": "Could not parse food image", "raw": text}


async def get_mood_food_recommendation(mood_data: dict, user_profile: dict) -> str:
    """Get food recommendations specifically based on current mood."""
    response = client.messages.create(
        model="claude-opus-4-6",
        max_tokens=512,
        system=SYSTEM_PROMPT,
        messages=[{
            "role": "user",
            "content": f"""The user is feeling {mood_data.get('mood', 'neutral')} with {mood_data.get('energy_level', 'normal')} energy and {mood_data.get('stress_level', 'low')} stress.

Additional context:
- Emotions: {mood_data.get('emotions', [])}
- Sleep last night: {mood_data.get('sleep_hours', 'unknown')} hours
- User goal: {user_profile.get('goal', 'maintain').replace('_', ' ')}
- Dietary preference: {user_profile.get('dietary_preference', 'none')}
- Notes: {mood_data.get('notes', '')}

Recommend 2-3 specific foods or meals that would:
1. Support their current emotional state
2. Help with energy/stress management
3. Align with their dietary goals

Be specific with food names and brief explanations (under 150 words total)."""
        }]
    )
    return response.content[0].text


async def stream_chatbot_response(
    messages: list,
    user_profile: dict,
    current_context: dict,
) -> AsyncGenerator[str, None]:
    """Stream AI chatbot responses with user context awareness."""
    context_system = f"""{SYSTEM_PROMPT}

Current User Context:
- Name: {user_profile.get('full_name', 'there')}
- Goal: {user_profile.get('goal', 'maintain').replace('_', ' ')}
- Today's calories: {current_context.get('calories_today', 0):.0f} / {user_profile.get('daily_calorie_target', 2000)}
- Current mood: {current_context.get('current_mood', 'unknown')}
- Energy: {current_context.get('energy_level', 'unknown')}

Always reference the user's actual data when relevant. Be personal, not generic."""

    with client.messages.stream(
        model="claude-opus-4-6",
        max_tokens=1024,
        system=context_system,
        messages=messages,
    ) as stream:
        for text in stream.text_stream:
            yield text


async def calculate_targets(user_profile: dict) -> dict:
    """Use AI to calculate personalized nutritional targets based on user profile."""
    response = client.messages.create(
        model="claude-opus-4-6",
        max_tokens=512,
        thinking={"type": "adaptive"},
        system="You are a certified nutritionist. Calculate precise nutritional targets.",
        messages=[{
            "role": "user",
            "content": f"""Calculate daily nutritional targets for:
- Age: {user_profile.get('age')} years
- Gender: {user_profile.get('gender')}
- Height: {user_profile.get('height_cm')} cm
- Current weight: {user_profile.get('weight_kg')} kg
- Target weight: {user_profile.get('target_weight_kg', user_profile.get('weight_kg'))} kg
- Activity level: {user_profile.get('activity_level', 'moderate').replace('_', ' ')}
- Goal: {user_profile.get('goal', 'maintain').replace('_', ' ')}
- Dietary preference: {user_profile.get('dietary_preference', 'none')}

Use Mifflin-St Jeor equation for BMR. Apply activity multiplier. Adjust for goal.

Respond ONLY with JSON:
{{
  "daily_calorie_target": 2000,
  "daily_protein_target": 150,
  "daily_carb_target": 250,
  "daily_fat_target": 65,
  "bmr": 1600,
  "tdee": 2200,
  "reasoning": "brief explanation"
}}"""
        }]
    )

    text = response.content[-1].text
    start = text.find("{")
    end = text.rfind("}") + 1
    if start != -1 and end > start:
        return json.loads(text[start:end])
    return {
        "daily_calorie_target": 2000,
        "daily_protein_target": 150,
        "daily_carb_target": 250,
        "daily_fat_target": 65,
    }
