import { Minus, Plus } from 'lucide-react'

function getLogDate(log) {
  if (log?.createdAt) {
    const parsed = new Date(log.createdAt)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }
  if (Number.isFinite(log?.id)) {
    const parsedFromId = new Date(Number(log.id))
    if (!Number.isNaN(parsedFromId.getTime())) return parsedFromId
  }
  return null
}

function dateKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

export default function Progress({
  profile, weightLog, totals, foodLogs,
  isPremium, monthlySnapshots,
  onSaveMonthlySnapshot, onUpdateWeight, onUpgrade,
}) {
  const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
  const today    = new Date()
  const weekStart = new Date(today)
  weekStart.setHours(0, 0, 0, 0)
  weekStart.setDate(weekStart.getDate() - 6)

  const calsByDay = new Map()
  foodLogs.forEach((log) => {
    const d = getLogDate(log)
    if (!d) return
    const day = new Date(d)
    day.setHours(0, 0, 0, 0)
    if (day < weekStart) return
    const key = dateKey(day)
    calsByDay.set(key, (calsByDay.get(key) || 0) + (Number(log.calories) || 0))
  })

  const weekData = Array.from({ length: 7 }).map((_, idx) => {
    const date = new Date(weekStart)
    date.setDate(weekStart.getDate() + idx)
    const key = dateKey(date)
    return {
      day:     weekDays[date.getDay()],
      cal:     Math.round(calsByDay.get(key) || 0),
      isToday: dateKey(date) === dateKey(today),
    }
  })

  const maxCal       = Math.max(...weekData.map((d) => d.cal), profile.calorieGoal)
  const avgCal       = Math.round(weekData.reduce((s, d) => s + d.cal, 0) / 7)
  const hasWeightData = weightLog.length > 0
  const weightChange  = hasWeightData
    ? (weightLog[weightLog.length - 1].weight - weightLog[0].weight).toFixed(1)
    : '0.0'

  const lastSnapshot     = monthlySnapshots[monthlySnapshots.length - 1]
  const prevSnapshot     = monthlySnapshots[monthlySnapshots.length - 2]
  const snapshotWeightDelta = lastSnapshot && prevSnapshot
    ? (lastSnapshot.weight - prevSnapshot.weight).toFixed(1)
    : null

  // streak comes from profile (calculated in App.jsx on each load)
  const streak = Number(profile?.streak) || 0

  const badges = []

  return (
    <div className="screen" style={{ paddingTop: 16, paddingLeft: 16, paddingRight: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 20, color: 'var(--text-primary)' }}>
        Progress
      </h1>

      {/* Streak banner */}
      {streak > 0 && (
        <div className="card fade-in-up" style={{
          marginBottom: 16, background: 'var(--bg-elevated)',
          border: '1px solid var(--bg-border)',
          display: 'flex', alignItems: 'center', gap: 14,
        }}>
          <span style={{ fontSize: 36 }}>🔥</span>
          <div>
            <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
              {streak}-day streak!
            </p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
              {streak >= 7 ? 'Amazing consistency — keep it up!' : 'Keep logging every day to grow your streak.'}
            </p>
          </div>
        </div>
      )}

      {/* Weekly Chart */}
      <div className="card fade-in-up" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <p className="section-title" style={{ margin: 0 }}>This Week</p>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>Daily Avg</p>
            <p style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2 }}>
              {avgCal} <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>kcal</span>
            </p>
          </div>
        </div>

        <div style={{ position: 'relative', marginTop: 16 }}>
          {/* Chart Area */}
          <div style={{ position: 'relative', height: 140 }}>
            {/* Goal Line */}
            {maxCal > 0 && (
              <div style={{
                position: 'absolute',
                bottom: `${(profile.calorieGoal / maxCal) * 100}%`,
                left: 0,
                right: 0,
                display: 'flex',
                alignItems: 'center',
                zIndex: 0,
                transform: 'translateY(50%)'
              }}>
                <div style={{ flex: 1, height: 1, borderTop: '2px dashed var(--bg-border)' }} />
                <div style={{ 
                  background: 'var(--bg-card)', 
                  paddingLeft: 8, 
                  fontSize: 10, 
                  fontWeight: 700, 
                  color: 'var(--text-faint)',
                  letterSpacing: 0.5
                }}>
                  GOAL {profile.calorieGoal}
                </div>
              </div>
            )}

            {/* Bars */}
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: '100%', position: 'relative', zIndex: 1 }}>
              {weekData.map((d, i) => {
                const h       = maxCal > 0 ? (d.cal / maxCal) * 100 : 0
                const isToday = d.isToday
                const over    = d.cal > profile.calorieGoal
                
                return (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                    <span style={{ 
                      fontSize: 11, 
                      fontWeight: 700, 
                      color: isToday ? 'var(--text-primary)' : 'var(--text-muted)',
                      marginBottom: 6,
                      opacity: d.cal > 0 ? 1 : 0.4
                    }}>
                      {d.cal}
                    </span>
                    <div style={{
                      width: '100%', 
                      maxWidth: 36,
                      height: `${h}%`, 
                      minHeight: 4, 
                      borderRadius: '6px 6px 3px 3px',
                      background: over ? 'var(--text-primary)' : isToday ? 'var(--text-primary)' : 'var(--bg-elevated)',
                      transition: 'height 0.8s cubic-bezier(0.22, 1, 0.36, 1)',
                      transitionDelay: `${i * 0.05}s`,
                    }} />
                  </div>
                )
              })}
            </div>
          </div>
          
          {/* X-Axis Labels */}
          <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
            {weekData.map((d, i) => (
              <div key={i} style={{ flex: 1, textAlign: 'center' }}>
                <span style={{ 
                  fontSize: 12, 
                  fontWeight: d.isToday ? 700 : 600, 
                  color: d.isToday ? 'var(--text-primary)' : 'var(--text-muted)',
                }}>
                  {d.day}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Weight */}
      <div className="card fade-in-up stagger-1" style={{ marginBottom: 16 }}>
        <p className="section-title">⚖️ Weight</p>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4 }}>
          <span style={{ fontSize: 36, fontWeight: 700, color: 'var(--text-primary)' }}>
            {hasWeightData ? weightLog[weightLog.length - 1].weight : profile.weight}
          </span>
          <span style={{ fontSize: 17, color: 'var(--text-muted)' }}>kg</span>
        </div>
        <p style={{ fontSize: 14, color: 'var(--text-primary)', marginBottom: 20 }}>
          {hasWeightData
            ? `${Number(weightChange) < 0 ? '↓' : '↑'} ${Math.abs(Number(weightChange))} kg logged`
            : 'No weight entries yet'}
        </p>

        {hasWeightData ? (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 70, marginBottom: 16 }}>
            {weightLog.map((w, i) => {
              const weights   = weightLog.map((item) => item.weight)
              const minWeight = Math.min(...weights)
              const maxWeight = Math.max(...weights)
              const range     = Math.max(maxWeight - minWeight, 0.1)
              const h         = ((w.weight - minWeight) / range) * 100
              return (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <div style={{
                    width: '100%', height: `${Math.max(h, 15)}%`, borderRadius: 6,
                    background: i === weightLog.length - 1 ? 'var(--text-primary)' : 'var(--bg-elevated)',
                  }} />
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{w.date}</span>
                </div>
              )
            })}
          </div>
        ) : (
          <div style={{
            marginBottom: 16, background: 'var(--bg-elevated)',
            borderRadius: 'var(--radius-md)', padding: 14,
            fontSize: 13, color: 'var(--text-muted)',
          }}>
            Start logging weight to see your trend chart.
          </div>
        )}

        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn-secondary" onClick={() => onUpdateWeight(-0.1)}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '12px' }}>
            <Minus size={16} /> 0.1
          </button>
          <button className="btn-secondary" onClick={() => onUpdateWeight(0.1)}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '12px' }}>
            <Plus size={16} /> 0.1
          </button>
        </div>
      </div>

      {/* Monthly Growth */}
      <div className="card fade-in-up stagger-2" style={{ marginBottom: 16 }}>
        <p className="section-title">📅 Monthly Growth</p>
        {isPremium ? (
          <>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
              Save one snapshot each month and compare progress over time.
            </p>
            <button className="btn-primary" onClick={onSaveMonthlySnapshot} style={{ marginBottom: 14 }}>
              Save This Month
            </button>
            {monthlySnapshots.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No monthly snapshots yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                {monthlySnapshots.slice(-4).map((item) => (
                  <div key={item.month} style={{
                    background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)',
                    padding: '10px 12px', display: 'flex', justifyContent: 'space-between',
                  }}>
                    <span style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 600 }}>{item.month}</span>
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{item.weight} kg · {item.calories} cal</span>
                  </div>
                ))}
              </div>
            )}
            {snapshotWeightDelta !== null && (
              <p style={{ fontSize: 13, color: 'var(--text-primary)', marginTop: 12 }}>
                Growth vs previous month: {Number(snapshotWeightDelta) < 0 ? '↓' : '↑'} {Math.abs(Number(snapshotWeightDelta))} kg
              </p>
            )}
          </>
        ) : (
          <>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
              Premium users can store monthly snapshots and track long-term growth.
            </p>
            <button className="btn-secondary" onClick={onUpgrade}>Upgrade to Premium</button>
          </>
        )}
      </div>

      {/* Milestones */}
      <div className="card fade-in-up stagger-3">
        <p className="section-title">🏆 Milestones</p>
        {badges.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {badges.map((b, i) => (
              <div key={i} style={{
                background: 'var(--bg-elevated)', borderRadius: 'var(--radius-lg)',
                padding: '16px 8px', textAlign: 'center', opacity: b.unlocked ? 1 : 0.4,
              }}>
                <span style={{ fontSize: 32 }}>{b.emoji}</span>
                <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', marginTop: 8 }}>{b.label}</p>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No milestones yet.</p>
        )}
      </div>
    </div>
  )
}
