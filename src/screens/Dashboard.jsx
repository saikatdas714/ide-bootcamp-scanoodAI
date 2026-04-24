import { useState } from 'react'
import CalorieRing from '../components/CalorieRing'
import MacroBar from '../components/MacroBar'
import { Flame, Target, Scale, Droplets, Camera } from 'lucide-react'

function Stat({ icon, label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      {icon}
      <div>
        <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>{value}</p>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{label}</p>
      </div>
    </div>
  )
}

export default function Dashboard({
  profile, totals, waterGlasses, setWaterGlasses,
  foodLogs, burnedCalories = 0, onUpdateBurned, onNavigate,
}) {
  const today    = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  const hour     = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const [showBurnModal, setShowBurnModal] = useState(false)
  const [burnMode,      setBurnMode]      = useState('steps')
  const [burnInput,     setBurnInput]     = useState('')

  const getMealCal = (meal) =>
    foodLogs.filter((f) => f.meal === meal).reduce((s, f) => s + f.calories, 0)

  const meals = [
    { name: 'Breakfast', emoji: '🌅', cal: getMealCal('breakfast') },
    { name: 'Lunch',     emoji: '☀️', cal: getMealCal('lunch')     },
    { name: 'Snack',     emoji: '🍪', cal: getMealCal('snack')     },
    { name: 'Dinner',    emoji: '🌙', cal: getMealCal('dinner')    },
  ]
  const waterCount = Math.max(0, Math.min(8, Math.round(Number(waterGlasses) || 0)))

  const estimateBurn = (val) => {
    if (!val || Number(val) <= 0) return 0
    if (burnMode === 'steps') return Math.round(Number(val) * 0.04)
    const kg = Number(profile?.weight) || 70
    return Math.round(6 * kg * Number(val) / 60)
  }

  const handleLogBurn = () => {
    const kcal = estimateBurn(burnInput)
    if (kcal > 0) onUpdateBurned((burnedCalories || 0) + kcal)
    setBurnInput('')
    setShowBurnModal(false)
  }

  return (
    <div className="screen" style={{ padding: '16px' }}>
      {/* Header */}
      <div className="fade-in-up" style={{ marginBottom: 20 }}>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 2, fontWeight: 500 }}>{today}</p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            {greeting}
          </h1>
          <button
            id="dashboard-camera-btn"
            onClick={() => onNavigate && onNavigate('scan')}
            style={{
              width: 40, height: 40, borderRadius: 'var(--radius-md)',
              background: 'var(--bg-elevated)', border: 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', color: 'var(--text-primary)',
            }}
            aria-label="Scan food with camera"
          >
            <Camera size={20} />
          </button>
        </div>
      </div>

      {/* Ring */}
      <div className="card fade-in-up stagger-1" style={{ marginBottom: 16, textAlign: 'center' }}>
        <CalorieRing consumed={totals.calories} goal={profile.calorieGoal} />
        <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 20 }}>
          <button
            id="dashboard-burned-btn"
            onClick={() => setShowBurnModal(true)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
            title="Log exercise"
          >
            <Stat
              icon={<Flame size={16} color="var(--text-primary)" />}
              label="Burned"
              value={Math.round(burnedCalories || 0).toLocaleString()}
            />
          </button>
          <Stat icon={<Target size={16} color="var(--text-primary)" />} label="Goal"  value={profile.calorieGoal.toLocaleString()} />
          <Stat icon={<Scale  size={16} color="var(--text-primary)" />} label="Eaten" value={totals.calories.toLocaleString()}     />
        </div>
      </div>

      {/* Macros */}
      <div className="card fade-in-up stagger-2" style={{ marginBottom: 16 }}>
        <p className="section-title">Macros Today</p>
        <MacroBar label="Protein" current={totals.protein} goal={profile.proteinGoal} color="var(--text-primary)" icon="💪" />
        <MacroBar label="Carbs"   current={totals.carbs}   goal={profile.carbsGoal}   color="var(--text-primary)" icon="⚡" />
        <MacroBar label="Fat"     current={totals.fat}     goal={profile.fatGoal}     color="var(--text-primary)" icon="🥑" />
      </div>

      {/* Meals grid */}
      <div className="card fade-in-up stagger-3" style={{ marginBottom: 16 }}>
        <p className="section-title">Meals</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {meals.map((m, i) => (
            <div key={i} style={{
              background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)',
              padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 500 }}>{m.emoji} {m.name}</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: m.cal > 0 ? 'var(--text-primary)' : 'var(--text-faint)' }}>
                {m.cal > 0 ? m.cal : '—'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Water */}
      <div className="card fade-in-up stagger-4" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <p className="section-title" style={{ margin: 0 }}>💧 Water</p>
          <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>{waterCount}/8 · {waterCount * 250}ml</span>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <button
              key={i}
              onClick={() => setWaterGlasses(waterCount === i + 1 ? i : i + 1)}
              style={{
                flex: 1, height: 40, borderRadius: 'var(--radius-sm)',
                background: i < waterCount ? 'var(--text-primary)' : 'var(--bg-elevated)',
                border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.2s',
              }}
              aria-label={`Set water to ${i + 1} glasses`}
            >
              {i < waterCount ? <Droplets size={16} color="var(--text-inverse)" /> : ''}
            </button>
          ))}
        </div>
        <button
          onClick={() => setWaterGlasses(0)}
          style={{
            marginTop: 10, width: '100%', border: 'none', background: 'transparent',
            color: 'var(--text-muted)', fontSize: 13, fontWeight: 600,
            cursor: 'pointer', fontFamily: 'var(--font-body)', padding: '6px 0',
          }}
        >
          Reset water
        </button>
      </div>

      {/* Streak */}
      <div className="card fade-in-up stagger-5" style={{ background: 'var(--bg-elevated)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 36 }}>🔥</span>
          <div>
            <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>{profile.streak}-day streak!</p>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 2 }}>Keep logging meals to build consistency</p>
          </div>
        </div>
      </div>

      {/* Burn modal */}
      {showBurnModal && (
        <div className="modal-overlay" onClick={() => setShowBurnModal(false)} style={{ zIndex: 200 }}>
          <div className="bottom-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)' }}>
              🔥 Log Exercise
            </h3>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 18 }}>
              Steps × 0.04 kcal &nbsp;|&nbsp; Minutes × MET(6) × weight / 60
            </p>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              {[['steps', '👟 Steps'], ['minutes', '⏱ Minutes']].map(([mode, label]) => (
                <button
                  key={mode}
                  onClick={() => setBurnMode(mode)}
                  style={{
                    flex: 1, padding: '10px 0', borderRadius: 'var(--radius-md)',
                    border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)',
                    fontWeight: 600, fontSize: 13,
                    background: burnMode === mode ? 'var(--accent-green)' : 'var(--bg-elevated)',
                    color: burnMode === mode ? 'var(--text-inverse)' : 'var(--text-muted)',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <input
              id="burn-value-input"
              className="input"
              type="number"
              placeholder={burnMode === 'steps' ? 'e.g. 8000 steps' : 'e.g. 30 minutes'}
              value={burnInput}
              onChange={(e) => setBurnInput(e.target.value)}
              style={{ marginBottom: 10 }}
              autoFocus
            />
            {burnInput && Number(burnInput) > 0 && (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
                ≈ <strong style={{ color: 'var(--text-primary)' }}>{estimateBurn(burnInput)} kcal</strong> burned
              </p>
            )}
            <button className="btn-primary" onClick={handleLogBurn} style={{ width: '100%' }}>
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
