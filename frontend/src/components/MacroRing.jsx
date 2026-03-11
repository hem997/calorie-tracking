import React from 'react'
import clsx from 'clsx'

const SIZE = 160
const STROKE = 14
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function CalorieRing({ consumed, target, className }) {
  const pct = Math.min((consumed / target) * 100, 100)
  const offset = CIRCUMFERENCE - (pct / 100) * CIRCUMFERENCE
  const color = pct >= 100 ? '#ef4444' : pct >= 80 ? '#eab308' : '#f97316'

  return (
    <div className={clsx('relative flex items-center justify-center', className)}>
      <svg width={SIZE} height={SIZE} className="progress-ring">
        {/* Track */}
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="#f4f4f5"
          strokeWidth={STROKE}
        />
        {/* Progress */}
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth={STROKE}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-3xl font-bold text-zinc-900">{Math.round(consumed)}</span>
        <span className="text-xs text-zinc-400 font-medium">/ {target} kcal</span>
      </div>
    </div>
  )
}

export function MiniProgressBar({ value, max, color, label, unit = 'g' }) {
  const pct = Math.min((value / max) * 100, 100)

  const colors = {
    blue: 'bg-accent-blue',
    green: 'bg-accent-green',
    yellow: 'bg-accent-yellow',
    purple: 'bg-accent-purple',
    orange: 'bg-primary-500',
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-xs text-zinc-500 font-medium">
        <span>{label}</span>
        <span>{Math.round(value)}<span className="text-zinc-400">/{Math.round(max)}{unit}</span></span>
      </div>
      <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
        <div
          className={clsx('h-full rounded-full transition-all duration-500', colors[color] || colors.orange)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
