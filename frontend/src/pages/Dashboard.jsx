import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, TrendingUp, Clock, Plus, ChevronRight } from 'lucide-react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { mealsAPI, moodAPI } from '../services/api'
import { useAuth } from '../App'
import { CalorieRing, MiniProgressBar } from '../components/MacroRing'

const MEAL_ICONS = {
  breakfast: '🌅',
  lunch: '☀️',
  dinner: '🌙',
  snack: '🍎',
  pre_workout: '⚡',
  post_workout: '💪',
}

const MOOD_COLORS = {
  very_bad: 'bg-red-100 text-red-600',
  bad: 'bg-orange-100 text-orange-600',
  neutral: 'bg-zinc-100 text-zinc-600',
  good: 'bg-blue-100 text-blue-600',
  very_good: 'bg-green-100 text-green-600',
}

const MOOD_EMOJI = {
  very_bad: '😞', bad: '😕', neutral: '😐', good: '😊', very_good: '😄'
}

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [todayMood, setTodayMood] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes] = await Promise.allSettled([
          mealsAPI.getDaily(),
          moodAPI.getToday().then(r => setTodayMood(r.data)).catch(() => {}),
        ])
        if (statsRes.status === 'fulfilled') setStats(statsRes.value.data)
      } catch (err) {
        toast.error('Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  }

  if (loading) {
    return (
      <div className="p-6 space-y-4 animate-pulse">
        <div className="h-8 bg-zinc-200 rounded-2xl w-48" />
        <div className="h-48 bg-zinc-200 rounded-3xl" />
        <div className="h-32 bg-zinc-200 rounded-3xl" />
      </div>
    )
  }

  const calories = stats?.total_calories || 0
  const target = stats?.calorie_target || user?.daily_calorie_target || 2000
  const remaining = Math.max(0, target - calories)

  return (
    <div className="p-5 pb-6 space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-start pt-2">
        <div>
          <p className="text-zinc-400 text-sm font-medium">{format(new Date(), 'EEEE, MMM d')}</p>
          <h1 className="text-2xl font-bold text-zinc-900 mt-0.5">
            {greeting()}, {user?.full_name?.split(' ')[0] || user?.username} 👋
          </h1>
        </div>
        {todayMood && (
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${MOOD_COLORS[todayMood.mood]}`}>
            <span>{MOOD_EMOJI[todayMood.mood]}</span>
            <span className="capitalize">{todayMood.mood.replace('_', ' ')}</span>
          </div>
        )}
      </div>

      {/* Calorie Ring Card */}
      <div className="card bg-gradient-to-br from-primary-500 to-orange-600 border-0 text-white">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-orange-100 text-sm font-medium">Today's Calories</p>
            <p className="text-white/80 text-xs mt-0.5">{remaining > 0 ? `${Math.round(remaining)} kcal remaining` : 'Daily goal reached! 🎉'}</p>
          </div>
          <Link to="/insights"
            className="flex items-center gap-1 bg-white/20 hover:bg-white/30 text-white text-xs font-semibold px-3 py-1.5 rounded-full transition-all">
            <Sparkles size={12} /> AI Tips
          </Link>
        </div>

        <div className="flex items-center justify-center">
          <div className="relative flex items-center justify-center" style={{ width: 160, height: 160 }}>
            <svg width="160" height="160" className="progress-ring">
              <circle cx="80" cy="80" r="66" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="14" />
              <circle
                cx="80" cy="80" r="66" fill="none"
                stroke="white"
                strokeWidth="14"
                strokeDasharray={`${2 * Math.PI * 66}`}
                strokeDashoffset={`${2 * Math.PI * 66 * (1 - Math.min(calories / target, 1))}`}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 0.6s ease' }}
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-3xl font-bold">{Math.round(calories)}</span>
              <span className="text-orange-100 text-xs font-medium">/ {target} kcal</span>
            </div>
          </div>
        </div>
      </div>

      {/* Macro bars */}
      <div className="card">
        <h3 className="font-bold text-zinc-900 mb-4">Macros</h3>
        <div className="space-y-3">
          <MiniProgressBar label="Protein" value={stats?.total_protein || 0} max={stats?.protein_target || 150} color="blue" />
          <MiniProgressBar label="Carbs" value={stats?.total_carbs || 0} max={stats?.carb_target || 250} color="yellow" />
          <MiniProgressBar label="Fat" value={stats?.total_fat || 0} max={stats?.fat_target || 65} color="green" />
          <MiniProgressBar label="Fiber" value={stats?.total_fiber || 0} max={30} color="purple" unit="g" />
        </div>
      </div>

      {/* Quick log CTA */}
      {(!stats?.meals || stats.meals.length === 0) && (
        <Link to="/log"
          className="card flex items-center gap-4 hover:shadow-card-hover transition-shadow duration-200 border-dashed border-2 border-primary-200 bg-primary-50 no-underline">
          <div className="w-12 h-12 gradient-orange rounded-2xl flex items-center justify-center flex-shrink-0">
            <Plus size={24} className="text-white" />
          </div>
          <div>
            <p className="font-bold text-zinc-900">Log Your First Meal</p>
            <p className="text-xs text-zinc-500 mt-0.5">Tap to search & log food</p>
          </div>
          <ChevronRight size={18} className="text-zinc-400 ml-auto" />
        </Link>
      )}

      {/* Today's meals */}
      {stats?.meals && stats.meals.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-zinc-900">Today's Meals</h3>
            <Link to="/log" className="text-primary-500 text-sm font-semibold flex items-center gap-1">
              <Plus size={14} /> Add
            </Link>
          </div>
          {stats.meals.map((meal) => (
            <div key={meal.id} className="card-sm flex items-center gap-3">
              <span className="text-2xl">{MEAL_ICONS[meal.meal_type] || '🍽️'}</span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-zinc-800 text-sm capitalize">
                  {meal.name || meal.meal_type.replace('_', ' ')}
                </p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {Math.round(meal.total_protein)}g protein · {Math.round(meal.total_carbs)}g carbs · {Math.round(meal.total_fat)}g fat
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="font-bold text-zinc-900 text-sm">{Math.round(meal.total_calories)}</p>
                <p className="text-[10px] text-zinc-400">kcal</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Mood prompt if not logged */}
      {!todayMood && (
        <Link to="/mood"
          className="card flex items-center gap-4 hover:shadow-card-hover transition-shadow duration-200 no-underline">
          <div className="w-12 h-12 bg-gradient-to-br from-accent-purple to-accent-blue rounded-2xl flex items-center justify-center text-2xl flex-shrink-0">
            😊
          </div>
          <div>
            <p className="font-bold text-zinc-900">How are you feeling?</p>
            <p className="text-xs text-zinc-500 mt-0.5">Log mood for personalized food tips</p>
          </div>
          <ChevronRight size={18} className="text-zinc-400 ml-auto" />
        </Link>
      )}
    </div>
  )
}
