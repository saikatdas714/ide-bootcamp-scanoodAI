import { LogOut, ChevronRight, Crown, Bell, Shield, Palette, HelpCircle, Star, Trash2 } from 'lucide-react'

export default function Profile({ profile, isPremium, onUpgrade, onLogout, onResetAllData }) {
  const formatHeight = () => {
    const cm = Number(profile.height) || 0
    if (profile.heightUnit === 'ft') {
      const totalInches = cm / 2.54
      const feet = Math.floor(totalInches / 12)
      const inches = Math.round(totalInches - feet * 12)
      return `${feet}'${inches}" (${cm} cm)`
    }
    return `${cm} cm`
  }

  const settings = [
    { icon: <Crown size={20} />, label: isPremium ? 'Premium Active' : 'Upgrade to Premium', sub: isPremium ? 'Monthly tracking unlocked' : 'Save monthly growth data', accent: true },
    { icon: <Bell size={20} />, label: 'Notifications', sub: 'Meal reminders' },
    { icon: <Palette size={20} />, label: 'Appearance', sub: 'Dark mode' },
    { icon: <Shield size={20} />, label: 'Privacy & Data', sub: 'Export, delete data' },
    { icon: <Star size={20} />, label: 'Rate ScanoodAI', sub: 'Help us improve' },
    { icon: <HelpCircle size={20} />, label: 'Help & Support', sub: 'FAQ, contact us' },
    { icon: <Trash2 size={20} />, label: 'Reset All Data', sub: 'Delete app and profile data', danger: true },
  ]

  return (
    <div className="screen" style={{ paddingTop: 16, paddingLeft: 16, paddingRight: 16 }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 20, color: 'var(--text-primary)' }}>Profile</h1>

      {/* Profile Card */}
      <div className="card fade-in-up" style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{
          width: 64, height: 64, borderRadius: '50%',
          background: 'var(--accent-green)', color: 'var(--text-inverse)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 28, fontWeight: 700,
        }}>
          {profile.name.charAt(0).toUpperCase()}
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>{profile.name}</p>
          <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 2 }}>{isPremium ? 'Premium Plan' : 'Free Plan'} · {profile.streak} day streak 🔥</p>
        </div>
        <ChevronRight size={20} color="var(--text-muted)" />
      </div>

      {/* Stats row */}
      <div className="card fade-in-up stagger-1" style={{ marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center' }}>
          <div>
            <p style={{ fontSize: 24, fontWeight: 700, color: 'var(--accent-green)' }}>{profile.calorieGoal}</p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Daily Goal</p>
          </div>
          <div>
            <p style={{ fontSize: 24, fontWeight: 700, color: 'var(--info)' }}>{profile.weight} kg</p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Current</p>
          </div>
          <div>
            <p style={{ fontSize: 24, fontWeight: 700, color: 'var(--orange)' }}>{profile.targetWeight} kg</p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Target</p>
          </div>
        </div>
        <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 12 }}>
          Height: {formatHeight()}
        </p>
      </div>

      {/* Macro Goals */}
      <div className="card fade-in-up stagger-2" style={{ marginBottom: 16 }}>
        <p className="section-title">Daily Targets</p>
        <div style={{ display: 'flex', gap: 10 }}>
          {[
            { label: 'Protein', value: `${profile.proteinGoal}g`, color: 'var(--accent-green)' },
            { label: 'Carbs', value: `${profile.carbsGoal}g`, color: 'var(--warning)' },
            { label: 'Fat', value: `${profile.fatGoal}g`, color: 'var(--orange)' },
          ].map((m, i) => (
            <div key={i} style={{
              flex: 1, background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', padding: '16px 8px', textAlign: 'center',
            }}>
              <p style={{ fontSize: 18, fontWeight: 700, color: m.color }}>{m.value}</p>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{m.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Settings list */}
      <div className="card fade-in-up stagger-3" style={{ marginBottom: 24, padding: 0, overflow: 'hidden' }}>
        {settings.map((s, i) => (
          <button
            key={i}
            onClick={() => {
              if (s.label.includes('Premium') && !isPremium) onUpgrade()
              if (s.label === 'Reset All Data') onResetAllData?.()
            }}
            style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: 16,
            padding: '16px 20px', background: 'none', border: 'none',
            borderBottom: i < settings.length - 1 ? '1px solid var(--bg-border)' : 'none',
            cursor: 'pointer', textAlign: 'left', fontFamily: 'var(--font-body)',
          }}>
            <span style={{ color: s.danger ? 'var(--danger)' : (s.accent ? 'var(--accent-green)' : 'var(--text-muted)') }}>{s.icon}</span>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: 16, fontWeight: 500, color: s.danger ? 'var(--danger)' : (s.accent ? 'var(--accent-green)' : 'var(--text-primary)') }}>{s.label}</p>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{s.sub}</p>
            </div>
            <ChevronRight size={18} color="var(--text-faint)" />
          </button>
        ))}
      </div>

      {/* Logout */}
      <button onClick={onLogout} style={{
        width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
        gap: 8, padding: 16, background: 'var(--bg-card)', border: 'none',
        borderRadius: 'var(--radius-lg)', color: 'var(--danger)', fontWeight: 600, fontSize: 16,
        cursor: 'pointer', fontFamily: 'var(--font-body)',
      }}>
        <LogOut size={18} /> Log Out
      </button>

      <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-faint)', marginTop: 24 }}>
        ScanoodAI v1.0
      </p>
    </div>
  )
}
