import { useEffect, useState } from 'react'

export default function CalorieRing({ consumed, goal, size = 220, strokeWidth = 16 }) {
  const [progress, setProgress] = useState(0)
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const remaining = Math.max(goal - consumed, 0)
  const isOver = consumed > goal
  const pct = Math.min(consumed / goal, 1.15)

  useEffect(() => {
    const timer = setTimeout(() => setProgress(pct), 100)
    return () => clearTimeout(timer)
  }, [pct])

  const offset = circumference - progress * circumference

  return (
    <div style={{ position: 'relative', width: size, height: size, margin: '0 auto' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        {/* Background track */}
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none"
          stroke="var(--bg-border)"
          strokeWidth={strokeWidth}
        />
        {/* Progress arc */}
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none"
          stroke={isOver ? 'var(--danger)' : 'var(--accent-green)'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      {/* Center text */}
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{ fontSize: 42, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1, letterSpacing: '-0.03em' }}>
          {consumed.toLocaleString()}
        </span>
        <span style={{ fontSize: 15, color: 'var(--text-muted)', marginTop: 4 }}>/ {goal.toLocaleString()}</span>
        <span style={{ fontSize: 16, fontWeight: 600, color: isOver ? 'var(--danger)' : 'var(--text-muted)', marginTop: 8, letterSpacing: '-0.01em' }}>
          {isOver ? `${consumed - goal} over` : `${remaining} left`}
        </span>
      </div>
    </div>
  )
}
