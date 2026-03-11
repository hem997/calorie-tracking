import React, { useState, useEffect } from 'react'
import { Smile, Loader, ChevronRight, BarChart2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { moodAPI } from '../services/api'
import {
  MoodPicker, EnergyPicker, StressPicker, EmotionTags
} from '../components/MoodSelector'

const MOOD_LABEL = {
  very_bad: '😞 Rough', bad: '😕 Meh', neutral: '😐 Okay',
  good: '😊 Good', very_good: '😄 Great',
}

export default function MoodTracker() {
  const [form, setForm] = useState({
    mood: 'neutral',
    energy_level: 'normal',
    stress_level: 'low',
    mood_score: 5,
    emotions: [],
    notes: '',
    sleep_hours: '',
    hydration_level: '',
    exercise_today: '',
  })
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [aiRec, setAiRec] = useState(null)
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [tab, setTab] = useState('log') // 'log' | 'history'

  useEffect(() => {
    moodAPI.getHistory(10)
      .then(r => setHistory(r.data))
      .catch(() => {})
      .finally(() => setHistoryLoading(false))

    // Check if already logged today
    moodAPI.getToday()
      .then(r => {
        if (r.data) {
          setSubmitted(true)
          setAiRec(r.data.ai_food_recommendation)
        }
      })
      .catch(() => {})
  }, [])

  const update = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const payload = {
        ...form,
        mood_score: parseInt(form.mood_score),
        sleep_hours: form.sleep_hours ? parseFloat(form.sleep_hours) : undefined,
        hydration_level: form.hydration_level ? parseInt(form.hydration_level) : undefined,
      }
      const { data } = await moodAPI.log(payload)
      setAiRec(data.ai_food_recommendation)
      setSubmitted(true)
      toast.success('Mood logged! 😊')
    } catch {
      toast.error('Failed to log mood')
    } finally {
      setLoading(false)
    }
  }

  const MOOD_COLORS_BG = {
    very_bad: 'bg-red-50 border-red-200',
    bad: 'bg-orange-50 border-orange-200',
    neutral: 'bg-zinc-50 border-zinc-200',
    good: 'bg-blue-50 border-blue-200',
    very_good: 'bg-green-50 border-green-200',
  }

  return (
    <div className="p-5 pb-6 space-y-5 animate-fade-in">
      {/* Header */}
      <div className="pt-2">
        <h1 className="text-2xl font-bold text-zinc-900">Mood Tracker</h1>
        <p className="text-zinc-400 text-sm mt-0.5">Your mood shapes your nutrition needs</p>
      </div>

      {/* Tab switcher */}
      <div className="flex bg-surface-100 rounded-2xl p-1">
        {['log', 'history'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${
              tab === t ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-400'
            }`}
          >
            {t === 'log' ? '😊 Log Mood' : '📊 History'}
          </button>
        ))}
      </div>

      {tab === 'log' && (
        <>
          {submitted ? (
            <div className="space-y-4 animate-slide-up">
              <div className="card border-2 border-accent-green/30 bg-green-50">
                <div className="text-center mb-4">
                  <div className="text-4xl mb-2">✅</div>
                  <h3 className="font-bold text-zinc-900">Mood logged today!</h3>
                  <p className="text-sm text-zinc-500 mt-1">Feeling: {MOOD_LABEL[form.mood]}</p>
                </div>
              </div>

              {aiRec && (
                <div className="card bg-gradient-to-br from-accent-purple to-accent-blue border-0 text-white">
                  <p className="text-purple-100 text-xs font-semibold mb-2">🧠 AI Food Recommendation for your mood</p>
                  <p className="text-white text-sm leading-relaxed">{aiRec}</p>
                </div>
              )}

              <button
                onClick={() => { setSubmitted(false); setAiRec(null) }}
                className="btn-secondary w-full"
              >
                Update Mood
              </button>
            </div>
          ) : (
            <div className="space-y-6 animate-fade-in">
              {/* Mood picker */}
              <div>
                <label className="text-sm font-bold text-zinc-700 mb-3 block">How are you feeling?</label>
                <MoodPicker value={form.mood} onChange={v => update('mood', v)} />
              </div>

              {/* Energy */}
              <div>
                <label className="text-sm font-bold text-zinc-700 mb-3 block">Energy Level</label>
                <EnergyPicker value={form.energy_level} onChange={v => update('energy_level', v)} />
              </div>

              {/* Stress */}
              <div>
                <label className="text-sm font-bold text-zinc-700 mb-3 block">Stress Level</label>
                <StressPicker value={form.stress_level} onChange={v => update('stress_level', v)} />
              </div>

              {/* Mood score */}
              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm font-bold text-zinc-700">Overall Score</label>
                  <span className="text-primary-500 font-bold">{form.mood_score}/10</span>
                </div>
                <input
                  type="range" min="1" max="10" value={form.mood_score}
                  onChange={e => update('mood_score', e.target.value)}
                  className="w-full accent-primary-500"
                />
              </div>

              {/* Emotions */}
              <div>
                <label className="text-sm font-bold text-zinc-700 mb-3 block">Emotions (select all that apply)</label>
                <EmotionTags selected={form.emotions} onChange={v => update('emotions', v)} />
              </div>

              {/* Context */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-600 mb-1.5 block">Sleep (hours)</label>
                  <input type="number" step="0.5" min="0" max="24"
                    className="input-field text-sm" placeholder="7.5"
                    value={form.sleep_hours} onChange={e => update('sleep_hours', e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-semibold text-zinc-600 mb-1.5 block">Water (glasses)</label>
                  <input type="number" min="0" max="20"
                    className="input-field text-sm" placeholder="6"
                    value={form.hydration_level} onChange={e => update('hydration_level', e.target.value)} />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-600 mb-1.5 block">Exercise today</label>
                <input type="text" className="input-field text-sm" placeholder="30 min run, yoga, rest day..."
                  value={form.exercise_today} onChange={e => update('exercise_today', e.target.value)} />
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-600 mb-1.5 block">Notes (optional)</label>
                <textarea className="input-field text-sm resize-none" rows={3}
                  placeholder="Anything else on your mind?"
                  value={form.notes} onChange={e => update('notes', e.target.value)} />
              </div>

              <button onClick={handleSubmit} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
                {loading ? <Loader size={18} className="animate-spin" /> : <Smile size={18} />}
                {loading ? 'Getting AI recommendations...' : 'Log Mood & Get Food Tips'}
              </button>
            </div>
          )}
        </>
      )}

      {tab === 'history' && (
        <div className="space-y-3">
          {historyLoading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-20 bg-zinc-200 rounded-3xl animate-pulse" />)}
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-12 text-zinc-400">
              <div className="text-5xl mb-4">📊</div>
              <p className="font-semibold">No mood history yet</p>
              <p className="text-sm mt-1">Log your first mood to start tracking</p>
            </div>
          ) : history.map((entry) => (
            <div key={entry.id} className={`card-sm border-2 ${MOOD_COLORS_BG[entry.mood] || 'bg-zinc-50 border-zinc-200'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-zinc-800 text-sm">{MOOD_LABEL[entry.mood]}</p>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Energy: {entry.energy_level.replace('_', ' ')} · Stress: {entry.stress_level}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-zinc-700">{entry.mood_score}/10</p>
                  <p className="text-[10px] text-zinc-400">
                    {new Date(entry.recorded_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
