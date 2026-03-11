import React from 'react'
import clsx from 'clsx'

const MOODS = [
  { value: 'very_bad', emoji: '😞', label: 'Rough', color: 'bg-red-100 border-red-300 text-red-600' },
  { value: 'bad', emoji: '😕', label: 'Meh', color: 'bg-orange-100 border-orange-300 text-orange-600' },
  { value: 'neutral', emoji: '😐', label: 'Okay', color: 'bg-zinc-100 border-zinc-300 text-zinc-600' },
  { value: 'good', emoji: '😊', label: 'Good', color: 'bg-blue-100 border-blue-300 text-blue-600' },
  { value: 'very_good', emoji: '😄', label: 'Great', color: 'bg-green-100 border-green-300 text-green-600' },
]

const ENERGY_LEVELS = [
  { value: 'exhausted', label: 'Exhausted', icon: '🪫' },
  { value: 'tired', label: 'Tired', icon: '😴' },
  { value: 'normal', label: 'Normal', icon: '⚡' },
  { value: 'energetic', label: 'Energetic', icon: '🔥' },
  { value: 'very_energetic', label: 'Pumped!', icon: '💪' },
]

const STRESS_LEVELS = [
  { value: 'none', label: 'Zen' },
  { value: 'low', label: 'Low' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'high', label: 'High' },
  { value: 'extreme', label: 'Extreme' },
]

const EMOTIONS = [
  'Happy', 'Excited', 'Calm', 'Anxious', 'Sad', 'Angry',
  'Lonely', 'Grateful', 'Stressed', 'Motivated', 'Tired', 'Content'
]

export function MoodPicker({ value, onChange }) {
  return (
    <div className="flex gap-2 justify-between">
      {MOODS.map((m) => (
        <button
          key={m.value}
          onClick={() => onChange(m.value)}
          className={clsx(
            'flex-1 flex flex-col items-center gap-1 py-3 rounded-2xl border-2 transition-all duration-150',
            value === m.value
              ? m.color + ' scale-105 shadow-md'
              : 'bg-white border-zinc-100 text-zinc-400 hover:border-zinc-200'
          )}
        >
          <span className="text-2xl">{m.emoji}</span>
          <span className="text-[10px] font-semibold">{m.label}</span>
        </button>
      ))}
    </div>
  )
}

export function EnergyPicker({ value, onChange }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {ENERGY_LEVELS.map((e) => (
        <button
          key={e.value}
          onClick={() => onChange(e.value)}
          className={clsx(
            'flex-shrink-0 flex flex-col items-center gap-1 px-3 py-2.5 rounded-xl border-2 transition-all duration-150 text-xs font-semibold',
            value === e.value
              ? 'bg-primary-50 border-primary-400 text-primary-600 scale-105'
              : 'bg-white border-zinc-100 text-zinc-500 hover:border-zinc-200'
          )}
        >
          <span className="text-lg">{e.icon}</span>
          <span>{e.label}</span>
        </button>
      ))}
    </div>
  )
}

export function StressPicker({ value, onChange }) {
  return (
    <div className="flex gap-2">
      {STRESS_LEVELS.map((s, i) => (
        <button
          key={s.value}
          onClick={() => onChange(s.value)}
          className={clsx(
            'flex-1 py-2 rounded-xl text-xs font-semibold border-2 transition-all duration-150',
            value === s.value
              ? 'bg-accent-purple/10 border-accent-purple text-accent-purple'
              : 'bg-white border-zinc-100 text-zinc-500'
          )}
        >
          {s.label}
        </button>
      ))}
    </div>
  )
}

export function EmotionTags({ selected, onChange }) {
  const toggle = (emotion) => {
    if (selected.includes(emotion)) {
      onChange(selected.filter(e => e !== emotion))
    } else {
      onChange([...selected, emotion])
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {EMOTIONS.map((emotion) => (
        <button
          key={emotion}
          onClick={() => toggle(emotion)}
          className={clsx(
            'px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150',
            selected.includes(emotion)
              ? 'bg-primary-500 border-primary-500 text-white'
              : 'bg-white border-zinc-200 text-zinc-500 hover:border-zinc-300'
          )}
        >
          {emotion}
        </button>
      ))}
    </div>
  )
}
