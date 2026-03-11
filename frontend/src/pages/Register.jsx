import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Flame, ChevronRight, ChevronLeft } from 'lucide-react'
import toast from 'react-hot-toast'
import { authAPI } from '../services/api'
import { useAuth } from '../App'

const GOALS = [
  { value: 'lose_weight', label: 'Lose Weight', emoji: '⚖️' },
  { value: 'maintain', label: 'Stay Healthy', emoji: '💚' },
  { value: 'gain_muscle', label: 'Build Muscle', emoji: '💪' },
  { value: 'improve_health', label: 'Better Health', emoji: '🌟' },
]

const ACTIVITY_LEVELS = [
  { value: 'sedentary', label: 'Sedentary', desc: 'Little to no exercise' },
  { value: 'light', label: 'Light', desc: '1–2 days/week' },
  { value: 'moderate', label: 'Moderate', desc: '3–5 days/week' },
  { value: 'active', label: 'Active', desc: '6–7 days/week' },
  { value: 'very_active', label: 'Very Active', desc: 'Athlete/physical job' },
]

const DIETARY = [
  { value: 'none', label: 'No Preference' },
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'keto', label: 'Keto' },
  { value: 'paleo', label: 'Paleo' },
  { value: 'gluten_free', label: 'Gluten-Free' },
]

