import React, { useState, useRef, useCallback } from 'react'
import { Search, Camera, Plus, X, Check, Loader } from 'lucide-react'
import toast from 'react-hot-toast'
import { foodsAPI, mealsAPI } from '../services/api'

const MEAL_TYPES = [
  { value: 'breakfast', label: 'Breakfast', emoji: '🌅' },
  { value: 'lunch', label: 'Lunch', emoji: '☀️' },
  { value: 'dinner', label: 'Dinner', emoji: '🌙' },
  { value: 'snack', label: 'Snack', emoji: '🍎' },
  { value: 'pre_workout', label: 'Pre-Workout', emoji: '⚡' },
  { value: 'post_workout', label: 'Post-Workout', emoji: '💪' },
]

function getMealType() {
  const h = new Date().getHours()
  if (h < 10) return 'breakfast'
  if (h < 14) return 'lunch'
  if (h < 18) return 'snack'
  return 'dinner'
}

export default function LogFood() {
  const [mealType, setMealType] = useState(getMealType())
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [selected, setSelected] = useState([])
  const [searching, setSearching] = useState(false)
  const [logging, setLogging] = useState(false)
  const [imageAnalysis, setImageAnalysis] = useState(null)
  const [imageLoading, setImageLoading] = useState(false)
  const fileRef = useRef()
  const searchTimeout = useRef()

  const handleSearch = useCallback((q) => {
    setQuery(q)
    clearTimeout(searchTimeout.current)
    if (q.length < 2) { setResults([]); return }
    searchTimeout.current = setTimeout(async () => {
      setSearching(true)
      try {
        const { data } = await foodsAPI.search(q)
        setResults(data)
      } catch {
        toast.error('Search failed')
      } finally {
        setSearching(false)
      }
    }, 350)
  }, [])

  const addFood = (food) => {
    if (selected.find(s => s.food.id === food.id)) return
    setSelected(s => [...s, { food, quantity: food.serving_size_g || 100 }])
    setResults([])
    setQuery('')
  }

  const removeFood = (id) => setSelected(s => s.filter(f => f.food.id !== id))

  const updateQty = (id, qty) => setSelected(s =>
    s.map(f => f.food.id === id ? { ...f, quantity: parseFloat(qty) || 0 } : f)
  )

  const calcNutrition = (food, qty) => ({
    calories: (food.calories_per_100g * qty / 100).toFixed(0),
    protein: (food.protein_per_100g * qty / 100).toFixed(1),
    carbs: (food.carbs_per_100g * qty / 100).toFixed(1),
    fat: (food.fat_per_100g * qty / 100).toFixed(1),
  })

  const handleImageUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setImageLoading(true)
    const formData = new FormData()
    formData.append('file', file)
    try {
      const { data } = await mealsAPI.analyzeImage(formData)
      setImageAnalysis(data.analysis)
      toast.success('Food identified! Review below.')
    } catch (err) {
      toast.error('Image analysis failed. Try again.')
    } finally {
      setImageLoading(false)
    }
  }

  const handleLog = async () => {
    if (selected.length === 0) {
      toast.error('Add at least one food item')
      return
    }
    setLogging(true)
    try {
      await mealsAPI.create({
        meal_type: mealType,
        entries: selected.map(s => ({
          food_id: s.food.id,
          quantity_g: s.quantity,
        })),
      })
      toast.success('Meal logged successfully! 🎉')
      setSelected([])
    } catch {
      toast.error('Failed to log meal')
    } finally {
      setLogging(false)
    }
  }

  const totalCalories = selected.reduce((sum, s) => sum + (s.food.calories_per_100g * s.quantity / 100), 0)

  return (
    <div className="p-5 pb-6 space-y-5 animate-fade-in">
      {/* Header */}
      <div className="pt-2">
        <h1 className="text-2xl font-bold text-zinc-900">Log Food</h1>
        <p className="text-zinc-400 text-sm mt-0.5">Search, scan, or photo your meal</p>
      </div>

      {/* Meal type selector */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {MEAL_TYPES.map(m => (
          <button
            key={m.value}
            onClick={() => setMealType(m.value)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-semibold border transition-all ${
              mealType === m.value
                ? 'bg-primary-500 border-primary-500 text-white shadow-glow-orange'
                : 'bg-white border-zinc-200 text-zinc-500'
            }`}
          >
            <span>{m.emoji}</span> {m.label}
          </button>
        ))}
      </div>

      {/* Search + Camera */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            value={query}
            onChange={e => handleSearch(e.target.value)}
            placeholder="Search foods..."
            className="input-field pl-10 pr-4"
          />
          {searching && (
            <Loader size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 animate-spin" />
          )}
        </div>
        <button
          onClick={() => fileRef.current.click()}
          disabled={imageLoading}
          className="w-12 h-12 bg-zinc-100 hover:bg-zinc-200 rounded-2xl flex items-center justify-center transition-all flex-shrink-0"
        >
          {imageLoading ? <Loader size={18} className="animate-spin text-zinc-400" /> : <Camera size={18} className="text-zinc-600" />}
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
      </div>

      {/* Search results */}
      {results.length > 0 && (
        <div className="card p-2 space-y-1">
          {results.map(food => (
            <button
              key={food.id}
              onClick={() => addFood(food)}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-zinc-50 transition-colors text-left"
            >
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-zinc-800 text-sm truncate">{food.name}</p>
                {food.brand && <p className="text-xs text-zinc-400">{food.brand}</p>}
              </div>
              <div className="text-right flex-shrink-0">
                <p className="font-bold text-primary-500 text-sm">{food.calories_per_100g} kcal</p>
                <p className="text-[10px] text-zinc-400">per 100g</p>
              </div>
              <div className="w-8 h-8 gradient-orange rounded-xl flex items-center justify-center flex-shrink-0">
                <Plus size={14} className="text-white" />
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Image analysis result */}
      {imageAnalysis && !imageAnalysis.error && (
        <div className="card border-2 border-accent-green/30 bg-green-50">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-zinc-900">📸 AI Food Detection</h3>
            <button onClick={() => setImageAnalysis(null)} className="text-zinc-400 hover:text-zinc-600">
              <X size={16} />
            </button>
          </div>
          <div className="flex justify-between text-sm mb-3">
            <span className="text-zinc-600">Estimated total:</span>
            <span className="font-bold text-primary-500">{imageAnalysis.total_estimated_calories} kcal</span>
          </div>
          <p className="text-xs text-zinc-500 mb-2">Confidence: <strong>{imageAnalysis.confidence}</strong></p>
          {imageAnalysis.health_notes && (
            <p className="text-xs text-accent-green font-medium">{imageAnalysis.health_notes}</p>
          )}
          <p className="text-xs text-zinc-400 mt-2">Search and add identified foods above</p>
        </div>
      )}

      {/* Selected foods */}
      {selected.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-zinc-900">Added Foods</h3>
            <span className="text-sm font-bold text-primary-500">{Math.round(totalCalories)} kcal total</span>
          </div>
          {selected.map(({ food, quantity }) => {
            const n = calcNutrition(food, quantity)
            return (
              <div key={food.id} className="card-sm">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-zinc-800 text-sm truncate">{food.name}</p>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      P:{n.protein}g · C:{n.carbs}g · F:{n.fat}g
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={quantity}
                        onChange={e => updateQty(food.id, e.target.value)}
                        className="w-16 text-center text-sm font-semibold border border-zinc-200 rounded-xl py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-400"
                        min="1"
                      />
                      <span className="text-xs text-zinc-400">g</span>
                    </div>
                    <span className="font-bold text-zinc-900 text-sm w-14 text-right">{n.calories} kcal</span>
                    <button onClick={() => removeFood(food.id)} className="text-zinc-300 hover:text-red-400 transition-colors">
                      <X size={16} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}

          <button
            onClick={handleLog}
            disabled={logging}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {logging ? <Loader size={18} className="animate-spin" /> : <Check size={18} />}
            {logging ? 'Logging...' : `Log ${MEAL_TYPES.find(m => m.value === mealType)?.label || 'Meal'}`}
          </button>
        </div>
      )}

      {/* Empty state */}
      {selected.length === 0 && results.length === 0 && !imageAnalysis && (
        <div className="text-center py-12 text-zinc-400">
          <div className="text-5xl mb-4">🔍</div>
          <p className="font-semibold">Search for foods above</p>
          <p className="text-sm mt-1">or snap a photo to identify your meal</p>
        </div>
      )}
    </div>
  )
}
