import React, { useState, useEffect } from 'react'
import { Sparkles, RefreshCw, TrendingUp, Target, Zap } from 'lucide-react'
import toast from 'react-hot-toast'
import { insightsAPI } from '../services/api'
import { useAuth } from '../App'

function InsightCard({ icon: Icon, title, content, gradient }) {
  return (
    <div className={`card ${gradient} border-0 text-white`}>
      <div className="flex items-center gap-2 mb-3">
        <Icon size={18} />
        <h3 className="font-bold text-sm">{title}</h3>
      </div>
      <p className="text-white/90 text-sm leading-relaxed">{content}</p>
    </div>
  )
}

export default function AIInsights() {
  const { user } = useAuth()
  const [insight, setInsight] = useState(null)
  const [loading, setLoading] = useState(true)
  const [recalculating, setRecalculating] = useState(false)

  const fetchInsight = async () => {
    setLoading(true)
    try {
      const { data } = await insightsAPI.getToday()
      setInsight(data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not load AI insights')
    } finally {
      setLoading(false)
    }
  }

  const recalculateTargets = async () => {
    setRecalculating(true)
    try {
      const { data } = await insightsAPI.recalculateTargets()
      toast.success(`Targets updated! ${data.daily_calorie_target} kcal/day`)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not recalculate targets')
    } finally {
      setRecalculating(false)
    }
  }

  useEffect(() => { fetchInsight() }, [])

  // Parse insight text into sections (heuristic split on numbered lines)
  const parseInsight = (text) => {
    if (!text) return []
    const lines = text.split('\n').filter(l => l.trim())
    const sections = []
    let current = null
    for (const line of lines) {
      const match = line.match(/^(\d+)\.\s*\*?\*?(.+?)\*?\*?\s*[-–:]?\s*(.*)/)
      if (match) {
        if (current) sections.push(current)
        current = { title: match[2].trim(), content: match[3].trim() }
      } else if (current) {
        current.content += ' ' + line.trim()
      } else {
        sections.push({ title: '', content: line.trim() })
      }
    }
    if (current) sections.push(current)
    return sections
  }

  const SECTION_STYLES = [
    { gradient: 'gradient-orange', icon: TrendingUp },
    { gradient: 'gradient-green', icon: Zap },
    { gradient: 'gradient-purple', icon: Sparkles },
    { gradient: 'bg-gradient-to-br from-accent-teal to-accent-blue', icon: Target },
  ]

  return (
    <div className="p-5 pb-6 space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between pt-2">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">AI Insights</h1>
          <p className="text-zinc-400 text-sm mt-0.5">Powered by Claude Opus 4.6</p>
        </div>
        <button
          onClick={fetchInsight}
          disabled={loading}
          className="w-10 h-10 bg-zinc-100 hover:bg-zinc-200 rounded-2xl flex items-center justify-center transition-all"
        >
          <RefreshCw size={16} className={`text-zinc-600 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Your targets */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-zinc-900">Your Daily Targets</h3>
          <button
            onClick={recalculateTargets}
            disabled={recalculating}
            className="text-xs text-primary-500 font-semibold flex items-center gap-1 hover:text-primary-600 transition-colors"
          >
            <RefreshCw size={11} className={recalculating ? 'animate-spin' : ''} />
            Recalculate
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'Calories', val: user?.daily_calorie_target, unit: 'kcal', color: 'text-primary-500' },
            { label: 'Protein', val: user?.daily_protein_target, unit: 'g', color: 'text-accent-blue' },
            { label: 'Carbs', val: user?.daily_carb_target, unit: 'g', color: 'text-accent-yellow' },
            { label: 'Fat', val: user?.daily_fat_target, unit: 'g', color: 'text-accent-green' },
          ].map(({ label, val, unit, color }) => (
            <div key={label} className="bg-surface-100 rounded-2xl p-3 text-center">
              <p className={`text-xl font-bold ${color}`}>{Math.round(val || 0)}</p>
              <p className="text-xs text-zinc-500 font-medium">{label} ({unit})</p>
            </div>
          ))}
        </div>
      </div>

      {/* AI Insight */}
      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => (
            <div key={i} className="h-32 bg-zinc-200 rounded-3xl animate-pulse" />
          ))}
        </div>
      ) : insight ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-primary-500" />
            <h3 className="font-bold text-zinc-900">Today's Analysis</h3>
          </div>

          {parseInsight(insight.insight).length > 1 ? (
            parseInsight(insight.insight).map((section, i) => {
              const style = SECTION_STYLES[i % SECTION_STYLES.length]
              return section.content ? (
                <InsightCard
                  key={i}
                  icon={style.icon}
                  title={section.title || `Insight ${i + 1}`}
                  content={section.content}
                  gradient={style.gradient}
                />
              ) : null
            })
          ) : (
            <div className="card border-2 border-primary-100 bg-primary-50">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={18} className="text-primary-500" />
                <h3 className="font-bold text-zinc-900 text-sm">Your NutriAI Insight</h3>
              </div>
              <p className="text-zinc-700 text-sm leading-relaxed whitespace-pre-line">
                {insight.insight}
              </p>
            </div>
          )}

          <p className="text-center text-xs text-zinc-400">
            Generated at {new Date(insight.generated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="text-5xl mb-4">🤔</div>
          <p className="font-semibold text-zinc-700">No insights yet</p>
          <p className="text-sm text-zinc-400 mt-1">Log some meals to get personalized AI insights</p>
          <button onClick={fetchInsight} className="btn-primary mt-4">Try Again</button>
        </div>
      )}

      {/* Tip card */}
      <div className="card-sm bg-gradient-to-r from-zinc-800 to-zinc-900 border-0">
        <p className="text-zinc-400 text-xs font-medium mb-1">💡 Pro Tip</p>
        <p className="text-white text-sm">Log your mood daily to unlock mood-food correlation insights from AI</p>
      </div>
    </div>
  )
}