export default function Register() {
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    email: '', username: '', password: '', full_name: '',
    age: '', gender: 'male', height_cm: '', weight_kg: '',
    target_weight_kg: '', goal: 'maintain',
    activity_level: 'moderate', dietary_preference: 'none',
  })
  const { login } = useAuth()
  const navigate = useNavigate()

  const update = (key, val) => setForm(f => ({ ...f, [key]: val }))

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const payload = {
        ...form,
        age: form.age ? parseInt(form.age) : undefined,
        height_cm: form.height_cm ? parseFloat(form.height_cm) : undefined,
        weight_kg: form.weight_kg ? parseFloat(form.weight_kg) : undefined,
        target_weight_kg: form.target_weight_kg ? parseFloat(form.target_weight_kg) : undefined,
      }
      const { data } = await authAPI.register(payload)
      login(data.user, data.access_token)
      toast.success('Welcome to NutriAI! 🎉')
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const steps = [
    // Step 0: Account
    <div key="account" className="space-y-4">
      <h2 className="text-xl font-bold text-zinc-900">Create Account</h2>
      <div>
        <label className="text-sm font-semibold text-zinc-600 mb-1.5 block">Full Name</label>
        <input className="input-field" placeholder="Alex Smith" value={form.full_name}
          onChange={e => update('full_name', e.target.value)} />
      </div>
      <div>
        <label className="text-sm font-semibold text-zinc-600 mb-1.5 block">Username</label>
        <input className="input-field" placeholder="alexsmith" value={form.username}
          onChange={e => update('username', e.target.value)} />
      </div>
      <div>
        <label className="text-sm font-semibold text-zinc-600 mb-1.5 block">Email</label>
        <input type="email" className="input-field" placeholder="alex@example.com" value={form.email}
          onChange={e => update('email', e.target.value)} />
      </div>
      <div>
        <label className="text-sm font-semibold text-zinc-600 mb-1.5 block">Password</label>
        <input type="password" className="input-field" placeholder="Min. 8 characters" value={form.password}
          onChange={e => update('password', e.target.value)} />
      </div>
    </div>,

    // Step 1: Body stats
    <div key="stats" className="space-y-4">
      <h2 className="text-xl font-bold text-zinc-900">Your Body Stats</h2>
      <p className="text-sm text-zinc-500">Used to calculate your personalized targets</p>
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="text-sm font-semibold text-zinc-600 mb-1.5 block">Age</label>
          <input type="number" className="input-field" placeholder="25" value={form.age}
            onChange={e => update('age', e.target.value)} />
        </div>
        <div className="flex-1">
          <label className="text-sm font-semibold text-zinc-600 mb-1.5 block">Gender</label>
          <select className="input-field" value={form.gender} onChange={e => update('gender', e.target.value)}>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>
      </div>
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="text-sm font-semibold text-zinc-600 mb-1.5 block">Height (cm)</label>
          <input type="number" className="input-field" placeholder="175" value={form.height_cm}
            onChange={e => update('height_cm', e.target.value)} />
        </div>
        <div className="flex-1">
          <label className="text-sm font-semibold text-zinc-600 mb-1.5 block">Weight (kg)</label>
          <input type="number" className="input-field" placeholder="70" value={form.weight_kg}
            onChange={e => update('weight_kg', e.target.value)} />
        </div>
      </div>
      <div>
        <label className="text-sm font-semibold text-zinc-600 mb-1.5 block">Target Weight (kg)</label>
        <input type="number" className="input-field" placeholder="65" value={form.target_weight_kg}
          onChange={e => update('target_weight_kg', e.target.value)} />
      </div>
    </div>,

    // Step 2: Goal
    <div key="goal" className="space-y-4">
      <h2 className="text-xl font-bold text-zinc-900">What's Your Goal?</h2>
      <div className="grid grid-cols-2 gap-3">
        {GOALS.map(g => (
          <button key={g.value} onClick={() => update('goal', g.value)}
            className={`p-4 rounded-2xl border-2 text-left transition-all duration-150 ${
              form.goal === g.value
                ? 'border-primary-400 bg-primary-50 scale-[1.02]'
                : 'border-zinc-100 bg-white'
            }`}>
            <div className="text-2xl mb-2">{g.emoji}</div>
            <div className="text-sm font-semibold text-zinc-800">{g.label}</div>
          </button>
        ))}
      </div>
    </div>,

    // Step 3: Activity + Diet
    <div key="activity" className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-zinc-900 mb-3">Activity Level</h2>
        <div className="space-y-2">
          {ACTIVITY_LEVELS.map(a => (
            <button key={a.value} onClick={() => update('activity_level', a.value)}
              className={`w-full p-3 rounded-2xl border-2 text-left transition-all duration-150 flex justify-between items-center ${
                form.activity_level === a.value
                  ? 'border-primary-400 bg-primary-50'
                  : 'border-zinc-100 bg-white'
              }`}>
              <span className="font-semibold text-zinc-800 text-sm">{a.label}</span>
              <span className="text-xs text-zinc-400">{a.desc}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="font-bold text-zinc-900 mb-3">Dietary Preference</h3>
        <div className="flex flex-wrap gap-2">
          {DIETARY.map(d => (
            <button key={d.value} onClick={() => update('dietary_preference', d.value)}
              className={`px-3 py-1.5 rounded-full text-sm font-semibold border transition-all ${
                form.dietary_preference === d.value
                  ? 'bg-primary-500 border-primary-500 text-white'
                  : 'border-zinc-200 text-zinc-500 bg-white'
              }`}>
              {d.label}
            </button>
          ))}
        </div>
      </div>
    </div>,
  ]

  return (
    <div className="min-h-dvh bg-gradient-to-br from-primary-50 via-white to-orange-50 flex items-center justify-center p-6">
      <div className="w-full max-w-sm animate-fade-in">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 gradient-orange rounded-2xl flex items-center justify-center shadow-glow-orange mb-3">
            <Flame size={24} className="text-white" />
          </div>
          <div className="flex gap-1.5 mt-2">
            {steps.map((_, i) => (
              <div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${
                i === step ? 'w-8 bg-primary-500' : i < step ? 'w-4 bg-primary-300' : 'w-4 bg-zinc-200'
              }`} />
            ))}
          </div>
        </div>

        <div className="card">
          {steps[step]}

          <div className="flex gap-3 mt-6">
            {step > 0 && (
              <button onClick={() => setStep(s => s - 1)} className="btn-secondary flex items-center gap-1">
                <ChevronLeft size={16} /> Back
              </button>
            )}
            {step < steps.length - 1 ? (
              <button onClick={() => setStep(s => s + 1)} className="btn-primary flex-1 flex items-center justify-center gap-1">
                Continue <ChevronRight size={16} />
              </button>
            ) : (
              <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1">
                {loading ? 'Creating Account...' : 'Get Started 🚀'}
              </button>
            )}
          </div>

          {step === 0 && (
            <p className="text-center text-sm text-zinc-500 mt-4">
              Already have an account?{' '}
              <Link to="/login" className="text-primary-500 font-semibold">Sign In</Link>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
