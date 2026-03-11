import React, { useState } from 'react'
import { Settings, LogOut, Smartphone, Apple, ChevronRight, Save, Loader } from 'lucide-react'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { usersAPI, mobileAPI } from '../services/api'
import { useAuth } from '../App'

const GOAL_LABELS = {
  lose_weight: '⚖️ Lose Weight',
  maintain: '💚 Stay Healthy',
  gain_muscle: '💪 Build Muscle',
  improve_health: '🌟 Improve Health',
}

const ACTIVITY_LABELS = {
  sedentary: 'Sedentary',
  light: 'Light Activity',
  moderate: 'Moderate',
  active: 'Active',
  very_active: 'Very Active',
}

function Section({ title, children }) {
  return (
    <div>
      <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3 px-1">{title}</h3>
      <div className="card p-0 overflow-hidden divide-y divide-zinc-50">
        {children}
      </div>
    </div>
  )
}

function Row({ icon: Icon, label, value, onClick, color = 'text-zinc-600' }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3.5 hover:bg-zinc-50 transition-colors ${!onClick ? 'cursor-default' : ''}`}>
      <div className={`w-8 h-8 rounded-xl bg-zinc-100 flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon size={16} />
      </div>
      <span className="flex-1 text-sm font-medium text-zinc-700 text-left">{label}</span>
      {value && <span className="text-sm text-zinc-400">{value}</span>}
      {onClick && <ChevronRight size={14} className="text-zinc-300" />}
    </button>
  )
}

export default function Profile() {
  const { user, logout, updateUser } = useAuth()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [mobileStatus, setMobileStatus] = useState(null)
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    age: user?.age || '',
    height_cm: user?.height_cm || '',
    weight_kg: user?.weight_kg || '',
    target_weight_kg: user?.target_weight_kg || '',
  })

  const handleSave = async () => {
    setSaving(true)
    try {
      const { data } = await usersAPI.updateProfile({
        ...form,
        age: form.age ? parseInt(form.age) : undefined,
        height_cm: form.height_cm ? parseFloat(form.height_cm) : undefined,
        weight_kg: form.weight_kg ? parseFloat(form.weight_kg) : undefined,
        target_weight_kg: form.target_weight_kg ? parseFloat(form.target_weight_kg) : undefined,
      })
      updateUser(data)
      setEditing(false)
      toast.success('Profile updated! AI targets recalculated.')
    } catch {
      toast.error('Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const checkMobileStatus = async () => {
    try {
      const { data } = await mobileAPI.getStatus()
      setMobileStatus(data)
    } catch {}
  }

  React.useEffect(() => { checkMobileStatus() }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
    toast.success('Signed out')
  }

  const bmi = user?.height_cm && user?.weight_kg
    ? (user.weight_kg / ((user.height_cm / 100) ** 2)).toFixed(1)
    : null

  return (
    <div className="p-5 pb-6 space-y-6 animate-fade-in">
      {/* User header */}
      <div className="pt-2 flex items-center gap-4">
        <div className="w-16 h-16 gradient-orange rounded-3xl flex items-center justify-center flex-shrink-0">
          <span className="text-white text-2xl font-bold">
            {(user?.full_name || user?.username || '?')[0].toUpperCase()}
          </span>
        </div>
        <div>
          <h1 className="text-xl font-bold text-zinc-900">{user?.full_name || user?.username}</h1>
          <p className="text-zinc-400 text-sm">{user?.email}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs bg-primary-100 text-primary-600 font-semibold px-2 py-0.5 rounded-full">
              {GOAL_LABELS[user?.goal] || '💚 Healthy'}
            </span>
          </div>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'BMI', value: bmi || '—', sub: bmi ? (bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese') : 'N/A' },
          { label: 'Target', value: user?.daily_calorie_target || 2000, sub: 'kcal/day' },
          { label: 'Activity', value: ACTIVITY_LABELS[user?.activity_level]?.split(' ')[0] || 'Moderate', sub: 'level' },
        ].map(({ label, value, sub }) => (
          <div key={label} className="card p-3 text-center">
            <p className="text-lg font-bold text-zinc-900">{value}</p>
            <p className="text-xs text-zinc-400">{label}</p>
            <p className="text-[10px] text-zinc-300 mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* Edit profile */}
      {editing ? (
        <div className="card space-y-4">
          <h3 className="font-bold text-zinc-900">Edit Profile</h3>
          {[
            { key: 'full_name', label: 'Full Name', type: 'text', placeholder: 'Alex Smith' },
            { key: 'age', label: 'Age', type: 'number', placeholder: '25' },
            { key: 'height_cm', label: 'Height (cm)', type: 'number', placeholder: '175' },
            { key: 'weight_kg', label: 'Current Weight (kg)', type: 'number', placeholder: '70' },
            { key: 'target_weight_kg', label: 'Target Weight (kg)', type: 'number', placeholder: '65' },
          ].map(({ key, label, type, placeholder }) => (
            <div key={key}>
              <label className="text-xs font-semibold text-zinc-600 mb-1.5 block">{label}</label>
              <input
                type={type}
                className="input-field"
                placeholder={placeholder}
                value={form[key]}
                onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
              />
            </div>
          ))}
          <div className="flex gap-3">
            <button onClick={() => setEditing(false)} className="btn-secondary flex-1">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2">
              {saving ? <Loader size={16} className="animate-spin" /> : <Save size={16} />}
              Save
            </button>
          </div>
        </div>
      ) : (
        <Section title="Account">
          <Row icon={Settings} label="Edit Profile" onClick={() => setEditing(true)} />
        </Section>
      )}

      {/* Mobile integrations */}
      <Section title="Mobile Integrations">
        <Row
          icon={Apple}
          label="Apple HealthKit"
          value={mobileStatus?.apple_healthkit?.connected ? '✅ Connected' : 'Not connected'}
          color={mobileStatus?.apple_healthkit?.connected ? 'text-accent-green' : 'text-zinc-400'}
          onClick={() => toast('Open your Apple Health app and enable NutriAI in Sources to connect.', { icon: '📱' })}
        />
        <Row
          icon={Smartphone}
          label="Google Fit"
          value={mobileStatus?.google_fit?.connected ? '✅ Connected' : 'Not connected'}
          color={mobileStatus?.google_fit?.connected ? 'text-accent-green' : 'text-zinc-400'}
          onClick={() => toast('Open Google Fit and authorize NutriAI to connect.', { icon: '🤖' })}
        />
      </Section>

      {/* Sign out */}
      <Section title="Account">
        <Row icon={LogOut} label="Sign Out" onClick={handleLogout} color="text-red-400" />
      </Section>

      <p className="text-center text-xs text-zinc-300">NutriAI v1.0 · Powered by Claude Opus 4.6</p>
    </div>
  )
}
